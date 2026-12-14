const { Client, GatewayIntentBits, Collection, Partials, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionFlagsBits, REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
const Groq = require('groq-sdk');
require('dotenv').config();
const logger = require('./logger.js');
const LuminaCore = require('./core/Core.js');
const luminaCore = new LuminaCore();

logger.info('[DISCORD DIAG] Versión instalada de discord.js: ' + (require('discord.js').version || 'no expuesta por el paquete'));

// 1. CONFIGURACIÓN DEL CLIENTE Y PERMISOS
const client = new Client({
    // Evita que la consulta inicial del Gateway quede esperando durante varios reintentos largos.
    rest: {
        timeout: 10000,
        retries: 1,
    },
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

// Diagnóstico de conexión con Discord y del ciclo de vida del proceso.
client.on('error', error => {
    console.error('[DISCORD DIAG] Error del cliente:', error);
    logger.error('[DISCORD DIAG] Error del cliente.', error);
});
client.on('warn', warning => {
    logger.warn('[DISCORD DIAG] Advertencia de Discord.js: ' + String(warning).slice(0, 700));
});
client.on('debug', message => {
    if (/gateway|shard|identify|heartbeat|websocket|hello|ready/i.test(message)) {
        logger.info('[DISCORD DEBUG] ' + String(message).slice(0, 700));
    }
});
client.on('shardConnecting', shardId => {
    logger.info('[DISCORD DIAG] Shard ' + shardId + ' conectando a Discord.');
});
client.on('shardReady', shardId => {
    logger.info('[DISCORD DIAG] Shard ' + shardId + ' conectado y listo.');
});
client.on('shardDisconnect', (event, shardId) => {
    logger.warn('[DISCORD DIAG] Shard ' + shardId + ' desconectado. Código=' + event.code + ' motivo=' + (event.reason || 'sin motivo'));
});
client.on('shardReconnecting', shardId => {
    logger.warn('[DISCORD DIAG] Shard ' + shardId + ' intentando reconectar.');
});
client.on('shardError', (error, shardId) => {
    console.error('[DISCORD DIAG] Error en shard ' + shardId + ':', error);
    logger.error('[DISCORD DIAG] Error en shard ' + shardId + '.', error);
});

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

    // Diagnóstico REST autenticado: comprueba que Render puede consultar la API de Discord.
    try {
        const restStartedAt = Date.now();
        const currentUser = await client.rest.get(Routes.user('@me'));
        logger.info('[DISCORD REST DIAG] GET /users/@me correcto en ' + (Date.now() - restStartedAt) + ' ms. Usuario=' + currentUser.username + ' ID=' + currentUser.id);
    } catch (restError) {
        logger.error('[DISCORD REST DIAG] Falló GET /users/@me.', restError);
    }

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
            const diagnosticId = `${interaction.commandName}:${interaction.id}`;
            logger.info(`[DIAG ${diagnosticId}] Recibido; iniciando execute.`);
            try {
                await command.execute(interaction);
                logger.info(`[DIAG ${diagnosticId}] execute finalizó. deferred=${interaction.deferred} replied=${interaction.replied}`);
            } catch (commandError) {
                logger.error(`[DIAG ${diagnosticId}] execute lanzó una excepción.`, commandError);
                throw commandError;
            }
            return;
        }

        if (interaction.isButton() && interaction.customId.startsWith('propuesta:')) {
            const [, action, proposalId] = interaction.customId.split(':');
            if (!['aprobar', 'rechazar', 'cambios'].includes(action) || !/^\d+$/.test(proposalId || '')) {
                return interaction.reply({ content: 'Este botón de propuesta no es válido.', ephemeral: true });
            }

            if (!interaction.inGuild() || !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
                return interaction.reply({ content: 'Solo los administradores pueden revisar propuestas.', ephemeral: true });
            }

            const core = interaction.client.luminaCore;
            if (!core?.isReady() || !core.proposals) {
                return interaction.reply({ content: 'El sistema de propuestas no está disponible.', ephemeral: true });
            }

            if (action === 'cambios') {
                const modal = new ModalBuilder()
                    .setCustomId('propuesta:cambios:' + proposalId)
                    .setTitle('Solicitar cambios');

                const noteInput = new TextInputBuilder()
                    .setCustomId('nota')
                    .setLabel('¿Qué debe modificar el autor?')
                    .setStyle(TextInputStyle.Paragraph)
                    .setMinLength(5)
                    .setMaxLength(1000)
                    .setRequired(true)
                    .setPlaceholder('Explica qué información o ajustes hacen falta.');

                modal.addComponents(new ActionRowBuilder().addComponents(noteInput));
                return interaction.showModal(modal);
            }

            await interaction.deferReply({ ephemeral: true });
            const proposal = await core.proposals.getProposal(Number(proposalId));
            if (!proposal || proposal.guild_id !== interaction.guildId) {
                return interaction.editReply('No se encontró esta propuesta en este servidor.');
            }
            if (proposal.status !== 'pending') {
                return interaction.editReply('Esta propuesta ya fue revisada.');
            }

            const status = action === 'aprobar' ? 'approved' : 'rejected';
            const reviewed = await core.proposals.reviewProposal({
                proposalId: Number(proposalId),
                reviewerId: interaction.user.id,
                status
            });

            const updatedEmbed = EmbedBuilder.from(interaction.message.embeds[0])
                .setColor(status === 'approved' ? 0x2ECC71 : 0xE74C3C)
                .addFields({
                    name: 'Decisión administrativa',
                    value: (status === 'approved' ? 'Aprobada' : 'Rechazada') + ' por <@' + interaction.user.id + '>.'
                });
            await interaction.message.edit({ embeds: [updatedEmbed], components: [] }).catch(error => {
                logger.error('La decisión se guardó, pero no se pudo actualizar el mensaje de propuesta.', error);
            });

            return interaction.editReply('Decisión registrada: propuesta ' + (status === 'approved' ? 'aprobada' : 'rechazada') + '.');
        }

        if (interaction.isModalSubmit() && interaction.customId.startsWith('propuesta:cambios:')) {
            const proposalId = interaction.customId.split(':')[2];
            if (!/^\d+$/.test(proposalId || '') || !interaction.inGuild() ||
                !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
                return interaction.reply({ content: 'No tienes permiso para revisar esta propuesta.', ephemeral: true });
            }

            const core = interaction.client.luminaCore;
            if (!core?.isReady() || !core.proposals) {
                return interaction.reply({ content: 'El sistema de propuestas no está disponible.', ephemeral: true });
            }

            await interaction.deferReply({ ephemeral: true });
            const proposal = await core.proposals.getProposal(Number(proposalId));
            if (!proposal || proposal.guild_id !== interaction.guildId) {
                return interaction.editReply('No se encontró esta propuesta en este servidor.');
            }
            if (proposal.status !== 'pending') {
                return interaction.editReply('Esta propuesta ya fue revisada.');
            }

            const note = interaction.fields.getTextInputValue('nota').trim();
            const reviewed = await core.proposals.reviewProposal({
                proposalId: Number(proposalId),
                reviewerId: interaction.user.id,
                status: 'changes_requested',
                reviewerNote: note
            });

            if (proposal.review_channel_id && proposal.review_message_id) {
                try {
                    const channel = await interaction.client.channels.fetch(proposal.review_channel_id);
                    const message = await channel.messages.fetch(proposal.review_message_id);
                    const updatedEmbed = EmbedBuilder.from(message.embeds[0])
                        .setColor(0xF1C40F)
                        .addFields(
                            { name: 'Decisión administrativa', value: 'Cambios solicitados por <@' + interaction.user.id + '>.' },
                            { name: 'Observaciones', value: note.slice(0, 1000) }
                        );
                    await message.edit({ embeds: [updatedEmbed], components: [] });
                } catch (error) {
                    logger.error('Los cambios se guardaron, pero no se pudo actualizar el mensaje de propuesta.', error);
                }
            }

            return interaction.editReply('Solicitud de cambios registrada. Las observaciones quedaron guardadas en Neon.');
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
        if (interaction.deferred) {
            await interaction.editReply('❌ Ocurrió un error al procesar la interacción. Si la decisión se guardó, la propuesta ya no permitirá otra revisión.').catch(() => {});
        } else if (!interaction.replied) {
            await interaction.reply({ content: '❌ Ocurrió un error al procesar la interacción.', ephemeral: true }).catch(() => {});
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

        const discordToken = process.env.TOKEN;
        if (!discordToken) {
            throw new Error('Falta la variable TOKEN en el entorno.');
        }

        logger.info('[DISCORD DIAG] Omitiendo comprobación REST previa; client.login() gestionará la conexión y autenticación con Discord.');

        logger.info('[DISCORD DIAG] Iniciando client.login(); pid=' + process.pid + ' uptime=' + Math.floor(process.uptime()) + 's.');
        // Solo diagnostica una demora: no cancela el intento de conexión de discord.js.
        const loginTimer = setTimeout(() => {
            logger.warn('[DISCORD DIAG] client.login() sigue pendiente tras 45 segundos. websocketStatus=' + client.ws.status + ' discordReady=' + client.isReady() + '. Se mantiene el intento de conexión.');
        }, 45000);
        loginTimer.unref();

        try {
            await client.login(discordToken);
        } finally {
            clearTimeout(loginTimer);
        }
        logger.info('[DISCORD DIAG] client.login() resolvió correctamente.');
        logger.info('LuminaJS inició correctamente con Lumina Core.');
    } catch (error) {
        logger.error('Arranque cancelado durante la inicialización o conexión.', error);
        console.error('❌ LuminaJS no pudo iniciar:', error);


        if (webServer) {
            await new Promise(resolve => webServer.close(resolve));
        }

        await luminaCore.shutdown().catch(() => {});
        process.exit(1);
    }
}

async function shutdown(signal) {
    logger.warn(`Señal ${signal} recibida. pid=${process.pid} uptime=${Math.floor(process.uptime())}s discordReady=${client.isReady()} websocketStatus=${client.ws.status}. Cerrando LuminaJS...`);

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
