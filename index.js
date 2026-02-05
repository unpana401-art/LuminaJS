const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActivityType,
    PermissionsBitField
} = require('discord.js');
const Groq = require('groq-sdk');
const fs = require('fs');
const express = require('express');
const yts = require('yt-search'); // 🎥 NUEVA DEPENDENCIA
require('dotenv').config();

// --- ⚙️ CONFIGURACIÓN ---
const CONFIG = {
    BOT_NAME: "Lumina2 Strategist",
    COLOR: "#5865F2", 
    COLOR_QUANTUM: "#9B59B6",
    COLOR_PHYSICS: "#E67E22",
    COLOR_DEFENSE: "#00FF00", 
    COLOR_YOUTUBE: "#FF0000", // 🔴 Color para YouTube
    PREFIX: "!",
    CURRENCY: "Qubits",
    AI_MODEL: "llama-3.1-8b-instant" 
};

// --- 🌐 SERVIDOR WEB (Uptime 24/7) ---
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send(`✅ SISTEMA LUMINA OPERATIVO. Puerto: ${PORT}`));
app.listen(PORT, '0.0.0.0', () => console.log(`🌐 Servidor Web escuchando en puerto ${PORT}`));

// --- 🤖 CLIENTE DISCORD ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// --- 🧠 CEREBRO IA (GROQ) ---
let groq;
if (process.env.GROQ_API_KEY) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
} else {
    console.warn("⚠️ FALTA API KEY: La IA no funcionará.");
}

// --- 💾 BASE DE DATOS (JSON) ---
const DB_FILE = './database.json';
let db = { users: {}, economy: {}, inventory: {} };

if (fs.existsSync(DB_FILE)) {
    try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } 
    catch (e) { console.error("Error cargando DB."); }
}
const saveDB = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

// --- 🛠️ UTILIDADES ---
const getUser = (id) => {
    if (!db.economy[id]) db.economy[id] = { balance: 0, xp: 0, level: 1 };
    if (!db.inventory[id]) db.inventory[id] = [];
    return db.economy[id];
};

// --- 👋 INICIO ---
client.once('ready', () => {
    console.log(`⚛️ ${client.user.tag} EN LÍNEA.`);
    console.log(`🛡️ Protocolos de Defensa: ACTIVOS`);
    console.log(`🎥 Módulo de Búsqueda: CARGADO`);
    client.user.setActivity('Escanendo la Red', { type: ActivityType.Watching });
});

