const { Client, GatewayIntentBits, Collection } = require('discord.js');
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
    ],
});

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
    console.log(`✅ LuminaJS listo como ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
    // 1. COMANDOS SLASH
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        try {
            await command.execute(interaction);
        } catch (error) {
            console.error("Error en comando:", error);
            // Solo respondemos si no se ha respondido ya
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: 'Error ejecutando comando.', ephemeral: true });
            }
        }
        return; // Salimos para evitar que intente procesar el botón aquí
    }

    // 2. BOTÓN DE VERIFICACIÓN
    if (interaction.isButton() && interaction.customId === 'verify') {
        const roleId = '1501028206168506378';
        const role = interaction.guild.roles.cache.get(roleId);

        if (!role) {
            return interaction.reply({ content: '❌ Rol no encontrado.', ephemeral: true }).catch(() => {});
        }

        try {
            await interaction.member.roles.add(role);
            return interaction.reply({ content: '✅ Verificado.', ephemeral: true }).catch(() => {});
        } catch (error) {
            console.error("Error al dar rol:", error);
            return interaction.reply({ content: '❌ Error de permisos (Sube mi rol).', ephemeral: true }).catch(() => {});
        }
    }
});

// Servidor para Render
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS OK');
}).listen(port);

client.login(process.env.TOKEN);