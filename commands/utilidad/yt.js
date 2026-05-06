const { SlashCommandBuilder } = require('discord.js');
const ytSearch = require('yt-search'); // Asegúrate de que el package.json está arreglado

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca un video en YouTube rápidamente')
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('Lo que quieres buscar')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda');
        
        // Esto le da más tiempo al bot y evita el error 404/10008
        await interaction.deferReply(); 

        try {
            // Buscamos el video
            const r = await ytSearch(query);
            const video = r.videos[0]; // Tomamos el primer resultado

            if (video) {
                // Actualizamos la respuesta con el video
                await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
            } else {
                await interaction.editReply('❌ No encontré ningún video con esa búsqueda.');
            }
        } catch (error) {
            console.error('Error buscando en YouTube:', error);
            await interaction.editReply('⚠️ Hubo un error al buscar el video. ¿Está instalada la librería yt-search?');
        }
    },
};