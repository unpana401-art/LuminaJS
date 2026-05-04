const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

// 1. Configuración del Cliente
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// Colección para almacenar los comandos que tienes en /commands
client.commands = new Collection();
const commandsJson = []; // Para el registro en Discord

// 2. Cargador de Comandos (Lee tu carpeta /commands)
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    
    // Verificamos que el comando tenga la estructura correcta
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        commandsJson.push(command.data.toJSON());
    }
}

// 3. Registro de comandos (Deploy)
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log(`Cargando ${commandsJson.length} comandos de barra...`);
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commandsJson },
        );
        console.log('¡Comandos registrados en la matriz cuántica!');
    } catch (error) {
        console.error('Error al registrar comandos:', error);
    }
})();

// 4. Manejo de Interacciones (Slash Commands)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: 'Hubo un error dimensional al ejecutar este comando.', ephemeral: true });
    }
});

// 5. Manejo de Menciones (IA)
client.on('messageCreate', async message => {
    if (message.author.bot) return;

    // Si mencionan al bot, responde la IA
    if (message.mentions.has(client.user)) {
        await message.channel.sendTyping();
        // Aquí conectas tu lógica de IA actual
        return message.reply("Hola, soy LuminaJS. ¿En qué puedo ayudarte hoy, Einstein?");
    }
});

client.login(process.env.TOKEN);