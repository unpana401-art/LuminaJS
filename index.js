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
// SE ELIMINÓ: const yts = require('yt-search');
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
            if (i.user.id !== message.author.id) return i.reply({ content: "❌ ¡No es tu pelea!", ephemeral: true });
            let log = ""; let userMove = i.customId;
            if (userMove === 'atacar') {
                const dmg = Math.floor(Math.random() * 20) + 5; hpBot -= dmg; log += `🗡️ Golpeaste al bot y le quitaste **${dmg}** de vida.\n`;
            } else if (userMove === 'curar') {
                const heal = Math.floor(Math.random() * 15) + 5; hpUser += heal; if (hpUser > 100) hpUser = 100; log += `🧪 Te tomaste una poción y recuperaste **${heal}** HP.\n`;
            } else if (userMove === 'huir') {
                await i.update({ content: "🏃 Escapaste como una gallina.", components: [] }); return collector.stop();
            }
            if (hpBot <= 0) {
                const winEmbed = new EmbedBuilder().setColor("#FFD700").setTitle("🏆 ¡VICTORIA!").setDescription(`Le diste una paliza al bot.\n${log}`);
                await i.update({ embeds: [winEmbed], components: [] }); return collector.stop();
            }
            const botDmg = Math.floor(Math.random() * 25) + 2; hpUser -= botDmg; log += `🤖 El bot te contraataca y te quita **${botDmg}** de vida.`;
            if (hpUser <= 0) {
                const loseEmbed = new EmbedBuilder().setColor("#000000").setTitle("☠️ HAS MUERTO").setDescription(`El bot te aniquiló.\n${log}`);
                await i.update({ embeds: [loseEmbed], components: [] }); return collector.stop();
            }
            embedGame.setDescription(`**Tú:** ${hpUser} HP\n${getBar(hpUser)}\n\n**Bot:** ${hpBot} HP\n${getBar(hpBot)}\n\n📜 **Log:**\n${log}`);
            await i.update({ embeds: [embedGame] });
        });
    }

    if (command === 'snipe') {
        const msg = snipes.get(message.channel.id);
        if (!msg) return message.reply("💨 No he visto mensajes borrados recientemente.");
        const embed = new EmbedBuilder().setColor("#FF4500").setAuthor({ name: msg.author.tag, iconURL: msg.author.displayAvatarURL() }).setDescription(msg.content || "Solo imagen").setFooter({ text: `Borrado hace: ${Math.floor((new Date() - msg.timestamp) / 1000)} segundos` });
        if (msg.image) embed.setImage(msg.image);
        message.reply({ embeds: [embed] });
    }

    if (command === 'modo') {
        const modo = args[0]?.toLowerCase();
        if (modo === 'toxico') { currentPersonality = "Eres una IA extremadamente tóxica, grosera y sarcástica. Insultas sutilmente a los usuarios."; message.reply("🤬 **MODO TÓXICO ACTIVADO:** ¿Qué quieres ahora, molestia?"); } 
        else if (modo === 'amor') { currentPersonality = "Eres una IA enamorada, muy dulce, usas muchos corazones y tratas al usuario como 'mi amor'."; message.reply("💖 **MODO AMOR ACTIVADO:** Hola bebé, ¿en qué te ayudo?"); } 
        else if (modo === 'hacker') { currentPersonality = "Eres una IA hacker experta en ciberseguridad. Usas términos técnicos y eres fría y precisa."; message.reply("💻 **MODO HACKER ACTIVADO:** Sistema listo. Esperando input."); } 
        else if (modo === 'normal') { currentPersonality = CONFIG.SYSTEM_PROMPT; message.reply("🤖 **MODO NORMAL:** Reiniciando protocolos de personalidad."); } 
        else { message.reply("🎭 Modos disponibles: `toxico`, `amor`, `hacker`, `normal`."); }
    }

    // --- NUEVO COMANDO YT (API OFICIAL) ---
    if (command === 'yt') {
        const q = args.join(" ");
        if (!q) return message.reply("❌ Faltó la búsqueda.");
        
        if (!process.env.YOUTUBE_API_KEY) return message.reply("❌ Falla en la matriz: Falta la API Key de YouTube.");

        try { 
            const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${encodeURIComponent(q)}&key=${process.env.YOUTUBE_API_KEY}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
                const videoId = data.items[0].id.videoId;
                const title = data.items[0].snippet.title;
                const cleanTitle = title.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
                
                message.reply(`📺 **${cleanTitle}**\nhttps://www.youtube.com/watch?v=${videoId}`); 
            } else { 
                message.reply("❌ Nada encontrado en la matriz de YouTube."); 
            } 
        } catch (e) { 
            console.error("Error en API YT:", e); 
            message.reply("❌ Escudo de YouTube detectado. Error de conexión."); 
        }
    }

    if (command === 'avatar') {
        const u = message.mentions.users.first() || message.author;
        message.reply({ embeds: [new EmbedBuilder().setTitle(`Avatar de ${u.username}`).setImage(u.displayAvatarURL({ size: 1024, dynamic: true }))] });
    }

    if (command === 'clear') {
        if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) return;
        const n = parseInt(args[0]);
        if (n > 0 && n < 100) message.channel.bulkDelete(n, true);
    }
    
    if (command === 'ayuda') {
        const embed = new EmbedBuilder().setColor(CONFIG.COLOR).setTitle("🔥 COMANDOS TITÁN").addFields(
            { name: '⚔️ JUEGO', value: '`!duelo` - Pelea RPG contra la IA' },
            { name: '👻 CHISME', value: '`!snipe` - Ver último mensaje borrado' },
            { name: '🎭 MODOS', value: '`!modo [toxico/amor/hacker]`' },
            { name: '🤖 IA', value: '`@Mencióname`' },
            { name: '📺 MEDIA', value: '`!yt`, `!avatar`' },
            { name: '🍎 FÍSICA', value: '`/fuerza` - Calcula leyes de Newton' }
        );
        message.reply({ embeds: [embed] });
    }
});

client.login(process.env.DISCORD_TOKEN);