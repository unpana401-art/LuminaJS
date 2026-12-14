const { SlashCommandBuilder } = require('discord.js');
const { randomInt } = require('node:crypto');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('password')
        .setDescription('Genera una contraseña segura 🔐')
        .addIntegerOption(option =>
            option.setName('longitud')
                .setDescription('¿Cuántos caracteres quieres? (Entre 8 y 64)')
                .setMinValue(8)
                .setMaxValue(64)
                .setRequired(true)),

    async execute(interaction) {
        const longitud = interaction.options.getInteger('longitud');
        const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=';
        let passwordGena = '';

        for (let i = 0; i < longitud; i++) {
            passwordGena += caracteres[randomInt(caracteres.length)];
        }

        await interaction.reply({
            content: `🔐 **Búnker de Seguridad Lumina2**\nTu contraseña aleatoria de ${longitud} caracteres es:\n\n\`${passwordGena}\`\n\n*(Solo tú puedes ver esta respuesta).*`,
            ephemeral: true
        });
    },
};
