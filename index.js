const { Client, GatewayIntentBits, REST, Routes, Collection } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers, 
    ],
});

const memoriaChat = new Map();
const puntosUsuarios = new Map();

// --- CARGA DINÁMICA DE COMANDOS (RECURSIVA PARA SUB-CARPETAS) ---
client.commands = new Collection();
const commandsJSON = [];
const commandsPath = path.join(__dirname, 'commands');

function leerComandos(directorio) {
    if (!fs.existsSync(directorio)) return;
    const files = fs.readdirSync(directorio);

    for (const file of files) {
        const filePath = path.join(directorio, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            leerComandos(filePath);
        } else if (file.endsWith('.js')) {
            try {
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    commandsJSON.push(command.data.toJSON());
                    console.log(`✅ Comando cargado: /${command.data.name}`);
                }
            } catch (error) {
                console.error(`🚨 Error en ${file}:`, error);
            }
        }
    }
}

leerComandos(commandsPath);

client.once('ready', async () => {
    console.log(`¡LuminaJS en línea! 🌀 Conectada como ${client.user.tag}`);
    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commandsJSON });
        console.log('✅ Comandos sincronizados con Discord.');
    } catch (error) {
        console.error('🚨 Error al registrar comandos:', error);
    }
});

// Evento: Auto-rol
client.on('guildMemberAdd', async (member) => {
    const ID_ROL_BIENVENIDA = process.env.ROL_BIENVENIDA_ID || 'ID_AQUI';
    try {
        const role = member.guild.roles.cache.get(ID_ROL_BIENVENIDA);
        if (role) await member.roles.add(role);
    } catch (error) {
        console.error('Error en auto-rol:', error);
    }
});

// Evento: Interacciones
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ content: 'Error al ejecutar comando.', ephemeral: true });
    }
});

// Evento: Mensajes (Niveles e IA)
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Niveles
    const userId = message.author.id;
    const puntos = (puntosUsuarios.get(userId) || 0) + 1;
    puntosUsuarios.set(userId, puntos);

    if (puntos === 50) {
        const ROL_ID = process.env.ROL_PROGRESO_ID || 'ID_AQUI';
        const role = message.guild.roles.cache.get(ROL_ID);
        if (role) await message.member.roles.add(role).catch(console.error);
    }

    // IA con Mención/Respuesta
    const mencionado = message.mentions.has(client.user.id);
    const esRespuestaAlBot = message.reference && 
        (await message.channel.messages.fetch(message.reference.messageId)).author.id === client.user.id;

    if (!mencionado && !esRespuestaAlBot) return;

    try {
        await message.channel.sendTyping();
        if (!memoriaChat.has(message.channel.id)) memoriaChat.set(message.channel.id, []);
        let historial = memoriaChat.get(message.channel.id);
        const prompt = message.content.replace(`<@${client.user.id}>`, '').trim();

        const response = await groq.chat.completions.create({
            messages: [{ role: 'system', content: 'Eres LuminaJS, experta en física y mates.' }, ...historial, { role: 'user', content: prompt }],
            model: 'llama-3.1-8b-instant',
        });

        const reply = response.choices[0]?.message?.content || "Error.";
        historial.push({ role: 'user', content: prompt }, { role: 'assistant', content: reply });
        if (historial.length > 10) historial.splice(0, 2);
        await message.reply(reply.length > 2000 ? reply.substring(0, 1997) + '...' : reply);
    } catch (err) {
        console.error(err);
    }
});

client.login(process.env.TOKEN);