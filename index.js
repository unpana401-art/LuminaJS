const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const Groq = require('groq-sdk');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages
    ],
    partials: [Partials.Channel]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.once('ready', () => {
    console.log(`✅ LuminaJS está en línea como ${client.user.tag}`);
});

// --- EVENTO: RESPONDER A MENCIONES ---
client.on('messageCreate', async (message) => {
    // Ignorar si es un bot o si no mencionan a LuminaJS
    if (message.author.bot || !message.mentions.has(client.user)) return;

    const contenido = message.content.replace(/<@!?\d+>/g, '').trim();
    if (!contenido) return message.reply("¿En qué puedo ayudarte hoy? 🤖");

    // 🛡️ FILTRO DE SEGURIDAD (Nivel 1: Palabras)
    const cleanQuery = contenido.toLowerCase().replace(/[^a-z0-9]/g, '');
    const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo'];

    if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
        return message.reply("❌ **Seguridad Lumina:** Mis protocolos no me permiten hablar sobre contenido inapropiado.");
    }

    try {
        await message.channel.sendTyping(); // Hace que el bot parezca que está "escribiendo"

        const completion = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una IA auténtica, inteligente y con un toque de ingenio. Eres experta en programación (Node.js), física y matemáticas. Responde de forma clara y apoya a tus amigos desarrolladores.' 
                },
                { role: 'user', content: contenido }
            ],
            model: 'llama-3.3-70b-versatile', // El modelo que reemplaza al viejo
            temperature: 0.7,
        });

        const respuesta = completion.choices[0].message.content;

        if (respuesta.length > 2000) {
            return message.reply(respuesta.substring(0, 1990) + "...");
        }

        await message.reply(respuesta);

    } catch (error) {
        console.error('Error en la IA:', error);
        message.reply("⚠️ Mi cerebro tuvo un pequeño error técnico. ¡Intenta de nuevo!");
    }
});

client.login(process.env.DISCORD_TOKEN);