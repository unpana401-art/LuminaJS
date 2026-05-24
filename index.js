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
        GatewayIntentBits.MessageContent, // VITAL para leer el -setup y hablar con la IA
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages, // Para que funcione en mensajes privados
    ],
    partials: [Partials.Channel],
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
client.once('ready', () => {
    console.log(`✅ LuminaJS Online y operando como ${client.user.tag}`);
});

// 5. EVENTO: LECTURA DE MENSAJES (IA Y VERIFICACIÓN MANUAL)
client.on('messageCreate', async (message) => {
    // Ignorar a otros bots
    if (message.author.bot) return;

    // A) Comando Manual de Verificación (-setup)
    if (message.content === '-setup' && message.member?.permissions.has('Administrator')) {
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Verificación de Seguridad')
            .setDescription('Haz clic en el botón de abajo para acceder al servidor y ver los canales.')
            .setColor('#0099ff');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify')
                .setLabel('Verificarme')
                .setStyle(ButtonStyle.Success)
        );

        await message.channel.send({ embeds: [embed], components: [row] });
        // Borramos el mensaje de "-setup" para que el canal quede limpio
        await message.delete().catch(() => {}); 
        return;
    }

    // B) IA: Responder si la mencionan o si es un Mensaje Privado (DM)
    if (message.mentions.has(client.user) || !message.guild) {
        await message.channel.sendTyping();

        // Limpiamos la mención del bot para que la IA solo lea el texto
        const textoLimpio = message.content.replace(`<@!${client.user.id}>`, "").replace(`<@${client.user.id}>`, "").trim();
        const inputIA = textoLimpio || "Hola";

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: "system", content: "Eres LuminaJS, una asistente de inteligencia artificial avanzada. Eres experta en programación, física teórica y matemáticas. Responde de forma clara, lógica y amigable." },
                    { role: "user", content: inputIA }
                ],
                model: "llama3-8b-8192", // Modelo de Llama 3
            });
            await message.reply(completion.choices[0]?.message?.content || "No pude procesar la información.");
        } catch (error) {
            console.error("Error en Groq API:", error);
            await message.reply("Mi procesador de IA está saturado en este momento. Intenta de nuevo.");
        }
    }
});

// 6. EVENTO: INTERACCIONES (COMANDOS SLASH Y BOTONES)
client.on('interactionCreate', async (interaction) => {
    try {
        // A) Ejecutar Comandos Slash
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await command.execute(interaction);
            return;
        }

        // B) Botón de Verificación Multi-Servidor
        if (interaction.isButton() && interaction.customId === 'verify') {
            if (!interaction.guild) return; // Evitar que traten de verificarse por mensaje privado

            // 🗺️ DICCIONARIO DE ROLES POR SERVIDOR
            // Configuración: 'ID_DEL_SERVIDOR': 'ID_DEL_ROL_VERIFICADO_DE_ESE_SERVIDOR'
            const rolesPorServidor = {
                'ID_DE_TU_PRIMER_SERVIDOR': '1501028206168506378', // Tu rol verificado original
                'ID_DE_TU_SEGUNDO_SERVIDOR': '1718828',             // Ejemplo Servidor A
                'ID_DE_OTRO_SERVIDOR': '1881837',                    // Ejemplo Servidor B
                // Puedes seguir agregando más servidores siguiendo este mismo formato...
            };

            // Detectamos en qué servidor se pulsó el botón y buscamos su rol correspondiente
            const roleId = rolesPorServidor[interaction.guild.id];

            // Si el servidor actual no está registrado en el diccionario
            if (!roleId) {
                if (!interaction.replied && !interaction.deferred) {
                    return await interaction.reply({ 
                        content: '❌ Este servidor no está configurado en el sistema de verificación de Lumina.', 
                        ephemeral: true 
                    });
                }
                return;
            }

            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                if (!interaction.replied && !interaction.deferred) {
                    return await interaction.reply({ content: '❌ Error interno: El rol configurado no existe en este servidor.', ephemeral: true });
                }
                return;
            }

            // Otorgamos el rol correspondiente
            await interaction.member.roles.add(role);

            // Responder de forma segura para evitar errores de interacción
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ content: '✅ ¡Acceso concedido! Has sido verificado correctamente en este servidor.', ephemeral: true });
            }
        }
    } catch (error) {
        console.error("❌ Error en interacción:", error);
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: 'Ocurrió un error al procesar esta acción.', ephemeral: true }).catch(() => {});
        }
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