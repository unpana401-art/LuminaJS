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

        // Inicializar billetera si entra por primera vez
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
        let monedasActuales = economiaGlobal.get(userId); // 🛠️ CORREGIDO EL ENREDO DE VARIABLES VARIABLES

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

        await interaction.deferReply();

        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 75);
        } else {
            datosUso.cantidad += 1;
            usosImagineDiarios.set(userId, datosUso);
        }
        cooldownsImagine.set(userId, ahora);

        // ==========================================
        // 🔮 CONSTRUCCIÓN DEL PROMPT Y PARÁMETROS
        // ==========================================
        let promptFinal = promptUsuario;

        if (estiloElegido === 'anime') promptFinal += ", anime style, illustration, masterpiece";
        if (estiloElegido === 'cyberpunk') promptFinal += ", cyberpunk aesthetic, neon lights";
        if (estiloElegido === 'realistic') promptFinal += ", cinematic photograph, hyperrealistic, 8k";
        if (estiloElegido === '3d') promptFinal += ", 3d render, blocky voxel style";

        if (ilumElegida === 'golden') promptFinal += ", golden hour lighting";
        if (ilumElegida === 'dark') promptFinal += ", dark moody shadows";
        if (ilumElegida === 'neon') promptFinal += ", vibrant neon glow";
        if (ilumElegida === 'studio') promptFinal += ", bright studio light";

        // 📏 Resoluciones Ultra-Compatibles
        let width = 1024;
        let height = 1024;

        if (formatoElegido === '169') { width = 1024; height = 576; }
        if (formatoElegido === '916') { width = 576; height = 1024; }

        const semillaAlAzar = Math.floor(Math.random() * 999999); 
        
        // ==========================================
        // 🛠️ URL REESTRUCTURADA CON SOPORTE COMPLETO FLUX
        // ==========================================
        const urlLimpia = `https://image.pollinations.ai/p/${encodeURIComponent(promptFinal)}?width=${width}&height=${height}&seed=${semillaAlAzar}&nofeed=true&nologo=true&model=flux`;

        // ==========================================
        // 📊 CONSTRUCCIÓN DEL EMBED CON ACTUALIZACIÓN REAL
        // ==========================================
        // Volvemos a extraer el valor después del posible cobro de 75 monedas
        const saldoFinalBilletera = economiaGlobal.get(userId) || 0;
        
        let estatusBilletera = `🪙 Billetera: \`${saldoFinalBilletera} mon.\``;
        let estatusUsos = cobroMonedas ? `🔋 Imagen Premium (-75 🪙)` : `📊 Diseños Hoy: ${datosUso.cantidad}/5`;

        const embed = new EmbedBuilder()
            .setTitle('✨ Haz clic aquí para descargar tu imagen si no carga en el recuadro')
            .setURL(urlLimpia) 
            .setDescription(`**Prompt:** *${promptUsuario}*\n**Estilo:** \`${estiloElegido.toUpperCase()}\` | **Formato:** \`${formatoElegido}\``)
            .setImage(urlLimpia)
            .setColor("#A020F0")
            .setFooter({ text: `🎨 Lienzo procesado con éxito | ${estatusUsos} | ${estatusBilletera}` });

        try {
            await interaction.editReply({ embeds: [embed] });
        } catch (error) {
            // Reversión limpia en caso de crash masivo
            if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
            else datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
            usosImagineDiarios.set(userId, datosUso);
            
            console.error("Error en Pollinations:", error);
            await interaction.editReply("⚠️ Los servidores de arte están demasiado saturados. Intenta de nuevo en unos minutos.");
        }
    }
};