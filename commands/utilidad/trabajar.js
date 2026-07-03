const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
// Importamos la billetera que declaramos en el archivo preguntar
const { economiaGlobal } = require('./preguntar.js');

const cooldownTrabajo = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trabajar')
        .setDescription('Trabaja desarrollando código o resolviendo ecuaciones para ganar monedas Lumina 🪙')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel]),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const tiempoEspera = 30 * 1000; // 30 segundos de cooldown para poder trabajar

        if (cooldownTrabajo.has(userId)) {
            const expiracion = cooldownTrabajo.get(userId) + tiempoEspera;
            if (ahora < expiracion) {
                const restante = ((expiracion - ahora) / 1000).toFixed(0);
                return interaction.reply({ 
                    content: `⏳ Estás cansado de tanto compilar. Espera **${restante} segundos** para tu siguiente jornada laboral.`, 
                    ephemeral: true 
                });
            }
        }

        // Bancos de textos globales para los trabajos masivos
        const chambas = [
            "Optimizaste un script en Python para Pydroid y te pagaron",
            "Resolviste una matriz de 4x4 de un Mainframe y recibiste",
            "Corregiste un bug asíncrono en Render y la empresa te dio",
            "Diseñaste un algoritmo criptográfico avanzado y ganaste",
            "Le diste mantenimiento al núcleo lógico de LuminaJS y ganaste"
        ];

        // Lógica de ganancia: Entre 15 y 40 monedas por tanda
        const pago = Math.floor(Math.random() * (40 - 15 + 1)) + 15;
        const frase = chambas[Math.floor(Math.random() * chambas.length)];

        // Actualizar base de datos en RAM
        const dineroActual = economiaGlobal.get(userId) || 0;
        economiaGlobal.set(userId, dineroActual + pago);
        cooldownTrabajo.set(userId, ahora);

        return interaction.reply({
            content: `💻 **🛠️ MINERÍA DE CÓDIGO:**\n${frase} **${pago} monedas** 🪙.\n\n*Saldo actual: \`${dineroActual + pago}\` monedas. Puedes volver a trabajar en 30s.*`
        });
    }
};