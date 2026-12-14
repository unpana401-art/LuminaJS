const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const logger = require('../../logger.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('logs')
        .setDescription('Muestra los registros recientes de LuminaJS (solo administradores).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                content: '❌ Este comando es exclusivo para administradores.',
                ephemeral: true
            });
        }

        const registros = logger.getRecentLogs(15);
        const contenido = registros.length
            ? registros.join('\\n')
            : 'Todavía no hay registros disponibles.';

        await interaction.reply({
            content: `📋 **Registros recientes de LuminaJS**\\n\\`\\`\\`\\n${contenido.slice(-1700)}\\n\\`\\`\\`\\n_Solo visible para ti._`,
            ephemeral: true
        });
    },
};
