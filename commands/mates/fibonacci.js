const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('fibonacci')
        .setDescription('Calcula el número de la espiral áurea en la posición que pidas 🌀')
        .addIntegerOption(option => 
            option.setName('posicion')
            .setDescription('El número de posición (Máximo 100)')
            .setMinValue(1)
            .setMaxValue(100) // 🛡️ Escudo de seguridad contra números infinitos
            .setRequired(true)),

    async execute(interaction) {
        const n = interaction.options.getInteger('posicion');
        
        // Algoritmo matemático: Usamos BigInt (números grandes) porque Fibonacci crece exponencialmente
        let a = 0n; 
        let b = 1n;
        let c = 0n;
        
        if (n === 1) c = 0n;
        else if (n === 2) c = 1n;
        else {
            for (let i = 2; i <= n; i++) {
                c = a + b;
                a = b;
                b = c;
            }
        }
        
        await interaction.reply(`🌀 **Cálculo de la Espiral Áurea**\nHas solicitado la posición **n = ${n}** de la secuencia de Fibonacci.\n\nEl resultado maestro es: **${c.toString()}** 🤯`);
    },
};