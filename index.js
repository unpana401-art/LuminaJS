const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActivityType
} = require('discord.js');
const Groq = require('groq-sdk');
const fs = require('fs');
const express = require('express');
require('dotenv').config();

// --- ⚙️ CONFIGURACIÓN ---
const CONFIG = {
    BOT_NAME: "Lumina2 Strategist",
    COLOR: "#5865F2", 
    COLOR_QUANTUM: "#9B59B6",
    COLOR_PHYSICS: "#E67E22",
    COLOR_DEFENSE: "#00FF00", // Verde Matrix para defensa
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
    client.user.setActivity('Simulando el Multiverso', { type: ActivityType.Custom });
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
        if (historial.length > 5) historial.shift(); // Memoria corta

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres Lumina, una profesora experta en ciencias y letras. Eres amable pero estricta con el conocimiento." },
                    ...historial
                ],
                model: CONFIG.AI_MODEL
            });
            const respuesta = completion.choices[0]?.message?.content;
            historial.push({ role: "assistant", content: respuesta });
            db.users[message.author.id] = historial;
            return message.reply(respuesta);
        } catch (e) { return message.reply("Error neuronal."); }
    }

    if (!content.startsWith(prefix)) return;
    const args = content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // ================================
    // 🛡️ PROTOCOLO DE DEFENSA LÓGICA (NUEVO)
    // ================================

    // !sistema (Recalibración Mental)
    if (command === 'sistema') {
        const frasesIngeniero = [
            "⚠️ **Alerta:** No gastes Energía Potencial en gente sin Masa Crítica.",
            "📉 **Cálculo:** Tu éxito es una integral definida; sus críticas son puntos discontinuos.",
            "⚛️ **Física:** Ellos son ruido blanco; tú eres la señal.",
            "🚫 **Error 404:** Lealtad Not Found en el servidor de ellos.",
            "⚡ **Voltaje:** Tú operas a 220V (Alta Potencia); ellos apenas llegan a 12V.",
            "🌌 **Cosmos:** Eres Materia Bariónica (real y brillante); ellos son Energía Oscura (separan).",
            "📐 **Geometría:** No busques ángulos con gente obtusa (>90° de terquedad).",
            "🧬 **Biología:** Son parásitos de energía. ¡Activa el sistema inmune!",
            "💾 **Sistema:** La lógica es un lujo que los traidores no pueden costear.",
            "⚖️ **Ley de Newton:** Al empujarte, te dieron impulso hacia adelante.",
            "❄️ **Termodinámica:** Mi eficiencia térmica es del 99%; la de ellos es puro calor desperdiciado.",
            "🔗 **Química:** Son una mezcla inmiscible. Se separarán solos por diferencia de densidad."
        ];

        const fraseTactica = frasesIngeniero[Math.floor(Math.random() * frasesIngeniero.length)];

        const embed = new EmbedBuilder()
            .setTitle("🛡️ Protocolo de Protección Lógica")
            .setDescription(fraseTactica)
            .setColor(CONFIG.COLOR_DEFENSE)
            .setFooter({ text: `Solicitado por el Ingeniero ${message.author.username} | Estado: ESTABLE` });

        message.channel.send({ embeds: [embed] });
    }

    // !analisis (Diagnóstico de la Situación)
    if (command === 'analisis') {
        const embed = new EmbedBuilder()
            .setTitle("📊 Análisis de Variables Sociales")
            .setColor("#E74C3C") // Rojo Alerta
            .setDescription("Escaneando entorno social...")
            .addFields(
                { name: 'Variable: Ex-Amigo', value: '📉 **Tendencia:** Deslealtad Crónica\n🚫 **Acción:** Bloqueo de puertos.', inline: false },
                { name: 'Variable: Ella', value: '⚠️ **Estado:** Software Incompatible\n⚡ **Nota:** Diferencia de voltaje detectada.', inline: false },
                { name: 'Variable: TÚ (Jeremie)', value: '🚀 **Estado:** En crecimiento exponencial\n✅ **Acción:** Continuar proyecto Lumina.', inline: false }
            )
            .setTimestamp();
        
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // ⚛️ FÍSICA Y CUÁNTICA
    // ================================

    // !gato (Schrödinger)
    if (command === 'gato') {
        const estados = ["🐱 VIVO", "💀 MUERTO", "🧟 ZOMBIE RADIACTIVO"];
        const resultado = estados[Math.floor(Math.random() * estados.length)];
        const embed = new EmbedBuilder()
            .setTitle("📦 La Caja de Schrödinger")
            .setColor(CONFIG.COLOR_QUANTUM)
            .setDescription(`Has abierto la caja.\nEl estado cuántico ha colapsado en: **${resultado}**`);
        message.channel.send({ embeds: [embed] });
    }

    // !entrelazar @usuario
    if (command === 'entrelazar') {
        const target = message.mentions.users.first();
        if (!target) return message.reply("❌ Menciona a alguien.");
        const spin = Math.random() > 0.5 ? "⬆️ UP" : "⬇️ DOWN";
        const antiSpin = spin === "⬆️ UP" ? "⬇️ DOWN" : "⬆️ UP";
        
        const embed = new EmbedBuilder()
            .setTitle("♾️ Entrelazamiento Cuántico")
            .setColor(CONFIG.COLOR_QUANTUM)
            .addFields(
                { name: `Partícula A (${message.author.username})`, value: `Spin: ${spin}`, inline: true },
                { name: `Partícula B (${target.username})`, value: `Spin Forzado: ${antiSpin}`, inline: true }
            );
        message.channel.send({ embeds: [embed] });
    }

    // !caida [metros]
    if (command === 'caida' || command === 'gravedad') {
        const h = parseFloat(args[0]);
        if (isNaN(h)) return message.reply("Uso: `!caida [metros]`");
        const t = Math.sqrt((2 * h) / 9.81);
        const vf = 9.81 * t;
        
        const embed = new EmbedBuilder()
            .setTitle("🍎 Caída Libre (Tierra)")
            .setColor(CONFIG.COLOR_PHYSICS)
            .addFields(
                { name: 'Altura', value: `${h} m`, inline: true },
                { name: 'Tiempo', value: `${t.toFixed(2)} s`, inline: true },
                { name: 'Velocidad Final', value: `${vf.toFixed(2)} m/s`, inline: true }
            );
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // 📚 ESPAÑOL Y LITERATURA
    // ================================

    // !poema [tema]
    if (command === 'poema') {
        if (!groq) return message.reply("❌ IA requerida.");
        const tema = args.join(" ") || "el universo";
        await message.channel.sendTyping();
        
        const c = await groq.chat.completions.create({
            messages: [{ role: "user", content: `Escribe un poema corto y profundo sobre: ${tema}.` }],
            model: CONFIG.AI_MODEL
        });
        
        const embed = new EmbedBuilder()
            .setTitle(`📜 Poema: ${tema}`)
            .setDescription(c.choices[0]?.message?.content)
            .setColor("#F1C40F");
        message.channel.send({ embeds: [embed] });
    }

    // !gramatica [frase]
    if (command === 'gramatica' || command === 'corregir') {
        const texto = args.join(" ");
        if (!texto) return message.reply("Escribe un texto para corregir.");
        
        const c = await groq.chat.completions.create({
            messages: [{ role: "user", content: `Corrige la gramática y ortografía de este texto y explica los errores brevemente: "${texto}"` }],
            model: CONFIG.AI_MODEL
        });
        message.reply(c.choices[0]?.message?.content);
    }

    // ================================
    // 💰 ECONOMÍA
    // ================================

    // !bal (Balance)
    if (command === 'bal' || command === 'dinero') {
        const u = getUser(message.author.id);
        message.reply(`💳 Tienes **${u.balance} ${CONFIG.CURRENCY}** y eres Nivel **${u.level}**.`);
    }

    // !trabajar
    if (command === 'trabajar') {
        const ganado = Math.floor(Math.random() * 100) + 20;
        const u = getUser(message.author.id);
        u.balance += ganado;
        saveDB();
        message.reply(`💼 Trabajaste en el laboratorio y ganaste **${ganado} ${CONFIG.CURRENCY}**.`);
    }

    // !tienda
    if (command === 'tienda') {
        const embed = new EmbedBuilder()
            .setTitle("🛒 Tienda de Laboratorio")
            .setColor(CONFIG.COLOR)
            .addFields(
                { name: '☕ Café Cuántico (150 Q)', value: '!comprar cafe' },
                { name: '🔭 Telescopio (500 Q)', value: '!comprar telescopio' },
                { name: '🤖 Androide Ayudante (2000 Q)', value: '!comprar androide' }
            );
        message.channel.send({ embeds: [embed] });
    }

    // !comprar [item]
    if (command === 'comprar') {
        const item = args[0];
        const precios = { 'cafe': 150, 'telescopio': 500, 'androide': 2000 };
        
        if (!precios[item]) return message.reply("❌ Objeto no encontrado.");
        const u = getUser(message.author.id);
        
        if (u.balance < precios[item]) return message.reply("❌ Dinero insuficiente.");
        
        u.balance -= precios[item];
        db.inventory[message.author.id].push(item);
        saveDB();
        message.reply(`✅ Compraste **${item}**. Balance restante: ${u.balance}.`);
    }

    // !ayuda (ACTUALIZADO CON DEFENSA)
    if (command === 'ayuda') {
        const embed = new EmbedBuilder()
            .setTitle("🌌 Lumina Bot - Panel de Control")
            .setColor(CONFIG.COLOR)
            .setDescription(`Hola, Ingeniero **${message.author.username}**. Sistemas operativos y listos.`)
            .addFields(
                { name: '🛡️ Defensa Lógica', value: '`!sistema`, `!analisis`', inline: false },
                { name: '⚛️ Ciencias', value: '`!gato`, `!entrelazar`, `!caida [m]`', inline: true },
                { name: '📚 Letras', value: '`!poema [tema]`, `!corregir [texto]`', inline: true },
                { name: '💰 Economía', value: '`!bal`, `!trabajar`, `!tienda`, `!comprar`', inline: true }
            )
            .setThumbnail(client.user.displayAvatarURL());
        message.channel.send({ embeds: [embed] });
    }
});

client.login(process.env.DISCORD_TOKEN);