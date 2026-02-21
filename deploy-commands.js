const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config(); // Para leer tu .env si lo corres localmente

const commands = [];
// Buscamos la carpeta 'commands'
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

// Este radar escanea todas las carpetas y archivos .js buscando comandos
for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        // Si el archivo tiene la estructura correcta, lo empaquetamos
        if ('data' in command && 'execute' in command) {
            commands.push(command.data.toJSON());
        } else {
            console.log(`[⚠️ ADVERTENCIA] El comando en ${filePath} está incompleto. Le falta 'data' o 'execute'.`);
        }
    }
}

// Preparamos la conexión segura con Discord usando tu Token
const rest = new REST().setToken(process.env.DISCORD_TOKEN);

// Ejecutamos el envío a la Matrix de Discord
(async () => {
    try {
        console.log(`🚀 Iniciando sincronización de ${commands.length} Slash Commands (/).`);

        // Enviamos los comandos a la API de Discord (CLIENT_ID es la ID de tu bot)
        const data = await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log(`✅ ¡Éxito! ${data.length} comandos sincronizados globalmente.`);
    } catch (error) {
        console.error('❌ Error de sincronización:', error);
    }
})();