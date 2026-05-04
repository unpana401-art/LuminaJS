const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
// Asegúrate de requerir tus variables de entorno o archivo de configuración aquí
// Ejemplo si usas dotenv: require('dotenv').config();
// Ejemplo si usas config.json: const { clientId, guildId, token } = require('./config.json');

const commands = [];
const foldersPath = path.join(__dirname, 'commands');

// 1. Lee todas las carpetas dentro de 'commands'
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    
    // 2. Lee los archivos .js dentro de cada carpeta
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const command = require(filePath);
        
        // 3. Verifica que el comando tenga la estructura correcta de Discord.js
        if ('data' in command && 'execute' in command) {
            commands.push(command.data.toJSON());
        } else {
            console.log(`[AVISO] Al comando en ${filePath} le falta la propiedad "data" o "execute".`);
        }
    }
}

// Configura la instancia de REST (Asegúrate de poner tu token correctamente aquí)
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN || 'TU_TOKEN_AQUI');

// Función asíncrona para registrar los comandos en Discord
(async () => {
    try {
        console.log(`Iniciando el registro de ${commands.length} comandos (incluyendo los de física y mates)...`);

        // Usa applicationGuildCommands(clientId, guildId) si estás probando en un solo servidor
        // Usa applicationCommands(clientId) si quieres que los comandos sean globales
        const data = await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), 
            { body: commands },
        );

        console.log(`¡Éxito! Se cargaron correctamente ${data.length} comandos.`);
    } catch (error) {
        console.error('Hubo un error al registrar los comandos:', error);
    }
})();