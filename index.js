const { Client, Collection, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http'); // ESTO ES LO QUE ABRE EL PUERTO

// 1. Servidor Web para Render (SOLUCIÓN AL ERROR DE PUERTOS)
// Este bloque debe ir al principio para que Render detecte el puerto rápido
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.write('LuminaJS está operando en la dimensión correcta.');
    res.end();
}).listen(process.env.PORT || 3000, () => {
    console.log('Puerto detectado. Render debería ponerse en Live ahora.');
});

// 2. Configuración del Cliente Discord
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ] 
});

client.commands = new Collection();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 3. Cargar comandos (Mates, Roblox, etc.)
const foldersPath = path.join(__dirname, 'commands');
if (fs.existsSync(foldersPath)) {
    const commandFolders = fs.readdirSync(foldersPath);
    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        if (fs.lstatSync(commandsPath).isDirectory()) {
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

// 4. Lógica de la IA (Llama 3.1)
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.mentions.has(client.user)) {
        try {
            await message.channel.sendTyping();
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres LuminaJS, una IA experta en física y matemáticas." },
                    { role: "user", content: message.content }
                ],
                model: "llama-3.1-8b-instant",
            });
            await message.reply(completion.choices[0].message.content);
        } catch (error) {
            console.error("Error en Groq:", error);
        }
    }
});

// 5. Lógica de Comandos Slash
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
    }
});

client.login(process.env.DISCORD_TOKEN);