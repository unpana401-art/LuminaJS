const { Client, GatewayIntentBits, Collection, Partials, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
const Groq = require('groq-sdk');
require('dotenv').config();

// 1. CONFIGURACIÓN DEL CLIENTE Y PERMISOS
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages, 
    ],
    partials: [Partials.Channel],
});

// 2. CONFIGURACIÓN DE IA (GROQ)
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 3. CARGADOR DE COMANDOS (Soporta tus subcarpetas como 'utilidad')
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
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                }
            }
        }
    }
}

// 4. EVENTO: BOT LISTO
client.once('ready', () => {
    console.log(`✅ LuminaJS Online y operando como ${client.user.tag}`);
});

// 5. EVENTO: LECTURA DE MENSAJES (Exclusivo para hablar con la IA de Groq)
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Si mencionan al bot o es un mensaje privado, responde la IA
    if (message.mentions.has(client.user) || !message.guild) {
        await message.channel.sendTyping();
        const textoLimpio = message.content.replace(`<@!${client.user.id}>`, "").replace(`<@${client.user.id}>`, "").trim();
        const inputIA = textoLimpio || "Hola";

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres LuminaJS, una asistente de inteligencia artificial avanzada. Eres experta en programación, física teórica y matemáticas. Responde de forma clara, lógica y amigable." },
                    { role: "user", content: inputIA }
                ],
                model: "llama3-8b-8192", 
            });
            await message.reply(completion.choices[0]?.message?.content || "No pude procesar la información.");
        } catch (error) {
            console.error("Error en Groq API:", error);
            await message.reply("Mi procesador de IA está saturado en este momento. Intenta de nuevo.");
        }
    }
});

// 6. EVENTO: INTERACCIONES (Redirige el control a tus archivos en la carpeta commands)
client.on('interactionCreate', async (interaction) => {
    try {
        // Ejecuta los Comandos de Barra (/setup, etc.) cargados desde commands/utilidad/
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await command.execute(interaction);
            return;
        }

        // Si usas un colector de componentes o manejas el botón directamente dentro 
        // del archivo de tu comando interno, dejamos este espacio vacío aquí.
        // ¡Esto evita el conflicto de doble respuesta y arregla el "Interacción fallida"!
        
    } catch (error) {
        console.error("❌ Error en interacción:", error);
    }
});

// 7. SERVIDOR WEB (Para mantener vivo el bot en Render)
const port = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200);
    res.end('LuminaJS: Sistemas en linea y estables.');
}).listen(port);

// 8. ENCENDIDO
client.login(process.env.TOKEN);