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

// 5. EVENTO: LECTURA DE MENSAJES (IA Y VERIFICACIÓN MANUAL CORREGIDA)
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // Ejecución limpia del Setup
    if (message.content === '-setup') {
        if (!message.member?.permissions.has('Administrator')) return;

        const embed = new EmbedBuilder()
            .setTitle('🛡️ Verificación de Seguridad')
            .setDescription('Pulsa el botón de abajo para obtener acceso al servidor.')
            .setColor('#0099ff');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify')
                .setLabel('Verificarme')
                .setStyle(ButtonStyle.Success)
        );

        try {
            await message.channel.send({ embeds: [embed], components: [row] });
            // Eliminamos el delete problemático para evitar conflictos de promesas en Render
        } catch (err) {
            console.error("Error al enviar el setup:", err);
        }
        return; // Terminamos por completo la ejecución aquí
    }

    // Interacción con la IA de Groq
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

// 6. EVENTO: INTERACCIONES (COMANDOS SLASH Y BOTONES)
client.on('interactionCreate', async (interaction) => {
    try {
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await command.execute(interaction);
            return;
        }

        // B) Botón de Verificación Corregido Definitivamente
        if (interaction.isButton() && interaction.customId === 'verify') {
            if (!interaction.guild) return; 

            const roleId = '1507921520423600239'; 
            const role = interaction.guild.roles.cache.get(roleId);

            if (!role) {
                return await interaction.reply({ content: '❌ Error interno: Rol no encontrado en este servidor.', ephemeral: true });
            }

            // Asignar el rol al miembro
            await interaction.member.roles.add(role);
            
            // Respuesta efímera directa e instantánea
            return await interaction.reply({ content: '✅ ¡Acceso concedido! Bienvenido al servidor.', ephemeral: true });
        }
    } catch (error) {
        console.error("❌ Error en interacción:", error);
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: '❌ Ocurrió un error. Asegúrate de que el rol de mi bot esté MÁS ARRIBA que el rol de los usuarios.', ephemeral: true }).catch(() => {});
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