const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages, 
    ],
    partials: [Partials.Channel], 
});

// --- CARGADOR DE COMANDOS ---
client.commands = new Collection();
const foldersPath = path.join(__dirname, 'commands');

if (fs.existsSync(foldersPath)) {
    const commandFolders = fs.readdirSync(foldersPath);
    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        if (fs.statSync(commandsPath).isDirectory()) {
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
            for (const file of commandFiles) {
                const filePath = path.join(commandsPath, file);
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                }
            }
        }
    }
}

client.once('ready', () => {
    console.log(`✅ LuminaJS Online | Usuario: ${client.user.tag}`);
});

// --- MANEJADOR DE INTERACCIONES (EL CORAZÓN DEL FIX) ---
client.on('interactionCreate', async interaction => {
    try {
        // 1. COMANDOS SLASH (Servidores y Aplicación)
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await command.execute(interaction);
            return; // Detener aquí para que no pase a la lógica de botones
        }

        // 2. BOTÓN DE VERIFICACIÓN
        if (interaction.isButton() && interaction.customId === 'verify') {
            if (!interaction.guild) {
                return interaction.reply({ content: 'Usa esto en el servidor.', ephemeral: true });
            }

            const roleId = '1501028206168506378';
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return interaction.reply({ content: '❌ Rol no encontrado.', ephemeral: true });
            }

            await interaction.member.roles.add(role);
            // Usamos .catch() por si la interacción ya fue respondida por lag
            await interaction.reply({ content: '✅ Verificado.', ephemeral: true }).catch(() => {});
        }

    } catch (error) {
        console.error("❌ Error detectado:");
        console.error(error);

        // SOLO intenta responder si no se ha respondido ya (esto evita el error de tu captura)
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ 
                content: 'Hubo un error interno. Intenta de nuevo.', 
                ephemeral: true 
            }).catch(() => {});
        }
    }
});

// Servidor para que Render no mate el bot
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS: Status 200 OK');
}).listen(port);

client.login(process.env.TOKEN);