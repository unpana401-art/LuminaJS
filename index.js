const { Client, GatewayIntentBits, Partials } = require('discord.js');
const express = require('express');

const app = express();
app.get('/', (req, res) => res.send('👀 Vigilante Online - Modo Directo'));
app.listen(10000);

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel, Partials.Message] 
});

client.once('ready', () => {
    console.log(`✅ VIGILANTE EN MODO CONVERSACIÓN: ${client.user.tag}`);
});

client.on('messageCreate', async (msg) => {
    // 1. Ignorar si el mensaje lo envía un bot (incluyendo él mismo)
    if (msg.author.bot) return;

    // 2. Responder directamente a TODO lo que escribas
    try {
        // Aquí puedes poner una respuesta fija o conectar una IA
        // Por ahora, responderá a cada mensaje tuyo:
        await msg.reply(`👀 Te escucho, estratega. He procesado tu mensaje: "${msg.content}"`);
    } catch (error) {
        console.error('Error al responder:', error);
    }
});

client.login(process.env.DISCORD_TOKEN);