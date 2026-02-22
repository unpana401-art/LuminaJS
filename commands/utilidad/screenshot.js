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
        
        try {
            // 🔥 SATÉLITE DE ALTA PENETRACIÓN (Microlink)
            // Usamos esta API que sí puede saltarse las defensas de páginas como Fandom
            const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(urlOriginal)}&screenshot=true&meta=false`);
            const data = await res.json();

            // Verificamos si el satélite logró tomar la foto
            if (data.status === 'success' && data.data.screenshot) {
                const embed = new EmbedBuilder()
                    .setColor('#00FFFF')
                    .setTitle('📸 Captura de Pantalla Interceptada')
                    .setImage(data.data.screenshot.url)
                    .setFooter({ text: 'Escáner Visual Avanzado Lumina2' });
                    
                await interaction.editReply({ embeds: [embed] });
            } else {
                await interaction.editReply('❌ La seguridad de esta página es demasiado alta. Misión abortada.');
            }
        } catch (error) {
            console.error(error);
            await interaction.editReply('❌ Hubo un fallo en la conexión con el satélite Microlink.');
        }
    },
};