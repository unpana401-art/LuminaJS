const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const commands = [];
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);

    if (fs.statSync(commandsPath).isDirectory()) {
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            if ('data' in command && 'execute' in command) {
                const commandData = command.data.toJSON();
                commandData.integration_types = [0, 1];
                commandData.contexts = [0, 1, 2];
                commands.push(commandData);
            }
        }
    }
}

const tokenPresent = Boolean(process.env.TOKEN);
const clientIdPresent = Boolean(process.env.CLIENT_ID);

console.log(`[DEPLOY DIAG] Comandos cargados: ${commands.length}`);
console.log(`[DEPLOY DIAG] TOKEN configurado: ${tokenPresent}`);
console.log(`[DEPLOY DIAG] CLIENT_ID configurado: ${clientIdPresent}`);

if (!tokenPresent || !clientIdPresent) {
    console.error('[DEPLOY DIAG] Faltan variables obligatorias. Se cancela el registro.');
    process.exit(1);
}

const rest = new REST({ timeout: 20000, retries: 0 }).setToken(process.env.TOKEN);

(async () => {
    console.log('[DEPLOY DIAG] Iniciando petición de registro a Discord...');
    const timeout = setTimeout(() => {
        console.error('[DEPLOY DIAG] La petición superó 20 segundos. Se cancela el proceso.');
        process.exit(1);
    }, 25000);

    try {
        const data = await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        clearTimeout(timeout);
        console.log(`[DEPLOY DIAG] Discord respondió correctamente.`);
        console.log(`✅ ¡Éxito! Se registraron ${data.length} comandos correctamente.`);
        process.exit(0);
    } catch (error) {
        clearTimeout(timeout);
        console.error('[DEPLOY DIAG] Falló el registro de comandos.');
        console.error('Nombre:', error?.name || 'desconocido');
        console.error('Código:', error?.code || error?.rawError?.code || 'sin código');
        console.error('Estado HTTP:', error?.status || error?.httpStatus || 'sin estado');
        console.error('Mensaje:', error?.message || String(error));
        console.error('Stack:', error?.stack || 'sin stack');
        process.exit(1);
    }
})();
