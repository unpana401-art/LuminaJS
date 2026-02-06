const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActivityType,
    PermissionsBitField 
} = require('discord.js');
const Groq = require('groq-sdk');
const express = require('express');
const yts = require('yt-search');
require('dotenv').config();

// --- ⚙️ CONFIGURACIÓN DEL SISTEMA ---
const CONFIG = {
    PREFIX: "!",
    COLOR: "#0099ff", // Azul profesional
    // El modelo rápido y eficiente que pediste
    AI_MODEL: "llama-3.1-8b-instant",
    // Personalidad: Útil, directa y normal (Cero romance)
    SYSTEM_PROMPT: "Eres un asistente de IA avanzado para Discord. Eres útil, inteligente y un poco sarcástico. Responde de forma breve y precisa. No eres algo chistosa y pues tienes sentimientos y un poco romántica."
};

// --- 🌐 SERVIDOR WEB (Para mantenerlo vivo 24/7 en Render) ---
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send(`🟢 SISTEMA OPERATIVO. Modelo: ${CONFIG.AI_MODEL}`));
app.listen(PORT, '0.0.0.0', () => console.log(`🌐 Web Server listo en puerto ${PORT}`));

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
    console.warn("⚠️ ALERTA: No encontré la API KEY de Groq en el archivo .env");
}

// Memoria temporal de conversaciones (se borra al reiniciar)
const conversacion = {};

// --- 👋 EVENTOS ---
client.once('ready', () => {
    console.log(`🛡️  ${client.user.tag} EN LÍNEA Y LISTO.`);
    client.user.setActivity('vigilando el servidor 👁️', { type: ActivityType.Custom });
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const prefix = CONFIG.PREFIX;
    
    // --- 🧠 CHAT CON IA (Si mencionan al bot) ---
    if (message.mentions.has(client.user) && !message.content.startsWith(prefix)) {
        if (!groq) return message.reply("❌ Error: Cerebro IA desconectado (Falta API Key).");

        await message.channel.sendTyping();

        // Gestión de memoria (Historial)
        if (!conversacion[message.author.id]) {
            conversacion[message.author.id] = [];
        }
        let historial = conversacion[message.author.id];
        
        // Limpiamos la mención para que la IA lea solo el texto
        const promptUsuario = message.content.replace(/<@(!?)\d+>/g, "").trim();
        historial.push({ role: "user", content: promptUsuario });

        // Mantenemos solo los últimos 10 mensajes para no saturar
        if (historial.length > 10) historial.shift();

        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: CONFIG.SYSTEM_PROMPT }, // Aquí va la personalidad "normal"
                    ...historial
                ],
                model: CONFIG.AI_MODEL,
                temperature: 0.7, // Creatividad equilibrada
            });

            const respuestaIA = chatCompletion.choices[0]?.message?.content || "Error de pensamiento.";
            
            // Guardamos la respuesta en el historial
            historial.push({ role: "assistant", content: respuestaIA });
            
            return message.reply(respuestaIA);

        } catch (error) {
            console.error(error);
            return message.reply("⚠️ Tuve un error de conexión neural. Intenta de nuevo.");
        }
    }

    // --- 🛠️ COMANDOS CLÁSICOS (Empiezan con !) ---
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // 📺 COMANDO: YOUTUBE (!yt busqueda)
    if (command === 'yt' || command === 'youtube') {
        const busqueda = args.join(" ");
        if (!busqueda) return message.reply("❌ Dime qué video buscar. Ej: `!yt gatitos cayendo`");

        message.channel.sendTyping();
        try {
            const r = await yts(busqueda);
            const video = r.videos[0]; // Tomamos el primer resultado

            if (!video) return message.reply("⚠️ No encontré nada en YouTube con ese nombre.");

            const embed = new EmbedBuilder()
                .setColor("#FF0000") // Rojo YouTube
                .setTitle(`🎬 ${video.title}`)
                .setURL(video.url)
                .setDescription(`Autor: **${video.author.name}** | Duración: **${video.timestamp}**`)
                .setImage(video.thumbnail)
                .setFooter({ text: `Vistas: ${video.views}` });

            // Enviamos el link aparte para que se pueda reproducir en Discord
            message.channel.send({ content: `📺 **Aquí tienes:** ${video.url}`, embeds: [embed] });

        } catch (e) {
            console.error(e);
            message.reply("❌ Error buscando el video.");
        }
    }

    // 🧹 COMANDO: CLEAR (Borrar mensajes - Solo Admins)
    if (command === 'clear' || command === 'borrar') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
            return message.reply("⛔ No tienes permisos para borrar mensajes, recluta.");
        }
        
        const cantidad = parseInt(args[0]);
        if (!cantidad || cantidad < 1 || cantidad > 99) {
            return message.reply("❌ Dime cuántos borrar (1-99). Ej: `!clear 10`");
        }

        await message.channel.bulkDelete(cantidad, true);
        const msg = await message.channel.send(`✅ Eliminados **${cantidad}** mensajes.`);
        setTimeout(() => msg.delete(), 3000); // El mensaje de confirmación se borra solo
    }

    // 🖼️ COMANDO: AVATAR
    if (command === 'avatar') {
        const usuario = message.mentions.users.first() || message.author;
        const embed = new EmbedBuilder()
            .setColor(CONFIG.COLOR)
            .setTitle(`Avatar de ${usuario.username}`)
            .setImage(usuario.displayAvatarURL({ size: 1024, dynamic: true }));
        message.reply({ embeds: [embed] });
    }

    // 🎲 COMANDO: DADO (Random)
    if (command === 'dado') {
        const numero = Math.floor(Math.random() * 6) + 1;
        message.reply(`🎲 Tiraste el dado y salió: **${numero}**`);
    }

    // 📡 COMANDO: PING
    if (command === 'ping') {
        message.reply(`🏓 Pong! Latencia: **${Date.now() - message.createdTimestamp}ms**`);
    }

    // ℹ️ COMANDO: AYUDA
    if (command === 'ayuda' || command === 'help') {
        const embed = new EmbedBuilder()
            .setColor(CONFIG.COLOR)
            .setTitle("🛠️ CENTRO DE MANDO - COMANDOS")
            .setDescription("Aquí tienes la lista de mis funciones operativas:")
            .addFields(
                { name: '🤖 Inteligencia', value: '`@Mencióname` para charlar con Llama 3.1' },
                { name: '📺 Media', value: '`!yt [búsqueda]` - Busca videos en YouTube' },
                { name: '🛠️ Utilidad', value: '`!avatar`, `!ping`, `!clear [número]`' },
                { name: '🎲 Diversión', value: '`!dado`' }
            )
            .setFooter({ text: "Sistema Llama 3.1 8B Instant • v5.0" });
        message.reply({ embeds: [embed] });
    }
});

// --- 🚀 ENCENDIDO ---
client.login(process.env.DISCORD_TOKEN);