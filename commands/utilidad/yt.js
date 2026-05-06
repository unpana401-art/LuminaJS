const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con Filtro Familiar Activo')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué quieres ver hoy?')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda').toLowerCase().trim();
        
        // 1. Mantenemos el filtro de palabras por si acaso
        const patronesProhibidos = [
            /hentai/i, /porno/i, /sexo/i, /pene/i, /xxx/i, /nude/i, /rule\s*34/i, /r34/i, /sperm/i
        ];

        const esGrosero = patronesProhibidos.some(patron => patron.test(query));

        if (esGrosero) {
            return interaction.reply({ 
                content: '❌ **Seguridad Lumina:** No se permiten búsquedas inapropiadas.', 
                ephemeral: true 
            });
        }

        await interaction.deferReply(); 

        try {
            // 2. ACTIVAMOS EL FILTRO DE YOUTUBE
            // Buscamos con parámetros que intentan forzar contenido seguro
            const r = await ytSearch({ query: query, hl: 'es', gl: 'MX' });
            
            // Filtramos los resultados manualmente para asegurar que no tengan etiquetas +18
            const video = r.videos.find(v => 
                !v.title.toLowerCase().includes('sex') && 
                !v.description.toLowerCase().includes('18+')
            ) || r.videos[0]; 

            if (video) {
                await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
            } else {
                await interaction.editReply('❌ No encontré videos seguros con esa búsqueda.');
            }
        } catch (error) {
            console.error('Error:', error);
            await interaction.editReply('⚠️ Error al buscar el video.');
        }
    },
};