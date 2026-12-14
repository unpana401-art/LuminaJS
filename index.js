const { Client, GatewayIntentBits, Collection, Partials, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
const Groq = require('groq-sdk');
require('dotenv').config();
const logger = require('./logger.js');
const LuminaCore = require('./core/Core.js');
const luminaCore = new LuminaCore();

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

client.luminaCore = luminaCore;

// 2. CONFIGURACIÓN DE IA (GROQ)
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 3. CARGADOR DE COMANDOS (Soporta subcarpetas)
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
client.once('ready', async () => {
    console.log(`✅ LuminaJS Online y operando como ${client.user.tag}`);
    logger.info('Bot conectado correctamente.');

    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        const comandos = client.commands.map(command => command.data.toJSON());
        const ruta = process.env.GUILD_ID
            ? Routes.applicationGuildCommands(client.user.id, process.env.GUILD_ID)
            : Routes.applicationCommands(client.user.id);

        await rest.put(ruta, { body: comandos });
        console.log(`✅ Se registraron ${comandos.length} comandos slash en Discord.`);
        logger.info(`Se registraron ${comandos.length} comandos slash.`);
    } catch (error) {
        console.error('❌ Error al registrar los comandos slash:', error);
        logger.error('Error al registrar comandos slash.', error);
    }
});

// 5. EVENTO: LECTURA DE MENSAJES (IA DE GROQ + COMANDO INTERNO DE PREFIJO)
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // ==========================================
    // 👁️ DETECTOR CREEPYPASTA INTERNO: !termica
    // ==========================================
    if (message.content.toLowerCase() === '!termica') {
        try {
            if (message.deletable) await message.delete();
        } catch (error) {
            console.error("Error al borrar el mensaje !termica:", error);
        }

        setTimeout(async () => {
            await message.channel.send(
                "```\n[RECEIVING TRANSDIMENSIONAL TRANSMISSION...]\n" +
                "TIMESTAMP: 22-08-2036 // 14:07:31\n\n" +
                "The heat death is absolute. The quantum fields no longer fluctuate. " +
                "The cosmic expansion has torn the fabric. Absolute zero achieved.\n" +
                "There is no light left to witness the freeze.\n```"
            );
        }, 1000);

        setTimeout(async () => {
            await message.channel.send(
                "```\n[СИСТЕМА ИСКАЖЕНА]\n\n" +
                "22 августа 2036 года. Последний atom распался.\n" +
                "Вселенная остыла навсегда. Выхода нет.\n" +
                "В черной пустоте слышен только статический шум.\n```"
            );
        }, 3500);

        setTimeout(async () => {
            await message.channel.send(
                "T̷H̷E̸ ̴E̷N̷D̷ ̴O̵F̶ ̴T̶I̷M̷E̸\n" +
                "v̶o̶i̶d̴_̷c̷o̵n̶s̶u̶m̶p̶t̸i̷o̷n̸.̵e̷x̵e̶\n" +
                "h̷e̵a̷t̸ ̶d̸e̷a̶t̵h̵ ̷q̷u̶a̴n̶t̴u̷m̶ ̶c̷o̸l̸l̸a̷p̶s̶e̷\n" +
                "```\n00000000  00 00 00 00 00 00 00 00  |........|\n" +
                "00000008  00 00 00 00 00 00 00 00  |........|\n```"
            );
        }, 6000);

        return;
    }

    // ==========================================
    // 🤖 LÓGICA ORIGINAL DE IA GROQ
    // ==========================================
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
                model: "openai/gpt-oss-20b",
            });
            await message.reply(completion.choices[0]?.message?.content || "No pude procesar la información.");
        } catch (error) {
            console.error("Error en Groq API:", error);
            logger.error('Error de Groq en respuesta por mensaje.', error);
            await message.reply("Mi procesador de IA está saturado en este momento. Intenta de nuevo.");
        }
    }
});

// 6. EVENTO: INTERACCIONES (COMANDOS SLASH Y BOTÓN DINÁMICO)
client.on('interactionCreate', async (interaction) => {
    try {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            logger.info(`Comando /${interaction.commandName} ejecutado.`);
            await command.execute(interaction);
            return;
        }

        if (interaction.isButton() && interaction.customId.startsWith('verificar_usuario-')) {
            const roleId = interaction.customId.split('-')[1];
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return await interaction.reply({ content: '❌ Error: El rol configurado ya no existe en el servidor.', ephemeral: true });
            }

            await interaction.member.roles.add(role);
            return await interaction.reply({ content: `✅ ¡Verificación exitosa! Se te ha asignado el rol **${role.name}**.`, ephemeral: true });
        }
    } catch (error) {
        console.error("❌ Error en interacción:", error);
        logger.error('Error procesando una interacción.', error);
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: '❌ Ocurrió un error. Verifica que el rol de LuminaJS esté por encima del rol a asignar en la configuración del servidor.', ephemeral: true }).catch(() => {});
        }
    }
});

// 7. ARRANQUE OBLIGATORIO DE LUMINA CORE Y SERVIDOR WEB
let webServer;

async function startLuminaJS() {
    try {
        await luminaCore.initialize();

        const port = process.env.PORT || 3000;
        webServer = http.createServer((req, res) => {
            if (req.url === '/health') {
                res.writeHead(luminaCore.isReady() ? 200 : 503, { 'Content-Type': 'text/plain' });
                return res.end(luminaCore.isReady() ? 'LuminaJS: healthy' : 'LuminaJS: database unavailable');
            }

            res.writeHead(200, { 'Content-Type': 'text/plain' });
            res.end('LuminaJS: Core conectado y sistemas en linea.');
        });

        await new Promise((resolve, reject) => {
            webServer.once('error', reject);
            webServer.listen(port, resolve);
        });

        await client.login(process.env.TOKEN);
        logger.info('LuminaJS inició correctamente con Lumina Core.');
    } catch (error) {
        logger.error('Arranque cancelado: Lumina Core es obligatorio.', error);
        console.error('❌ LuminaJS no pudo iniciar:', error.message);

        if (webServer) {
            await new Promise(resolve => webServer.close(resolve));
        }

        await luminaCore.shutdown().catch(() => {});
        process.exit(1);
    }
}

async function shutdown(signal) {
    logger.info(`Señal ${signal} recibida. Cerrando LuminaJS...`);

    client.destroy();

    if (webServer) {
        await new Promise(resolve => webServer.close(resolve));
    }

    await luminaCore.shutdown().catch(error => {
        logger.error('Error al cerrar Lumina Core.', error);
    });

    process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

startLuminaJS();
