const { Client, GatewayIntentBits, Collection, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

// --- CARGADOR DE COMANDOS (Estructura original mejorada para subcarpetas) ---
client.commands = new Collection();
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        }
    }
}

// --- EVENTO: READY ---
client.once('ready', () => {
    console.log(`LuminaJS activo como ${client.user.tag}`);
});

// --- EVENTO: INTERACTION CREATE ---
client.on('interactionCreate', async interaction => {
    // 1. Lógica para Comandos Slash (Tu sistema original)
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Error al ejecutar el comando.', ephemeral: true });
        }
    }

    // 2. Lógica para el Botón de Verificación (Nueva funcionalidad)
    if (interaction.isButton()) {
        if (interaction.customId === 'verify_button') {
            // COLOCA AQUÍ EL ID DEL ROL DE TU SERVIDOR
            const roleId = '1501028206168506378'; 
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return interaction.reply({ content: 'No se encontró el rol.', ephemeral: true });
            }

            try {
                await interaction.member.roles.add(role);
                await interaction.reply({ content: '✅ Te has verificado correctamente.', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: 'No tengo permisos para darte el rol.', ephemeral: true });
            }
        }
    }
});

client.login(process.env.TOKEN);