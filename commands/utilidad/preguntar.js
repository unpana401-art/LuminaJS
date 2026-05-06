const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('preguntar')
        .setDescription('Habla con LuminaJS')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel])
        .addStringOption(option => option.setName('duda').setDescription('Tu duda').setRequired(true)),

    async execute(interaction) {
        // ESTA LÍNEA DEBE IR AQUÍ ADENTRO O NO FUNCIONARÁ
        await interaction.deferReply(); 

        const query = interaction.options.getString('duda');
        try {
            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: query }],
                model: 'llama-3.3-70b-versatile',
            });
            await interaction.editReply(completion.choices[0].message.content);
        } catch (error) {
            await interaction.editReply("⚠️ Error de conexión.");
        }
    },
};