const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const youtubesearchapi = require('youtube-search-api');
const express = require('express');

// --- SERVIDOR RENDER ---
const app = express();
app.get('/', (req, res) => res.send('👁️ Lumina Vision Activa'));
app.listen(10000);

// --- CONFIGURACIÓN ---
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const client = new Client({ 
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] 
});

const CANAL_ID = "1459689799396102339";

client.on('messageCreate', async (msg) => {
    if (msg.author.bot || msg.channel.id !== CANAL_ID) return;

    // --- DETECTOR DE IMÁGENES (VISIÓN) ---
    const imagenAdjunta = msg.attachments.first();
    
    if (imagenAdjunta && imagenAdjunta.contentType?.startsWith('image/')) {
        try {
            await msg.channel.sendTyping();
            const response = await groq.chat.completions.create({
                messages: [
                    {
                        role: "user",
                        content: [
                            { type: "text", text: msg.content || "Analiza esta imagen detalladamente." },
                            { type: "image_url", image_url: { url: imagenAdjunta.url } }
                        ]
                    }
                ],
                model: "llama-3.2-11b-vision-preview", // Modelo con ojos
            });

            return msg.reply(`👁️ **Análisis de Visión:**\n${response.choices[0].message.content}`);
        } catch (err) {
            console.error(err);
            return msg.reply("❌ Mis sensores visuales fallaron.");
        }
    }

    // --- BÚSQUEDA DE YOUTUBE ---
    if (msg.content.toLowerCase().includes("youtube:") || msg.content.toLowerCase().includes("busca un video")) {
        // (Aquí va tu código de youtube-search-api que ya tienes)
    }

    // --- IA NORMAL (TEXTO) ---
    try {
        await msg.channel.sendTyping();
        const completion = await groq.chat.completions.create({
            messages: [{ role: "system", content: "Eres Lumina Vigilante. Si te envían fotos, las verás. Si es texto, responde con lógica." }, { role: "user", content: msg.content }],
            model: "llama-3.3-70b-versatile",
        });
        await msg.reply(completion.choices[0].message.content);
    } catch (err) {
        console.error(err);
    }
});

client.login(process.env.DISCORD_TOKEN);