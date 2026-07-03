const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
const path = require('path');

// ==========================================
// 🛡️ IMPORTACIÓN CON FUNCIÓN DE GUARDADO PERMANENTE
// ==========================================
const { economiaGlobal, guardarBanco } = require(path.join(process.cwd(), 'banco.js'));

const cooldownsImagine = new Collection();
const usosImagineDiarios = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('imagine')
        .setDescription('Genera imágenes asombrosas usando Inteligencia Artificial 🎨')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => 
            option.setName('prompt')
                .setDescription('Describe detalladamente la imagen que quieres crear')
                .setRequired(true)
        )
        .addStringOption(option => 
            option.setName('estilo')
                .setDescription('Elige el estilo visual para tu imagen')
                .setRequired(false)
                .addChoices(
                    { name: '⛩️ Anime / Manga Style', value: 'anime' },
                    { name: '🌆 Cyberpunk / Neon City', value: 'cyberpunk' },
                    { name: '📸 Fotorrealismo Ultra', value: 'realistic' },
                    { name: '🧱 Render 3D (Estilo Roblox/Minecraft)', value: '3d' }
                )
        )
        .addStringOption(option =>
            option.setName('formato')
                .setDescription('Elige la relación de aspecto de la imagen')
                .setRequired(false)
                .addChoices(
                    { name: '🔲 Cuadrado (1:1) - Ideal para Perfil', value: '11' },
                    { name: '🖥️ Horizontal (16:9) - Fondo de PC', value: '169' },
                    { name: '📱 Vertical (9:16) - Fondo de Celular', value: '916' }
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const promptUsuario = interaction.options.getString('prompt');
        const estiloElegido = interaction.options.getString('estilo') || 'defecto';
        const formatoElegido = interaction.options.getString('formato') || '11';

        // Inicializar billetera en el banco permanente si es nuevo
        if (!economiaGlobal.has(userId)) {
            economiaGlobal.set(userId, 0);
            guardarBanco();
        }

        // ==========================================
        // ⏳ COOLDOWN INTEGRADO (30 segundos)
        // ==========================================
        if (cooldownsImagine.has(userId)) {
            const tiempoExpiracion = cooldownsImagine.get(userId) + 30000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(0);
                return interaction.reply({ content: `⏳ **Foco!** Espera **${restante}s** para procesar otra imagen.`, ephemeral: true });
            }
        }

        // ==========================================
        // 🤬 FILTRO BÁSICO ANTI-ANTOJADOS (NSFW)
        // ==========================================
        const promptFiltro = promptUsuario.toLowerCase();
        const nsfwWords = ['porno', 'porn', 'hentai', 'naked', 'sex', 'xxx', 'semen', 'pene', 'tits', 'boobs'];
        if (nsfwWords.some(word => promptFiltro.includes(word))) {
            return interaction.reply({ content: '🚨 **Seguridad Lumina:** Términos restringidos detectados. Generación cancelada.', ephemeral: true });
        }

        // ==========================================
        // 📊 CONTROL DE USOS DIARIOS
        // ==========================================
        if (!usosImagineDiarios.has(userId)) {
            usosImagineDiarios.set(userId, { cantidad: 0, reiniciaEn: ahora + (24 * 60 * 60 * 1000) });
        }

        const datosUso = usosImagineDiarios.get(userId);
        if (ahora > datosUso.reiniciaEn) {
            datosUso.cantidad = 0;
            datosUso.reiniciaEn = ahora + (24 * 60 * 60 * 1000);
        }

        let cobroMonedas = false;
        let monedasActuales = economiaGlobal.get(userId) || 0;

        if (datosUso.cantidad >= 5) {
            const costoImagenExtra = 75; 
            if (monedasActuales < costoImagenExtra) {
                return interaction.reply({ content: `❌ Agotaste tus 5 diseños gratis. Necesitas **75 monedas** (Tienes: \`${monedasActuales}\`).`, ephemeral: true });
            } else {
                cobroMonedas = true;
            }
        }

        // Defer Reply para evitar errores de Discord mientras carga
        await interaction.deferReply();

        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 75);
            guardarBanco(); // 💾 Guardar cobro en JSON
        } else {
            datosUso.cantidad += 1;
            usosImagineDiarios.set(userId, datosUso);
        }
        cooldownsImagine.set(userId, ahora);

        // ==========================================
        // 🔮 INYECTOR DE PROMPTS Y ESTILOS
        // ==========================================
        let promptFinal = promptUsuario;
        if (estiloElegido === 'anime') promptFinal += ", anime digital artwork, colorful, masterpiece";
        if (estiloElegido === 'cyberpunk') promptFinal += ", cyberpunk concept art, bright neon reflections";
        if (estiloElegido === 'realistic') promptFinal += ", highly detailed photographic style, cinematic, 8k raw photo";
        if (estiloElegido === '3d') promptFinal += ", blocky 3d render, voxel game style art";

        // 📐 Resoluciones ultra-compatibles
        let width = 1024;
        let height = 1024;
        if (formatoElegido === '169') { width = 1024; height = 576; }
        if (formatoElegido === '916') { width = 576; height = 1024; }

        const semillaAlAzar = Math.floor(Math.random() * 99999); 
        
        // ==========================================
        // 🛠️ MECANISMO DE RESPALDO AUTOMÁTICO (Fallback)
        // ==========================================
        // URL Primaria con motor FLUX integrado
        const urlFlux = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptFinal)}?width=${width}&height=${height}&seed=${semillaAlAzar}&nologo=true&private=true&enhance=false&model=flux`;
        
        // URL de Respaldo por si Flux se colapsa
        const urlTurbo = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptFinal)}?width=${width}&height=${height}&seed=${semillaAlAzar}&nologo=true&private=true&enhance=false&model=turbo`;

        const saldoFinalBilletera = economiaGlobal.get(userId) || 0;
        let estatusBilletera = `🪙 Billetera: \`${saldoFinalBilletera} mon.\``;
        let estatusUsos = cobroMonedas ? `🔋 Imagen Premium (-75 🪙)` : `📊 Diseños Hoy: ${datosUso.cantidad}/5`;

        const embed = new EmbedBuilder()
            .setTitle('🖼️ [Ver Imagen Completa en Navegador]')
            .setURL(urlFlux) 
            .setDescription(`**Prompt:** *${promptUsuario}*\n**Estilo:** \`${estiloElegido.toUpperCase()}\``)
            .setImage(urlFlux) // Intentamos con Flux primero
            .setColor("#A020F0")
            .setFooter({ text: `🎨 LuminaJS | ${estatusUsos} | ${estatusBilletera}` });

        try {
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.warn("⚠️ Error en motor Flux, activando fallback...");
            // Protocolo de emergencia: Reintentamos el editReply inyectando el motor espejo Turbo
            try {
                embed.setImage(urlTurbo);
                embed.setFooter({ text: `🔄 [Modo Fallback Activo] | ${estatusUsos} | ${estatusBilletera}` });
                await interaction.editReply({ embeds: [embed] });
            } catch (failAll) {
                // Si colapsa todo el backend externo, devolvemos el dinero
                if (cobroMonedas) {
                    economiaGlobal.set(userId, monedasActuales);
                    guardarBanco();
                } else {
                    datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
                }
                console.error("Error definitivo en Pollinations:", failAll);
                await interaction.editReply("⚠️ **Fallo Crítico de Red:** Los servidores de diseño están saturados en este momento. Tu dinero está a salvo.");
            }
        }
    }
};