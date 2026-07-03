const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
// Importamos la colección compartida desde preguntar.js
const { economiaGlobal } = require('./preguntar.js');

const cooldownTrabajo = new Collection();
const rachaTrabajo = new Collection(); // Guarda la racha de combos del usuario

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trabajar')
        .setDescription('Elige una profesión tecnológica y gana monedas Lumina 🪙')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        // 🛠️ AGREGAMOS SELECCIÓN DE PROFESIÓN
        .addStringOption(option => 
            option.setName('empleo')
                .setDescription('¿En qué área quieres chambear hoy?')
                .setRequired(true)
                .addChoices(
                    { name: '🐍 Python Developer (Pydroid Specialist)', value: 'python' },
                    { name: '🌐 Backend Engineer (Render Deployer)', value: 'backend' },
                    { name: '🛡️ Cyber Security Specialist (Ethical Hacker)', value: 'cyber' },
                    { name: '♟️ AI Prompt Engineer (Lumina Trainer)', value: 'ai' }
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const tiempoEspera = 45 * 1000; // Cooldown de 45 segundos para balancear la economía
        const empleo = interaction.options.getString('empleo');

        // ⏳ CONTROL DE COOLDOWN AVANZADO
        if (cooldownTrabajo.has(userId)) {
            const expiracion = cooldownTrabajo.get(userId) + tiempoEspera;
            if (ahora < expiracion) {
                const restante = ((expiracion - ahora) / 1000).toFixed(0);
                return interaction.reply({ 
                    content: `⏳ **Línea de producción saturada:** Tus servidores se están enfriando. Espera **${restante}s** para la siguiente jornada.`, 
                    ephemeral: true 
                });
            }
        }

        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

        // 🔥 SISTEMA DE RACHAS (COMBO)
        // Si el usuario vuelve a trabajar antes de 3 minutos, mantiene su racha de multiplicador
        let datosRacha = rachaTrabajo.get(userId) || { combo: 0, ultimoTrabajo: 0 };
        if (ahora - datosRacha.ultimoTrabajo < 180000) {
            datosRacha.combo = Math.min(datosRacha.combo + 1, 5); // Máximo combo de x5
        } else {
            datosRacha.combo = 1; // Se reinicia si tardó mucho
        }
        datosRacha.ultimoTrabajo = ahora;
        rachaTrabajo.set(userId, datosRacha);

        // 🎰 ALGORITMO DE PROBABILIDAD DE ÉXITO (Dados virtuales de 1 a 100)
        const dadoSuerte = Math.floor(Math.random() * 100) + 1;
        let pagoBase = Math.floor(Math.random() * (35 - 15 + 1)) + 15; // Pago base entre 15 y 35
        let tituloEmbed = "";
        let descripcionEmbed = "";
        let colorEmbed = "#00FF00";

        // Multiplicador matemático por combo
        let multiplicador = 1 + (datosRacha.combo * 0.1); // Cada combo añade +10% de ganancia
        let pagoFinal = Math.floor(pagoBase * multiplicador);

        // ==========================================
        // 🧠 BANCO DE HISTORIAS POR EMPLEO Y SUERTE
        // ==========================================
        if (dadoSuerte <= 12) {
            // 💀 FALLO CRÍTICO (12% de probabilidad): No gana nada o pierde un poquito por bugs
            pagoFinal = 0;
            datosRacha.combo = 0; // Rompe la racha
            rachaTrabajo.set(userId, datosRacha);
            colorEmbed = "#FF0000";
            tituloEmbed = "❌ ERROR COMPILACIÓN / CRASH DETECTADO";

            const fallos = {
                python: "Se te olvidó cerrar un paréntesis en un bucle `while` infinito en Pydroid 3. Tu cel se calentó tanto que tuviste que reiniciarlo. No facturaste nada.",
                backend: "Subiste un parche con bugs a producción en Render. El servidor se cayó por 2 horas y tu jefe te obligó a hacer horas nalga gratis resolviendo el desastre.",
                cyber: "Intentaste hacer un exploit rápido pero dejaste tu IP pública expuesta. El firewall te detectó, te baneó del nodo y pasaste la noche borrando tus huellas.",
                ai: "Le metiste un prompt tan contradictorio a la IA que rompió en un bucle recursivo y empezó a responder con puros emojis de payaso. Te suspendieron los créditos."
            };
            descripcionEmbed = fallos[empleo];

        } else if (dadoSuerte >= 88) {
            // 🌟 ÉXITO CRÍTICO (12% de probabilidad): Gana el doble
            pagoFinal = Math.floor(pagoFinal * 2);
            colorEmbed = "#FFD700"; // Dorado
            tituloEmbed = "⭐ ASCENSO / SCRIPT OPTIMIZADO AL 100%";

            const exitos = {
                python: "Diseñaste un algoritmo de optimización de memoria tan limpio que tu script corre en el cel a 120 FPS estables. ¡Un cliente internacional te compró el código!",
                backend: "Lograste configurar una base de datos distribuida con latencia menor a 2ms usando JavaScript puro. El servidor en Render vuela. Te dieron un súper bono.",
                cyber: "Detectaste una vulnerabilidad crítica tipo Zero-Day en el mainframe del banco central. Te pagaron la recompensa de recompensas de forma anónima.",
                ai: "Lograste entrenar un modelo local de Llama para que resuelva problemas de física cuántica sin alucinar nada. La comunidad te coronó como el prompt master."
            };
            descripcionEmbed = exitos[empleo] + `\n\n🎁 **¡BONO CRÍTICO x2 DE MONEDAS!**`;

        } else {
            // 👍 JORNADA NORMAL
            tituloEmbed = "💻 JORNADA LABORAL COMPLETADA Fine";
            const jornadas = {
                python: `Compilaste módulos matemáticos en tu terminal móvil. Automatizaste tres tareas escolares pesadas y recibiste tu comisión por software.`,
                backend: `Revisaste los logs del bot, limpiaste variables globales que causaban fugas de memoria en la RAM y subiste la actualización limpia a la nube.`,
                cyber: `Hiciste una auditoría preventiva de puertos. Descifraste dos cadenas en Base64 sospechosas en la red y parchaste el firewall.`,
                ai: `Ajustaste los system prompts del comando preguntar para refinar el Modo Sarcástico. LuminaJS ahora es un 15% más ingeniosa.`
            };
            descripcionEmbed = jornadas[empleo];
        }

        // Guardar saldo final en la RAM compartida
        const saldoAnterior = economiaGlobal.get(userId) || 0;
        economiaGlobal.set(userId, saldoAnterior + pagoFinal);
        cooldownTrabajo.set(userId, ahora);

        // ==========================================
        // 📊 CONSTRUCCIÓN DEL EMBED INTERACTIVO
        // ==========================================
        const embed = new EmbedBuilder()
            .setTitle(tituloEmbed)
            .setDescription(`${descripcionEmbed}\n\n` +
                            `🪙 **Pago de esta jornada:** \`+${pagoFinal} monedas\`\n` +
                            `🔥 **Racha de combo actual:** \`x${multiplicador.toFixed(1)}\` ${datosRacha.combo >= 4 ? '⚡ (¡IMPARABLE!)' : ''}\n` +
                            `💰 **Saldo total en tu billetera:** \`${saldoAnterior + pagoFinal} monedas\``)
            .setColor(colorEmbed)
            .setFooter({ text: `Chambiando como: ${empleo.toUpperCase()} | Próximo turno en 45s` });

        return interaction.reply({ embeds: [embed] });
    }
};