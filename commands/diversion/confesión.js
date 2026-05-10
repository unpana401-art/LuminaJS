const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    // 1. Definimos cómo se ve el comando en Discord
    data: new SlashCommandBuilder()
        .setName('confesion')
        .setDescription('Envía una confesión o secreto de forma 100% anónima.')
        .addStringOption(option =>
            option.setName('mensaje')
                .setDescription('Lo que quieres confesar (nadie sabrá que fuiste tú).')
                .setRequired(true)
        ),
        
    // 2. Lo que hace Lumina cuando alguien lo usa
    async execute(interaction) {
        // Obtenemos lo que el usuario escribió
        const textoConfesion = interaction.options.getString('mensaje');

        // Creamos el diseño del mensaje (Embed)
        const embedConfesion = new EmbedBuilder()
            .setTitle('🤫 Nueva Confesión Anónima')
            .setDescription(`"${textoConfesion}"`)
            .setColor('#2b2d31') // Un color oscuro para el misterio
            .setFooter({ text: 'Identidad protegida por los protocolos de LuminaJS' })
            .setTimestamp();

        // Enviamos el mensaje anónimo al canal donde se ejecutó el comando
        await interaction.channel.send({ embeds: [embedConfesion] });

        // Le respondemos SOLO al usuario que lo envió para confirmar que funcionó
        // (ephemeral: true significa que solo él puede ver este mensaje de "Éxito")
        await interaction.reply({ 
            content: '✅ Tu confesión ha sido enviada al canal de forma anónima. Nadie sabe que fuiste tú.', 
            ephemeral: true 
        });
    },
};