const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    // 🟢 AQUÍ ESTÁ LA CORRECCIÓN: Usamos directamente los números de la API de Discord
    data: new SlashCommandBuilder()
        .setName('fractales')
        .setDescription('Comando para calcular o mostrar fractales matemáticos.')
        .setIntegrationTypes([0, 1])   // 0 = Servidor, 1 = Instalación de Usuario
        .setContexts([0, 1, 2]),       // 0 = Servidor, 1 = DM del Bot, 2 = DMs Privados
    
    async execute(interaction) {
        // Ponemos a pensar al bot por si el cálculo matemático toma tiempo
        await interaction.deferReply();

        try {
            // -----------------------------------------------------------
            // AQUÍ PUEDES PEGAR TU LÓGICA MATEMÁTICA O CÓDIGO ANTERIOR
            // -----------------------------------------------------------

            const embed = new EmbedBuilder()
                .setTitle('🌀 Fractales')
                .setDescription('¡El comando de fractales está funcionando correctamente en servidores y DMs!')
                .setColor('#0099ff');

            // Respondemos con el resultado
            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error("Error en el comando fractales:", error);
            await interaction.editReply({ content: '❌ Ocurrió un error al procesar el fractal.' });
        }
    }
};