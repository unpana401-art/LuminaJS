const { Client, Collection, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');

// 1. Configuración del Cliente
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

client.commands = new Collection();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 2. Carga de comandos por subcarpetas (física, mates, utilidad...)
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

// 3. Lógica de la IA con el modelo ACTUALIZADO
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.mentions.has(client.user)) {
        try {
            await message.channel.sendTyping();
            const completion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: "system", 
                        content: "Eres LuminaJS, una IA experta en física y matemáticas." 
                    },
                    { role: "user", content: message.content }
                ],
                // ESTA ES LA LÍNEA CLAVE QUE DEBE DECIR 3.1
                model: "llama-3.1-8b-instant",
            });
            await message.reply(completion.choices[0].message.content);
        } catch (error) {
            console.error("Error en Groq:", error);
        }
    }
});

// 4. Lógica de Comandos Slash
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'Error al ejecutar!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'Error al ejecutar!', ephemeral: true });
        }
    }
});

// Usamos el token de tu captura de Render
client.login(process.env.DISCORD_TOKEN);