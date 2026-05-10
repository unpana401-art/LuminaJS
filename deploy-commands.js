const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const commands = [];
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    
    // Si es una carpeta (como utilidad), leemos lo que hay dentro
    if (fs.statSync(commandsPath).isDirectory()) {
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            if ('data' in command && 'execute' in command) {
                // Mantenemos tu configuración original de integración
                const commandData = command.data.toJSON();
                commandData.integration_types = [0, 1]; // 0: Guild, 1: User
                commandData.contexts = [0, 1, 2];       // 0: Guild, 1: Bot DM, 2: Private DM
                
                commands.push(commandData);
            }
        }
    }
}

const rest = new REST().setToken(process.env.TOKEN);

(async () => {
    try {
        console.log(`🚀 Actualizando ${commands.length} comandos (Global + User Install)...`);

        const data = await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log(`✅ ¡Éxito! Se registraron ${data.length} comandos correctamente.`);
    } catch (error) {
        console.error(error);
    }
})();