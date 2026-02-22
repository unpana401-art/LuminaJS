const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wiki')
        .setDescription('Extrae información de Wikipedia directamente a Discord 📚')
        .addStringOption(option => 
            option.setName('tema')
            .setDescription('Lo que quieres investigar')
            .setRequired(true)),

    async execute(interaction) {
        const tema = interaction.options.getString('tema');
        await interaction.deferReply();

        try {
            const res = await fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(tema)}`);
            const data = await res.json();

            if (data.title === 'Not found' || data.type === 'disambiguation') {
                return interaction.editReply('❌ La Matrix no encontró este término en los archivos.');
            }

            const embed = new EmbedBuilder()
                .setColor('#FFFFFF')
                .setTitle(`📚 ${data.title}`)
                .setDescription(data.extract)
                .setURL(data.content_urls.desktop.page)
                .setFooter({ text: 'Base de Datos Global' });

            if (data.thumbnail) embed.setThumbnail(data.thumbnail.source);
            
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            interaction.editReply('❌ Hubo un error al hackear la enciclopedia.');
        }
    },
};