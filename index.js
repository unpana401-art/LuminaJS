const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk'); // Importante: Requiere npm install groq-sdk
const express = require('express');

// --- SERVIDOR PARA RENDER ---
const app = express();
app.get('/', (req, res) => res.send('👀 Lumina Vigilante: IA Activa'));
app.listen(10000);

// --- CONFIGURACIÓN DE IA ---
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

client.on('messageCreate', async (msg) => {
    // Filtro de seguridad: Solo humanos y solo en tu canal
    if (msg.author.bot || msg.channel.id !== CANAL_ID) return;

    // Obtener o crear historial del usuario
    if (!memoria.has(msg.author.id)) memoria.set(msg.author.id, []);
    let historial = memoria.get(msg.author.id);

    // Guardar lo que dijiste
    historial.push({ role: "user", content: msg.content });

    // Mantener memoria corta (últimos 10 mensajes)
    if (historial.length > 10) historial.shift();

    try {
        await msg.channel.sendTyping();

        // LLAMADA REAL A LA IA
        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: "Eres Lumina Vigilante (JS). Eres serio, eficiente y parte de la Trinidad. Responde con inteligencia y recuerda lo que hablamos." },
                ...historial
            ],
            model: "llama-3.3-70b-versatile",
        });

        const respuestaIA = completion.choices[0].message.content;

        // Guardar respuesta de la IA en la memoria
        historial.push({ role: "assistant", content: respuestaIA });

        // RESPUESTA REAL (Adiós al "te sigo el hilo")
        await msg.reply(respuestaIA);

    } catch (err) {
        console.error("Error en Groq JS:", err);
        await msg.reply("❌ Error de conexión con mi núcleo de IA.");
    }
});

client.login(process.env.DISCORD_TOKEN);