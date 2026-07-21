const { 
    SlashCommandBuilder, 
    ApplicationIntegrationType, 
    InteractionContextType, 
    EmbedBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    ButtonStyle 
} = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con filtro de seguridad y resumen IA')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => 
            option.setName('busqueda')
                .setDescription('Video a buscar')
                .setRequired(true))
        .addBooleanOption(option => 
            option.setName('filtro_ia')
                .setDescription('¿Activar filtro estricto de IA? (Por defecto: Sí)')
                .setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply(); 

        const query = interaction.options.getString('busqueda');
        const usarFiltro = interaction.options.getBoolean('filtro_ia') ?? true;

        try {
            const r = await ytSearch(query);
            const videos = r.videos.slice(0, 5);

            if (!videos.length) {
                return interaction.editReply('❌ No encontré ningún resultado en YouTube.');
            }

            let videoSeleccionado = null;
            let videoIndex = 0;

            // 🛡️ 1. Filtrado de IA (Si está activado)
            if (usarFiltro) {
                for (let i = 0; i < videos.length; i++) {
                    const vid = videos[i];
                    const check = await groq.chat.completions.create({
                        messages: [
                            { 
                                role: 'system', 
                                content: `Eres un moderador de contenido para un bot de Discord.
Analiza el título e información del video y clasifícalo como SEGURO o PELIGROSO.

PELIGROSO = Contenido NSFW/pornográfico explícito, Gore real, discurso de odio severo, autolesiones o drogas ilegales.
SEGURO = Videojuegos (gameplays, gameplays violentos de ficción), música, anime, memes, noticias, tutoriales y clickbait.

RESPONDE ÚNICAMENTE CON: "SEGURO" O "PELIGROSO".` 
                            },
                            { 
                                role: 'user', 
                                content: `Título: "${vid.title}" | Canal: "${vid.author.name}"` 
                            }
                        ],
                        model: 'llama-3.3-70b-versatile',
                        temperature: 0.0,
                    });

                    const respuesta = check.choices[0]?.message?.content?.trim().toUpperCase();

                    if (respuesta && respuesta.includes('SEGURO')) {
                        videoSeleccionado = vid;
                        videoIndex = i;
                        break;
                    }
                }

                if (!videoSeleccionado) {
                    return interaction.editReply('🚫 Ningún resultado pasó el filtro de seguridad de Lumina.');
                }
            } else {
                videoSeleccionado = videos[0];
            }

            // 🎨 2. Crear Embed de presentación
            const embed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle(videoSeleccionado.title)
                .setURL(videoSeleccionado.url)
                .setAuthor({ name: videoSeleccionado.author.name, iconURL: 'https://i.imgur.com/R6ufxA7.png' })
                .setThumbnail(videoSeleccionado.thumbnail)
                .addFields(
                    { name: '⏱️ Duración', value: videoSeleccionado.timestamp || 'Desconocida', inline: true },
                    { name: '👁️ Vistas', value: videoSeleccionado.views ? videoSeleccionado.views.toLocaleString() : 'N/A', inline: true },
                    { name: '🛡️ Filtro IA', value: usarFiltro ? 'Activo (Apto)' : 'Desactivado', inline: true }
                )
                .setFooter({ text: 'Lumina YouTube Assistant • Powered by Groq' });

            // 📌 Agregar Sugerencias Secundarias si hay más videos disponibles
            const sugerencias = videos
                .filter((_, idx) => idx !== videoIndex)
                .slice(0, 2)
                .map(v => `• [${v.title.slice(0, 45)}...](${v.url})`)
                .join('\n');

            if (sugerencias) {
                embed.addFields({ name: '💡 Otras sugerencias:', value: sugerencias, inline: false });
            }

            // 🔘 3. Botón Interactivo de Resumen
            const btnResumen = new ButtonBuilder()
                .setCustomId('btn_resumir_yt')
                .setLabel('📝 Resumir Video (IA)')
                .setStyle(ButtonStyle.Primary);

            const row = new ActionRowBuilder().addComponents(btnResumen);

            const responseMsg = await interaction.editReply({ 
                content: `🎥 **Resultado encontrado:**\n${videoSeleccionado.url}`, 
                embeds: [embed],
                components: [row]
            });

            // 🤖 4. Colector para escuchar el botón de Resumen
            const collector = responseMsg.createMessageComponentCollector({ time: 60000 }); // Valido por 60 seg

            collector.on('collect', async i => {
                if (i.customId === 'btn_resumir_yt') {
                    await i.deferReply({ ephemeral: true });

                    try {
                        const summaryAi = await groq.chat.completions.create({
                            messages: [
                                {
                                    role: 'system',
                                    content: 'Eres un asistente útil de Discord. Resume de forma muy concisa y atractiva de qué trata el video usando su título y descripción proporcionados. Usa viñetas o emojis.'
                                },
                                {
                                    role: 'user',
                                    content: `Título: ${videoSeleccionado.title}\nDescripción: ${videoSeleccionado.description || 'Sin descripción disponible.'}`
                                }
                            ],
                            model: 'llama-3.3-70b-versatile',
                            temperature: 0.5,
                        });

                        const resumen = summaryAi.choices[0]?.message?.content || 'No se pudo generar un resumen.';

                        await i.editReply({ 
                            content: `📋 **Resumen Express de Lumina para "${videoSeleccionado.title}":**\n\n${resumen}` 
                        });

                    } catch (err) {
                        console.error('Error al resumir:', err);
                        await i.editReply({ content: '⚠️ No pude generar el resumen en este momento.' });
                    }
                }
            });

            collector.on('end', () => {
                // Deshabilitar el botón cuando pase el tiempo limite
                btnResumen.setDisabled(true);
                interaction.editReply({ components: [row] }).catch(() => {});
            });

        } catch (error) {
            console.error('Error en comando YT:', error);
            await interaction.editReply('⚠️ Ocurrió un error al procesar la búsqueda en YouTube.');
        }
    },
};