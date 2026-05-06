const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube (Filtro de seguridad avanzado)')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('Lo que quieres buscar')
                .setRequired(true)),
    async execute(interaction) {
        // Pasamos todo a minúsculas y quitamos espacios extra para que el filtro sea más duro
        const query = interaction.options.getString('busqueda').toLowerCase().trim();
        
        // 🛡️ LISTA NEGRA DE PATRONES (RegEx)
        // Bloquea variaciones como "hentaiii", "rule 34", "por-no", etc.
        const patronesProhibidos = [
            /hentai/i, 
            /porno/i, 
            /sexo/i, 
            /pene/i, 
            /xxx/i,
            /nude/i,
            /rule\s*34/i,      // Bloquea "rule34", "rule 34"
            /\brule\b/i,        // Bloquea la palabra "rule" sola
            /r34/i,            // Abreviación común
            /puta/i,
            /vagina/i,
            /ereccion/i,
            /pack/i,           // Muy usado para pedir fotos
            /cp\b/i,           // Término prohibido muy grave en Discord
            /gore/i            // Para evitar videos violentos
        ];

        // Verificamos si la búsqueda coincide con algún patrón
        const esGrosero = patronesProhibidos.some(patron => patron.test(query));

        if (esGrosero) {
            return interaction.reply({ 
                content: '❌ **Lumina Security:** Tu búsqueda contiene términos bloqueados por seguridad. ¡Pórtate bien! 🤨', 
                ephemeral: true 
            });
        }

        // Si pasa el filtro, le damos tiempo a YouTube para buscar
        await interaction.deferReply(); 

        try {
            const r = await ytSearch(query);
            const video = r.videos[0]; 

            if (video) {
                await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);
            } else {
                await interaction.editReply('❌ No encontré ningún video con esa búsqueda.');
            }
        } catch (error) {
            console.error('Error buscando en YouTube:', error);
            await interaction.editReply('⚠️ Hubo un error al buscar el video. Inténtalo más tarde.');
        }
    },
};