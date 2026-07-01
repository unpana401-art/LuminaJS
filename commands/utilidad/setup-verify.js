const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-verificacion')
        .setDescription('Configura el canal de verificación en cualquier servidor.')
        .addRoleOption(option => 
            option.setName('rol')
                .setDescription('Selecciona el rol que se le dará a los usuarios verificados (ej: HCTO MINIS)')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator), // Solo admins pueden usarlo

    async execute(interaction) {
        // Capturamos el rol dinámicamente. ¡No importa la ID ni el nombre que tenga!
        const rolSeleccionado = interaction.options.getRole('rol');

        // Creamos un Embed chido para el canal de verificación
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Sistema de Verificación')
            .setDescription('Haz clic en el botón de abajo para verificar que no eres un bot y acceder al servidor.')
            .setColor('#7289da');

        // Creamos el botón interactivo. 
        // TRUCO: Guardamos la ID del rol dentro del customId del botón separada por un guion.
        // Así el bot recordará qué rol dar cuando alguien presione el botón, ¡sin usar base de datos!
        const boton = new ButtonBuilder()
            .setCustomId(`verificar_usuario-${rolSeleccionado.id}`)
            .setLabel('Verificarme 🤖')
            .setStyle(ButtonStyle.Success);

        const fila = new ActionRowBuilder().addComponents(boton);

        await interaction.reply({ content: '✅ Panel enviado con éxito.', ephemeral: true });
        await interaction.channel.send({ embeds: [embed], components: [fila] });
    },
};