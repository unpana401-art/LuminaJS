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
        GatewayIntentBits.DirectMessages, // Añadido para comandos en MD
    ],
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

// --- EVENTO: READY ---
client.once('ready', () => {
    console.log(`✅ LuminaJS (Multi-Instalable) activo como ${client.user.tag}`);
});

// --- EVENTO: INTERACCIONES ---
client.on('interactionCreate', async interaction => {
    
    // Soporte para Comandos (Servidores + Aplicación de Usuario)
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            // Respuesta amigable si falla
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ content: 'Error ejecutando comando.', ephemeral: true });
            } else {
                await interaction.reply({ content: 'Error ejecutando comando.', ephemeral: true });
            }
        }
    }

    // Sistema de Verificación por Botón
    if (interaction.isButton()) {
        if (interaction.customId === 'verify') {
            // Verificamos que la interacción ocurra en un servidor
            if (!interaction.guild) {
                return interaction.reply({ content: 'La verificación solo funciona dentro del servidor.', ephemeral: true });
            }

            const roleId = '1501028206168506378';
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) return interaction.reply({ content: '❌ Rol no encontrado.', ephemeral: true });

            try {
                await interaction.member.roles.add(role);
                await interaction.reply({ content: '✅ Verificado correctamente.', ephemeral: true });
            } catch (error) {
                await interaction.reply({ content: '❌ Error de permisos. Sube mi rol.', ephemeral: true });
            }
        }
    }
});

// --- EVITAR CIERRE EN RENDER ---
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS Status: OK');
}).listen(port);

client.login(process.env.TOKEN);