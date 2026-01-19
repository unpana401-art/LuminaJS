const { Client, GatewayIntentBits, Partials } = require('discord.js');
const express = require('express');

// --- 1. CONFIGURACIÓN DEL SERVIDOR WEB (Para Uptime y Render) ---
const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('👀 Lumina Vigilante (Node.js) está en línea y vigilando.');
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor web activo en el puerto ${PORT}`);
});

// --- 2. CONFIGURACIÓN DEL BOT DE DISCORD ---
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,           // Permiso para estar en el servidor
        GatewayIntentBits.GuildMessages,    // Permiso para ver que hay mensajes
        GatewayIntentBits.MessageContent,   // PERMISO VITAL: Para leer el texto del mensaje
    ],
    partials: [Partials.Channel] 
});

client.once('ready', () => {
    console.log('------------------------------------------');
    console.log(`✅ VIGILANTE CONECTADO: ${client.user.tag}`);
    console.log('------------------------------------------');
});

client.on('messageCreate', async (message) => {
    // Ignorar mensajes de bots (incluyendo a sí mismo)
    if (message.author.bot) return;

    // Comando de prueba
    if (message.content === '!vigilante') {
        try {
            await message.reply('⚡ **Sector asegurado.** Sistema Node.js monitoreando a máxima velocidad. La Trinidad está activa.');
        } catch (error) {
            console.error('Error al responder:', error);
        }
    }

    // Comando de estado
    if (message.content === '!estado') {
        await message.reply('📊 **Informe de Escuadrón:**\n🐍 Lumina Reborn: Operacional\n👀 Lumina Vigilante: Conectado (JS)');
    }
});

// --- 3. INICIO DE SESIÓN ---
const TOKEN = process.env.DISCORD_TOKEN;

if (!TOKEN) {
    console.error('❌ ERROR: No se encontró la variable DISCORD_TOKEN en Render.');
} else {
    client.login(TOKEN).catch(err => {
        console.error('❌ Error al conectar a Discord:', err.message);
    });
}