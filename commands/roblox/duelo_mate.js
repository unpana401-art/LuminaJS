const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('duelo_mate')
        .setDescription('Lanza un desafío matemático al chat'),
    async execute(interaction) {
        const problemas = [
            { q: "Factoriza: x² + 5x", a: "x(x+5)" },
            { q: "Factoriza: 3a + 3b", a: "3(a+b)" },
            { q: "Si x + 10 = 25, ¿cuánto es x?", a: "15" },
            { q: "Factor común de: 10x - 5y", a: "5(2x-y)" }
        ];
        const reto = problemas[Math.floor(Math.random() * problemas.length)];

        const embed = new EmbedBuilder()
            .setTitle('⚔️ ¡DUELO MATEMÁTICO! ⚔️')
            .setColor('#0099ff')
            .setDescription(`El primero en responder correctamente gana:\n\n**${reto.q}**`)
            .setFooter({ text: 'Responde rápido en el chat. ¡No falles como en Geografía!' });

        await interaction.reply({ embeds: [embed] });
    },
};