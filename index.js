require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

// 1. Configuración del Bot y Permisos
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.commands = new Collection();
const puntosUsuarios = new Map(); // Memoria para el sistema de niveles

// 2. Cargador de Comandos (Lee tus carpetas en /src/commands/)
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
        } else {
            console.log(`[ADVERTENCIA] Al comando en ${filePath} le falta "data" o "execute".`);
        }
    }
}

// 3. Evento: Bot Listo
client.once('ready', () => {
    console.log(`¡LuminaJS en línea! 🌀 Conectada como ${client.user.tag}`);
});

// 4. Evento: Manejador de Mensajes (Sistema de Puntos Seguro)
client.on('messageCreate', async message => {
    if (message.author.bot) return; // Ignora a otros bots
    
    // NOTA: No hay NINGÚN message.delete() aquí. Tus mensajes están a salvo.

    // Sistema de puntos:
    let puntos = puntosUsuarios.get(message.author.id) || 0;
    puntos++;
    puntosUsuarios.set(message.author.id, puntos);

    // Cuando llega a 50 mensajes (puedes cambiar el 50 por un 3 para probar)
    if (puntos === 50) {
        // RECUERDA: Cambia este ID por el ID de tu rol de "Explorador" o el que quieras dar
        const ID_ROL_PREMIO = 'PON_EL_ID_DEL_ROL_AQUI'; 
        try {
            const rol = message.guild.roles.cache.get(ID_ROL_PREMIO);
            if (rol) {
                await message.member.roles.add(rol);
                await message.channel.send(`¡Felicidades <@${message.author.id}>! Llegaste a 50 mensajes y subiste de nivel. 🚀`);
            }
            puntosUsuarios.set(message.author.id, 0); // Reinicia los puntos
        } catch (error) {
            console.error('Error al otorgar rol:', error);
        }
    }
});

// 5. Evento: Manejador de Comandos Slash (Interacciones)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Hubo un error al ejecutar el comando.', ephemeral: true });
        } else {
            await interaction.reply({ content: 'Hubo un error al ejecutar el comando.', ephemeral: true });
        }
    }
});

// 6. Escudos Anticaídas (Evitan que el bot se apague por errores como el 10008)
process.on('unhandledRejection', error => {
    console.error('🛡️ Rechazo no manejado interceptado:', error);
});

process.on('uncaughtException', error => {
    console.error('🛡️ Excepción no capturada interceptada:', error);
});

// 7. Conexión del bot
client.login(process.env.DISCORD_TOKEN);