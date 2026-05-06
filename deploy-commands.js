const { Client, GatewayIntentBits, Partials } = require('discord.js');
const Groq = require('groq-sdk');
const http = require('http'); // 🔌 LA MAGIA PARA ENGAÑAR A RENDER
require('dotenv').config();

// ==========================================
// 1. SERVIDOR FANTASMA (EVITA EL ERROR DE RENDER)
// ==========================================
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('LuminaJS esta vivo y respirando!\n');
});

// Render asigna un puerto automáticamente en process.env.PORT
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🌐 Servidor web fantasma activado en el puerto ${PORT}`);
});

// ==========================================
// 2. CONFIGURACIÓN DEL BOT Y LA IA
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
// 3. RESPUESTA A MENCIONES CON SEGURIDAD
// ==========================================
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.mentions.has(client.user)) return;

    const contenido = message.content.replace(/<@!?\d+>/g, '').trim();
    if (!contenido) return message.reply("¿En qué puedo ayudarte hoy? 🤖");

    // Filtro de Seguridad Reforzado
    const cleanQuery = contenido.toLowerCase().replace(/[^a-z0-9]/g, '');
    const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo'];

    if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
        return message.reply("❌ **Seguridad Lumina:** Mis protocolos no me permiten procesar eso.");
    }

    try {
        await message.channel.sendTyping();

        const completion = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una IA auténtica, inteligente y con un toque de ingenio. Eres experta en programación (Node.js), física y matemáticas. Responde de forma clara, amigable y directa.' 
                },
                { role: 'user', content: contenido }
            ],
            model: 'llama-3.3-70b-versatile', 
            temperature: 0.7,
        });

        const respuesta = completion.choices[0].message.content;

        if (respuesta.length > 2000) {
            return message.reply(respuesta.substring(0, 1990) + "...");
        }

        await message.reply(respuesta);

    } catch (error) {
        console.error('Error en la IA:', error);
        message.reply("⚠️ Mi procesador tuvo un problema de conexión con la red neuronal. ¡Intenta de nuevo!");
    }
});

client.login(process.env.DISCORD_TOKEN);