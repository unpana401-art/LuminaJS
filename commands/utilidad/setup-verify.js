const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-verify')
        .setDescription('Envía el mensaje de verificación')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator), // Solo admins pueden usarlo
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Verificación de Seguridad')
            .setDescription('Pulsa el botón de abajo para obtener acceso al servidor.')
            .setColor('#2b2d31');

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('verify_button')
                    .setLabel('Verificarme')
                    .setStyle(ButtonStyle.Success),
            );

        await interaction.reply({ content: 'Panel enviado.', ephemeral: true });
        await interaction.channel.send({ embeds: [embed], components: [row] });
    },
};