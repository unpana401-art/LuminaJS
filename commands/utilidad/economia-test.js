const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('economia-test')
        .setDescription('Prueba la economía aislada de Lumina Core.')
        .addSubcommand(subcommand =>
            subcommand.setName('saldo')
                .setDescription('Consulta tu saldo de prueba.')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('depositar')
                .setDescription('Agrega monedas a tu billetera de prueba.')
                .addIntegerOption(option =>
                    option.setName('cantidad')
                        .setDescription('Cantidad de monedas (1 a 1,000,000,000).')
                        .setMinValue(1)
                        .setMaxValue(1000000000)
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand.setName('retirar')
                .setDescription('Retira monedas de tu billetera de prueba.')
                .addIntegerOption(option =>
                    option.setName('cantidad')
                        .setDescription('Cantidad de monedas (1 a 1,000,000,000).')
                        .setMinValue(1)
                        .setMaxValue(1000000000)
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const core = interaction.client.luminaCore;
        if (!core?.isReady() || !core.testEconomy) {
            return interaction.reply({
                content: '⚠️ La economía de pruebas no está disponible.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const action = interaction.options.getSubcommand();
            if (action === 'saldo') {
                const balance = await core.testEconomy.getBalance(interaction.user.id);
                return interaction.editReply(
                    '🧪 **Billetera de prueba:** `' + balance + '` monedas.\nTu saldo real y el banco anterior no se modifican.'
                );
            }

            const amount = interaction.options.getInteger('cantidad');
            const result = action === 'depositar'
                ? await core.testEconomy.credit(interaction.user.id, amount, interaction.id)
                : await core.testEconomy.debit(interaction.user.id, amount, interaction.id);

            const symbol = action === 'depositar' ? '+' : '-';
            return interaction.editReply(
                '✅ **Operación de prueba registrada.**\nMovimiento: `' + symbol + result.amount + '` monedas\nNuevo saldo: `' + result.balance + '` monedas\n\nSolo afecta a tu billetera de pruebas.'
            );
        } catch (error) {
            console.error('[LUMINA CORE] Error en /economia-test:', error);
            return interaction.editReply('❌ ' + (error.message || 'No se pudo completar la operación.'));
        }
    }
};
