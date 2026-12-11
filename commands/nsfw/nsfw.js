const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nsfw')
        .setDescription('Manda una imagen NSFW de anime')
        .setNSFW(true)
        .addStringOption(option =>
            option.setName('categoria')
                .setDescription('Elige la categoría')
                .setRequired(false)
                .addChoices(
                    { name: 'Waifu', value: 'waifu' },
                    { name: 'Neko', value: 'neko' },
                    { name: 'Ass', value: 'ass' },
                    { name: 'Hentai', value: 'hentai' },
                    { name: 'Oral', value: 'oral' },
                    { name: 'Paizuri', value: 'paizuri' },
                    { name: 'Oppai', value: 'oppai' },
                    { name: 'Ecchi', value: 'ecchi' },
                    { name: 'Ero', value: 'ero' },
                    { name: 'Maid', value: 'maid' },
                    { name: 'Milf', value: 'milf' },
                    { name: 'Uniform', value: 'uniform' },
                    { name: 'Selfies', value: 'selfies' },
                    { name: 'Trap', value: 'trap' }
                )
        ),

    async execute(interaction) {
        const categoria = interaction.options.getString('categoria') || 'waifu';

        await interaction.deferReply();

        try {
            // Usamos waifu.im (mejor calidad y más tags)
            const url = `https://api.waifu.im/search?included_tags=${categoria}&is_nsfw=true&limit=1`;

            const response = await fetch(url);
            const data = await response.json();

            if (!data.images || data.images.length === 0) {
                // Fallback a waifu.pics si falla
                const fallback = await fetch(`https://api.waifu.pics/nsfw/${['waifu', 'neko', 'trap', 'blowjob'].includes(categoria) ? categoria : 'waifu'}`);
                const fallbackData = await fallback.json();

                if (!fallbackData.url) {
                    return interaction.editReply('❌ No encontré ninguna imagen de esa categoría.');
                }

                const embed = new EmbedBuilder()
                    .setColor(0xff69b4)
                    .setTitle(`NSFW • ${categoria}`)
                    .setImage(fallbackData.url)
                    .setFooter({ text: `Pedido por ${interaction.user.username}` });

                return interaction.editReply({ embeds: [embed] });
            }

            const image = data.images[0];

            const embed = new EmbedBuilder()
                .setColor(0xff69b4)
                .setTitle(`NSFW • ${categoria}`)
                .setImage(image.url)
                .setFooter({ text: `Pedido por ${interaction.user.username}` });

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply('❌ Error al obtener la imagen. Intenta de nuevo.');
        }
    },
};