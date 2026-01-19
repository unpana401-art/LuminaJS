const { Client, GatewayIntentBits, Partials } = require('discord.js');
const express = require('express');

// --- 1. SERVIDOR PARA RENDER ---
const app = express();
app.get('/', (req, res) => res.send('👀 Vigilante JS: Memoria Activa'));
app.listen(10000);

// --- 2. CONFIGURACIÓN DEL BOT ---
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel, Partials.Message] 
});

// ID del canal exclusivo
const ID_CANAL_JS = "1459689799396102339";

// OBJETO DE MEMORIA: Aquí se guardan los chats temporalmente
const memoria = {};

client.once('ready', () => {
    console.log(`✅ VIGILANTE JS CON MEMORIA ONLINE`);
});

client.on('messageCreate', async (msg) => {
    // Ignorar si es un bot o si no es el canal correcto
    if (msg.author.bot || msg.channel.id !== ID_CANAL_JS) return;

    const userId = msg.author.id;

    // Si el usuario no tiene historial, lo creamos
    if (!memoria[userId]) {
        memoria[userId] = [];
    }

    // Guardar el mensaje del usuario en la memoria
    memoria[userId].push({ autor: msg.author.username, contenido: msg.content });

    // Limitar la memoria a los últimos 10 mensajes para que no se sobrecargue
    if (memoria[userId].length > 10) {
        memoria[userId].shift(); // Borra el más antiguo
    }

    try {
        await msg.channel.sendTyping();

        // Creamos una respuesta que demuestre que tiene memoria
        // (Nota: Si luego conectamos Groq a JS, aquí le pasaríamos todo el historial)
        const historialStr = memoria[userId].map(m => m.contenido).join(", ");
        
        // Respuesta fluida de prueba:
        if (memoria[userId].length > 1) {
            await msg.reply(`👀 Te sigo el hilo. Primero dijiste algo sobre "${memoria[userId][0].contenido}" y ahora me dices esto. Te escucho.`);
        } else {
            await msg.reply(`👀 Entendido. He iniciado un nuevo registro de nuestra charla.`);
        }

    } catch (error) {
        console.error('Error en memoria JS:', error);
    }
});

client.login(process.env.DISCORD_TOKEN);