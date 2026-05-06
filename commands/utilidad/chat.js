const { SlashCommandBuilder } = require('discord.js');
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ask')
        .setDescription('Habla con la inteligencia de LuminaJS')
        .addStringOption(option =>
            option.setName('pregunta')
                .setDescription('¿Qué quieres preguntarme?')
                .setRequired(true)),
    async execute(interaction) {
        const pregunta = interaction.options.getString('pregunta');
        await interaction.deferReply();

        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: 'system', 
                        content: 'Eres LuminaJS, una IA avanzada, amable y con un toque de ingenio. Eres experta en programación, física y matemáticas. Responde de forma clara pero profunda, como un colaborador experto.' 
                    },
                    { role: 'user', content: pregunta }
                ],
                model: 'llama-3.3-70b-versatile', // El modelo nuevo que sí funciona
                temperature: 0.7, // Esto le da "creatividad" a la respuesta
            });

            const respuesta = completion.choices[0].message.content;

            // Si la respuesta es muy larga, Discord no la deja pasar (límite 2000 carac.)
            if (respuesta.length > 2000) {
                return interaction.editReply(respuesta.substring(0, 1990) + "...");
            }

            await interaction.editReply(respuesta);

        } catch (error) {
            console.error(error);
            await interaction.editReply("❌ Mi cerebro se sobrecalentó un poco. ¿Podrías repetir la pregunta?");
        }
    },
};