const { SlashCommandBuilder } = require('discord.js');
const yts = require('yt-search'); // Tu radar de YouTube

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt_buscar')
        .setDescription('Busca un video en la base de datos de YouTube 📺')
        .addStringOption(option => 
            option.setName('video')
            .setDescription('Nombre del video que quieres buscar')
            .setRequired(true)),

    async execute(interaction) {
        const query = interaction.options.getString('video');
        await interaction.deferReply(); // Le decimos a Discord que espere

        try {
            const r = await yts(query);
            const video = r.videos[0]; // Tomamos el primer resultado
            
            if (video) {
                return interaction.editReply(`📺 **Transmisión Interceptada:**\n**${video.title}**\n${video.url}`);
            } else {
                return interaction.editReply('❌ No encontré ese video en el satélite.');
            }
        } catch (error) {
            interaction.editReply('❌ Error de conexión con la base de datos de YouTube.');
        }
    },
};