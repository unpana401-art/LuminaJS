const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
const path = require('path');

// ==========================================
// 🛡️ IMPORTACIÓN ABSOLUTA DESDE LA RAÍZ (banco.js)
// ==========================================
const { economiaGlobal } = require(path.join(process.cwd(), 'banco.js'));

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
        )
        .addStringOption(option =>
            option.setName('iluminacion')
                .setDescription('Elige la atmósfera de luz para el lienzo')
                .setRequired(false)
                .addChoices(
                    { name: '🌅 Hora Dorada (Golden Hour / Sunset)', value: 'golden' },
                    { name: '🩻 Luz Cinematográfica Oscura / Misterio', value: 'dark' },
                    { name: '🔮 Luces de Neón Cyber/Synthwave', value: 'neon' },
                    { name: '☀️ Luz Natural de Estudio Súper Limpia', value: 'studio' }
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const promptUsuario = interaction.options.getString('prompt');
        const estiloElegido = interaction.options.getString('estilo') || 'defecto';
        const formatoElegido = interaction.options.getString('formato') || '11';
        const ilumElegida = interaction.options.getString('iluminacion') || 'defecto';

        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

        // ==========================================
        // ⏳ COOLDOWN INTEGRADO (30 segundos)
        // ==========================================
        if (cooldownsImagine.has(userId)) {
            const tiempoExpiracion = cooldownsImagine.get(userId) + 30000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(0);
                return interaction.reply({ 
                    content: `⏳ **Generador sobrecalentado:** Espera **${restante}s** para procesar otra imagen.`, 
                    ephemeral: true 
                });
            }
        }

        // ==========================================
        // 🤬 FILTRO BÁSICO ANTI-ANTOJADOS EN IMÁGENES
        // ==========================================
        const promptFiltro = promptUsuario.toLowerCase();
        const nsfwWords = ['porno', 'porn', 'hentai', 'naked', 'desnuda', 'desnudo', 'sex', 'xxx', 'semen', 'pene', 'tits', 'boobs'];
        if (nsfwWords.some(word => promptFiltro.includes(word))) {
            return interaction.reply({
                content: '🚨 **Seguridad Lumina:** Se detectaron términos restringidos en el prompt de arte. Generación cancelada.',
                ephemeral: true
            });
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
        let monedasActuales = economiaGlobal.get(userId);

        if (datosUso.cantidad >= 5) {
            const costoImagenExtra = 75; 
            if (monedasActuales < costoImagenExtra) {
                return interaction.reply({ 
                    content: `❌ **Límite de Arte Alcanzado:** Agotaste tus 5 imágenes gratis de hoy.\n🪙 Necesitas **${costoImagenExtra} monedas** para revelar una imagen extra (Tienes: \`${monedasActuales}\`). ¡Chambea en \`/trabajar\`!`, 
                    ephemeral: true 
                });
            } else {
                cobroMonedas = true;
            }
        }

        // Deferimos la respuesta ya que la IA toma su tiempo construyendo los pixeles
        await interaction.deferReply();

        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 75);
        } else {
            datosUso.cantidad += 1;
            usosImagineDiarios.set(userId, datosUso);
        }
        cooldownsImagine.set(userId, ahora);

        // ==========================================
        // 🔮 INYECTOR DE PARÁMETROS, ESTILOS Y LUZ
        // ==========================================
        let promptFinal = promptUsuario;
        let tagsCalidad = ", highly detailed, digital art, 8k resolution, masterpiece";

        const suerteCalidad = Math.floor(Math.random() * 100) + 1;
        if (suerteCalidad >= 85) {
            tagsCalidad += ", award winning illustration, photorealistic textures, volumetric physics lighting";
        }

        if (estiloElegido === 'anime') {
            promptFinal += `${tagsCalidad}, makoto shinkai style, vibrant anime aesthetics, studio ghibli, detailed lines`;
        } else if (estiloElegido === 'cyberpunk') {
            promptFinal += `${tagsCalidad}, cyberpunk 2077 theme, synthwave, dark retro-futurism cityscape`;
        } else if (estiloElegido === 'realistic') {
            promptFinal += `${tagsCalidad}, shot on 35mm lens, dslr, cinematic lighting, ultra-realistic, hyper-detailed`;
        } else if (estiloElegido === '3d') {
            promptFinal += `${tagsCalidad}, isometric 3d blocky style, cute voxel art, blender render, game asset design`;
        } else {
            promptFinal += tagsCalidad;
        }

        if (ilumElegida === 'golden') promptFinal += ", cinematic golden hour sun rays, warm lighting";
        if (ilumElegida === 'dark') promptFinal += ", dark moody atmosphere, dramatic shadows, chiascuro style";
        if (ilumElegida === 'neon') promptFinal += ", cyber neon glow, cyberpunk purple and cyan reflections";
        if (ilumElegida === 'studio') promptFinal += ", professional studio lighting, clean soft background shadows";

        // ==========================================
        // 📏 RESOLUCIÓN ULTRA-COMPATIBLE REPARADA
        // ==========================================
        let width = 1024;
        let height = 1024;

        if (formatoElegido === '169') {
            width = 1024;
            height = 576;  // Relación 16:9 ultra ligera
        } else if (formatoElegido === '916') {
            width = 576;   // Relación 9:16 ultra ligera
            height = 1024;
        }

        const promptCodificado = encodeURIComponent(promptFinal);
        const semillaAlAzar = Math.floor(Math.random() * 999999); 

        // ==========================================
        // 🔄 ENRUTAMIENTO INTELIGENTE (URL PRINCIPAL + RESPALDO)
        // ==========================================
        // URL Primaria con motor FLUX integrado para máxima velocidad
        const urlPrincipal = `https://image.pollinations.ai/prompt/${promptCodificado}?width=${width}&height=${height}&nologo=true&seed=${semillaAlAzar}&model=flux`;
        
        // URL de Respaldo por si el subdominio principal rechaza peticiones masivas
        const urlRespaldo = `https://image.pollinations.ai/prompt/${promptCodificado}?width=${width}&height=${height}&nologo=true&seed=${semillaAlAzar}&model=turbo`;

        // ==========================================
        // 📊 CONSTRUCCIÓN DEL EMBED
        // ==========================================
        let textoCalidad = suerteCalidad >= 85 ? "⭐ ¡OBRA MAESTRA EXTRA DETALLADA GENERADA! ⭐" : "🎨 Lienzo renderizado con éxito.";
        let estatusBilletera = `🪙 Billetera: \`${economiaGlobal.get(userId)}\``;
        let estatusUsos = cobroMonedas ? `🔋 Imagen Premium (-75 🪙)` : `📊 Diseños Hoy: ${datosUso.cantidad}/5`;

        const embed = new EmbedBuilder()
            .setTitle('✨ Lumina AI Imaginó:')
            .setDescription(`**Prompt:** *${promptUsuario}*\n**Estilo:** \`${estiloElegido.toUpperCase()}\` | **Formato:** \`${formatoElegido === '11' ? '1:1 (Cuadrado)' : formatoElegido === '169' ? '16:9 (Horizontal)' : '9:16 (Vertical)'}\` | **Luz:** \`${ilumElegida.toUpperCase()}\``)
            .setImage(urlPrincipal) // Intentamos cargar el motor Flux primero
            .setColor(suerteCalidad >= 85 ? "#FFD700" : "#A020F0")
            .setFooter({ text: `${textoCalidad} | ${estatusUsos} | ${estatusBilletera}` });

        try {
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            console.warn("⚠️ Error en motor principal, activando protocolo de respaldo...");
            
            // Si el motor primario falla, reintentamos el reply inyectando la URL espejo secundaria
            try {
                embed.setImage(urlRespaldo);
                embed.setFooter({ text: `🔄 [Modo Respaldo Activo] | ${estatusUsos} | ${estatusBilletera}` });
                await interaction.editReply({ embeds: [embed] });
            } catch (failAll) {
                // Devolución total del dinero si colapsan todas las redes de la API externa
                if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
                else datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
                usosImagineDiarios.set(userId, datosUso);
                
                console.error("Error definitivo en Pollinations:", failAll);
                await interaction.editReply("⚠️ **Fallo Crítico de Red:** Los servidores de la API de diseño están saturados en este momento. Tus monedas/usos diarios no han sido cobrados.");
            }
        }
    }
};