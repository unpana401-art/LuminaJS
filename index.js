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
const yts = require('yt-search');
require('dotenv').config();

// --- ⚙️ CONFIGURACIÓN ---
const CONFIG = {
    BOT_NAME: "Lumina3 Elite",
    COLOR: "#5865F2", 
    COLOR_DEFENSE: "#00FF00", 
    COLOR_YOUTUBE: "#FF0000",
    COLOR_ART: "#E91E63", // Color para arte
    PREFIX: "!",
    CURRENCY: "Qubits",
    // 🧠 MODELO ACTUALIZADO (Más inteligente)
    AI_MODEL: "llama-3.3-70b-versatile" 
};

// --- 🌐 SERVIDOR WEB (Para Render) ---
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send(`✅ LUMINA V3 OPERATIVA. Modelo: ${CONFIG.AI_MODEL}`));
app.listen(PORT, '0.0.0.0', () => console.log(`🌐 Servidor Web OK.`));

// --- 🤖 CLIENTE DISCORD ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers // Necesario para bienvenidas
    ]
});

// --- 🧠 CEREBRO IA (GROQ) ---
let groq;
if (process.env.GROQ_API_KEY) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
} else {
    console.warn("⚠️ FALTA GROQ_API_KEY EN RENDER.");
}

// --- 💾 BASE DE DATOS (JSON) ---
const DB_FILE = './database.json';
let db = { users: {}, economy: {}, inventory: {} };

if (fs.existsSync(DB_FILE)) {
    try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } 
    catch (e) { console.error("Error DB."); }
}
const saveDB = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
const getUser = (id) => {
    if (!db.economy[id]) db.economy[id] = { balance: 0, xp: 0, level: 1 };
    if (!db.inventory[id]) db.inventory[id] = [];
    return db.economy[id];
};

// --- 👋 EVENTOS ---
client.once('ready', () => {
    console.log(`🛡️ ${client.user.tag} EN LÍNEA - PROYECTO LUMINA V3`);
    client.user.setActivity('Upgradeando la Humanidad', { type: ActivityType.Custom });
});

// 👋 BIENVENIDA AUTOMÁTICA
client.on('guildMemberAdd', (member) => {
    const channel = member.guild.channels.cache.find(ch => ch.name.includes('general') || ch.name.includes('bienvenida'));
    if (!channel) return;

    const embed = new EmbedBuilder()
        .setTitle(`👋 Bienvenido al Cuartel, ${member.user.username}`)
        .setDescription("Identifícate, recluta. Usa `!ayuda` para comenzar.")
        .setColor(CONFIG.COLOR)
        .setThumbnail(member.user.displayAvatarURL());
    channel.send({ embeds: [embed] });
});

