const { Client, GatewayIntentBits, REST, Routes, Collection } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// --- SISTEMA DE MEMORIA ---
// Guardamos los últimos 5 mensajes por canal para que tenga contexto
const memoriaChat = new Map();

// --- CARGA DINÁMICA DE COMANDOS ---
client.commands = new Collection();
const commandsJSON = [];
const commandsPath = path.join(__dirname, 'commands');

if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            commandsJSON.push(command.data.toJSON());
        }
    }
}

client.once('ready', async () => {
    console.log(`¡LuminaJS lista! 🌀 Conectada como ${client.user.tag}`);
    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commandsJSON });
        console.log('Comandos registrados.');
    } catch (error) {
        console.error(error);
    }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (command) await command.execute(interaction);
});

// --- LÓGICA DE MENSAJES CON MENCIÓN Y MEMORIA ---
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Solo responde si: mencionan al bot O responden a un mensaje del bot
    const mencionado = message.mentions.has(client.user.id);
    const esRespuestaAlBot = message.reference && (await message.channel.messages.fetch(message.reference.messageId)).author.id === client.user.id;

    if (!mencionado && !esRespuestaAlBot) return;

    try {
        await message.channel.sendTyping();

        // Obtener historial del canal (Memoria)
        if (!memoriaChat.has(message.channel.id)) {
            memoriaChat.set(message.channel.id, []);
        }
        let historial = memoriaChat.get(message.channel.id);

        // Limpiar el mensaje (quitar la mención del texto)
        const promptLimpio = message.content.replace(`<@${client.user.id}>`, '').trim();

        // Construir la consulta a Groq con memoria
        const mensajesParaIA = [
            { role: 'system', content: 'Eres LuminaJS, una IA avanzada experta en física 4D/5D, matemáticas y programación. Eres amigable y analítica.' },
            ...historial,
            { role: 'user', content: promptLimpio }
        ];

        const response = await groq.chat.completions.create({
            messages: mensajesParaIA,
            model: 'llama-3.1-8b-instant', // Modelo actualizado
        });

        const aiReply = response.choices[0]?.message?.content || "Anomalía en el procesamiento.";

        // Actualizar memoria (guardar el par pregunta/respuesta)
        historial.push({ role: 'user', content: promptLimpio });
        historial.push({ role: 'assistant', content: aiReply });

        // Mantener solo los últimos 10 mensajes para no saturar
        if (historial.length > 10) historial.splice(0, 2);

        await message.reply(aiReply.length > 2000 ? aiReply.substring(0, 1997) + '...' : aiReply);

    } catch (error) {
        console.error("Error Groq:", error);
    }
});

client.login(process.env.TOKEN);