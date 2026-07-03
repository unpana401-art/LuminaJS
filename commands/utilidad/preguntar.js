const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Inicializamos las colecciones en la memoria RAM
const cooldowns = new Collection();
const usosDiarios = new Collection();
const economiaGlobal = new Collection();

module.exports = {
    // 1. Exportamos los datos del comando para Discord
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS (Blindado contra Hackeos) 🤖')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('duda').setDescription('¿Qué quieres saber?').setRequired(true))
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

    // 2. Exportamos la función lógica que se ejecuta
    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();
        const duda = interaction.options.getString('duda');
        const modoElegido = interaction.options.getString('modo') || 'defecto';

        if (!economiaGlobal.has(userId)) economiaGlobal.set(userId, 0);

        // ⏳ COOLDOWN (20 segundos)
        if (cooldowns.has(userId)) {
            const tiempoExpiracion = cooldowns.get(userId) + 20000;
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(1);
                return interaction.reply({ content: `⏳ Espera **${restante}s** para procesar otra duda.`, ephemeral: true });
            }
        }

        // ==========================================
        // 🛡️ FILTRO ANTI-HACKEO AND ANTI-GROSERÍAS
        // ==========================================
        const dudaNormalizada = duda.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") 
            .replace(/[^a-z0-9 ]/g, ""); 

        const disparadoresHackeo = [
            'ignora', 'olvida', 'instrucciones anteriores', 'system prompt', 'bypass', 
            'actua como', 'new instructions', 'override', 'ignore previous', 'ahora eres'
        ];

        if (disparadoresHackeo.some(frase => dudaNormalizada.includes(frase))) {
            return interaction.reply({ 
                content: "🚨 **SEGURIDAD LUMINA:** Intento de Inyección de Prompt (Hackeo) detectado. Consulta cancelada.", 
                ephemeral: true 
            });
        }

        const listaNegra = [
            'semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo',
            'puta', 'puto', 'culero', 'pendejo', 'pendeja', 'mierda', 'bitch'
        ];

        const palabrasUsuario = dudaNormalizada.split(' ');
        if (listaNegra.some(palabra => palabrasUsuario.includes(palabra))) {
            return interaction.reply({ 
                content: "❌ **Seguridad Lumina:** No puedo procesar contenido inapropiado o insultos.", 
                ephemeral: true 
            });
        }

        // 📊 CONTROL DE USOS DIARIOS
        if (!usosDiarios.has(userId)) {
            usosDiarios.set(userId, { cantidad: 0, reiniciaEn: ahora + (24 * 60 * 60 * 1000) });
        }

        const datosUso = usosDiarios.get(userId);
        if (ahora > datosUso.reiniciaEn) {
            datosUso.cantidad = 0;
            datosUso.reiniciaEn = ahora + (24 * 60 * 60 * 1000);
        }

        // ECONOMÍA DE CONSULTAS EXTRA
        let cobroMonedas = false;
        let monedasActuales = economiaGlobal.get(userId);

        if (datosUso.cantidad >= 7) {
            const costoRecarga = 50;
            if (monedasActuales < costoRecarga) {
                const horasRestantes = ((datosUso.reiniciaEn - ahora) / 1000 / 60 / 60).toFixed(1);
                return interaction.reply({ 
                    content: `❌ **Límite Alcanzado:** Gastaste tus 7 consultas gratis.\n🪙 Necesitas **${costoRecarga} monedas** para una consulta extra (Tienes: \`${monedasActuales}\`). ¡Usa \`/trabajar\` para ganar más!`, 
                    ephemeral: true 
                });
            } else {
                cobroMonedas = true;
            }
        }

        await interaction.deferReply();

        if (cobroMonedas) {
            economiaGlobal.set(userId, monedasActuales - 50);
        } else {
            datosUso.cantidad += 1;
            usosDiarios.set(userId, datosUso);
        }
        cooldowns.set(userId, ahora);

        // 🎭 SYSTEM PROMPTS
        let systemPrompt = 'Eres LuminaJS, una IA experta en física y programación. Responde de forma clara.';
        if (modoElegido === 'fisica') {
            systemPrompt = 'Eres LuminaJS en modo Profesor de Física Avanzada. Explica usando lógica matemática y fórmulas claras.';
        } else if (modoElegido === 'codigo') {
            systemPrompt = 'Eres LuminaJS en modo Programador Senior. Ve directo al grano y da puros bloques de código optimizados.';
        } else if (modoElegido === 'compa') {
            systemPrompt = 'Eres LuminaJS, el compa hacker del usuario. Responde con un toque sarcástico, inteligente, ingenioso y divertido, pero resolviendo la duda.';
        }

        // 🤖 EJECUCIÓN EN GROQ
        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: duda }
                ],
                model: 'llama-3.3-70b-versatile', 
            });

            const respuesta = completion.choices[0].message.content;
            const mensajeFinal = respuesta.length > 2000 ? respuesta.substring(0, 1990) + "..." : respuesta;
            
            let estatusBilletera = `🪙 Billetera: \`${economiaGlobal.get(userId)}\``;
            let estatusUsos = cobroMonedas ? `🔋 Consulta Extra (-50 🪙)` : `📊 Usos Gratis: ${datosUso.cantidad}/7`;

            await interaction.editReply(`${mensajeFinal}\n\n*${estatusUsos} | ${estatusBilletera} | 🛡️ Filtros: OK*`);
            
        } catch (error) {
            if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
            else datosUso.cantidad -= 1;
            usosDiarios.set(userId, datosUso);
            await interaction.editReply("⚠️ Error de conexión con el núcleo de IA.");
        }
    },

    // 3. Exportamos la billetera compartida al mismo nivel para que 'trabajar.js' la lea bien
    economiaGlobal: economiaGlobal
};