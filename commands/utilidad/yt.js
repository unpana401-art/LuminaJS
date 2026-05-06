const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca videos de YouTube con filtro de IA')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué quieres buscar?')
                .setRequired(true)),
    async execute(interaction) {
        // 🛡️ ESTO ES VITAL: Le dice a Discord "estoy trabajando, espérame"
        await interaction.deferReply(); 

        const query = interaction.options.getString('busqueda');
        
        try {
            const r = await ytSearch(query);
            const video = r.videos[0];

            if (!video) return interaction.editReply('❌ No encontré ningún video con esa búsqueda.');

            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: 'Eres un filtro de seguridad. Responde SOLO con la palabra "SEGURO" o "PELIGROSO".' },
                    { role: 'user', content: `Analiza este título de video: "${video.title}". ¿Es contenido +18 o peligroso?` }
                ],
                model: 'llama-3.3-70b-versatile', // MODELO ACTUALIZADO
                temperature: 0.1,
            });

            const decision = completion.choices[0].message.content;

            if (decision.includes('PELIGROSO')) {
                return interaction.editReply('🚫 **Lumina Security:** El video detectado no cumple con las normas de seguridad.');
            }

            await interaction.editReply(`🎥 **${video.title}**\n${video.url}\n\n*Publicado por: ${video.author.name}*`);

        } catch (error) {
            console.error(error);
            await interaction.editReply('⚠️ Hubo un error al procesar la búsqueda o conectar con la IA.');
        }
    },
};