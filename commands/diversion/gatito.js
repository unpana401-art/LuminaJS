const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gatito')
        .setDescription('Invoca un gato aleatorio de internet 🐱'),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            const res = await fetch('https://api.thecatapi.com/v1/images/search');
            const data = await res.json();

            const embed = new EmbedBuilder()
                .setColor('#FFA500')
                .setTitle('🐱 ¡Gato Detectado en el Radar!')
                .setImage(data[0].url);

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            interaction.editReply('❌ Los gatos rompieron el cable de internet.');
        }
    },
};