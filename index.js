
const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const youtubesearchapi = require('youtube-search-api');
const express = require('express');

// --- 1. SERVIDOR PARA RENDER (Mantener vivo) ---
const app = express();
app.get('/', (req, res) => res.send('👀 Lumina Vigilante: IA + YouTube Activo'));
app.listen(10000);

// --- 2. CONFIGURACIÓN ---
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

const CANAL_ID = "1459689799396102339";
const memoria = new Map();

client.once('ready', () => {
    console.log(`✅ LUMINAVIGILANTE JS ONLINE`);
});

client.on('messageCreate', async (msg) => {
    // Filtro: Solo humanos y solo en tu canal
    if (msg.author.bot || msg.channel.id !== CANAL_ID) return;

    const userInput = msg.content.toLowerCase();

    // --- 3. MÓDULO DE YOUTUBE ---
    // Si el mensaje incluye "busca un video", "youtube" o "mira este video"
    if (userInput.includes("busca un video") || userInput.includes("youtube:") || userInput.includes("pon un video")) {
        try {
            await msg.channel.sendTyping();
            // Extraemos la búsqueda después de la palabra clave
            const query = msg.content.split(/video de|youtube:|pon un video/i)[1] || msg.content;
            
            const result = await youtubesearchapi.GetListByKeyword(query, false, 1);
            const video = result.items[0];

            if (video) {
                return msg.reply({
                    content: `🎬 **Estratega, he rastreado este objetivo en YouTube:**\nhttps://www.youtube.com/watch?v=${video.id}`
                });
            } else {
                return msg.reply("❌ No logré localizar ningún video con esos parámetros.");
            }
        } catch (error) {
            console.error("Error en YouTube:", error);
            return msg.reply("⚠️ Hubo un fallo en mis sensores de búsqueda de video.");
        }
    }

    // --- 4. MÓDULO DE IA (GROQ) ---
    if (!memoria.has(msg.author.id)) memoria.set(msg.author.id, []);
    let historial = memoria.get(msg.author.id);

    historial.push({ role: "user", content: msg.content });
    if (historial.length > 10) historial.shift();

    try {
        await msg.channel.sendTyping();

        const completion = await groq.chat.completions.create({
            messages: [
                { 
                    role: "system", 
                    content: "Eres Lumina Vigilante (JS). Eres serio, eficiente y parte de la Trinidad. Puedes buscar videos si te lo piden. Responde con inteligencia." 
                },
                ...historial
            ],
            model: "llama-3.3-70b-versatile",
            temperature: 0.7
        });

        const respuestaIA = completion.choices[0]?.message?.content || "Mi núcleo no respondió. Repite la orden.";
        
        historial.push({ role: "assistant", content: respuestaIA });
        await msg.reply(respuestaIA);

    } catch (err) {
        console.error("Error en Groq JS:", err);
        await msg.reply("❌ Error de conexión con mi núcleo de IA.");
    }
});

client.login(process.env.DISCORD_TOKEN);