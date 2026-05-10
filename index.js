const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
const Groq = require('groq-sdk'); // Importante: añade "groq-sdk" a tu package.json
require('dotenv').config();

// 1. CONFIGURACIÓN DEL BOT Y LA IA
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // Permite leer mensajes para la IA
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel],
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// --- CARGADOR DE COMANDOS ---
client.commands = new Collection();
const foldersPath = path.join(__dirname, 'commands');
if (fs.existsSync(foldersPath)) {
    const commandFolders = fs.readdirSync(foldersPath);
    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        if (fs.statSync(commandsPath).isDirectory()) {
            const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
            for (const file of commandFiles) {
                const filePath = path.join(commandsPath, file);
                const command = require(filePath);
                if ('data' in command && 'execute' in command) client.commands.set(command.data.name, command);
            }
        }
    }
}

// 2. LÓGICA DE LA IA (GROQ / LLAMA 3)
async function chatConIA(contenido) {
    try {
        const completion = await groq.chat.completions.create({
            messages: [
                { role: "system", content: "Eres LuminaJS, una asistente inteligente y amigable creada por un pana desarrollador. Eres experta en programación y física." },
                { role: "user", content: contenido }
            ],
            model: "llama3-8b-8192", // El modelo más rápido y potente de Groq
        });
        return completion.choices[0]?.message?.content || "No supe qué responder, intenta de nuevo.";
    } catch (error) {
        console.error("Error en Groq:", error);
        return "Lo siento, mi cerebro (API) está teniendo hipo ahorita.";
    }
}

// 3. EVENTO: RESPONDER A MENSAJES
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Responde si la mencionan o si es un mensaje privado (DM)
    if (message.mentions.has(client.user) || !message.guild) {
        await message.channel.sendTyping();
        const textoLimpio = message.content.replace(`<@!${client.user.id}>`, "").replace(`<@${client.user.id}>`, "").trim();
        
        const respuestaIA = await chatConIA(textoLimpio || "Hola");
        await message.reply(respuestaIA);
    }
});

// 4. EVENTO: INTERACCIONES (COMANDOS Y BOTONES)
client.on('interactionCreate', async (interaction) => {
    try {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (command) await command.execute(interaction);
            return;
        }

        if (interaction.isButton() && interaction.customId === 'verify') {
            const role = interaction.guild.roles.cache.get('1501028206168506378');
            if (!role) return interaction.reply({ content: 'Rol no encontrado.', ephemeral: true });

            await interaction.member.roles.add(role);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: '✅ Verificado correctamente.', ephemeral: true });
            }
        }
    } catch (error) {
        console.error("Error interacción:", error);
    }
});

// 5. SERVIDOR RENDER Y LOGIN
client.once('ready', () => console.log(`✅ LuminaIA Online como ${client.user.tag}`));

http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS: IA Activada');
}).listen(process.env.PORT || 3000);

client.login(process.env.TOKEN);