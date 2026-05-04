const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('roblox_status')
        .setDescription('Revisa si los servidores de Roblox están caídos'),
    async execute(interaction) {
        // En un bot real podrías usar una API, aquí damos el enlace directo
        const embed = new EmbedBuilder()
            .setTitle('Estado de Roblox')
            .setColor('#FF0000')
            .setDescription('Si tienes errores de carga o no entras a los juegos, revisa el estado oficial aquí:')
            .addFields({ name: 'Link Oficial', value: 'https://status.roblox.com/' });

        await interaction.reply({ embeds: [embed] });
    },
};