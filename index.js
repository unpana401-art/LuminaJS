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

// --- CARGADOR DE COMANDOS (Busca en subcarpetas) ---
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
    console.log(`✅ LuminaJS en línea: ${client.user.tag}`);
});

// --- EVENTO: INTERACCIONES ---
client.on('interactionCreate', async interaction => {
    
    // 1. Lógica de Comandos Slash
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Error al ejecutar comando.', ephemeral: true });
        }
    }

    // 2. Lógica del Botón de Verificación
    if (interaction.isButton()) {
        // Usamos 'verify' porque es el customId que tienes en tu setup-verify.js de GitHub
        if (interaction.customId === 'verify') {
            
            const roleId = '1501028206168506378'; // Tu ID de rol
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return interaction.reply({ content: '❌ No encontré el rol en el servidor.', ephemeral: true });
            }

            try {
                await interaction.member.roles.add(role);
                await interaction.reply({ content: '✅ Verificación exitosa. ¡Bienvenido!', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ 
                    content: '❌ No tengo permisos. Sube mi rol arriba del de los usuarios en Ajustes.', 
                    ephemeral: true 
                });
            }
        }
    }
});

// --- SERVIDOR PARA RENDER (Evita el error de puerto) ---
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS Running');
}).listen(port);

client.login(process.env.TOKEN);