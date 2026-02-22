const { 
    Client, 
    GatewayIntentBits, 
    EmbedBuilder, 
    ActivityType,
    PermissionsBitField,
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle,
    ComponentType,
    Collection // 👈 ¡Agregado para el Slash Command!
} = require('discord.js');
const fs = require('node:fs'); // 👈 ¡Agregado para leer la carpeta de comandos!
const path = require('node:path'); // 👈 ¡Agregado para las rutas!
const Groq = require('groq-sdk');
const express = require('express');
const yts = require('yt-search');
require('dotenv').config();

// --- ⚙️ CONFIGURACIÓN DEL SISTEMA ---
const CONFIG = {
    PREFIX: "!",
    COLOR: "#0099ff",
    AI_MODEL: "llama-3.1-8b-instant",
    SYSTEM_PROMPT: "Eres un asistente de IA buena gente, chistosa y un poco romántica."
};

let currentPersonality = CONFIG.SYSTEM_PROMPT;
const snipes = new Map();

// --- 🌐 SERVIDOR WEB (Keep-Alive) ---
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send(`🟢 SISTEMA TITÁN ONLINE.`));
app.listen(PORT, '0.0.0.0', () => console.log(`🌐 Web Server listo en puerto ${PORT}`));

// --- 🤖 CLIENTE DISCORD ---
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// --- 📂 RADAR OMNIDIRECCIONAL DE SLASH COMMANDS (/) ---
client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');

if (fs.existsSync(commandsPath)) {
    // Leemos todas las carpetas dentro de 'commands' (fisica, utilidad, mates, etc.)
    const commandFolders = fs.readdirSync(commandsPath);
    
    for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);
        
        // Verificamos que sea una carpeta y leemos sus archivos .js
        if (fs.statSync(folderPath).isDirectory()) {
            const commandFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));
            
            for (const file of commandFiles) {
                const command = require(path.join(folderPath, file));
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                }
            }
        }
    }
}

// --- 🧠 CEREBRO IA (GROQ) ---
let groq;
if (process.env.GROQ_API_KEY) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
}

const conversacion = {};

// --- 👋 EVENTOS ---
client.once('ready', () => {
    console.log(`🛡️  ${client.user.tag} MODALIDAD TITÁN ACTIVADA.`);
    client.user.setActivity('!duelo | Esperando retador ⚔️', { type: ActivityType.Competing });
});

client.on('guildMemberAdd', member => {
    const channel = member.guild.channels.cache.find(ch => ch.name.includes('general') || ch.name.includes('bienvenida'));
    if (!channel) return;

    const embed = new EmbedBuilder()
        .setColor("#00FF00")
        .setTitle(`🚀 ¡Bienvenido a la nave, ${member.user.username}!`)
        .setDescription(`Eres el miembro número **${member.guild.memberCount}**. ¡Ponte cómodo!`)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true }));
    
    channel.send({ embeds: [embed] });
});

client.on('messageDelete', message => {
    if (message.author.bot) return;
    snipes.set(message.channel.id, {
        content: message.content,
        author: message.author,
        image: message.attachments.first() ? message.attachments.first().proxyURL : null,
        timestamp: new Date()
    });
});

// --- ⚡ INTERCEPTOR DE SLASH COMMANDS (/) ---
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) return;
    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: '❌ Hubo un error al calcular.', ephemeral: true });
    }
});

// --- 🛠️ INTERCEPTOR DE MENSAJES NORMALES (!) ---
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    const prefix = CONFIG.PREFIX;
    
    // IA Chat
    if (message.mentions.has(client.user) && !message.content.startsWith(prefix)) {
        if (!groq) return message.reply("💤 Cerebro desconectado. Falta la API Key de Groq.");
        await message.channel.sendTyping();

        if (!conversacion[message.author.id]) conversacion[message.author.id] = [];
        let historial = conversacion[message.author.id];
        
        historial.push({ role: "user", content: message.content.replace(/<@(!?)\d+>/g, "").trim() });
        if (historial.length > 10) historial.shift();

        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [{ role: "system", content: currentPersonality }, ...historial],
                model: CONFIG.AI_MODEL,
            });
            const respuestaIA = chatCompletion.choices[0]?.message?.content || "Error.";
            historial.push({ role: "assistant", content: respuestaIA });
            return message.reply(respuestaIA);
        } catch (error) { console.error(error); }
    }

    if (!message.content.startsWith(prefix)) return;
    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // Comandos de tu código (duelo, snipe, modo, yt, avatar, clear, ayuda)
    if (command === 'duelo' || command === 'fight') {
        let hpUser = 100; let hpBot = 100;
        const getBar = (hp) => {
            const full = Math.floor(hp / 10);
            return "🟩".repeat(full) + "🟥".repeat(10 - full);
        };
        const embedGame = new EmbedBuilder().setColor("#FF0000").setTitle(`⚔️ DUELO: ${message.author.username} vs BOT`).setDescription(`**Tú:** ${hpUser} HP\n${getBar(hpUser)}\n\n**Bot:** ${hpBot} HP\n${getBar(hpBot)}`).setFooter({ text: "¡Es tu turno! Elige una acción." });
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('atacar').setLabel('🗡️ Atacar').setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId('curar').setLabel('🧪 Curar').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('huir').setLabel('🏃 Huir').setStyle(ButtonStyle.Secondary)
        );
        const gameMsg = await message.reply({ embeds: [embedGame], components: [row] });
        const collector = gameMsg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

        collector.on('collect', async i => {
            if (i.user.id !==