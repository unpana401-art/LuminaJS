const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('propuesta')
        .setDescription('Envía una propuesta para revisión administrativa.')
        .addSubcommand(subcommand =>
            subcommand.setName('enviar')
                .setDescription('Presenta una propuesta a los administradores.')
                .addStringOption(option =>
                    option.setName('titulo')
                        .setDescription('Título breve de tu propuesta.')
                        .setMinLength(5)
                        .setMaxLength(180)
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('descripcion')
                        .setDescription('Explica qué propones, cómo funcionaría y para qué serviría.')
                        .setMinLength(20)
                        .setMaxLength(6000)
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        if (!interaction.inGuild()) {
            return interaction.reply({
                content: 'Este comando solo se puede utilizar dentro de un servidor.',
                ephemeral: true
            });
        }

        const core = interaction.client.luminaCore;
        if (!core?.isReady() || !core.proposals || !core.proposalEvaluator || !core.users) {
            return interaction.reply({
                content: '⚠️ El sistema de propuestas no está disponible en este momento.',
                ephemeral: true
            });
        }

        const reviewChannelId = process.env.PROPOSALS_REVIEW_CHANNEL_ID;
        if (!reviewChannelId) {
            return interaction.reply({
                content: '⚠️ El canal privado de revisión aún no está configurado.',
                ephemeral: true
            });
        }

        const title = interaction.options.getString('titulo', true).trim();
        const body = interaction.options.getString('descripcion', true).trim();

        await interaction.deferReply({ ephemeral: true });

        try {
            await core.users.upsertDiscordUser(interaction.user);

            const evaluation = await core.proposalEvaluator.evaluate({ title, body });

            const proposal = await core.proposals.createProposal({
                guildId: interaction.guildId,
                userId: interaction.user.id,
                title,
                body,
                aiScore: evaluation.score,
                aiEvaluation: evaluation
            });

            let reviewChannel;
            try {
                reviewChannel = await interaction.client.channels.fetch(reviewChannelId);
            } catch (error) {
                console.error('[LUMINA CORE] No se pudo obtener el canal privado de propuestas:', error);
            }

            if (!reviewChannel?.isTextBased() || !reviewChannel.guild || reviewChannel.guild.id !== interaction.guildId) {
                return interaction.editReply(
                    '⚠️ Tu propuesta quedó registrada con el ID **#' + proposal.proposal_id + '**, pero no pude publicarla en el canal privado de revisión. Avísale a un administrador para que la revise.'
                );
            }

            const embed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('Nueva propuesta #' + proposal.proposal_id)
                .setDescription('**' + title + '**\n\n' + body.slice(0, 2500))
                .addFields(
                    { name: 'Autor', value: '<@' + interaction.user.id + '>', inline: true },
                    { name: 'Evaluación preliminar', value: evaluation.score + '/100', inline: true },
                    { name: 'Estado', value: 'Pendiente de decisión humana', inline: true },
                    { name: 'Análisis de Lumina', value: evaluation.summary.slice(0, 700) || 'Sin resumen.' },
                    { name: 'Fortalezas', value: evaluation.strengths.slice(0, 600) || 'No especificadas.' },
                    { name: 'Aspectos por aclarar', value: evaluation.concerns.slice(0, 600) || 'Ninguno señalado.' }
                )
                .setFooter({ text: 'La IA solo evalúa. La decisión corresponde a los administradores.' })
                .setTimestamp(new Date(proposal.created_at));

            const reviewButtons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('propuesta:aprobar:' + proposal.proposal_id)
                    .setLabel('Aprobar')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('propuesta:rechazar:' + proposal.proposal_id)
                    .setLabel('Rechazar')
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId('propuesta:cambios:' + proposal.proposal_id)
                    .setLabel('Solicitar cambios')
                    .setStyle(ButtonStyle.Secondary)
            );

            const reviewMessage = await reviewChannel.send({
                embeds: [embed],
                components: [reviewButtons]
            });
            await core.proposals.setReviewMessage(
                proposal.proposal_id,
                reviewChannel.id,
                reviewMessage.id
            );

            return interaction.editReply(
                '✅ Tu propuesta **#' + proposal.proposal_id + '** fue enviada correctamente.\n' +
                'Evaluación preliminar de Lumina: **' + evaluation.score + '/100**.\n' +
                'Los administradores revisarán la propuesta en cuanto puedan. La puntuación no determina la decisión.'
            );
        } catch (error) {
            console.error('[LUMINA CORE] Error en /propuesta enviar:', error);
            return interaction.editReply(
                '❌ No se pudo completar el envío de tu propuesta. Si recibiste un ID de propuesta anteriormente, comunícalo a un administrador.'
            );
        }
    }
};
