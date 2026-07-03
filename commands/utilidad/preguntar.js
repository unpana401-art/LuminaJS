const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection, EmbedBuilder } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Importamos la economía centralizada (Ajusta los ../ si moviste el archivo)
const { economiaGlobal } = require('../../banco.js');

const cooldowns = new Collection();
const usosDiarios = new Collection();
const advertenciasUsuario = new Collection(); // 🚨 Sistema de advertencias extra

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
                    { name: '🔥 Modo Sarcástico/Compa', value: 'compa' }
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const duda = interaction.options.getString('duda');
        const modoElegido = interaction.options.getString('modo') || 'defecto';

        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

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

        // Filtros específicos para evitar bypasses del system prompt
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
        // 🤬 FILTRO DE MALAS PALABRAS + ADVERTENCIAS
        // ==========================================
        const listaNegra = [
            'semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo',
            'puta', 'puto', 'culero', 'pendejo', 'pendeja', 'mierda', 'bitch', 'bastardo'
        ];

        const palabrasUsuario = dudaNormalizada.split(' ');
        if (listaNegra.some(palabra => palabrasUsuario.includes(palabra))) {
            // Sumar una advertencia al historial del usuario
            const advs = (advertenciasUsuario.get(userId) || 0) + 1;
            advertenciasUsuario.set(userId, advs);

            let mensajeToxico = `❌ **Seguridad Lumina:** Tu pregunta contiene lenguaje inapropiado. [Advertencia ${advs}/3]`;
            if (advs >= 3) {
                // Multa económica por tóxico si llega a 3 advertencias
                const saldoActual = economiaGlobal.get(userId);
                const multa = Math.min(saldoActual, 30);
                economiaGlobal.set(userId, saldoActual - multa);
                advertenciasUsuario.set(userId, 0); // Reinicia contador
                mensajeToxico = `🚨 **SISTEMA:** Ignoraste las advertencias. Se te ha aplicado una multa de **${multa} monedas** por comportamiento inadecuado en los prompts. 🪙`;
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
        let monedasActuales = economiaGlobal.get(userId);

        if (datosUso.cantidad >= 7) {
            const costoRecarga = 50;
            if (monedasActuales < costoRecarga) {
                return interaction.reply({ 
                    content: `❌ **Límite Diario Superado:** Has agotado tus 7 consultas gratuitas del día.\n🪙 Necesitas **${costoRecarga} monedas** para forzar una consulta extra (Saldo: \`${monedasActuales}\`). ¡Ve a usar \`/trabajar\`!`, 
                    ephemeral: true 
                });
            } else {
                cobroMonedas = true;
            }
        }

        // Todo en orden, le avisamos a Discord que estamos procesando (evita el "El comando no respondió")
        await interaction.deferReply();

        // Aplicamos el cobro de monedas o sumamos uso gratis provisionalmente
        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 50);
        } else {
            datosUso.cantidad += 1;
            usosDiarios.set(userId, datosUso);
        }
        cooldowns.set(userId, ahora);

        // ==========================================
        // 🎭 CONTROL DE PERSONALIDAD (SYSTEM PROMPTS)
        // ==========================================
        let systemPrompt = 'Eres LuminaJS, una inteligencia artificial avanzada experta en física y programación. Respondes de forma concisa, clara y muy técnica.';
        if (modoElegido === 'fisica') {
            systemPrompt = 'Eres LuminaJS en modo Profesor de Física Avanzada. Explicas el universo usando lógica matemática, tensores, matrices y ecuaciones si es necesario. Sé riguroso.';
        } else if (modoElegido === 'codigo') {
            systemPrompt = 'Eres LuminaJS en modo Programador Senior. Ve directo al grano, optimiza memoria y devuelve bloques de código limpios en JavaScript o Python.';
        } else if (modoElegido === 'compa') {
            systemPrompt = 'Eres LuminaJS, el compa hacker del usuario. Responde de forma muy divertida, relajada, ingeniosa y con un toque de sarcasmo, pero ayudando al 100% en lo que te pidan.';
        }

        // ==========================================
        // 🤖 CONEXIÓN CON EL NUEVO NÚCLEO DE GROQ
        // ==========================================
        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: duda }
                ],
                model: 'llama-3.3-70b-versatile', // Modelazo actualizado de última generación
            });

            const respuesta = completion.choices[0].message.content;
            
            // Si la respuesta es demasiado larga, la cortamos para no romper el límite de Discord (2000 carac.)
            const respuestaFormateada = respuesta.length > 1900 ? respuesta.substring(0, 1890) + "...\n*(Texto truncado por longitud)*" : respuesta;
            
            let estatusBilletera = `🪙 Billetera: \`${economiaGlobal.get(userId)} mon.\``;
            let estatusUsos = cobroMonedas ? `🔋 Consulta Premium (-50 🪙)` : `📊 Usos Hoy: ${datosUso.cantidad}/7`;

            // Enviamos la respuesta limpia con un pie de página estilizado
            await interaction.editReply(`${respuestaFormateada}\n\n` + `\`--- Estatus LuminaJS ---\`\n*${estatusUsos} | ${estatusBilletera} | 🛡️ Filtros: Activos*`);
            
        } catch (error) {
            // REVERSIÓN EN CASO DE ERROR DE CONEXIÓN API
            if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
            else {
                datosUso.cantidad = Math.max(0, datosUso.cantidad - 1);
                usosDiarios.set(userId, datosUso);
            }
            
            console.error("Error en el núcleo de IA:", error);
            await interaction.editReply("⚠️ **Error Crítico:** No se pudo establecer respuesta con el núcleo de IA. Tu uso/monedas no han sido descontados. Intenta de nuevo en unos momentos.");
        }
    },
};