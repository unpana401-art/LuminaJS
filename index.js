const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');

const client = new Client({ 
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] 
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const CANAL_ID = "1459689799396102339";
const memoria = new Map();

client.on('messageCreate', async (msg) => {
    if (msg.author.bot || msg.channel.id !== CANAL_ID) return;

    if (!memoria.has(msg.author.id)) memoria.set(msg.author.id, []);
    let historial = memoria.get(msg.author.id);
    historial.push({ role: "user", content: msg.content });

    try {
        await msg.channel.sendTyping();
        const chatCompletion = await groq.chat.completions.create({
            messages: [{ role: "system", content: "Eres Lumina Vigilante (JS). Tienes memoria." }, ...historial.slice(-10)],
            model: "llama-3.3-70b-versatile",
        });

        const respuesta = chatCompletion.choices[0].message.content;
        historial.push({ role: "assistant", content: respuesta });
        await msg.reply(respuesta);
    } catch (err) {
        console.error(err);
    }
});

client.login(process.env.DISCORD_TOKEN);