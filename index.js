const { Client, Collection, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');

// 1. Configuración del Cliente
// Usamos DISCORD_TOKEN y las llaves de tu captura de Render
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

client.commands = new Collection();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 2. Lógica corregida para cargar subcarpetas (Física, Mates, etc.)
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
    const commandsPath = path.join(foldersPath, folder);
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    for (const file of commandFiles) {
        // CORRECCIÓN: Usamos la ruta completa para requerir el archivo
        const filePath = path.join(commandsPath, file); 
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            client.commands.set(command.data.name, command);
        }
    }
}

// 3. Lógica de la IA (Groq) - Responderá cuando mencionen a Lumina
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.mentions.has(client.user)) {
        try {
            await message.channel.sendTyping();
            const completion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: "system", 
                        content: "Eres LuminaJS, una IA experta en física y matemáticas. Responde de forma clara y científica." 
                    },
                    { role: "user", content: message.content }
                ],
                // CAMBIO REALIZADO: Se actualizó al modelo activo llama-3.1-8b-instant
                model: "llama-3.1-8b-instant",
            });
            await message.reply(completion.choices[0].message.content);
        } catch (error) {
            console.error("Error en Groq:", error);
            // Mensaje de ayuda si algo sale mal
            await message.reply("Lo siento, tuve un problema al procesar tu duda científica.");
        }
    }
});

// 4. Lógica de Comandos Slash (YouTube y otros)
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error("Error al ejecutar comando:", error);
        const errorMsg = { content: '¡Hubo un error al ejecutar este comando!', ephemeral: true };
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(errorMsg);
        } else {
            await interaction.reply(errorMsg);
        }
    }
});

// Usamos DISCORD_TOKEN que es el nombre que tienes en tu Environment de Render
client.login(process.env.DISCORD_TOKEN);