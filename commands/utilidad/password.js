const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('password')
        .setDescription('Genera una contraseña ultra segura (Mensaje Fantasma 👻) 🔐')
        .addIntegerOption(option => 
            option.setName('longitud')
            .setDescription('¿Cuántos caracteres quieres? (Entre 8 y 64)')
            .setMinValue(8)
            .setMaxValue(64)
            .setRequired(true)),

    async execute(interaction) {
        // Leemos de qué tamaño quiere la clave el usuario
        const longitud = interaction.options.getInteger('longitud');
        
        // La "sopa" de letras, números y símbolos de donde Lumina sacará la clave
        const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';
        let passwordGena = '';
        
        // Algoritmo de inyección aleatoria
        for (let i = 0; i < longitud; i++) {
            const randomIndex = Math.floor(Math.random() * caracteres.length);
            passwordGena += caracteres[randomIndex];
        }

        // 🚨 EL HACK MÁXIMO: ephemeral: true
        await interaction.reply({ 
            content: `🔐 **Búnker de Seguridad Lumina2**\nTu nueva contraseña encriptada de ${longitud} caracteres es:\n\n\`${passwordGena}\`\n\n*(Nadie más en el servidor puede ver este mensaje, cópiala y guárdala).*`, 
            ephemeral: true 
        });
    },
};