// --- 📨 MANEJADOR DE MENSAJES ---
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    // Sistema XP
    const user = getUser(message.author.id);
    user.xp += 5;
    if (user.xp > user.level * 100) {
        user.level++; user.xp = 0; user.balance += 200;
        message.react('⚡'); // Nivel subido
    }
    saveDB();

    const prefix = CONFIG.PREFIX;
    const content = message.content;

    // --- 🧠 CHAT IA (Conversación Natural) ---
    if (message.mentions.has(client.user) && !content.startsWith(prefix)) {
        if (!groq) return message.reply("❌ Falta la llave de IA en Render.");
        await message.channel.sendTyping();
        
        let historial = db.users[message.author.id] || [];
        const prompt = content.replace(/<@(!?)\d+>/g, "").trim();
        historial.push({ role: "user", content: prompt });
        if (historial.length > 8) historial.shift(); // Memoria un poco más larga

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres Lumina, una IA avanzada y compañera leal. Eres inteligente, técnica y amable. Nunca te despidas. Responde directo." },
                    ...historial
                ],
                model: CONFIG.AI_MODEL
            });
            const respuesta = completion.choices[0]?.message?.content;
            historial.push({ role: "assistant", content: respuesta });
            db.users[message.author.id] = historial;
            return message.reply(respuesta);
        } catch (e) { 
            console.error(e);
            return message.reply("⚠️ Error de conexión neuronal (API Error)."); 
        }
    }

    if (!content.startsWith(prefix)) return;
    const args = content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // ================================
    // 🎨 CREATIVIDAD (NUEVO)
    // ================================

    // !dibuja [descripcion]
    if (command === 'dibuja' || command === 'img') {
        const prompt = args.join(" ");
        if (!prompt) return message.reply("🎨 ¿Qué quieres que dibuje? Ej: `!dibuja gato cyberpunk`");
        
        message.channel.sendTyping();
        // Usamos Pollinations AI (API Gratuita por URL)
        const encodedPrompt = encodeURIComponent(prompt);
        const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&nologo=true`;

        const embed = new EmbedBuilder()
            .setTitle(`🎨 Generando: ${prompt}`)
            .setImage(url)
            .setColor(CONFIG.COLOR_ART)
            .setFooter({ text: "Arte Generado por IA" });
        
        message.reply({ embeds: [embed] });
    }

    // ================================
    // ⏰ UTILIDAD (NUEVO)
    // ================================

    // !recordatorio [tiempo] [cosa]
    if (command === 'recordatorio' || command === 'remind') {
        const tiempoRaw = args[0]; // ej: 10m
        const razon = args.slice(1).join(" ");
        if (!tiempoRaw || !razon) return message.reply("Uso: `!recordatorio 10s Revisar el horno` (s=seg, m=min)");

        let ms = 0;
        if (tiempoRaw.endsWith('s')) ms = parseInt(tiempoRaw) * 1000;
        else if (tiempoRaw.endsWith('m')) ms = parseInt(tiempoRaw) * 60000;
        else return message.reply("⚠️ Solo soporte segundos (s) y minutos (m) por ahora.");

        message.reply(`⏰ Entendido. Te avisaré en **${tiempoRaw}** para: "${razon}"`);

        setTimeout(() => {
            message.channel.send(`🔔 **¡DING DONG!** <@${message.author.id}>\nEs hora de: **${razon}**`);
        }, ms);
    }

    // !server
    if (command === 'server' || command === 'info') {
        const embed = new EmbedBuilder()
            .setTitle(`📂 Info del Servidor: ${message.guild.name}`)
            .addFields(
                { name: '👑 Dueño', value: `<@${message.guild.ownerId}>`, inline: true },
                { name: '👥 Miembros', value: `${message.guild.memberCount}`, inline: true },
                { name: '📅 Creado', value: message.guild.createdAt.toLocaleDateString(), inline: true }
            )
            .setColor(CONFIG.COLOR)
            .setThumbnail(message.guild.iconURL());
        message.channel.send({ embeds: [embed] });
    }

    // ================================
    // 🎥 MULTIMEDIA
    // ================================

    if (command === 'youtube' || command === 'yt') {
        const query = args.join(" ");
        if (!query) return message.reply("🔎 Faltó el nombre del video.");
        try {
            const r = await yts(query);
            const video = r.videos[0];
            if (!video) return message.reply("❌ No encontrado.");
            
            // FUSIÓN DE MENSAJES (Para evitar duplicados)
            const embed = new EmbedBuilder()
                .setTitle(`🎥 ${video.title}`)
                .setURL(video.url)
                .setColor(CONFIG.COLOR_YOUTUBE)
                .setImage(video.thumbnail);
            
            message.channel.send({ content: `🎬 **Video:** ${video.url}`, embeds: [embed] });
        } catch (e) { message.reply("Error en satélites de YouTube."); }
    }

    // ================================
    // 🛡️ DEFENSA (CLÁSICO)
    // ================================
    
    if (command === 'sistema' || command === 'motivacion') {
        const frases = [
            "⚠️ Error 404: Tu potencial es ilimitado, el de ellos no se encuentra.",
            "⚛️ Eres el núcleo del reactor; ellos son solo radiación de fondo.",
            "🛡️ Escudos al 100%. Nadie tiene permiso para bajar tu moral.",
            "🚀 Despega, Comandante. La gravedad de las opiniones ajenas no te afecta."
        ];
        message.channel.send(`🛡️ **PROTOCOLO LUMINA:** ${frases[Math.floor(Math.random() * frases.length)]}`);
    }

    // ================================
    // 💰 ECONOMÍA
    // ================================

    if (command === 'bal') {
        const u = getUser(message.author.id);
        message.reply(`💳 **${u.balance} ${CONFIG.CURRENCY}** (Nvl ${u.level})`);
    }

    if (command === 'trabajar') {
        const ganado = Math.floor(Math.random() * 150) + 50;
        const u = getUser(message.author.id);
        u.balance += ganado;
        saveDB();
        message.reply(`🔨 Trabajaste duro y ganaste **${ganado} ${CONFIG.CURRENCY}**.`);
    }

    // ================================
    // ❓ AYUDA
    // ================================
    if (command === 'ayuda') {
        const embed