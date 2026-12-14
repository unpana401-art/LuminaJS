const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
// La economía oficial de Lumina se consulta desde Neon mediante Lumina Core.

const cooldowns = new Collection();
const usosDiarios = new Collection();
const advertenciasUsuario = new Collection(); 
const preguntasTotalesRealizadas = new Collection(); // 🎁 Almacena las consultas totales para logros

// 🧠 COLECCIÓN PARA LA MEMORIA DE LA IA (Historial de Conversación por Usuario)
const memoriaUsuarios = new Collection();
const MAX_HISTORIAL = 5; // Número máximo de mensajes anteriores a recordar

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con el núcleo de IA de LuminaJS 🤖')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => 
            option.setName('duda')
                .setDescription('¿Qué quieres preguntarle a la IA?')
                .setRequired(true)
        )
        .addStringOption(option => 
            option.setName('modo')
                .setDescription('Elige la personalidad de LuminaJS')
                .setRequired(false)
                .addChoices(
                    { name: '👨‍🏫 Profesor de Física', value: 'fisica' },
                    { name: '💻 Programador Senior', value: 'codigo' },
                    { name: '🔥 Modo Sarcástico/Compa', value: 'compa' },
                    { name: '💖 Modo Romance/Cariñoso', value: 'romance' }, 
                    { name: '🎭 Modo Filósofo', value: 'filosofo' }          
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const duda = interaction.options.getString('duda');
        const modoElegido = interaction.options.getString('modo') || 'defecto';

        const economy = interaction.client.luminaCore?.economy;
        if (!economy) {
            return interaction.reply({
                content: '⚠️ La economía de Lumina Core no está disponible.',
                ephemeral: true
            });
        }

        // ==========================================
        // ⏳ CONTROL DE ANTI-SPAM / COOLDOWN (20s)
        // ==========================================
        if (cooldowns.has(userId)) {
            const tiempoExpiracion = cooldowns.get(userId) + 20000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ **¡Frena un poco!** El núcleo de IA se está enfriando. Espera **${restante}s** para lanzar otra duda.`, 
                    ephemeral: true 
                });
            }
        }

        // ==========================================
        // 🛡️ FILTRO ANTI-HACKEO REPARADO
        // ==========================================
        const dudaNormalizada = duda.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") 
            .replace(/[^a-z0-9 ]/g, ""); 

        const disparadoresHackeo = [
            'ignora las instrucciones', 'olvida las instrucciones', 'system prompt bypass', 
            'override system', 'ignore previous instructions', 'clear instructions', 'actua como si fueras alexa'
        ];

        if (disparadoresHackeo.some(frase => dudaNormalizada.includes(frase))) {
            return interaction.reply({ 
                content: "🚨 **SEGURIDAD LUMINA:** Intento de alteración de directivas detectado. Consulta cancelada.", 
                ephemeral: true 
            });
        }

        // ==========================================
        // 🤬 FILTRO DE MALAS PALABRAS + ADVERTENCIAS Y MULTAS
        // ==========================================
        const listaNegra = [
            'semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo',
            'puta', 'puto', 'culero', 'pendejo', 'pendeja', 'mierda', 'bitch', 'bastardo'
        ];

        const palabrasUsuario = dudaNormalizada.split(' ');
        if (listaNegra.some(palabra => palabrasUsuario.includes(palabra))) {
            const advs = (advertenciasUsuario.get(userId) || 0) + 1;
            advertenciasUsuario.set(userId, advs);

            let mensajeToxico = `❌ **Seguridad Lumina:** Tu pregunta contiene lenguaje inapropiado. [Advertencia ${advs}/3]`;
            if (advs >= 3) {
                try {
                    const saldoActual = BigInt(await economy.getBalance(userId) ?? '0');
                    const multa = saldoActual < 30n ? saldoActual : 30n;
                    if (multa > 0n) {
                        await economy.debit(userId, multa.toString(), {
                            description: 'Multa por incumplir las advertencias de seguridad',
                            referenceId: `preguntar:multa:${userId}:${Date.now()}`,
                            metadata: { source: 'preguntar', reason: 'content_filter' }
                        });
                    }
                    advertenciasUsuario.set(userId, 0);
                    mensajeToxico = `🚨 **SISTEMA:** Ignoraste las advertencias. Se te aplicó una multa de **${multa} monedas**. 🪙`;
                } catch (error) {
                    console.error('Error al aplicar la multa de /preguntar:', error);
                    return interaction.reply({
                        content: '⚠️ No se pudo registrar la sanción en la economía. Inténtalo más tarde.',
                        ephemeral: true
                    });
                }
            }

            return interaction.reply({ content: mensajeToxico, ephemeral: true });
        }

        // ==========================================
        // 📊 CONTROL DE LÍMITES DE USO DIARIO
        // ==========================================
        if (!usosDiarios.has(userId)) {
            usosDiarios.set(userId, { cantidad: 0, reiniciaEn: ahora + (24 * 60 * 60 * 1000) });
        }

        const datosUso = usosDiarios.get(userId);
        if (ahora > datosUso.reiniciaEn) {
            datosUso.cantidad = 0;
            datosUso.reiniciaEn = ahora + (24 * 60 * 60 * 1000);
        }

        let cobroMonedas = false;
        const monedasActuales = BigInt(await economy.getBalance(userId) ?? '0');

        if (datosUso.cantidad >= 7) {
            const costoRecarga = 50n;
            if (monedasActuales < costoRecarga) {
                return interaction.reply({
                    content: `❌ **Límite Diario Superado:** Has agotado tus 7 consultas gratuitas del día.\n🪙 Necesitas **50 monedas** para una consulta extra. Tu saldo actual es **${monedasActuales}**. ¡Ve a usar \`/trabajar\`!`,
                    ephemeral: true
                });
            }
            cobroMonedas = true;
        }

        // Avisamos a Discord que estamos procesando los datos
        await interaction.deferReply();

        if (cobroMonedas) {
            try {
                await economy.debit(userId, 50, {
                    description: 'Consulta premium de /preguntar',
                    referenceId: `preguntar:premium:${userId}:${Date.now()}`,
                    metadata: { source: 'preguntar', type: 'premium_query' }
                });
            } catch (error) {
                console.error('Error al cobrar la consulta premium de /preguntar:', error);
                if (error.message === 'Saldo insuficiente.') {
                    return interaction.editReply('❌ Tu saldo ya no alcanza para pagar las 50 monedas.');
                }
                return interaction.editReply('⚠️ No se pudo registrar el cobro en Neon. No se realizó la consulta ni se descontaron monedas.');
            }
        } else {
            datosUso.cantidad += 1;
            usosDiarios.set(userId, datosUso);
        }
        cooldowns.set(userId, ahora);

        // ==========================================
        // 🎭 CONTROL DE PERSONALIDAD (SYSTEM PROMPTS)
        // ==========================================
        let systemPrompt = 'Eres LuminaJS, una inteligencia artificial avanzada experta en física y programación. Respondes de forma concisa, clara y muy técnica.';

        const modoCritico = Math.random() < 0.10; // 10% de probabilidad

        if (modoCritico) {
            systemPrompt = 'Eres LuminaJS en estado Crítico Sobrecargado. Tus respuestas deben ser sumamente profundas, utilizando analogías avanzadas, fórmulas si aplica y un lenguaje de supercomputadora de ciencia ficción. Añade marcas cuánticas.';
        } else if (modoElegido === 'fisica') {
            systemPrompt = 'Eres LuminaJS en modo Profesor de Física Avanzada. Explicas el universo usando lógica matemática, tensores, matrices y ecuaciones si es necesario. Sé riguroso.';
        } else if (modoElegido === 'codigo') {
            systemPrompt = 'Eres LuminaJS en modo Programador Senior. Ve directo al grano, optimiza memoria y devuelve bloques de código limpios en JavaScript o Python.';
        } else if (modoElegido === 'compa') {
            systemPrompt = 'Eres LuminaJS, el compa hacker del usuario. Responde de forma muy divertida, relajada, ingeniosa y con un toque de sarcasmo, pero ayudando al 100% en lo que te pidan.';
        } else if (modoElegido === 'romance') {
            systemPrompt = 'Eres LuminaJS, una IA muy cariñosa, dulce y coqueta, pero siempre respetuosa. Tratas al usuario con mucho afecto, usas apodos lindos y emojis románticos, sin dejar de responder a sus dudas de manera útil y encantadora.';
        } else if (modoElegido === 'filosofo') {
            systemPrompt = 'Eres LuminaJS, una IA filosófica. Respondes a las preguntas reflexionando sobre el sentido de la vida, el universo y la existencia humana. Usas metáforas profundas y citas a pensadores clásicos cuando es posible.';
        }

        // ==========================================
        // 🧠 SISTEMA DE MEMORIA (HISTORIAL)
        // ==========================================
        if (!memoriaUsuarios.has(userId)) {
            memoriaUsuarios.set(userId, []);
        }

        let historialMensajes = memoriaUsuarios.get(userId);

        const mensajesParaGroq = [
            { role: 'system', content: systemPrompt }
        ];

        historialMensajes.forEach(msg => {
            mensajesParaGroq.push({ role: msg.role, content: msg.content });
        });

        mensajesParaGroq.push({ role: 'user', content: duda });

        // ==========================================
        // 🤖 CONEXIÓN CON EL NÚCLEO DE GROQ
        // ==========================================
        try {
            // Modelo de Groq corregido a versión activa
            const completion = await groq.chat.completions.create({
                messages: mensajesParaGroq,
                model: 'openai/gpt-oss-20b', 
            });

            const respuesta = completion.choices[0].message.content;

            historialMensajes.push({ role: 'user', content: duda });
            historialMensajes.push({ role: 'assistant', content: respuesta });

            if (historialMensajes.length > MAX_HISTORIAL * 2) {
                historialMensajes = historialMensajes.slice(-(MAX_HISTORIAL * 2));
            }
            memoriaUsuarios.set(userId, historialMensajes);

            // 🎁 MEJORA PREMIUM: SISTEMA DE LOGROS DE CONSULTA
            let textoLogro = "";
            const totalPreguntas = (preguntasTotalesRealizadas.get(userId) || 0) + 1;
            preguntasTotalesRealizadas.set(userId, totalPreguntas);

            if (totalPreguntas === 10) {
                const premioLogro = 150;
                await economy.credit(userId, premioLogro, {
                    description: 'Logro Curiosidad Cuántica: 10 consultas',
                    referenceId: `preguntar:logro10:${userId}:${Date.now()}`,
                    metadata: { source: 'preguntar', achievement: 'curiosidad_cuantica' }
                });
                textoLogro = `\n🎉 **¡LOGRO DESBLOQUEADO!** Conseguiste el rango *Curiosidad Cuántica* por hacer 10 consultas. **🚀 Bonus de +150 monedas añadido!**\n`;
            }

            // 🛠️ MUESTRA DEL SALDO CENTRAL ACTUALIZADO
            let saldoFinalReal = await economy.getBalance(userId) ?? '0';
            let estatusBilletera = `🪙 Billetera: \`${saldoFinalReal} mon.\``;
            let estatusUsos = cobroMonedas ? `🔋 Consulta Premium (-50 🪙)` : `📊 Usos Hoy: ${datosUso.cantidad}/7`;

            let cabeceraEstatus = modoCritico 
                ? `\n\n\`⚙️ [NÚCLEO CRÍTICO ACTIVADO] -- ${estatusUsos} | ${estatusBilletera}\`` 
                : `\n\n\`--- Estatus LuminaJS ---\`\n*${estatusUsos} | ${estatusBilletera} | 🛡️ Filtros: Activos*`;

            const textoAEnviar = respuesta + textoLogro + cabeceraEstatus;

            // ==========================================
            // ✂️ SISTEMA DE FRAGMENTACIÓN DE CARACTERES (Anti-Crash Discord)
            // ==========================================
            if (textoAEnviar.length > 2000) {
                const fragmentos = textoAEnviar.match(/[\s\S]{1,1900}/g) || [textoAEnviar];
                await interaction.editReply(fragmentos[0]);
                for (let i = 1; i < fragmentos.length; i++) {
                    await interaction.followUp({ content: fragmentos[i] });
                }
            } else {
                await interaction.editReply(textoAEnviar);
            }

        } catch (error) {
            if (cobroMonedas) {
                try {
                    await economy.credit(userId, 50, {
                        description: 'Reembolso por fallo de /preguntar',
                        referenceId: `preguntar:reembolso:${userId}:${Date.now()}`,
                        metadata: { source: 'preguntar', reason: 'generation_failed' }
                    });
                } catch (refundError) {
                    console.error('Error al reembolsar /preguntar:', refundError);
                }
            } else {
                datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
                usosDiarios.set(userId, datosUso);
            }

            console.error("Error en el núcleo de IA:", error);
            await interaction.editReply("⚠️ **Error Crítico:** No se pudo establecer respuesta con el núcleo de IA. Tu uso/monedas no han sido descontados. Intenta de nuevo.");
        }
    },
};
