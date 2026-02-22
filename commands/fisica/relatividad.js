const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('relatividad')
        .setDescription('Calcula cuánta energía pura tiene un objeto (E=mc²) ⚛️')
        .addNumberOption(option => 
            option.setName('masa')
            .setDescription('El peso del objeto en kilogramos (kg)')
            .setRequired(true)),

    async execute(interaction) {
        const m = interaction.options.getNumber('masa');
        const c = 299792458; // Velocidad de la luz en metros por segundo
        
        // Ecuación: Energía = masa * (velocidad de la luz al cuadrado)
        const e = m * Math.pow(c, 2);

        await interaction.reply(`⚛️ **Laboratorio Cuántico Lumina**\n\nAnalizando un objeto de **${m} kg**...\nAplicando la ecuación de la Relatividad Especial: \`E = mc²\`\n\nSi este objeto se desintegrara, liberaría **${e.toLocaleString('en-US')} Joules** de energía pura. 💥`);
    },
};