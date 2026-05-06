const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con filtro IA')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('busqueda').setDescription('Video a buscar').setRequired(true)),

    async execute(interaction) {
        await interaction.deferReply(); 

        const query = interaction.options.getString('busqueda');
        
        try {
            const r = await ytSearch(query);
            const video = r.videos[0];
            if (!video) return interaction.editReply('❌ No encontré nada.');

            // 🛡️ La IA analiza el título del video
            const check = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: 'Responde solo SEGURO o PELIGROSO.' },
                    { role: 'user', content: `¿Es este título apto para todos?: "${video.title}"` }
                ],
                model: 'llama-3.3-70b-versatile',
                temperature: 0.1,
            });

            if (check.choices[0].message.content.includes('PELIGROSO')) {
                return interaction.editReply('🚫 Contenido bloqueado por seguridad.');
            }

            await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
        } catch (error) {
            await interaction.editReply('⚠️ Error al buscar en YouTube.');
        }
    },
};