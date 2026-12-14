const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('saldo')
        .setDescription('Consulta tu saldo de monedas en LuminaJS.'),

    async execute(interaction) {
        const core = interaction.client.luminaCore;

        if (!core?.isReady() || !core.economy) {
            return interaction.reply({
                content: '⚠️ El servicio económico de Lumina Core no está disponible.',
                ephemeral: true
            });
        }

        console.log(`[DIAG /saldo:${interaction.id}] Antes de deferReply.`);
        try {
            await interaction.deferReply({ ephemeral: true });
            console.log(`[DIAG /saldo:${interaction.id}] deferReply completado.`);
            console.log(`[DIAG /saldo:${interaction.id}] Consultando Neon.`);
            const balance = await core.economy.getBalance(interaction.user.id);
            console.log(`[DIAG /saldo:${interaction.id}] Neon respondió correctamente.`);
            const currentBalance = balance === null ? '0' : balance;

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('🪙 Tu billetera de LuminaJS')
                .setDescription(`**Saldo disponible:** \`${currentBalance}\` monedas`)
                .setFooter({ text: 'Economía oficial • Datos almacenados en Neon' })
                .setTimestamp();

            console.log(`[DIAG /saldo:${interaction.id}] Enviando respuesta final.`);
            const result = await interaction.editReply({ embeds: [embed] });
            console.log(`[DIAG /saldo:${interaction.id}] Respuesta final enviada.`);
            return result;
        } catch (error) {
            console.error(`[DIAG /saldo:${interaction.id}] Error durante la ejecución:`, error);
            console.error('[LUMINA CORE] Error en /saldo:', error);
            return interaction.editReply('❌ No se pudo consultar tu saldo. Inténtalo de nuevo más tarde.');
        }
    }
};
