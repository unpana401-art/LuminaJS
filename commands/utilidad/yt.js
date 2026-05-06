const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');

// Inicialización de la IA
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con blindaje de IA y filtros')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué quieres buscar?')
                .setRequired(true)),
    async execute(interaction) {
        const rawQuery = interaction.options.getString('busqueda');
        
        // 🛡️ NIVEL 1: LIMPIEZA Y FILTRO DE PALABRAS (Anti-Bypass)
        // Eliminamos espacios, puntos y símbolos para detectar "semen2", "se.men", etc.
        const cleanQuery = rawQuery.toLowerCase().replace(/[^a-z0-9]/g, '');
        
        const listaNegra = [
            'semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 
            'rule34', 'r34', 'nude', 'sexo', 'vagina', 'puta', 'fuck', 'pussy'
        ];

        const esInapropiado = listaNegra.some(palabra => cleanQuery.includes(palabra));

        if (esInapropiado) {
            return interaction.reply({ 
                content: '❌ **Seguridad Lumina:** No se permiten búsquedas con esos términos.', 
                ephemeral: true 
            });
        }

        // Si pasa el primer filtro, intentamos la búsqueda
        await interaction.deferReply(); 

        try {
            const r = await ytSearch({ query: rawQuery, hl: 'es', gl: 'MX' });
            const video = r.videos[0]; 

            if (!video) {
                return interaction.editReply('❌ No encontré ningún video.');
            }

            // 👁️ NIVEL 2: EL OJO DE LA IA (Detección de Títulos Falsos)
            // Analizamos el contexto real del video encontrado
            const promptSeguridad = `Analiza si este video de YouTube es SEGURO para un entorno escolar o si es PELIGROSO (+18, sexual, violento o trampa).
            - Título: "${video.title}"
            - Canal: "${video.author.name}"
            - Descripción: "${video.description}"
            
            REGLA DE ORO: Si el título parece normal (ej. "hola") pero el canal o la descripción sugieren contenido inapropiado, responde "PELIGROSO".
            Responde SOLO con una palabra: SEGURO o PELIGROSO.`;

            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: promptSeguridad }],
                model: 'llama3-8b-8192',
                temperature: 0.1,
            });

            const decisionIA = completion.choices[0].message.content.trim().toUpperCase();

            // 🛡️ NIVEL 3: VERIFICACIÓN FINAL
            if (decisionIA.includes('PELIGROSO')) {
                console.log(`[BLOQUEO] IA detuvo contenido sospechoso: ${video.title}`);
                return interaction.editReply('❌ **Seguridad Lumina:** El video no cumple con las normas de integridad (Filtro de IA).');
            }

            // Éxito: El video es apto
            await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);

        } catch (error) {
            console.error('Error en comando YT:', error);
            await interaction.editReply('⚠️ Hubo un problema al verificar la seguridad del video.');
        }
    },
};