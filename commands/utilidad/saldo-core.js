const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('saldo-core')
        .setDescription('Consulta tu saldo de prueba en la nueva base de datos Lumina Core.'),

    async execute(interaction) {
        const core = interaction.client.luminaCore;

        if (!core?.isReady() || !core.economy) {
            return interaction.reply({
                content: '⚠️ El servicio económico de Lumina Core no está disponible.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const balance = await core.economy.getBalance(interaction.user.id);

            if (balance === null) {
                return interaction.editReply(
                    '🪙 **Lumina Core:** todavía no existe una billetera nueva para tu usuario. Tu saldo del banco anterior no se ha tocado.'
                );
            }

            return interaction.editReply(
                `🪙 **Saldo de prueba en Lumina Core:** \`${balance}\` monedas.\\nTu banco anterior permanece separado e intacto.`
            );
        } catch (error) {
            console.error('[LUMINA CORE] Error en /saldo-core:', error);
            return interaction.editReply('❌ No se pudo consultar el saldo de Lumina Core.');
        }
    }
};
