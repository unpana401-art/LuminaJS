const { SlashCommandBuilder, ContextMenuCommandType, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca un video en YouTube rápidamente')
        // ESTO ES LO IMPORTANTE PARA QUE FUNCIONE EN TODOS LADOS:
        .setIntegrationTypes([
            ApplicationIntegrationType.GuildInstall, // Se puede instalar en servidores
            ApplicationIntegrationType.UserInstall  // ¡Se puede instalar en tu usuario!
        ])
        .setContexts([
            InteractionContextType.Guild,           // Funciona en servidores
            InteractionContextType.BotDM,           // Funciona en el DM del bot
            InteractionContextType.PrivateChannel  // Funciona en grupos y DMs privados
        ])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('Lo que quieres buscar')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda');
        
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