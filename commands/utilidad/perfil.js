const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('perfil')
        .setDescription('Registra o consulta tu perfil en Lumina Core.'),

    async execute(interaction) {
        const core = interaction.client.luminaCore;

        if (!core?.isReady() || !core.users) {
            return interaction.reply({
                content: '⚠️ Lumina Core no está disponible en este momento.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const profile = await core.users.upsertDiscordUser(interaction.user);

            await interaction.editReply({
                content:
                    '✅ **Perfil sincronizado con Lumina Core**\\n' +
                    `**Usuario:** ${profile.global_name || profile.username || 'Sin nombre'}\\n` +
                    `**ID:** ${profile.user_id}\\n` +
                    `**Registrado:** <t:${Math.floor(new Date(profile.created_at).getTime() / 1000)}:D>`
            });
        } catch (error) {
            console.error('[LUMINA CORE] Error en /perfil:', error);
            await interaction.editReply('❌ No se pudo guardar tu perfil. Inténtalo más tarde.');
        }
    }
};
