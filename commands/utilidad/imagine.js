const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
// Importamos la economía centralizada desde el banco
const { economiaGlobal } = require('../../banco.js'); // Ajusta la ruta (../ o ../../) según tus carpetas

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
        // 🎨 MEJORA: SELECCIÓN DE ESTILO ARTÍSTICO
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
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const promptUsuario = interaction.options.getString('prompt');
        const estiloElegido = interaction.options.getString('estilo') || 'defecto';

        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

        // ⏳ COOLDOWN INTEGRADO (30 segundos para no saturar la API de imágenes)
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

        // 📊 CONTROL DE USOS DIARIOS (Límite de 5 imágenes gratis al día)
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
            const costoImagenExtra = 75; // Cuesta un poco más que una pregunta normal
            if (monedasActuales < costoImagenExtra) {
                return interaction.reply({ 
                    content: `❌ **Límite de Arte Alcanzado:** Agotaste tus 5 imágenes gratis de hoy.\n🪙 Necesitas **${costoImagenExtra} monedas** para revelar una imagen extra (Tienes: \`${monedasActuales}\`). ¡Chambea en \`/trabajar\`!`, 
                    ephemeral: true 
                });
            } else {
                cobroMonedas = true;
            }
        }

        // Activamos el diferido porque las APIs de imagen tardan un par de segundos en procesar
        await interaction.deferReply();

        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 75);
        } else {
            datosUso.cantidad += 1;
            usosImagineDiarios.set(userId, datosUso);
        }
        cooldownsImagine.set(userId, ahora);

        // ==========================================
        // 🔮 SISTEMA INYECTOR DE ESTILOS Y CALIDAD
        // ==========================================
        let promptFinal = promptUsuario;
        let sufijoCalidad = ", highly detailed, digital art, 8k resolution, masterpiece";

        // Probabilidad del 15% de que salga una "Obra Maestra Cósmica" (Bono de prompt en secreto)
        const suerteCalidad = Math.floor(Math.random() * 100) + 1;
        if (suerteCalidad >= 85) {
            sufijoCalidad += ", volumetric lighting, award winning illustration, photorealistic textures";
        }

        // Aplicamos los estilos según lo seleccionado en el menú interactivo
        if (estiloElegido === 'anime') {
            promptFinal += `${sufijoCalidad}, makoto shinkai style, vibrant anime aesthetics, studio ghibli, detailed lines`;
        } else if (estiloElegido === 'cyberpunk') {
            promptFinal += `${sufijoCalidad}, cyberpunk 2077 theme, synthwave, neon glowing lights, dark retro-futurism cityscape`;
        } else if (estiloElegido === 'realistic') {
            promptFinal += `${sufijoCalidad}, shot on 35mm lens, dslr, cinematic lighting, ultra-realistic, hyper-detailed skin`;
        } else if (estiloElegido === '3d') {
            promptFinal += `${sufijoCalidad}, isometric 3d blocky style, cute voxel art, blender render, game asset design`;
        } else {
            promptFinal += sufijoCalidad; // Estilo por defecto
        }

        // ==========================================
        // 🛠️ FIX DE URL: CODIFICACIÓN ABSOLUTA
        // ==========================================
        // encodeURIComponent convierte espacios en %20, acentos y emojis en código web para que no rompan la imagen
        const promptCodificado = encodeURIComponent(promptFinal);
        const semillaAlAzar = Math.floor(Math.random() * 999999); // Cambia la semilla para que no repita la misma imagen exacta
        const urlImagenApi = `https://image.pollinations.ai/prompt/${promptCodificado}?width=1024&height=1024&nologo=true&seed=${semillaAlAzar}`;

        // ==========================================
        // 📊 CONSTRUCCIÓN DEL EMBED CON LA IMAGEN
        // ==========================================
        let textoCalidad = suerteCalidad >= 85 ? "⭐ ¡OBRA MAESTRA EXTRA DETALLADA DETECTADA! ⭐" : "🎨 Renderizado completado con éxito.";
        let estatusBilletera = `🪙 Billetera: \`${economiaGlobal.get(userId)}\``;
        let estatusUsos = cobroMonedas ? `🔋 Imagen Extra (-75 🪙)` : `📊 Diseños Hoy: ${datosUso.cantidad}/5`;

        const embed = new EmbedBuilder()
            .setTitle('✨ Lumina AI Imaginó:')
            .setDescription(`**Prompt original:** *${promptUsuario}*\n**Estilo aplicado:** \`${estiloElegido.toUpperCase()}\``)
            .setImage(urlImagenApi) // Aquí inyectamos la URL ya codificada y reparada
            .setColor(suerteCalidad >= 85 ? "#FFD700" : "#A020F0") // Dorado si es obra maestra, morado si es estándar
            .setFooter({ text: `${textoCalidad} | ${estatusUsos} | ${estatusBilletera}` });

        try {
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            // Reversión de cobros por si se cae el canal de Discord
            if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
            else datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
            usosImagineDiarios.set(userId, datosUso);
            
            console.error("Error al enviar el embed de imagen:", error);
            await interaction.editReply("⚠️ No se pudo renderizar el cuadro del lienzo en Discord. Intenta simplificando el prompt.");
        }
    }
};