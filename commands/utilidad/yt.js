const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca un video en YouTube (Con filtro de seguridad)')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('Lo que quieres buscar')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda').toLowerCase();
        
        // 🚫 LISTA NEGRA: Agrega aquí todas las palabras que quieras bloquear
        const palabrasProhibidas = ['pene', 'porno', 'xxx', 'sexo', 'nude', 'hentai'];

        // Revisamos si la búsqueda tiene alguna palabra mala
        const esGrosero = palabrasProhibidas.some(palabra => query.includes(palabra));

        if (esGrosero) {
            return interaction.reply({ 
                content: '❌ **Error de Seguridad:** Tu búsqueda contiene palabras no permitidas. ¡Pórtate bien! 🤨', 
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