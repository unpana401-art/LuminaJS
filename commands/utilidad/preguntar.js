const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Importamos la billetera desde el banco centralizado
const { economiaGlobal } = require('./banco.js');

const cooldowns = new Collection();
const usosDiarios = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS (Conexión Reparada) 🤖')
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
        // 🛡️ FILTRO REPARADO (EVITA FALSOS POSITIVOS)
        // ==========================================
        const dudaNormalizada = duda.toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "") 
            .replace(/[^a-z0-9 ]/g, ""); 

        // Filtro más preciso: ya no se confunde con la palabra "como" sola
        const disparadoresHackeo = [
            'ignora las instrucciones', 'olvida las instrucciones', 'system prompt bypass', 
            'override system', 'ignore previous instructions', 'clear instructions'
        ];

        if (disparadoresHackeo.some(frase => dudaNormalizada.includes(frase))) {
            return interaction.reply({ 
                content: "🚨 **SEGURIDAD LUMINA:** Intento de hackeo detectado en el prompt. Consulta rechazada.", 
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
                return interaction.reply({ 
                    content: `❌ **Límite Alcanzado:** Gastaste tus 7 consultas gratis hoy.\n🪙 Necesitas **${costoRecarga} monedas** para una consulta extra (Tienes: \`${monedasActuales}\`). ¡Usa \`/trabajar\`!`, 
                    ephemeral: true 
                });
            } else {
                cobroMonedas = true;
            }
        }

        // Si pasó los filtros, ejecutamos el diferido para conectar con la IA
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
            systemPrompt = 'Eres LuminaJS en modo Profesor de Física Avanzada. Explica usando lógica matemática y fórmulas.';
        } else if (modoElegido === 'codigo') {
            systemPrompt = 'Eres LuminaJS en modo Programador Senior. Ve directo al grano con bloques de código limpios.';
        } else if (modoElegido === 'compa') {
            systemPrompt = 'Eres LuminaJS, el compa hacker del usuario. Responde de forma divertida, ingeniosa y sarcástica, pero ayudando al tiro.';
        }

        // 🤖 EJECUCIÓN EN GROQ (Modelo corregido a una variante ultra estable)
        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: duda }
                ],
                model: 'llama3-70b-8192', // Modelo estándar y altamente disponible en el SDK de Groq
            });

            const respuesta = completion.choices[0].message.content;
            const mensajeFinal = respuesta.length > 2000 ? respuesta.substring(0, 1990) + "..." : respuesta;
            
            let estatusBilletera = `🪙 Billetera: \`${economiaGlobal.get(userId)}\``;
            let estatusUsos = cobroMonedas ? `🔋 Consulta Extra (-50 🪙)` : `📊 Usos Gratis: ${datosUso.cantidad}/7`;

            await interaction.editReply(`${mensajeFinal}\n\n*${estatusUsos} | ${estatusBilletera} | 🛡️ Filtros: OK*`);
            
        } catch (error) {
            // Si hay un error de API, devolvemos el cobro o uso
            if (cobroMonedas) economiaGlobal.set(userId, monedasActuales);
            else datosUso.cantidad -= 1;
            usosDiarios.set(userId, datosUso);
            
            console.error(error); // Esto imprimirá en tu consola de Render el error exacto si persiste
            await interaction.editReply("⚠️ Error de conexión con el núcleo de IA. Intenta de nuevo.");
        }
    },
};