const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    // 1. CONSTRUCCIÓN DEL COMANDO
    data: new SlashCommandBuilder()
        .setName('secuencia')
        .setDescription('Calcula la Secuencia Máxima al Común 🧠✨')
        .addNumberOption(option => 
            option.setName('nivel')
            .setDescription('El número (n) que quieres calcular')
            .setRequired(true)),

    // 2. EJECUCIÓN DE LA FÓRMULA DEL COMANDANTE
    async execute(interaction) {
        // Extraemos el número 'n' que el usuario escriba
        const n = interaction.options.getNumber('nivel');
        
        // Aplicamos tu ecuación matemática exacta: f(n) = n² - (n-1)
        const resultado = (n * n) - (n - 1);

        // Lumina2 responde con los honores
        await interaction.reply(`🌌 **Secuencia Máxima al Común**\nNivel analizado: **n = ${n}**\n\nFórmula aplicada: \`f(${n}) = ${n}² - (${n} - 1)\`\nEl resultado maestro es: **${resultado}** 🎯`);
    },
};