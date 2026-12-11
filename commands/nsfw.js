const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nsfw')
        .setDescription('Manda una imagen NSFW')
        .setNSFW(true) // Solo se puede usar en canales NSFW
        .addStringOption(option =>
            option.setName('categoria')
                .setDescription('Elige la categoría')
                .setRequired(false)
                .addChoices(
                    { name: 'Waifu', value: 'waifu' },
                    { name: 'Neko', value: 'neko' },
                    { name: 'Blowjob', value: 'blowjob' }
                )
        ),

    async execute(interaction) {
        const categoria = interaction.options.getString('categoria') || 'waifu';

        await interaction.deferReply();

        try {
            const response = await fetch(`https://api.waifu.pics/nsfw/${categoria}`);
            const data = await response.json();

            if (!data.url) {
                return interaction.editReply('❌ No pude conseguir la imagen, intenta de nuevo.');
            }

            const embed = new EmbedBuilder()
                .setColor(0xff69b4)
                .setImage(data.url)
                .setFooter({ text: `Pedido por ${interaction.user.username}` });

            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.error(error);
            await interaction.editReply('❌ Error al obtener la imagen.');
        }
    },
};