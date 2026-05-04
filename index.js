const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
client.commands = new Collection();
const commandsJson = [];

// CARGADOR AUTOMÁTICO DE CARPETAS
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    // Verifica si es una carpeta antes de leerla
    if (fs.lstatSync(commandsPath).isDirectory()) {
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            if ('data' in command && 'execute' in command) {
                client.commands.set(command.data.name, command);
                commandsJson.push(command.data.toJSON());
            }
        }
    }
}

// REGISTRO Y EJECUCIÓN (Igual que antes)
client.on('ready', async () => {
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
    try {
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commandsJson });
        console.log('¡LuminaJS lista en todas las dimensiones! 🌀');
    } catch (e) { console.error(e); }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (command) await command.execute(interaction);
});

// IA POR MENCIÓN (Tu toque personal)
client.on('messageCreate', async message => {
    if (!message.author.bot && message.mentions.has(client.user)) {
        await message.channel.sendTyping();
        return message.reply("Dime, ¿en qué puedo ayudarte hoy?");
    }
});

client.login(process.env.TOKEN);