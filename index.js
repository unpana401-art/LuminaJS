const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const http = require('http');
const Groq = require('groq-sdk');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, 
        GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Channel],
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.once('ready', () => {
    console.log(`✅ LuminaJS Lista | Usa -setup para el botón de verificación`);
});

// --- LÓGICA DE IA Y MENSAJES ---
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // A) MODO MANUAL: Si escribes -setup, manda el botón
    if (message.content === '-setup' && message.member.permissions.has('Administrator')) {
        const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
        
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Verificación de Seguridad')
            .setDescription('Haz clic en el botón de abajo para acceder al servidor.')
            .setColor('#2b2d31');

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('verify')
                .setLabel('Verificarme')
                .setStyle(ButtonStyle.Success)
        );

        await message.channel.send({ embeds: [embed], components: [row] });
        return;
    }

    // B) MODO IA: Si mencionas al bot
    if (message.mentions.has(client.user)) {
        await message.channel.sendTyping();
        const texto = message.content.replace(/<@(!?)\d+>/g, "").trim();
        const completion = await groq.chat.completions.create({
            messages: [{ role: "user", content: texto || "Hola" }],
            model: "llama3-8b-8192",
        });
        await message.reply(completion.choices[0].message.content);
    }
});

// --- LÓGICA DEL BOTÓN (SIN FALLOS) ---
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;

    if (interaction.customId === 'verify') {
        const roleId = '1501028206168506378';
        const role = interaction.guild.roles.cache.get(roleId);

        if (!role) return interaction.reply({ content: '❌ Error: Rol no encontrado.', ephemeral: true });

        try {
            await interaction.member.roles.add(role);
            // El .catch evita que el bot muera si Discord tarda en responder
            await interaction.reply({ content: '✅ ¡Acceso concedido!', ephemeral: true }).catch(() => {});
        } catch (e) {
            await interaction.reply({ content: '❌ No tengo permisos. Sube mi rol arriba de los demás.', ephemeral: true }).catch(() => {});
        }
    }
});

// Servidor Render
http.createServer((req, res) => { res.writeHead(200); res.end('OK'); }).listen(process.env.PORT || 3000);
client.login(process.env.TOKEN);