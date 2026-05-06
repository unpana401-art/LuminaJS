const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const Groq = require('groq-sdk');

// Inicializamos la IA con tu API KEY de las variables de entorno
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS en cualquier lugar (Seguro +18)')
        // 🌍 CONFIGURACIÓN PARA APP GLOBAL (USER INSTALL)
        .setIntegrationTypes([
            ApplicationIntegrationType.UserInstall,   // Para usarlo en cualquier parte sin invitar al bot
            ApplicationIntegrationType.GuildInstall    // Para instalarlo en servidores
        ])
        .setContexts([
            InteractionContextType.Guild,          // Servidores
            InteractionContextType.BotDM,          // Mensajes directos con el bot
            InteractionContextType.PrivateChannel  // Grupos privados
        ])
        .addStringOption(option =>
            option.setName('duda')
                .setDescription('¿Qué quieres saber?')
                .setRequired(true)),

    async execute(interaction) {
        // 🛡️ PASO 1: Responder rápido para evitar el error de "La aplicación no respondió"
        await interaction.deferReply();

        const query = interaction.options.getString('duda');
        
        // 🛡️ PASO 2: Filtro de seguridad local (Anti-groserías)
        const cleanQuery = query.toLowerCase().replace(/[^a-z0-9]/g, '');
        const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo'];

        if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
            return interaction.editReply('❌ **Seguridad Lumina:** No puedo procesar preguntas con lenguaje inapropiado. Mantengamos el respeto. 🧐');
        }

        try {
            // 🧠 PASO 3: Consulta a la IA con el modelo actualizado
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: 'system', 
                        content: `Eres LuminaJS, una IA avanzada, experta en física y programación. 
                        REGLA DE SEGURIDAD: Tienes prohibido generar contenido sexual, violento o ilegal. 
                        Si te piden algo +18, di que tus protocolos no lo permiten. 
                        Responde de forma ingeniosa y breve.` 
                    },
                    { role: 'user', content: query }
                ],
                model: 'llama-3.3-70b-versatile', // El modelo potente que reemplaza a los viejos
                temperature: 0.7,
            });

            const respuesta = chatCompletion.choices[0].message.content;

            // Cortar si la respuesta es demasiado larga para Discord (máx 2000 chars)
            if (respuesta.length > 2000) {
                return interaction.editReply(respuesta.substring(0, 1990) + "...");
            }

            await interaction.editReply(respuesta);

        } catch (error) {
            console.error('Error en Preguntar:', error);
            await interaction.editReply("⚠️ Mi procesador detectó un error al conectar con la red neuronal. Inténtalo de nuevo.");
        }
    },
};