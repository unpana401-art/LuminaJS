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
        const urlOriginal = interaction.options.getString('enlace');
        
        if (!urlOriginal.startsWith('http')) {
            return interaction.reply({ content: '❌ Error: Necesito un link válido con http:// o https://', ephemeral: true });
        }

        await interaction.deferReply();
        
        // 🔥 CAMBIO DE SATÉLITE: Usamos la API de capturas de WordPress
        const image = `https://s.wordpress.com/mshots/v1/${encodeURIComponent(urlOriginal)}?w=1280&h=720`;
        
        const embed = new EmbedBuilder()
            .setColor('#00FFFF')
            .setTitle('📸 Captura de Pantalla Interceptada')
            .setImage(image)
            .setFooter({ text: 'Escáner Visual Lumina2' });
            
        await interaction.editReply({ embeds: [embed] });
    },
};