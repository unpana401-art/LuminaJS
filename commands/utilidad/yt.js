const { SlashCommandBuilder } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca un video en YouTube y comparte el enlace')
        .addStringOption(option => 
            option.setName('busqueda')
                .setDescription('El título o tema del video que quieres buscar')
                .setRequired(true)
        ),
        
    async execute(interaction) {
        // Pausa la respuesta para darle tiempo al bot de buscar sin que Discord marque error
        await interaction.deferReply();

        const query = interaction.options.getString('busqueda');

        try {
            // Realiza la búsqueda en YouTube
            const videoResult = await ytSearch(query);
            
            // Toma el primer video de la lista de resultados
            const video = (videoResult.videos.length > 1) ? videoResult.videos[0] : null;

            if (video) {
                // Envía el título y el enlace (Discord genera la vista previa automáticamente)
                await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
            } else {
                await interaction.editReply('No encontré ningún video con esa búsqueda. Intenta con otras palabras.');
            }
            
        } catch (error) {
            console.error('Error al buscar en YouTube:', error);
            await interaction.editReply('Hubo un error interno al intentar buscar el video.');
        }
    },
};