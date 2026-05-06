const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube (Filtro Global de Seguridad)')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('Lo que quieres buscar')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda').toLowerCase().trim();
        
        // 🚫 FILTRO DE SEGURIDAD MULTILENGUAJE
        const patronesProhibidos = [
            // --- Español ---
            /hentai/i, /porno/i, /sexo/i, /pene/i, /xxx/i, /nude/i, /puta/i, /vagina/i, /ereccion/i, /pack/i,
            /reproductor/i, /esperm/i, /semen/i, /paj/i,
            
            // --- Inglés ---
            /sperm/i, /dick/i, /porn/i, /sex\b/i, /fuck/i, /pussy/i, /blowjob/i, /cock\b/i,
            
            // --- Variaciones y Códigos ---
            /rule\s*34/i, /r34/i, /\brule\b/i, /cp\b/i, /gore/i, /testic/i
        ];

        const esGrosero = patronesProhibidos.some(patron => patron.test(query));

        if (esGrosero) {
            return interaction.reply({ 
                content: '❌ **Lumina Security:** Esa búsqueda no está permitida por políticas de seguridad (Español/Inglés). ¡Mantén el respeto! 🤨', 
                ephemeral: true 
            });
        }

        await interaction.deferReply(); 

        try {
            const r = await ytSearch(query);
            const video = r.videos[0]; 

            if (video) {
                await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
            } else {
                await interaction.editReply('❌ No encontré ningún video.');
            }
        } catch (error) {
            console.error('Error:', error);
            await interaction.editReply('⚠️ Error al buscar el video.');
        }
    },
};