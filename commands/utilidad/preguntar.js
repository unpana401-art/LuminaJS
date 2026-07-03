const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType, Collection } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Almacenamiento en memoria RAM para límites y cooldowns
const cooldowns = new Collection();
const usosDiarios = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS (Seguro)')
        // 🌍 Configuración avanzada de User App (Funciona en todos lados)
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('duda').setDescription('¿Qué quieres saber?').setRequired(true)),

    async execute(interaction) {
        const userId = interaction.user.id;
        const ahora = Date.now();

        // ==========================================
        // ⏳ SISTEMA DE COOLDOWN (20 SEGUNDOS)
        // ==========================================
        if (cooldowns.has(userId)) {
            const tiempoExpiracion = cooldowns.get(userId) + 20000; // 20 segundos en ms
            if (ahora < tiempoExpiracion) {
                const restante = ((tiempoExpiracion - ahora) / 1000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ Tranquilo, procesar física y código requiere energía. Espera **${restante}s** para otra duda.`, 
                    ephemeral: true 
                });
            }
        }

        // ==========================================
        // 📊 SISTEMA DE USOS DIARIOS (LÍMITE DE 7)
        // ==========================================
        if (!usosDiarios.has(userId)) {
            // Inicializamos el registro del usuario con sus usos y cuándo expira (en 24 horas)
            usosDiarios.set(userId, {
                cantidad: 0,
                reiniciaEn: ahora + (24 * 60 * 60 * 1000) // 24 horas en ms
            });
        }

        const datosUso = usosDiarios.get(userId);

        // Si ya pasaron las 24 horas, le reiniciamos el contador a 0 de forma lógica
        if (ahora > datosUso.reiniciaEn) {
            datosUso.cantidad = 0;
            datosUso.reiniciaEn = ahora + (24 * 60 * 60 * 1000);
        }

        // Si ya gastó sus 7 usos, lo bloqueamos
        if (datosUso.cantidad >= 7) {
            const horasRestantes = ((datosUso.reiniciaEn - ahora) / 1000 / 60 / 60).toFixed(1);
            return interaction.reply({ 
                content: `❌ **Límite Diario:** Has alcanzado tus 7 consultas del día. Tus usos se restauran en **${horasRestantes} horas**.`, 
                ephemeral: true 
            });
        }

        // ==========================================
        // 🛡️ FILTRO DE SEGURIDAD EXPANSIBLE
        // ==========================================
        const query = interaction.options.getString('duda');
        const cleanQuery = query.toLowerCase().replace(/[^a-z0-9áéíóúñ]/g, ''); // Añadidos acentos y la ñ
        
        // Lista expandida con malas palabras comunes en español/inglés
        const listaNegra = [
            'semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo',
            'puta', 'puto', 'culero', 'pendejo', 'pendeja', 'mierda', 'bitch'
        ];

        if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
            return interaction.reply({ 
                content: "❌ **Seguridad Lumina:** No puedo procesar contenido inapropiado o insultos.", 
                ephemeral: true 
            });
        }

        // Si pasó los filtros, ejecutamos el diferido para darle tiempo a la IA
        await interaction.deferReply();

        // Registramos el cooldown actual y sumamos un uso diario
        cooldowns.set(userId, ahora);
        datosUso.cantidad += 1;
        usosDiarios.set(userId, datosUso);

        // ==========================================
        // 🤖 CONEXIÓN CON LA IA (GROQ)
        // ==========================================
        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: 'Eres LuminaJS, una IA experta en física y programación. Responde de forma clara.' },
                    { role: 'user', content: query }
                ],
                model: 'llama-3.3-70b-versatile', 
            });

            const respuesta = completion.choices[0].message.content;
            
            // Si la respuesta es muy larga, la recortamos para que Discord no tire error de 2000 caracteres
            const mensajeFinal = respuesta.length > 2000 ? respuesta.substring(0, 1990) + "..." : respuesta;
            
            // Agregamos un pequeño indicador invisible para el usuario de cuántos créditos le quedan hoy
            await interaction.editReply(`${mensajeFinal}\n\n*📊 Consumos de hoy: ${datosUso.cantidad}/7*`);
            
        } catch (error) {
            // Si la IA falla, le devolvemos el uso al usuario para no cobrarle de más por un error del sistema
            datosUso.cantidad -= 1;
            usosDiarios.set(userId, datosUso);
            await interaction.editReply("⚠️ Fallo en la conexión con la IA. Tu uso diario no ha sido descontado.");
        }
    },
};