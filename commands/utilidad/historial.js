const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('historial')
        .setDescription('Consulta los últimos movimientos de tu billetera.'),

    async execute(interaction) {
        const core = interaction.client.luminaCore;
        if (!core?.isReady() || !core.economy) {
            return interaction.reply({
                content: '⚠️ El historial de la economía no está disponible.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const [history, balance] = await Promise.all([
                core.economy.getHistory(interaction.user.id, 10),
                core.economy.getBalance(interaction.user.id)
            ]);

            const entries = history.map((item, index) => {
                const amount = BigInt(item.amount);
                const label = item.type === 'credit' ? 'Ingreso' : 'Gasto';
                const date = new Intl.DateTimeFormat('es-MX', {
                    dateStyle: 'short',
                    timeStyle: 'short',
                    timeZone: 'America/Mexico_City'
                }).format(new Date(item.createdAt));
                const description = String(item.description || 'Movimiento de monedas')
                    .replace(/\s+/g, ' ')
                    .slice(0, 120);

                return `**${index + 1}. ${label}** · \`${amount > 0n ? '+' : ''}${amount.toString()}\` monedas\n${date} · ${description}`;
            });

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('📜 Historial de tu billetera')
                .setDescription(entries.length ? entries.join('\n\n').slice(0, 4000) : 'Todavía no tienes movimientos registrados.')
                .addFields({
                    name: 'Saldo actual',
                    value: `\`${balance ?? '0'}\` monedas`,
                    inline: true
                })
                .setFooter({ text: 'Últimos 10 movimientos • Economía oficial en Neon' })
                .setTimestamp();

            return interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error('[LUMINA CORE] Error en /historial:', error);
            return interaction.editReply('❌ No se pudo consultar tu historial. Inténtalo de nuevo más tarde.');
        }
    }
};
