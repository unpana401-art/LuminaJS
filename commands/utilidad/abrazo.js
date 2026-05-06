const { SlashCommandBuilder, EmbedBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('abrazo')
        .setDescription('Dale un abrazo virtual a alguien')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addUserOption(option => 
            option.setName('usuario')
                .setDescription('¿A quién quieres abrazar?')
                .setRequired(true)),
    async execute(interaction) {
        const objetivo = interaction.options.getUser('usuario');
        const autor = interaction.user;

        // Lista de GIFs de abrazos (puedes cambiar estos links por los que más te gusten)
        const gifs = [
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/u9BxkneOhiCx2/giphy.gif',
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/lrr9MREL6768w/giphy.gif',
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/od5H3fIF8Wn3a/giphy.gif'
        ];

        const gifAleatorio = gifs[Math.floor(Math.random() * gifs.length)];

        const embed = new EmbedBuilder()
            .setColor('#ff85a2')
            .setDescription(`✨ **${autor.username}** le dio un gran abrazo a **${objetivo.username}** ✨`)
            .setImage(gifAleatorio);

        await interaction.reply({ embeds: [embed] });
    },
};