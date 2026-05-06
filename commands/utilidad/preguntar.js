const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');

// Inicializamos la IA
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con filtro de seguridad IA')
        // 🌍 Configuración para que aparezca en todos lados (User Install)
        .setIntegrationTypes([
            ApplicationIntegrationType.UserInstall, 
            ApplicationIntegrationType.GuildInstall
        ])
        .setContexts([
            InteractionContextType.Guild, 
            InteractionContextType.BotDM, 
            InteractionContextType.PrivateChannel
        ])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué video quieres buscar?')
                .setRequired(true)),

    async execute(interaction) {
        // 🛡️ PASO 1: Avisar a Discord que estamos procesando (evita el error rojo)
        await interaction.deferReply(); 

        const query = interaction.options.getString('busqueda');
        
        try {
            // PASO 2: Buscar el video
            const r = await ytSearch(query);
            const video = r.videos[0];

            if (!video) {
                return interaction.editReply('❌ No encontré ningún video con ese nombre.');
            }

            // PASO 3: La IA analiza si el título es seguro
            const completion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: 'system', 
                        content: 'Eres un filtro de seguridad. Responde ÚNICAMENTE "SEGURO" o "PELIGROSO".' 
                    },
                    { 
                        role: 'user', 
                        content: `¿Es este título apto para todo público o es contenido sexual/peligroso?: "${video.title}"` 
                    }
                ],
                model: 'llama-3.3-70b-versatile', 
                temperature: 0.1,
            });

            const decision = completion.choices[0].message.content;

            // PASO 4: Bloquear si es peligroso o enviar si es seguro
            if (decision.includes('PELIGROSO')) {
                return interaction.editReply('🚫 **Lumina Security:** El contenido detectado no es apto para mostrarse aquí.');
            }

            await interaction.editReply(`🎥 **${video.title}**\n${video.url}\n\n*Canal: ${video.author.name}*`);

        } catch (error) {
            console.error('Error en YT Command:', error);
            await interaction.editReply('⚠️ Hubo un error al conectar con YouTube o con la IA.');
        }
    },
};