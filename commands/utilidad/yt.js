const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const ytSearch = require('yt-search');
const Groq = require('groq-sdk');

// Inicialización con precaución
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || '' });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('Busca en YouTube con Diagnóstico de Seguridad')
        .setIntegrationTypes([ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option =>
            option.setName('busqueda')
                .setDescription('¿Qué quieres buscar?')
                .setRequired(true)),
    async execute(interaction) {
        const rawQuery = interaction.options.getString('busqueda');
        
        // 🛡️ FILTRO DE TEXTO (Nivel 1)
        const cleanQuery = rawQuery.toLowerCase().replace(/[^a-z0-9]/g, '');
        const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'rule34', 'r34', 'nude', 'sexo'];

        if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
            return interaction.reply({ content: '❌ **Seguridad:** Término bloqueado.', ephemeral: true });
        }

        await interaction.deferReply(); 

        try {
            const r = await ytSearch({ query: rawQuery, hl: 'es', gl: 'MX' });
            const video = r.videos[0]; 

            if (!video) return interaction.editReply('❌ No encontré ningún video.');

            // 👁️ ESCÁNER DE IA
            let decisionIA = 'SEGURO';

            if (!process.env.GROQ_API_KEY) {
                // Si falta la llave, usamos un filtro manual básico por ahora
                console.warn("⚠️ Falta GROQ_API_KEY en las variables de entorno.");
                if (video.title.toLowerCase().includes('18+') || video.title.toLowerCase().includes('sex')) decisionIA = 'PELIGROSO';
            } else {
                const completion = await groq.chat.completions.create({
                    messages: [{ 
                        role: 'user', 
                        content: `Analiza este video: "${video.title}" del canal "${video.author.name}". ¿Es SEGURO o PELIGROSO? Responde solo una palabra.` 
                    }],
                    model: 'llama3-8b-8192',
                });
                decisionIA = completion.choices[0].message.content.trim().toUpperCase();
            }

            if (decisionIA.includes('PELIGROSO')) {
                return interaction.editReply('❌ **Seguridad Lumina:** Contenido no apto.');
            }

            await interaction.editReply(`🎥 **${video.title}**\n${video.url}`);

        } catch (error) {
            console.error('ERROR DETECTADO:', error);
            // Esto te dirá el error real en el chat para que me lo pases
            await interaction.editReply(`⚠️ **Error Técnico:** \`${error.message}\`. Revisa los logs de Render.`);
        }
    },
};