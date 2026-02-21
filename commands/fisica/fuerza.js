const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('fuerza')
        .setDescription('Calcula la fuerza en Newtons usando la ley de Newton 🍎')
        .addNumberOption(option => 
            option.setName('masa')
            .setDescription('La masa del objeto en kg')
            .setRequired(true))
        .addNumberOption(option => 
            option.setName('aceleracion')
            .setDescription('La aceleración en m/s²')
            .setRequired(true)),

    async execute(interaction) {
        const m = interaction.options.getNumber('masa');
        const a = interaction.options.getNumber('aceleracion');
        const fuerza = m * a;
        await interaction.reply(`🚀 **¡Cálculo de Impacto!**\nMasa: **${m} kg** | Aceleración: **${a} m/s²**\nFuerza resultante: **${fuerza} Newtons (N)**.`);
    },
};