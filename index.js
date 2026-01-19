const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');
const app = express();

// --- SERVIDOR PARA RENDER ---
// Esto mantiene al bot despierto en el puerto 10000
app.get('/', (req, res) => res.send('👀 Lumina Vigilante Online'));
app.listen(10000, () => console.log('🚀 Servidor de vida listo'));

// --- CONFIGURACIÓN DEL BOT ---
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

client.once('ready', () => {
    console.log(`✅ Vigilante activo como: ${client.user.tag}`);
});

client.on('messageCreate', async (msg) => {
    if (msg.author.bot) return;

    // Comando: !vigilante
    if (msg.content === '!vigilante') {
        msg.reply('⚡ Sector asegurado. Sistema Node.js monitoreando a máxima velocidad.');
    }

    // Comando de estado de la trinidad
    if (msg.content === '!estado') {
        msg.reply('📊 **Informe de Escuadrón:**\n🐍 Lumina Reborn: Operacional\n👀 Lumina Vigilante: En línea');
    }
});

client.login(process.env.DISCORD_TOKEN);