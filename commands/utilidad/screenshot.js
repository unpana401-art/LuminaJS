const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('screenshot')
        .setDescription('Toma una foto secreta a una página web 📸')
        .addStringOption(option => 
            option.setName('enlace')
            .setDescription('El link de la página (Ej. https://google.com)')
            .setRequired(true)),

    async execute(interaction) {
        const url = interaction.options.getString('enlace');
        if (!url.startsWith('http')) return interaction.reply({ content: '❌ Error: Necesito un link válido con http:// o https://', ephemeral: true });

        await interaction.deferReply();
        // Usamos la API pública de Thum.io para renderizar la página
        const image = `https://image.thum.io/get/${url}`;
        
        const embed = new EmbedBuilder()
            .setColor('#00FFFF')
            .setTitle('📸 Captura de Pantalla Interceptada')
            .setImage(image)
            .setFooter({ text: 'Escáner Visual Lumina2' });
            
        await interaction.editReply({ embeds: [embed] });
    },
};