const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('verificar')
        .setDescription('Completa tu verificación para entrar al servidor')
        .addStringOption(option => 
            option.setName('clave')
                .setDescription('Escribe la palabra clave de seguridad')
                .setRequired(true)),
    async execute(interaction) {
        // El ID que acabas de conseguir
        const ID_ROL_VERIFICADO = '1501028206168506378'; 
        const CLAVE_CORRECTA = 'NMP34'; // Cámbiala si quieres otra

        const claveUser = interaction.options.getString('clave');

        if (claveUser.toLowerCase() === CLAVE_CORRECTA) {
            const role = interaction.guild.roles.cache.get(ID_ROL_VERIFICADO);
            
            if (!role) {
                return interaction.reply({ content: '🚨 El rol no existe. Revisa que el ID sea correcto.', ephemeral: true });
            }

            try {
                await interaction.member.roles.add(role);
                await interaction.reply({ content: '✅ ¡Verificado! Ya puedes ver el resto de los canales.', ephemeral: true });
            } catch (error) {
                console.error(error);
                await interaction.reply({ content: '❌ No tengo permisos para darte el rol. Pon mi rol de Lumina más arriba en la lista.', ephemeral: true });
            }
        } else {
            await interaction.reply({ content: '❌ Clave incorrecta. ¡Inténtalo de nuevo!', ephemeral: true });
        }
    },
};