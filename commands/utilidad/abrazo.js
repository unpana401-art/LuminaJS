const { 
    SlashCommandBuilder, 
    EmbedBuilder, 
    ApplicationIntegrationType, 
    InteractionContextType, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle 
} = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('abrazo')
        .setDescription('Dale un abrazo virtual a alguien')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addUserOption(option => 
            option.setName('usuario')
                .setDescription('¿A quién quieres abrazar?')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('mensaje')
                .setDescription('Añade un mensaje especial con tu abrazo')
                .setRequired(false)),

    async execute(interaction) {
        const objetivo = interaction.options.getUser('usuario');
        const autor = interaction.user;
        const mensajeExtra = interaction.options.getString('mensaje');

        // Lista extendida de GIFs de abrazos
        const gifs = [
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/u9BxkneOhiCx2/giphy.gif',
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/lrr9MREL6768w/giphy.gif',
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/od5H3fIF8Wn3a/giphy.gif',
            'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJndXpueGZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4bmZ4JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/PHZ7v9tfQu0o0/giphy.gif'
        ];

        const obtenerGif = () => gifs[Math.floor(Math.random() * gifs.length)];

        // 🤖 Easter Egg 1: Auto-abrazo
        if (objetivo.id === autor.id) {
            const selfEmbed = new EmbedBuilder()
                .setColor('#ffb3c6')
                .setDescription(`✨ **${autor.username}** se dio un abrazo a sí mismo... ¡Lumina también te manda un abrazo muy fuerte! 💖`)
                .setImage(obtenerGif());
            return interaction.reply({ embeds: [selfEmbed] });
        }

        // 🤖 Easter Egg 2: Abrazar al Bot (Lumina)
        if (objetivo.id === interaction.client.user.id) {
            const botEmbed = new EmbedBuilder()
                .setColor('#ff4d6d')
                .setDescription(`💖 ¡Awww! **${autor.username}** abrazó a Lumina. ¡Muchas gracias, te quiero mucho! 🤖✨`)
                .setImage(obtenerGif());
            return interaction.reply({ embeds: [botEmbed] });
        }

        // 💖 Abrazo Normal
        const embed = new EmbedBuilder()
            .setColor('#ff85a2')
            .setDescription(`✨ **${autor.username}** le dio un gran abrazo a **${objetivo.username}** ✨`)
            .setImage(obtenerGif())
            .setFooter({ text: 'Lumina Social System • ¡Manda amor!' });

        if (mensajeExtra) {
            embed.addFields({ name: '💬 Mensaje:', value: `*"${mensajeExtra}"*` });
        }

        // 🔘 Botón para devolver el abrazo
        const btnDevolver = new ButtonBuilder()
            .setCustomId(`devolver_abrazo_${autor.id}_${objetivo.id}`)
            .setLabel('🫂 Devolver abrazo')
            .setStyle(ButtonStyle.Success);

        const row = new ActionRowBuilder().addComponents(btnDevolver);

        const responseMsg = await interaction.reply({ 
            content: `<@${objetivo.id}>`, 
            embeds: [embed], 
            components: [row] 
        });

        // 🎯 Colector para el botón de devolver abrazo
        const collector = responseMsg.createMessageComponentCollector({ time: 60000 });

        collector.on('collect', async i => {
            // Validar que solo el destinatario original pueda presionar el botón
            if (i.user.id !== objetivo.id) {
                return i.reply({ 
                    content: '❌ ¡Este abrazo no era para ti, pero puedes usar `/abrazo` para mandar uno!', 
                    ephemeral: true 
                });
            }

            const returnEmbed = new EmbedBuilder()
                .setColor('#ff4d6d')
                .setDescription(`🔄 ✨ **${objetivo.username}** le devolvió el abrazo a **${autor.username}** ✨`)
                .setImage(obtenerGif());

            // Deshabilitar el botón una vez usado
            btnDevolver.setDisabled(true);
            await interaction.editReply({ components: [row] });

            await i.reply({ embeds: [returnEmbed] });
        });

        collector.on('end', () => {
            btnDevolver.setDisabled(true);
            interaction.editReply({ components: [row] }).catch(() => {});
        });
    },
};