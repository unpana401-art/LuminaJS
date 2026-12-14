const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('historial-test')
        .setDescription('Consulta los últimos movimientos de tu billetera de prueba.'),

    async execute(interaction) {
        const core = interaction.client.luminaCore;
        if (!core?.isReady() || !core.testEconomy) {
            return interaction.reply({
                content: '⚠️ El historial de pruebas no está disponible.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const [history, balance] = await Promise.all([
                core.testEconomy.getHistory(interaction.user.id, 10),
                core.testEconomy.getBalance(interaction.user.id)
            ]);

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('🧪 Historial de tu billetera de prueba')
                .setDescription(
                    history.length
                        ? history.map((item, index) => {
                            const amount = BigInt(item.amount);
                            const sign = amount > 0n ? '+' : '';
                            const date = new Date(item.createdAt);
                            const formattedDate = new Intl.DateTimeFormat('es-MX', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                                timeZone: 'America/Mexico_City'
                            }).format(date);
                            const label = item.type === 'credit' ? 'Depósito' : 'Retiro';
                            return `**${index + 1}. ${label}** — \`${sign}${amount.toString()}\` monedas\n<:blank:0> ${formattedDate}\n${item.description}`;
                        }).join('\n\n')
                        : 'Todavía no tienes movimientos registrados.'
                )
                .addFields({ name: 'Saldo actual', value: `\`${balance}\` monedas`, inline: true })
                .setFooter({ text: 'Se muestran hasta 10 movimientos recientes. Solo es la economía de prueba.' });

            return interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('[LUMINA CORE] Error en /historial-test:', error);
            return interaction.editReply('❌ No se pudo consultar el historial de prueba.');
        }
    }
};
