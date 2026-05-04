const { Client, GatewayIntentBits, REST, Routes, Collection } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

// Inicialización de la IA Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Configuración del cliente de Discord
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// --- CARGA DINÁMICA DE COMANDOS ---
client.commands = new Collection();
const commandsJSON = [];
const commandsPath = path.join(__dirname, 'commands');

// Verificamos si la carpeta existe y leemos los archivos .js
if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        
        // Registro en la colección y preparación para la API de Discord
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            commandsJSON.push(command.data.toJSON());
        }
    }
}

// Evento de inicio: Registro de comandos en Discord
client.once('ready', async () => {
    console.log(`¡LuminaJS en línea! 🌀 Conectada como ${client.user.tag}`);

    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        console.log(`Sincronizando ${commandsJSON.length} comandos de barra...`);

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commandsJSON },
        );

        console.log('¡Comandos sincronizados con éxito!');
    } catch (error) {
        console.error('Error al registrar comandos:', error);
    }
});

// Evento: Manejo de comandos de barra (/)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        const errorMsg = { content: 'Hubo un error al ejecutar este comando.', ephemeral: true };
        if (interaction.replied || interaction.deferred) await interaction.followUp(errorMsg);
        else await interaction.reply(errorMsg);
    }
});

// Evento: Respuesta con IA para mensajes normales
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    try {
        await message.channel.sendTyping();
        
        const response = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una IA avanzada experta en física, matemáticas y programación. Responde de forma breve y precisa.' 
                },
                { role: 'user', content: message.content }
            ],
            model: 'llama-3.1-8b-instant', // Modelo actualizado según logs
        });

        const aiReply = response.choices[0]?.message?.content || "No pude procesar la respuesta.";
        
        // Limitar a 2000 caracteres para Discord
        if (aiReply.length > 2000) {
            await message.reply(aiReply.substring(0, 1997) + '...');
        } else {
            await message.reply(aiReply);
        }

    } catch (error) {
        console.error("Error en Groq:", error);
        // Evitamos el bucle de error si falla la conexión
        if (error.message.includes('model_decommissioned')) {
             await message.reply("Mi modelo de IA está siendo actualizado. Inténtalo de nuevo en un momento.");
        }
    }
});

client.login(process.env.TOKEN);