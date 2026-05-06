const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('busqueda').setDescription('Video a buscar').setRequired(true)),

    async execute(interaction) {
        // IMPORTANTE: Primero avisamos a Discord que espere
        await interaction.deferReply(); 

        try {
            const query = interaction.options.getString('busqueda');
            const r = await ytSearch(query);
            const video = r.videos[0];
            if (!video) return interaction.editReply('❌ No encontré nada.');

            await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
        } catch (error) {
            await interaction.editReply('⚠️ Error al buscar.');
        }
    },
};