const { Client, GatewayIntentBits, REST, Routes, Collection } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

// Inicialización de la IA Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Configuración del cliente de Discord con los permisos (intents) necesarios
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// Colección para almacenar los comandos y array para registrarlos en la API
client.commands = new Collection();
const commandsJSON = [];

// Ruta a la carpeta de comandos
const commandsPath = path.join(__dirname, 'commands');

// Verificación de seguridad: comprobar si la carpeta existe antes de leerla
if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        
        // Validar que el comando tenga la estructura correcta exigida por Discord.js v14
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
            commandsJSON.push(command.data.toJSON());
        } else {
            console.log(`[ADVERTENCIA] Al comando en ${filePath} le falta la propiedad "data" o "execute".`);
        }
    }
} else {
    console.log(`[ERROR] No se encontró la carpeta 'commands' en la ruta: ${commandsPath}`);
}

// Evento de inicialización: Cuando LuminaJS se conecta
client.once('ready', async () => {
    console.log(`¡LuminaJS operando al 100%! 🌀 Conectada como ${client.user.tag}`);

    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        console.log(`Sincronizando ${commandsJSON.length} comandos de barra con Discord...`);

        // Refrescar todos los comandos en la aplicación global
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commandsJSON },
        );

        console.log('¡Todos los comandos registrados globalmente de forma exitosa!');
    } catch (error) {
        console.error('Error crítico al registrar comandos:', error);
    }
});

// Evento: Manejar la ejecución de comandos (/yt, /fibonachii, etc.)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    
    if (!command) {
        console.error(`No se encontró ningún comando que coincida con ${interaction.commandName}.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(`Error ejecutando el comando ${interaction.commandName}:`, error);
        
        // Responder al usuario si el comando falla para que no se quede cargando
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Hubo un error dimensional al ejecutar este comando.', ephemeral: true });
        } else {
            await interaction.reply({ content: 'Hubo un error dimensional al ejecutar este comando.', ephemeral: true });
        }
    }
});

// Evento: Manejar mensajes de texto normales y responder con IA
client.on('messageCreate', async (message) => {
    // Ignorar a otros bots para evitar bucles infinitos de respuestas
    if (message.author.bot) return;

    try {
        // Mostrar el estado "Lumina está escribiendo..."
        await message.channel.sendTyping();
        
        // Petición a la red neuronal de Groq
        const response = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una inteligencia artificial muy avanzada, analítica y amigable. Responde de forma clara y precisa.' 
                },
                { role: 'user', content: message.content }
            ],
            model: 'llama-3.1-8b-instant',
        });

        const aiReply = response.choices[0]?.message?.content;
        
        if (!aiReply) {
            await message.reply("Mi procesador no arrojó una respuesta clara esta vez.");
            return;
        }

        // Cortar el mensaje si supera el límite de 2000 caracteres de Discord
        if (aiReply.length > 2000) {
            await message.reply(aiReply.substring(0, 1997) + '...');
        } else {
            await message.reply(aiReply);
        }

    } catch (error) {
        console.error("Error en la conexión con Groq:", error);
        // Si no hay respuesta, no dejamos el chat en silencio
        await message.reply("Se detectó una anomalía en mi conexión. Inténtalo de nuevo.");
    }
});

// Autenticar e iniciar el bot
client.login(process.env.TOKEN);