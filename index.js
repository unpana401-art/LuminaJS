const { Client, GatewayIntentBits, REST, Routes, Collection } = require('discord.js');
const { Groq } = require('groq-sdk');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

// Inicialización de la IA Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Configuración del cliente (IMPORTANTE: Se añadió GuildMembers para el Auto-rol)
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers, 
    ],
});

// --- SISTEMAS DE MEMORIA Y PUNTOS ---
const memoriaChat = new Map();
const puntosUsuarios = new Map();

// --- CARGA DINÁMICA DE COMANDOS (VERSION PARA SUB-CARPETAS) ---
client.commands = new Collection();
const commandsJSON = [];
const commandsPath = path.join(__dirname, 'commands');

function leerComandos(directorio) {
    const files = fs.readdirSync(directorio);

    for (const file of files) {
        const filePath = path.join(directorio, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            // Si es una carpeta, entrar en ella
            leerComandos(filePath);
        } else if (file.endsWith('.js')) {
            // Si es un archivo .js, cargarlo
            try {
                const command = require(filePath);
                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    commandsJSON.push(command.data.toJSON());
                    console.log(`✅ Comando cargado: /${command.data.name} (en ${file})`);
                }
            } catch (error) {
                console.error(`🚨 Error al cargar ${file}:`, error);
            }
        }
    }
}

if (fs.existsSync(commandsPath)) {
    leerComandos(commandsPath);
} else {
    console.log("❌ No se encontró la carpeta 'commands'.");
}

// --- EVENTO: BOT LISTO Y SINCRONIZACIÓN ---
client.once('ready', async () => {
    console.log(`¡LuminaJS en línea! 🌀 Conectada como ${client.user.tag}`);
    
    try {
        if (commandsJSON.length > 0) {
            const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
            console.log(`Enviando ${commandsJSON.length} comandos a Discord...`);

            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commandsJSON },
            );
            console.log('✅ ¡Comandos sincronizados con la barra (/) de Discord!');
        } else {
            console.log('⚠️ No hay comandos para sincronizar con Discord.');
        }
    } catch (error) {
        console.error('🚨 ERROR al sincronizar comandos de barra con Discord:', error);
    }
});

// --- EVENTO: AUTO-ROL AL ENTRAR ---
client.on('guildMemberAdd', async (member) => {
    // Usa variables de entorno o pon el ID directamente aquí (Ej: '123456789012345678')
    const ID_ROL_BIENVENIDA = process.env.ROL_BIENVENIDA_ID || 'AQUI_TU_ID_DE_ROL_NUEVO'; 
    
    try {
        const role = member.guild.roles.cache.get(ID_ROL_BIENVENIDA);
        if (role) {
            await member.roles.add(role);
            console.log(`✅ Rol [${role.name}] otorgado al nuevo usuario: ${member.user.tag}`);
        } else {
            console.log(`⚠️ ALERTA: Nuevo usuario entró, pero no se encontró el rol con ID: ${ID_ROL_BIENVENIDA}`);
        }
    } catch (error) {
        console.error(`🚨 ERROR al intentar dar rol de bienvenida a ${member.user.tag}:`, error);
    }
});

// --- EVENTO: EJECUTAR COMANDOS DE BARRA ---
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const command = client.commands.get(interaction.commandName);
    
    if (!command) {
        console.log(`⚠️ Se intentó usar /${interaction.commandName} pero no está en la memoria del bot.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(`🚨 ERROR al ejecutar el comando /${interaction.commandName}:`, error);
        const errMsg = { content: 'Hubo un error interno al ejecutar este comando.', ephemeral: true };
        if (interaction.replied || interaction.deferred) await interaction.followUp(errMsg);
        else await interaction.reply(errMsg);
    }
});

// --- EVENTO: MENSAJES (SISTEMA DE NIVELES E IA) ---
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // 1. SISTEMA DE PROGRESO / NIVELES
    const userId = message.author.id;
    const puntosActuales = (puntosUsuarios.get(userId) || 0) + 1;
    puntosUsuarios.set(userId, puntosActuales);

    // Si llega a 50 mensajes, le damos el rol de avance
    if (puntosActuales === 50) {
        const ROL_AVANCE_ID = process.env.ROL_PROGRESO_ID || 'AQUI_TU_ID_DE_ROL_AVANZADO';
        const role = message.guild.roles.cache.get(ROL_AVANCE_ID);
        
        if (role && !message.member.roles.cache.has(ROL_AVANCE_ID)) {
            try {
                await message.member.roles.add(role);
                await message.channel.send(`¡Increíble <@${userId}>! Has alcanzado un nuevo nivel de conocimiento y obtienes el rol **${role.name}**. 🚀`);
                console.log(`✅ Rol de progreso [${role.name}] otorgado a ${message.author.tag}`);
            } catch (error) {
                console.error(`🚨 ERROR al dar rol de progreso a ${message.author.tag}:`, error);
            }
        }
    }

    // 2. SISTEMA DE IA CON MENCIÓN Y RESPUESTA
    const mencionado = message.mentions.has(client.user.id);
    const esRespuestaAlBot = message.reference && 
        (await message.channel.messages.fetch(message.reference.messageId)).author.id === client.user.id;

    if (!mencionado && !esRespuestaAlBot) return;

    try {
        await message.channel.sendTyping();

        // Gestionar Memoria
        if (!memoriaChat.has(message.channel.id)) memoriaChat.set(message.channel.id, []);
        let historial = memoriaChat.get(message.channel.id);

        const promptLimpio = message.content.replace(`<@${client.user.id}>`, '').trim();

        // Consulta a Groq
        const response = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: 'Eres LuminaJS, una IA avanzada experta en física, matemáticas y programación. Solo respondes cuando te hablan directamente.' },
                ...historial,
                { role: 'user', content: promptLimpio }
            ],
            model: 'llama-3.1-8b-instant',
        });

        const aiReply = response.choices[0]?.message?.content || "Detecté una anomalía en mi procesamiento de lenguaje.";

        // Guardar en memoria y recortar si es muy larga
        historial.push({ role: 'user', content: promptLimpio });
        historial.push({ role: 'assistant', content: aiReply });
        if (historial.length > 10) historial.splice(0, 2);

        // Enviar respuesta
        await message.reply(aiReply.length > 2000 ? aiReply.substring(0, 1997) + '...' : aiReply);
    } catch (error) {
        console.error("🚨 ERROR CRÍTICO EN LA CONEXIÓN CON GROQ:", error);
        await message.reply("En este momento mis circuitos lógicos externos no responden. Intenta de nuevo más tarde.");
    }
});

client.login(process.env.TOKEN);