// /commands/diversion/crush.js
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const cooldowns = new Map(); // Guardamos cooldowns aquí

module.exports = {
    data: new SlashCommandBuilder()
       .setName('crush')
       .setDescription('Descubre quién es tu crush secreto del server 💘')
       .setDMPermission(false), // Solo funciona en servers

    async execute(interaction) {
        const userId = interaction.user.id;
        const guild = interaction.guild;
        const cooldownTime = 7 * 24 * 60 * 60 * 1000; // 7 días en ms

        // Revisar cooldown
        if (cooldowns.has(userId)) {
            const expiration = cooldowns.get(userId) + cooldownTime;
            if (Date.now() < expiration) {
                const tiempoRestante = Math.floor(expiration / 1000);
                return interaction.reply({
                    content: `Ya usaste /crush esta semana we 😳 Podrás usarlo de nuevo <t:${tiempoRestante}:R>`,
                    ephemeral: true
                });
            }
        }

        await interaction.deferReply({ ephemeral: true }); // Solo tú lo ves

        try {
            // Agarra todos los miembros del server que no sean bots ni tú
            const miembros = await guild.members.fetch();
            const candidatos = miembros.filter(m =>!m.user.bot && m.id!== userId).map(m => m.user);

            if (candidatos.length === 0) {
                return interaction.editReply('No hay nadie en el server para shipearte 😿');
            }

            // Elige crush random
            const crush = candidatos[Math.floor(Math.random() * candidatos.length)];
            const porcentaje = Math.floor(Math.random() * 31) + 70; // 70-100% pa que se emocionen

            // Guardar cooldown
            cooldowns.set(userId, Date.now());
            setTimeout(() => cooldowns.delete(userId), cooldownTime);

            const frases = [
                'El destino los quiere juntos',
                'Hay química entre ustedes',
                'Las estrellas se alinearon',
                'Cupido ya hizo su chamba',
                'El algoritmo del amor no falla'
            ];
            const fraseRandom = frases[Math.floor(Math.random() * frases.length)];

            const embed = new EmbedBuilder()
               .setColor('#FF69B4')
               .setTitle('💘 Tu crush secreto es...')
               .setDescription(`## ${crush.username}\n**Compatibilidad: ${porcentaje}%**\n\n*${fraseRandom}*`)
               .setThumbnail(crush.displayAvatarURL({ dynamic: true }))
               .setFooter({ text: 'Solo tú puedes ver esto | Cooldown: 7 días' })
               .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply('Algo falló buscando tu crush 😿 Intenta más tarde.');
        }
    },
};