const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
// La economía oficial se gestiona mediante Lumina Core y Neon.

const cooldownsImagine = new Collection();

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

        const economy = interaction.client.luminaCore?.economy;
        const imagineUsage = interaction.client.luminaCore?.imagineUsage;
        if (!economy || !imagineUsage) {
            return interaction.reply({
                content: '⚠️ La economía de Lumina Core no está disponible.',
                ephemeral: true
            });
        }

        // ==========================================
        // ⏳ COOLDOWN INTEGRADO (30 segundos)
        // ==========================================
        if (cooldownsImagine.has(userId)) {
            const tiempoExpiracion = cooldownsImagine.get(userId) + 30000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(0);
                return interaction.reply({ 
                    content: `⏳ **¡Foco!** Tu GPU virtual se está enfriando. Espera **${restante}s** para procesar otra imagen.`, 
                    ephemeral: true 
                });
            }
        }

        // ==========================================
        // 🤬 FILTRO BÁSICO ANTI-ANTOJADOS (NSFW)
        // ==========================================
        const promptFiltro = promptUsuario.toLowerCase();
        const nsfwWords = ['porno', 'porn', 'hentai', 'naked', 'sex', 'xxx', 'semen', 'pene', 'tits', 'boobs', 'culito', 'teta'];
        if (nsfwWords.some(word => promptFiltro.includes(word))) {
            return interaction.reply({ 
                content: '🚨 **SEGURIDAD LUMINA:** Términos restringidos o inapropiados detectados. Generación cancelada.', 
                ephemeral: true 
            });
        }

        // ==========================================
        // 📊 CONTROL PERSISTENTE DE USOS GRATIS vs PREMIUM
        // ==========================================
        await interaction.deferReply();

        let reservation;
        try {
            reservation = await imagineUsage.reserveFreeUse(userId);
        } catch (error) {
            console.error('Error al reservar uso de /imagine en Neon:', error);
            return interaction.editReply('⚠️ No se pudo consultar tu límite de imágenes en Neon. No se inició la generación.');
        }

        const costoImagenExtra = 75n;
        const monedasActuales = BigInt(await economy.getBalance(userId) ?? '0');
        if (reservation.isPremium && monedasActuales < costoImagenExtra) {
            return interaction.editReply(
                `❌ **Límite alcanzado:** Ya utilizaste tus 5 diseños gratuitos de las últimas 24 horas.\n🪙 Necesitas **75 monedas** para generar otra imagen. Tu saldo actual es **${monedasActuales}**. ¡Ve a usar \`/trabajar\`!`
            );
        }

        let cobroMonedas = reservation.isPremium;
        const freeUsageId = reservation.usageId;

        if (cobroMonedas) {
            try {
                await economy.debit(userId, 75, {
                    description: 'Generación de imagen premium de /imagine',
                    referenceId: `imagine:premium:${userId}:${Date.now()}`,
                    metadata: { source: 'imagine', type: 'premium_image' }
                });
            } catch (error) {
                console.error('Error al cobrar /imagine:', error);
                if (error.message === 'Saldo insuficiente.') {
                    return interaction.editReply('❌ Tu saldo ya no alcanza para pagar las 75 monedas.');
                }
                return interaction.editReply('⚠️ No se pudo registrar el cobro en Neon. No se inició la generación ni se descontaron monedas.');
            }
        }

        cooldownsImagine.set(userId, ahora);

        // ==========================================
        // 🔮 INYECTOR DE PROMPTS AVANZADOS Y ESTILOS
        // ==========================================
        let promptFinal = promptUsuario;

        // En el estilo predeterminado, priorizar el tema solicitado y evitar añadidos no pedidos.
        if (estiloElegido === 'defecto') {
            promptFinal += ", faithfully depict exactly the subject described by the user, keep the main subject clear and recognizable, do not add unrelated people, characters, anime elements, mascots or decorative subjects unless explicitly requested";
            if (/sistema solar|solar system/i.test(promptUsuario)) {
                promptFinal += ", scientifically accurate educational astronomy illustration, show the Sun and all eight planets in their correct order, clearly recognizable planets, outer space background, no people or characters";
            }
        }

        if (estiloElegido === 'anime') promptFinal += ", anime digital artwork, colorful, anime aesthetic, masterpiece, highly detailed";
        if (estiloElegido === 'cyberpunk') promptFinal += ", cyberpunk concept art, bright neon reflections, futuristic city, highly detailed, blade runner style";
        if (estiloElegido === 'realistic') promptFinal += ", highly detailed photographic style, cinematic lighting, 8k raw photo, realistic textures, hyperrealistic";
        if (estiloElegido === '3d') promptFinal += ", blocky 3d render style, voxel game graphics, isometric stylized voxel art, gaming design";

        // 📐 Ajustes de Resolución según formato elegido
        let width = 1024;
        let height = 1024;
        if (formatoElegido === '169') { width = 1024; height = 576; }
        if (formatoElegido === '916') { width = 576; height = 1024; }

        const semillaAlAzar = Math.floor(Math.random() * 999999); 
        
        // ==========================================
        // 🛠️ MOTOR DE GENERACIÓN FLUX CON RESPALDO (Fallback)
        // ==========================================
        // URL de Motor Primario (FLUX)
        const urlFlux = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptFinal)}?width=${width}&height=${height}&seed=${semillaAlAzar}&nologo=true&private=true&enhance=false&model=flux`;
        
        // URL de Motor Secundario (TURBO por si Flux se satura)
        const urlTurbo = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptFinal)}?width=${width}&height=${height}&seed=${semillaAlAzar}&nologo=true&private=true&enhance=false&model=turbo`;

        const saldoFinalBilletera = await economy.getBalance(userId) ?? '0';
        let estatusBilletera = `🪙 Billetera: \`${saldoFinalBilletera} mon.\``;
        let estatusUsos = cobroMonedas ? `🔋 Imagen Premium (-75 🪙) | Gratis usados: ${reservation.used}/5` : `📊 Diseños en 24 h: ${reservation.used}/5`;

        const embed = new EmbedBuilder()
            .setTitle('🖼️ [Ver Imagen Completa en el Navegador]')
            .setURL(urlFlux) 
            .setDescription(`**Prompt:** *${promptUsuario}*\n**Estilo Aplicado:** \`${estiloElegido.toUpperCase()}\``)
            .setImage(urlFlux) // Intentamos cargar el motor primario Flux
            .setColor("#A020F0")
            .setFooter({ text: `🎨 LuminaJS | ${estatusUsos} | ${estatusBilletera} | Motor: FLUX` });

        try {
            await interaction.editReply({ embeds: [embed] });
            if (freeUsageId) await imagineUsage.completeFreeUse(freeUsageId).catch(error => console.error('No se pudo cerrar el uso gratuito de /imagine:', error));
        } catch (error) {
            console.warn("⚠️ Fallo en el motor primario FLUX... Activando protocolo Fallback Turbo.");
            
            // Intento de rescate usando el motor espejo rápido (Turbo)
            try {
                embed.setImage(urlTurbo);
                embed.setFooter({ text: `🔄 [Modo Fallback Activo] | ${estatusUsos} | ${estatusBilletera} | Motor: TURBO` });
                await interaction.editReply({ embeds: [embed] });
                if (freeUsageId) await imagineUsage.completeFreeUse(freeUsageId);
            } catch (failAll) {
                // Si todo el backend externo de Pollinations se cae, devolvemos las monedas/usos al usuario de inmediato
                if (cobroMonedas) {
                    try {
                        await economy.credit(userId, 75, {
                            description: 'Reembolso por fallo de /imagine',
                            referenceId: `imagine:reembolso:${userId}:${Date.now()}`,
                            metadata: { source: 'imagine', reason: 'generation_failed' }
                        });
                    } catch (refundError) {
                        console.error('Error al reembolsar /imagine:', refundError);
                    }
                } else if (freeUsageId) {
                    await imagineUsage.releaseFreeUse(freeUsageId).catch(refundError => {
                        console.error('Error al liberar uso fallido de /imagine:', refundError);
                    });
                }
                console.error("Error definitivo en Pollinations AI:", failAll);
                await interaction.editReply("⚠️ **Fallo Crítico de Red:** Los motores de diseño externos están completamente saturados en este momento. Tu saldo/uso ha sido restaurado cuando correspondía.");
            }
        }
    }
};