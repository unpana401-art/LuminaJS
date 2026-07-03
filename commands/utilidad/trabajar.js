const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
const path = require('path');

// ==========================================
// 🛡️ IMPORTACIÓN ABSOLUTA AL BANCO CENTRAL (CERO RIESGO DE 0 MONEDAS)
// ==========================================
const { economiaGlobal, guardarBanco } = require(path.join(process.cwd(), 'banco.js'));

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

        // Inicializar billetera si el usuario es completamente nuevo
        if (!economiaGlobal.has(userId)) {
            economiaGlobal.set(userId, 0);
            guardarBanco();
        }

        // ==========================================
        // ⏳ SISTEMA DE COOLDOWN ESTRICTO (10 Minutos)
        // ==========================================
        if (cooldownsTrabajo.has(userId)) {
            const tiempoExpiracion = cooldownsTrabajo.get(userId) + 600000; // 600,000 ms = 10 min
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 60000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ **¡A descansar se ha dicho!** Ya trabajaste duro. Regresa en **${restante} minutos** a romperla de nuevo.`, 
                    ephemeral: true 
                });
            }
        }

        // ==========================================
        // 💰 GENERADOR DE GANANCIAS BALANCEADO
        // ==========================================
        // Genera un sueldo al azar entre 40 y 120 monedas
        const monedasGanadas = Math.floor(Math.random() * (120 - 40 + 1)) + 40;
        
        // Lista de trabajos interactivos para la comunidad
        const chambas = [
            "Moderar canales de Discord a cambio de migajas y roles sin poder.",
            "Optimizar los scripts de LuminaJS a altas horas de la noche con café frío.",
            "Vender agua fría en los semáforos virtuales del metaverso.",
            "Farmear bloques de piedra y diamantes en Minecraft para un servidor gringo.",
            "Configurar Webhooks y APIs para un creador de contenido ocupado.",
            "Arreglar bases de datos rotas y limpiar logs llenos de advertencias."
        ];
        const chambaElegida = chambas[Math.floor(Math.random() * chambas.length)];

        // ==========================================
        // 💾 ACTUALIZACIÓN Y GUARDADO DEFENSIVO
        // ==========================================
        let saldoActual = economiaGlobal.get(userId) || 0;
        const nuevoSaldo = saldoActual + monedasGanadas;
        
        // Inyectamos el nuevo balance al Map global
        economiaGlobal.set(userId, nuevoSaldo);
        
        // Forzamos la escritura inmediata en el disco persistente de Render
        guardarBanco();

        // Activamos el cooldown para este usuario
        cooldownsTrabajo.set(userId, ahora);

        // Responder al usuario con un diseño limpio
        await interaction.reply({
            content: `💼 **¡Chamba Terminada Exitosamente!**\n\n🛠️ **Trabajo realizado:** *${chambaElegida}*\n🪙 **Ganancia neta:** \`+${monedasGanadas} monedas\`\n💰 **Balance total en Billetera:** \`${nuevoSaldo} monedas\``
        });
    }
};