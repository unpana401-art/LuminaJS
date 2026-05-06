const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');

// Inicializamos Groq (Asegúrate de tener la variable GROQ_API_KEY en Render)
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con Seguridad Total (IA + Filtro)')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué quieres buscar?')
                .setRequired(true)),
    async execute(interaction) {
        const query = interaction.options.getString('busqueda').toLowerCase().trim();
        
        // 🛡️ NIVEL 1: Filtro de Palabras Inmediato (Español/Inglés)
        const patronesProhibidos = [
            /hentai/i, /porno/i, /sexo/i, /pene/i, /xxx/i, /nude/i, /rule\s*34/i, /r34/i, 
            /sperm/i, /dick/i, /porn/i, /sex\b/i, /fuck/i, /pussy/i, /vagina/i, /ereccion/i,
            /semen/i, /paj/i, /reproductor/i, /testic/i, /cp\b/i, /gore/i
        ];

        const esGrosero = patronesProhibidos.some(patron => patron.test(query));

        if (esGrosero) {
            return interaction.reply({ 
                content: '❌ **Seguridad Lumina:** Búsqueda bloqueada por contenido inapropiado.', 
                ephemeral: true 
            });
        }

        // Si el texto es "limpio", pasamos al siguiente nivel
        await interaction.deferReply(); 

        try {
            // Buscamos el video en YouTube
            const r = await ytSearch({ query: query, hl: 'es', gl: 'MX' });
            const video = r.videos[0]; 

            if (!video) {
                return interaction.editReply('❌ No encontré ningún video con esa búsqueda.');
            }

            // 👁️ NIVEL 2: El "Ojo de la IA" (Analiza el video real)
            // Aquí la IA detecta si el video es una trampa (título "hola" pero contenido malo)
            const promptIA = `Actúa como un moderador de contenido estricto. 
            Analiza si este video es APTO para todo público o debe ser BLOQUEADO.
            
            DATOS DEL VIDEO:
            - Título: "${video.title}"
            - Canal: "${video.author.name}"
            - Descripción: "${video.description}"
            
            REGLAS DE BLOQUEO:
            1. Bloquea si hay contenido sexual, violento o grosero.
            2. Bloquea si el título parece inocente (ej. "hola", "punto") pero la descripción o el canal sugieren contenido para adultos.
            3. Bloquea si el nombre del canal es sospechoso.
            
            Responde SOLO con una palabra: "SEGURO" o "BLOQUEAR".`;

            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: promptIA }],
                model: 'llama3-8b-8192',
                temperature: 0.1, // Baja temperatura para que sea más preciso
            });

            const decision = completion.choices[0].message.content.trim().toUpperCase();

            // 🛡️ NIVEL 3: Verificación Final
            if (decision.includes('BLOQUEAR')) {
                console.log(`[BLOQUEO IA] Se detuvo un video sospechoso: ${video.title}`);
                return interaction.editReply('❌ **Seguridad Lumina:** El video encontrado no pasó los filtros de integridad y seguridad de la IA.');
            }

            // Si todo está bien, enviamos el video
            await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);

        } catch (error) {
            console.error('Error en el comando yt:', error);
            await interaction.editReply('⚠️ Hubo un problema al procesar la seguridad del video.');
        }
    },
};