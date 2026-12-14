const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { parseExpression, describe } = require('../../core/axial/parser.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('axial')
        .setDescription('Analiza la estructura de una expresión de Lógica Axial.')
        .addStringOption(option =>
            option.setName('expresion')
                .setDescription('Ejemplo: A_b(a1→a2→a3)')
                .setRequired(true)
                .setMaxLength(300)
        ),

    async execute(interaction) {
        const expression = interaction.options.getString('expresion', true);

        try {
            const parsed = parseExpression(expression);
            const lines = parsed.type === 'chain'
                ? parsed.items.flatMap((item, index) => [
                    '**Elemento ' + (index + 1) + '**',
                    ...describe(item)
                ])
                : describe(parsed);

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('⚛️ AXIAL ENGINE — Análisis estructural')
                .addFields(
                    { name: 'Expresión recibida', value: '`' + expression.replace(/`/g, '') + '`' },
                    { name: 'Análisis', value: lines.join('\n').slice(0, 3900) }
                )
                .setFooter({ text: 'Analizador sintáctico experimental · No inventa reglas.' });

            return interaction.reply({ embeds: [embed], ephemeral: true });
        } catch (error) {
            return interaction.reply({
                content: 'No pude analizar esa expresión: ' + error.message,
                ephemeral: true
            });
        }
    }
};
