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
const memoriaChat = new Map();

// --- CARGA DINÁMICA DE COMANDOS ---
client.commands = new Collection();
const commandsJSON = [];
const commandsPath = path.join(__dirname, 'commands');

// Verificamos y listamos los comandos encontrados
if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    console.log(`Buscando comandos en: ${commandsPath}`);
    
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            commandsJSON.push(command.data.toJSON());
            console.log(`✅ Comando cargado: ${command.data.name}`);
        } else {
            console.log(`⚠️ El archivo ${file} no tiene el formato correcto.`);
        }
    }
} else {
    console.log("❌ ERROR: No se encontró la carpeta 'commands'.");
}

client.once('ready', async () => {
    console.log(`¡LuminaJS en línea! 🌀 Conectada como ${client.user.tag}`);
    
    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        console.log(`Registrando ${commandsJSON.length} comandos en Discord...`);

        // Esto fuerza a Discord a actualizar la lista de comandos de barra
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commandsJSON },
        );

        console.log('¡Comandos sincronizados con éxito! (Pueden tardar unos minutos en aparecer)');
    } catch (error) {
        console.error('Error al sincronizar comandos:', error);
    }
});

// Manejo de Interacciones (Comandos de Barra)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: 'Error al ejecutar comando.', ephemeral: true });
    }
});

// Lógica de IA con Mención y Memoria
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const mencionado = message.mentions.has(client.user.id);
    const esRespuestaAlBot = message.reference && 
        (await message.channel.messages.fetch(message.reference.messageId)).author.id === client.user.id;

    if (!mencionado && !esRespuestaAlBot) return;

    try {
        await message.channel.sendTyping();

        if (!memoriaChat.has(message.channel.id)) memoriaChat.set(message.channel.id, []);
        let historial = memoriaChat.get(message.channel.id);

        const promptLimpio = message.content.replace(`<@${client.user.id}>`, '').trim();

        const response = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: 'Eres LuminaJS, una IA avanzada. Solo respondes si te mencionan o te responden.' },
                ...historial,
                { role: 'user', content: promptLimpio }
            ],
            model: 'llama-3.1-8b-instant',
        });

        const aiReply = response.choices[0]?.message?.content || "Error de conexión.";

        historial.push({ role: 'user', content: promptLimpio });
        historial.push({ role: 'assistant', content: aiReply });
        if (historial.length > 10) historial.splice(0, 2);

        await message.reply(aiReply.length > 2000 ? aiReply.substring(0, 1997) + '...' : aiReply);
    } catch (error) {
        console.error("Error en la IA:", error);
    }
});

client.login(process.env.TOKEN);