const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http'); // Requerido para el servidor de Render
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

// --- CARGADOR DE COMANDOS ---
client.commands = new Collection();
const foldersPath = path.join(__dirname, 'commands');

// Verifica que la carpeta commands exista antes de leerla
if (fs.existsSync(foldersPath)) {
    const commandFolders = fs.readdirSync(foldersPath);

    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        
        // Verifica si es una carpeta (ej. 'utilidad')
        if (fs.statSync(commandsPath).isDirectory()) {
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
            for (const file of commandFiles) {
                const filePath = path.join(commandsPath, file);
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                } else {
                    console.log(`[ADVERTENCIA] El comando en ${filePath} no tiene "data" o "execute".`);
                }
            }
        }
    }
}

// --- EVENTO: READY ---
client.once('ready', () => {
    console.log(`✅ LuminaJS está en línea como ${client.user.tag}`);
});

// --- EVENTO: INTERACTION CREATE ---
client.on('interactionCreate', async interaction => {
    
    // 1. Manejo de Comandos Slash
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Hubo un error al ejecutar este comando.', ephemeral: true });
        }
    }

    // 2. Manejo del Sistema de Verificación (Botón)
    if (interaction.isButton()) {
        if (interaction.customId === 'verify_button') {
            
            // ⚠️ REEMPLAZA ESTO CON EL ID DEL ROL DE TU SERVIDOR ⚠️
            const roleId = 'TU_ID_DE_ROL_AQUI'; 
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return interaction.reply({ content: '❌ Error: No se encontró el rol de verificación. Contacta a un admin.', ephemeral: true });
            }

            try {
                await interaction.member.roles.add(role);
                await interaction.reply({ content: '✅ ¡Te has verificado correctamente! Ya puedes ver el resto del servidor.', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: '❌ Error: No tengo permisos suficientes para darte el rol. Asegúrate de que el rol de LuminaJS esté arriba del rol de usuarios.', ephemeral: true });
            }
        }
    }
});

// --- SERVIDOR WEB FALSO PARA RENDER ---
// Esto mantiene a Render feliz y evita que apague el bot
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.write('LuminaJS esta activo y funcionando.');
    res.end();
}).listen(port, () => {
    console.log(`🌐 Servidor web anti-caídas iniciado en el puerto ${port}`);
});

// --- INICIO DE SESIÓN ---
client.login(process.env.TOKEN);