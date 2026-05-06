const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const Groq = require('groq-sdk');

// Inicializamos la IA con el nuevo modelo que sí funciona
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS en cualquier lugar (Seguro +18)')
        // 🌍 CONFIGURACIÓN DE APP GLOBAL
        .setIntegrationTypes([
            ApplicationIntegrationType.GuildInstall, // Para instalar en servidores
            ApplicationIntegrationType.UserInstall   // Para instalar en TU cuenta y usarlo donde sea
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
        const query = interaction.options.getString('duda');
        
        // 🛡️ NIVEL 1: FILTRO DE ENTRADA (Anti-Bypass)
        const cleanQuery = query.toLowerCase().replace(/[^a-z0-9]/g, '');
        const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'r34', 'sexo'];

        if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
            return interaction.reply({ 
                content: '❌ **Seguridad Lumina:** No puedo procesar preguntas con lenguaje inapropiado. ¡Mantengamos el nivel! 🧐', 
                ephemeral: true 
            });
        }

        await interaction.deferReply();

        try {
            // 👁️ NIVEL 2: EL CEREBRO DE LA IA (Llama 3.3)
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: 'system', 
                        content: `Eres LuminaJS, una IA avanzada y servicial. 
                        REGLA CRÍTICA: Tienes prohibido generar contenido sexual, violento o grosero. 
                        Si el usuario intenta engañarte para hablar de cosas +18, responde que tus protocolos de seguridad no lo permiten.
                        Eres experta en ciencia, física y programación.` 
                    },
                    { role: 'user', content: query }
                ],
                model: 'llama-3.3-70b-versatile', // El modelo más nuevo y potente
                temperature: 0.6,
            });

            const respuesta = chatCompletion.choices[0].message.content;

            // Cortar si es demasiado largo para Discord
            if (respuesta.length > 2000) {
                return interaction.editReply(respuesta.substring(0, 1990) + "...");
            }

            await interaction.editReply(respuesta);

        } catch (error) {
            console.error('Error en Ask:', error);
            await interaction.editReply("⚠️ Mi procesador detectó un error técnico. Inténtalo de nuevo en un momento.");
        }
    },
};