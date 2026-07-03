const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
// 🏦 IMPORTACIÓN CENTRALIZADA: Conexión limpia al banco central
const { economiaGlobal } = require('./banco.js');

const cooldownTrabajo = new Collection();
const rachaTrabajo = new Collection(); 
const xpUsuario = new Collection(); // 🌟 NUEVO: Guarda el nivel y XP de los usuarios

// Función interna para calcular el Rango según el nivel
function obtenerRango(nivel) {
    if (nivel >= 20) return "👑 Principal Tech Lead";
    if (nivel >= 12) return "💻 Senior Engineer";
    if (nivel >= 5) return "⚙️ Mid-Level Developer";
    return "🌱 Junior Coder";
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('trabajar')
        .setDescription('Elige una profesión tecnológica y gana monedas Lumina 🪙')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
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
        const tiempoEspera = 45 * 1000; // Cooldown de 45s
        const empleo = interaction.options.getString('empleo');

        // ⏳ CONTROL DE COOLDOWN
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

        // Inicializar economía si no existe
        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

        // 🌟 SISTEMA DE NIVELES Y XP
        if (!xpUsuario.has(userId)) {
            xpUsuario.set(userId, { xp: 0, nivel: 1 });
        }
        let perfilXp = xpUsuario.get(userId);

        // 🔥 SISTEMA DE RACHAS (COMBO)
        let datosRacha = rachaTrabajo.get(userId) || { combo: 0, ultimoTrabajo: 0 };
        if (ahora - datosRacha.ultimoTrabajo < 180000) {
            datosRacha.combo = Math.min(datosRacha.combo + 1, 5);
        } else {
            datosRacha.combo = 1;
        }
        datosRacha.ultimoTrabajo = ahora;
        rachaTrabajo.set(userId, datosRacha);

        // 🎰 ALGORITMO DE SUERTE Y PROBABILIDADES
        const dadoSuerte = Math.floor(Math.random() * 100) + 1;
        let pagoBase = Math.floor(Math.random() * (35 - 15 + 1)) + 15; 
        let xpGanada = Math.floor(Math.random() * (25 - 10 + 1)) + 10; // Gana entre 10 y 25 de XP
        let tituloEmbed = "";
        let descripcionEmbed = "";
        let colorEmbed = "#00FF00";

        // Multiplicadores matemáticos (Combo + Bono de nivel pasivo)
        let multiplicadorCombo = 1 + (datosRacha.combo * 0.1); 
        let bonoNivel = perfilXp.nivel * 2; // +2 monedas fijas extra por cada nivel que tengas
        let pagoFinal = Math.floor(pagoBase * multiplicadorCombo) + bonoNivel;

        // ==========================================
        // 🧠 HISTORIAS POR EMPLEO Y DADO DE SUERTE
        // ==========================================
        if (dadoSuerte <= 12) {
            // 💀 FALLO CRÍTICO (12% de probabilidad)
            pagoFinal = 0;
            xpGanada = 5; // Solo ganas 5 de XP por mala suerte
            datosRacha.combo = 0; 
            rachaTrabajo.set(userId, datosRacha);
            colorEmbed = "#FF0000";
            tituloEmbed = "❌ ERROR COMPILACIÓN / CRASH DETECTADO";

            const fallos = {
                python: "Se te olvidó cerrar un paréntesis en un bucle `while` infinito en Pydroid 3. Tu cel se calentó tanto que tuviste que reiniciarlo.",
                backend: "Subiste un parche con bugs a producción en Render. El servidor se cayó por 2 horas y tu jefe te obligó a hacer horas nalga gratis.",
                cyber: "Intentaste hacer un exploit rápido pero dejaste tu IP pública expuesta. El firewall del nodo te detectó y te bloqueó.",
                ai: "Le metiste un prompt tan contradictorio a la IA que rompió en un bucle recursivo y empezó a responder puras incoherencias."
            };
            descripcionEmbed = fallos[empleo];

        } else if (dadoSuerte >= 88) {
            // 🌟 ÉXITO CRÍTICO (12% de probabilidad)
            pagoFinal = Math.floor(pagoFinal * 2);
            xpGanada = Math.floor(xpGanada * 1.5);
            colorEmbed = "#FFD700"; 
            tituloEmbed = "⭐ SCRIPT OPTIMIZADO AL 100% / BONO EXTRA";

            const exitos = {
                python: "Diseñaste un algoritmo de optimización de memoria tan limpio que tu script corre en el cel a 120 FPS estables. ¡Un cliente premium te compró el código!",
                backend: "Lograste configurar una base de datos distribuida con latencia menor a 2ms. El servidor en Render vuela. ¡Bono masivo!",
                cyber: "Detectaste una vulnerabilidad crítica tipo Zero-Day en el mainframe del banco. Te pagaron una recompensa gigante de forma anónima.",
                ai: "Lograste entrenar un modelo local de Llama para que resuelva problemas de física cuántica sin alucinar nada. ¡Eres el prompt master!"
            };
            descripcionEmbed = exitos[empleo] + `\n\n🎁 **¡BONO CRÍTICO x2 DE MONEDAS!**`;

        } else {
            // 👍 JORNADA NORMAL
            tituloEmbed = "💻 JORNADA LABORAL COMPLETADA";
            const jornadas = {
                python: `Compilaste módulos matemáticos en tu terminal móvil de Pydroid 3. Automatizaste tres scripts pesados y cobraste tu comisión.`,
                backend: `Revisaste los logs del bot, limpiaste variables de la RAM que causaban fugas y subiste la actualización limpia a Render.`,
                cyber: `Hiciste una auditoría preventiva de puertos, descifraste dos cadenas sospechosas en Base64 en la red y parchaste el cortafuegos.`,
                ai: `Ajustaste los system prompts del comando preguntar para refinar el Modo Sarcástico. LuminaJS ahora es un 15% más rápida.`
            };
            descripcionEmbed = jornadas[empleo];
        }

        // --- PROCESAR EXPERIENCIA Y SUBIDA DE NIVEL ---
        perfilXp.xp += xpGanada;
        const xpNecesaria = perfilXp.nivel * 100; // Cada nivel pide 100 más (Nivel 1 = 100XP, Nivel 2 = 200XP...)
        let subioNivel = false;

        if (perfilXp.xp >= xpNecesaria) {
            perfilXp.xp -= xpNecesaria;
            perfilXp.nivel += 1;
            subioNivel = true;
        }
        xpUsuario.set(userId, perfilXp);

        // Guardar saldo final en el banco en RAM
        const saldoAnterior = economiaGlobal.get(userId) || 0;
        economiaGlobal.set(userId, saldoAnterior + pagoFinal);
        cooldownTrabajo.set(userId, ahora);

        // Mensaje extra si subió de nivel
        if (subioNivel) {
            descripcionEmbed += `\n\n🎉 **¡LEVEL UP!** Has subido al **Nivel ${perfilXp.nivel}** y tu rango ahora es **${obtenerRango(perfilXp.nivel)}**. ¡Tus bonos permanentes aumentaron!`;
            colorEmbed = "#00FFFF"; // Color cian de nivel
        }

        // ==========================================
        // 📊 RENDERIZACIÓN DEL EMBED
        // ==========================================
        const embed = new EmbedBuilder()
            .setTitle(tituloEmbed)
            .setDescription(`${descripcionEmbed}\n\n` +
                            `🪙 **Pago de esta jornada:** \`+${pagoFinal} monedas\` *(Bono nivel: +${bonoNivel}🪙)*\n` +
                            `✨ **Experiencia:** \`+${xpGanada} XP\` *(Progreso: ${perfilXp.xp}/${perfilXp.nivel * 100} XP)*\n` +
                            `🔥 **Racha de combo:** \`x${multiplicadorCombo.toFixed(1)}\`\n` +
                            `💰 **Saldo neto en billetera:** \`${saldoAnterior + pagoFinal} monedas\``)
            .setColor(colorEmbed)
            .setFooter({ text: `Rango: ${obtenerRango(perfilXp.nivel)} | Nivel ${perfilXp.nivel}` });

        return interaction.reply({ embeds: [embed] });
    }
};