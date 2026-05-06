const { Client, GatewayIntentBits, Partials } = require('discord.js');
const Groq = require('groq-sdk');
const http = require('http'); 
require('dotenv').config();

// ==========================================
// 1. SERVIDOR PARA RENDER (EVITA ERRORES)
// ==========================================
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('LuminaJS funcionando correctamente\n');
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🌐 Servidor de mantenimiento en puerto ${PORT}`);
});

// ==========================================
// 2. CONFIGURACIÓN DEL BOT
// ==========================================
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

// ==========================================
// 3. RESPUESTA A MENCIONES + FILTRO + IA
// ==========================================
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.mentions.has(client.user)) return;

    const contenido = message.content.replace(/<@!?\d+>/g, '').trim();
    if (!contenido) return message.reply("¿En qué puedo ayudarte? 🤖");

    // Filtro de Seguridad (Palabras Malas)
    const cleanQuery = contenido.toLowerCase().replace(/[^a-z0-9]/g, '');
    const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo'];

    if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
        return message.reply("❌ **Seguridad Lumina:** No puedo procesar eso por políticas de contenido.");
    }

    try {
        await message.channel.sendTyping();

        const completion = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una IA ingeniosa experta en física y programación. Responde de forma clara y directa.' 
                },
                { role: 'user', content: contenido }
            ],
            model: 'llama-3.3-70b-versatile', 
            temperature: 0.7,
        });

        const respuesta = completion.choices[0].message.content;
        await message.reply(respuesta.length > 2000 ? respuesta.substring(0, 1990) + "..." : respuesta);

    } catch (error) {
        console.error('Error IA:', error);
        message.reply("⚠️ Hubo un fallo en mi red neuronal. Inténtalo de nuevo.");
    }
});

client.login(process.env.DISCORD_TOKEN);