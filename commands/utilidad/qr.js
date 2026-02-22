const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('qr')
        .setDescription('Convierte cualquier enlace o texto en un código QR 📱')
        .addStringOption(option => 
            option.setName('enlace')
            .setDescription('El texto o link que quieres convertir a imagen')
            .setRequired(true)),

    async execute(interaction) {
        // Obtenemos el texto que escribió el usuario
        const enlace = interaction.options.getString('enlace');
        
        // Usamos una API externa para generar la imagen sin gastar memoria de Lumina
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(enlace)}`;
        
        // Creamos un diseño elegante (Embed) para mostrar el QR
        const embed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle('📱 Código QR Generado Exitosamente')
            .setDescription(`Aquí tienes el código de acceso para:\n\`${enlace}\``)
            .setImage(qrUrl)
            .setFooter({ text: 'Sistema Lumina2 Titán' });
            
        await interaction.reply({ embeds: [embed] });
    },
};