// --- 📨 MANEJADOR DE MENSAJES ---
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    // Sistema de XP
    const user = getUser(message.author.id);
    user.xp += Math.floor(Math.random() * 5) + 1;
    if (user.xp > user.level * 100) {
        user.level++;
        user.xp = 0;
        user.balance += 200;
        // Reacción discreta en lugar de spam
        message.react('🆙'); 
    }
    saveDB();

    const prefix = CONFIG.PREFIX;
    const content = message.content;

    // --- 🧠 CHAT CON IA (Mencionar al bot) ---
    if (message.mentions.has(client.user) && !content.startsWith(prefix)) {
        if (!groq) return message.reply("❌ IA Desactivada.");
        await message.channel.sendTyping();
        
        let historial = db.users[message.author.id] || [];
        const prompt = content.replace(/<@(!?)\d+>/g, "").trim();
        historial.push({ role: "user", content: prompt });
        if (historial.length > 6) historial.shift(); 

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres Lumina, una IA estratega avanzada. Respuestas cortas, lógicas y a veces sarcásticas si detectas incompetencia." },
                    ...historial
                ],
                model: CONFIG.AI_MODEL
            });
            const respuesta = completion.choices[0]?.message?.content;
            historial.push({ role: "assistant", content: respuesta });
            db.users[message.author.id] = historial;
            return message.reply(respuesta);
        } catch (e) { return message.reply("⚠️ Error en mis circuitos neuronales."); }
    }

    if (!content.startsWith(prefix)) return;
    const args = content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // ================================
    // 🎥 MULTIMEDIA Y UTILIDAD (NUEVO)
    // ================================

    // !youtube [busqueda]
    if (command === 'youtube' || command === 'yt' || command === 'video') {
        const query = args.join(" ");
        if (!query) return message.reply("🔎 ¿Qué video necesitas que busque, Ingeniero?");

        try {
            const r = await yts(query);
            const videos = r.videos.slice(0, 1); // Tomamos el primer resultado
            
            if (!videos.length) return message.reply("❌ No encontré nada en la base de datos de YouTube.");
            
            const video = videos[0];
            
            const embed = new EmbedBuilder()
                .setTitle(`🎥 ${video.title}`)
                .setURL(video.url)
                .setColor(CONFIG.COLOR_YOUTUBE)
                .setDescription(`**Autor:** ${video.author.name}\n**Duración:** ${video.timestamp}\n**Vistas:** ${video.views}`)
                .setImage(video.thumbnail)
                .setFooter({ text: "Búsqueda Satelital Lumina" });

            message.channel.send({ embeds: [embed] });
            message.channel.send(video.url); // Enviamos el link para que Discord lo reproduzca
        } catch (e) {
            console.error(e);
            message.reply("❌ Error de conexión con los satélites de YouTube.");
        }
    }

    // !avatar [@usuario]
    if (command === 'avatar' || command === 'av') {
        const target = message.mentions.users.first() || message.author;
        const embed = new EmbedBuilder()
            .setTitle(`📸 Avatar de ${target.username}`)
            .setColor(CONFIG.COLOR)
            .setImage(target.displayAvatarURL({ size: 1024, dynamic: true }));
        message.channel.send({ embeds: [embed] });
    }

    // !limpiar [cantidad] (MODERACIÓN)
    if (command === 'limpiar' || command === 'clear') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
            return message.reply("🚫 Acceso Denegado: No tienes permisos de administración.");
        }
        
        let amount = parseInt(args[0]);
        if (isNaN(amount) || amount < 1 || amount > 100) return message.reply("⚠️ Ingresa un número entre 1 y 100.");

        await message.channel.bulkDelete(amount, true).catch(err => {
            console.error(err);
            message.channel.send("❌ Error al eliminar mensajes antiguos.");
        });
        
        const msg = await message.channel.send(`🧹 **Sistema de Limpieza:** ${amount} mensajes eliminados.`);
        setTimeout(() => msg.delete(), 3000); // Borra el aviso a los 3 segundos
    }

    // !wiki [tema] (Busqueda inteligente)
    if (command === 'wiki' || command === 'info') {
        if (!groq) return message.reply("❌ IA requerida.");
        const tema = args.join(" ");
        if (!tema) return message.reply("📚 Dime qué tema investigar.");
        
        await message.channel.sendTyping();
        const c = await groq.chat.completions.create({
            messages: [{ role: "user", content: `Dame un resumen técnico, breve y preciso (máximo 80 palabras) sobre: ${tema}. Usa formato de enciclopedia.` }],
            model: CONFIG.AI_MODEL
        });

        const embed = new EmbedBuilder()
            .setTitle(`📚 Base de Datos: ${tema.toUpperCase()}`)
            .setDescription(c.choices[0]?.message?.content)
            .setColor("#3498DB"); // Azul Ciencia
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // 🛡️ PROTOCOLO DE DEFENSA LÓGICA
    // ================================

    if (command === 'sistema') {
        const frasesIngeniero = [
            "⚠️ **Alerta:** No gastes Energía Potencial en gente sin Masa Crítica.",
            "📉 **Cálculo:** Tu éxito es una integral definida; sus críticas son puntos discontinuos.",
            "⚛️ **Física:** Ellos son ruido blanco; tú eres la señal.",
            "🚫 **Error 404:** Lealtad Not Found en el servidor de ellos.",
            "⚡ **Voltaje:** Tú operas a 220V (Alta Potencia); ellos apenas llegan a 12V.",
            "🌌 **Cosmos:** Eres Materia Bariónica; ellos son Energía Oscura.",
            "🧬 **Biología:** Son parásitos de energía. ¡Activa el sistema inmune!",
            "❄️ **Termodinámica:** Mi eficiencia es del 99%; la de ellos es calor desperdiciado."
        ];
        const frase = frasesIngeniero[Math.floor(Math.random() * frasesIngeniero.length)];
        const embed = new EmbedBuilder()
            .setTitle("🛡️ Protocolo de Protección Lógica")
            .setDescription(frase)
            .setColor(CONFIG.COLOR_DEFENSE);
        message.channel.send({ embeds: [embed] });
    }

    if (command === 'analisis') {
        const embed = new EmbedBuilder()
            .setTitle("📊 Análisis de Variables Sociales")
            .setColor("#E74C3C")
            .addFields(
                { name: 'Variable: Ex-Amigo', value: '📉 **Tendencia:** Deslealtad Crónica', inline: false },
                { name: 'Variable: Ella', value: '⚠️ **Estado:** Software Incompatible', inline: false },
                { name: 'Variable: TÚ', value: '🚀 **Estado:** Crecimiento Exponencial', inline: false }
            );
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // ⚛️ FÍSICA Y CUÁNTICA
    // ================================

    if (command === 'gato') {
        const estados = ["🐱 VIVO", "💀 MUERTO", "🧟 ZOMBIE RADIACTIVO"];
        const resultado = estados[Math.floor(Math.random() * estados.length)];
        message.reply(`📦 La caja de Schrödinger se abre... Estado: **${resultado}**`);
    }

    if (command === 'entrelazar') {
        const target = message.mentions.users.first();
        if (!target) return message.reply("❌ Menciona a alguien.");
        const spin = Math.random() > 0.5 ? "⬆️ UP" : "⬇️ DOWN";
        const antiSpin = spin === "⬆️ UP" ? "⬇️ DOWN" : "⬆️ UP";
        message.channel.send(`♾️ **Entrelazamiento:**\nTú: ${spin} | ${target.username}: ${antiSpin}`);
    }

    if (command === 'caida') {
        const h = parseFloat(args[0]);
        if (isNaN(h)) return message.reply("Uso: `!caida [metros]`");
        const t = Math.sqrt((2 * h) / 9.81);
        const vf = 9.81 * t;
        const embed = new EmbedBuilder()
            .setTitle("🍎 Datos de Caída Libre")
            .setColor(CONFIG.COLOR_PHYSICS)
            .addFields(
                { name: 'Altura', value: `${h} m`, inline: true },
                { name: 'Tiempo', value: `${t.toFixed(2)} s`, inline: true },
                { name: 'Velocidad Impacto', value: `${vf.toFixed(2)} m/s`, inline: true }
            );
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // 💰 ECONOMÍA BÁSICA
    // ================================

    if (command === 'bal') {
        const u = getUser(message.author.id);
        message.reply(`💳 Balance: **${u.balance} ${CONFIG.CURRENCY}** | Nivel: ${u.level}`);
    }

    if (command === 'trabajar') {
        const ganado = Math.floor(Math.random() * 100) + 20;
        const u = getUser(message.author.id);
        u.balance += ganado;
        saveDB();
        message.reply(`💼 Completaste experimentos y ganaste **${ganado} ${CONFIG.CURRENCY}**.`);
    }

    if (command === 'tienda') {
        const embed = new EmbedBuilder()
            .setTitle("🛒 Tienda Lumina")
            .setColor(CONFIG.COLOR)
            .setDescription("Usa `!comprar [item]`")
            .addFields(
                { name: '☕ Cafe (150)', value: 'Recarga energía' },
                { name: '🔭 Telescopio (500)', value: 'Ver estrellas' },
                { name: '🤖 Androide (2000)', value: 'Ayudante' }
            );
        message.channel.send({ embeds: [embed] });
    }

    if (command === 'comprar') {
        const item = args[0];
        const precios = { 'cafe': 150, 'telescopio': 500, 'androide': 2000 };
        if (!precios[item]) return message.reply("❌ Item no existe.");
        const u = getUser(message.author.id);
        if (u.balance < precios[item]) return message.reply("❌ Fondos insuficientes.");
        u.balance -= precios[item];
        db.inventory[message.author.id].push(item);
        saveDB();
        message.reply(`✅ Compraste **${item}**.`);
    }

    // !ayuda ACTUALIZADO
    if (command === 'ayuda') {
        const embed = new EmbedBuilder()
            .setTitle("🌌 Lumina 2.5 - Panel de Mando")
            .setColor(CONFIG.COLOR)
            .setDescription(`Sistemas mejorados. Hola, **${message.author.username}**.`)
            .addFields(
                { name: '🎥 Multimedia', value: '`!youtube [busqueda]`, `!avatar`, `!wiki [tema]`', inline: false },
                { name: '🛡️ Defensa', value: '`!sistema`, `!analisis`, `!limpiar [n]`', inline: false },
                { name: '⚛️ Ciencias', value: '`!gato`, `!entrelazar`, `!caida`', inline: true },
                { name: '💰 Economía', value: '`!bal`, `!trabajar`, `!tienda`', inline: true }
            )
            .setFooter({ text: "Versión 2.5 | Node.js Core" });
        message.channel.send({ embeds: [embed] });
    }
});

client.login(process.env.DISCORD_TOKEN);