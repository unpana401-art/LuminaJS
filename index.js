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
    BOT_NAME: "Lumina v4 Ultimate",
    COLOR: "#5865F2", 
    COLOR_ERROR: "#FF0000",
    COLOR_SUCCESS: "#00FF00",
    COLOR_HACK: "#000000",
    PREFIX: "!",
    CURRENCY: "Qubits",
    AI_MODEL: "llama-3.3-70b-versatile" 
};

// --- 🌐 SERVIDOR WEB (Para Render) ---
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send(`✅ SISTEMA LUMINA v4 OPERATIVO. Puerto: ${PORT}`));
app.listen(PORT, '0.0.0.0', () => console.log(`🌐 Servidor Web OK.`));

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
    console.warn("⚠️ FALTA LA API KEY DE GROQ EN RENDER.");
}

// --- 💾 BASE DE DATOS (JSON) ---
const DB_FILE = './database.json';
let db = { users: {}, economy: {} };

if (fs.existsSync(DB_FILE)) {
    try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } 
    catch (e) { console.error("Error cargando DB."); }
}
const saveDB = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));

const getUser = (id) => {
    if (!db.economy[id]) db.economy[id] = { balance: 0, xp: 0, level: 1 };
    return db.economy[id];
};

// --- 👋 EVENTOS ---
client.once('ready', () => {
    console.log(`💀 ${client.user.tag} EN LÍNEA - MODO HACKER ACTIVADO`);
    client.user.setActivity('Rompiendo Firewalls 🔥', { type: ActivityType.Playing });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    // Sistema XP
    const user = getUser(message.author.id);
    user.xp += 5;
    if (user.xp > user.level * 100) {
        user.level++; user.xp = 0; user.balance += 250;
        // Reacción silenciosa para no molestar
        message.react('⚡'); 
    }
    saveDB();

    const prefix = CONFIG.PREFIX;
    const content = message.content;

    // --- 🧠 CHAT IA ---
    if (message.mentions.has(client.user) && !content.startsWith(prefix)) {
        if (!groq) return message.reply("❌ Error: No tengo cerebro (Falta API Key).");
        await message.channel.sendTyping();
        
        let historial = db.users[message.author.id] || [];
        const prompt = content.replace(/<@(!?)\d+>/g, "").trim();
        historial.push({ role: "user", content: prompt });
        if (historial.length > 10) historial.shift(); 

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres Lumina, una IA sarcástica, divertida y hacker. Te gusta usar emojis técnicos. Respuestas cortas." },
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
            return message.reply("⚠️ Error en la Matrix (API Error)."); 
        }
    }

    if (!content.startsWith(prefix)) return;
    const args = content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // ================================
    // 🎮 JUEGOS Y DIVERSIÓN (NUEVO)
    // ================================

    // !hack @usuario
    if (command === 'hack') {
        const target = message.mentions.users.first() || message.author;
        const msg = await message.channel.send(`💻 Iniciando ataque DDoS a **${target.username}**...`);
        
        setTimeout(() => msg.edit(`⏳ [20%] Rompiendo contraseñas...`), 1500);
        setTimeout(() => msg.edit(`📂 [50%] Descargando historial de búsqueda... 😳`), 3000);
        setTimeout(() => msg.edit(`🔓 [80%] Accediendo a la cámara frontal...`), 4500);
        setTimeout(() => msg.edit(`✅ **HACKEO COMPLETADO.**\nIP: 192.168.1.69\nContraseña: "amo_a_mi_ex_123"\nDinero robado: 0 ${CONFIG.CURRENCY}`), 6000);
    }

    // !ship @usuario
    if (command === 'ship' || command === 'amor') {
        const target = message.mentions.users.first();
        if (!target) return message.reply("💔 Menciona a alguien para calcular el amor.");
        
        const porcentaje = Math.floor(Math.random() * 101);
        let mensaje = "";
        let color = "#FF0000";

        if (porcentaje < 20) { mensaje = "💀 Sal de ahí soldado. Misión suicida."; color = "#000000"; }
        else if (porcentaje < 50) { mensaje = "😐 Meh... tal vez si le invitas unos tacos."; color = "#FFA500"; }
        else if (porcentaje < 80) { mensaje = "🔥 Hay chispa. Procedan con precaución."; color = "#FF69B4"; }
        else { mensaje = "💍 ¡BODA INMINENTE! Son el uno para el otro."; color = "#FF0000"; }

        const embed = new EmbedBuilder()
            .setTitle(`💘 Análisis de Amor: ${message.author.username} + ${target.username}`)
            .setDescription(`**Compatibilidad:** ${porcentaje}%\n\n${mensaje}`)
            .setColor(color);
        message.channel.send({ embeds: [embed] });
    }

    // !ppt [piedra/papel/tijera]
    if (command === 'ppt') {
        const opciones = ["piedra", "papel", "tijera"];
        const eleccionUsuario = args[0]?.toLowerCase();
        
        if (!opciones.includes(eleccionUsuario)) return message.reply("Uso: `!ppt piedra`, `!ppt papel` o `!ppt tijera`.");

        const eleccionBot = opciones[Math.floor(Math.random() * 3)];
        let resultado = "";

        if (eleccionUsuario === eleccionBot) resultado = "🤝 Empate táctico.";
        else if (
            (eleccionUsuario === "piedra" && eleccionBot === "tijera") ||
            (eleccionUsuario === "papel" && eleccionBot === "piedra") ||
            (eleccionUsuario === "tijera" && eleccionBot === "papel")
        ) resultado = "🏆 **¡Ganaste!**";
        else resultado = "💀 **Perdiste.** (La IA domina el mundo)";

        message.reply(`Tú: **${eleccionUsuario}** vs Yo: **${eleccionBot}**\n\n${resultado}`);
    }

    // !azar [pregunta]
    if (command === 'azar' || command === '8ball') {
        if (!args.length) return message.reply("🎱 Pregunta algo.");
        
        // HE CAMBIADO LAS COMILLAS DOBLES POR SIMPLES PARA EVITAR ERRORES
        const respuestas = [
            'Claro que si.', 
            'Ni lo sueñes.', 
            'Pregunta de nuevo.', 
            'Definitivamente NO.', 
            'Es muy probable.'
        ];
        
        const r = respuestas[Math.floor(Math.random() * respuestas.length)];
        message.reply(`🎱 **La Bola 8 dice:** ${r}`);
    }
}); // <--- ESTO CIERRA EL EVENTO DE MENSAJES

client.login(process.env.DISCORD_TOKEN); // <--- ESTO ENCIENDE EL BOT