const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS (Seguro)')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('duda').setDescription('¿Qué quieres saber?').setRequired(true)),

    async execute(interaction) {
        await interaction.deferReply(); 

        const query = interaction.options.getString('duda');
        
        // 🛡️ Filtro de Seguridad
        const cleanQuery = query.toLowerCase().replace(/[^a-z0-9]/g, '');
        const listaNegra = ['semen', 'sperm', 'hentai', 'porno', 'porn', 'pene', 'dick', 'xxx', 'sexo'];

        if (listaNegra.some(palabra => cleanQuery.includes(palabra))) {
            return interaction.editReply("❌ **Seguridad Lumina:** No puedo procesar contenido inapropiado.");
        }

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: 'Eres LuminaJS, una IA experta en física y programación. Responde de forma clara.' },
                    { role: 'user', content: query }
                ],
                model: 'llama-3.3-70b-versatile', 
            });

            const respuesta = completion.choices[0].message.content;
            await interaction.editReply(respuesta.length > 2000 ? respuesta.substring(0, 1990) + "..." : respuesta);
        } catch (error) {
            await interaction.editReply("⚠️ Fallo en la conexión con la IA.");
        }
    },
};