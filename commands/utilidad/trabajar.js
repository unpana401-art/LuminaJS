const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');

const cooldownsTrabajo = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trabajar')
        .setDescription('Chambea un rato para conseguir monedas para Lumina AI 🪙')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel]),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const economy = interaction.client.luminaCore?.economy;

        if (!economy) {
            return interaction.reply({
                content: '⚠️ La economía de Lumina Core no está disponible en este momento. Inténtalo más tarde.',
                ephemeral: true
            });
        }

        // Cooldown de 10 minutos.
        if (cooldownsTrabajo.has(userId)) {
            const tiempoExpiracion = cooldownsTrabajo.get(userId) + 600000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 60000).toFixed(1);
                return interaction.reply({
                    content: `⏳ **¡A descansar se ha dicho!** Ya trabajaste duro. Regresa en **${restante} minutos** a romperla de nuevo.`,
                    ephemeral: true
                });
            }
        }

        const monedasGanadas = Math.floor(Math.random() * (120 - 40 + 1)) + 40;

        const chambas = [
            'Moderar canales de Discord a cambio de migajas y roles sin poder.',
            'Optimizar los scripts de LuminaJS a altas horas de la noche con café frío.',
            'Vender agua fría en los semáforos virtuales del metaverso.',
            'Farmear bloques de piedra y diamantes en Minecraft para un servidor gringo.',
            'Configurar Webhooks y APIs para un creador de contenido ocupado.',
            'Arreglar bases de datos rotas y limpiar logs llenos de advertencias.'
        ];
        const chambaElegida = chambas[Math.floor(Math.random() * chambas.length)];

        try {
            // El saldo se acredita en Neon. Si falla, no se activa el cooldown.
            const movimiento = await economy.credit(userId, monedasGanadas, {
                description: 'Recompensa por trabajar',
                referenceId: `trabajar:${userId}:${ahora}`,
                metadata: { source: 'trabajar' }
            });

            cooldownsTrabajo.set(userId, ahora);

            await interaction.reply({
                content: `💼 **¡Chamba Terminada Exitosamente!**\n\n🛠️ **Trabajo realizado:** *${chambaElegida}*\n🪙 **Ganancia neta:** `+${monedasGanadas} monedas`\n💰 **Balance total en Neon:** `${movimiento.balance} monedas``
            });
        } catch (error) {
            console.error('[ECONOMÍA] No se pudo completar /trabajar:', error);
            await interaction.reply({
                content: '⚠️ No se pudo registrar tu recompensa en la base de datos. No se descontó ni acreditó ninguna moneda; inténtalo más tarde.',
                ephemeral: true
            });
        }
    }
};
