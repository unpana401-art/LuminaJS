const { SlashCommandBuilder } = require('discord.js');
const Groq = require('groq-sdk');
const { economiaGlobal, guardarBanco } = require('../../banco.js');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

module.exports = {
    data: new SlashCommandBuilder()
        .setName('codigo')
        .setDescription('Genera bloques de código (Cuesta 50 monedas).')
        .addStringOption(option =>
            option.setName('prompt')
                .setDescription('¿Qué código necesitas que genere?')
                .setRequired(true)
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const promptCodigo = interaction.options.getString('prompt');
        const monedasUsuario = economiaGlobal.get(userId) || 0;

        if (monedasUsuario < 50) {
            return interaction.reply({
                content: `❌ No te alcanzan las monedas. Tienes 🪙 **${monedasUsuario}** y necesitas **50**.`,
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    {
                        role: 'system',
                        content: 'Genera únicamente el código solicitado. Devuelve el código dentro de un bloque Markdown con el lenguaje correspondiente. No incluyas explicaciones fuera del bloque.'
                    },
                    {
                        role: 'user',
                        content: promptCodigo
                    }
                ],
                model: 'openai/gpt-oss-20b',
                max_completion_tokens: 2000,
            });

            const codigoResultado = chatCompletion.choices[0]?.message?.content;
            if (!codigoResultado) {
                throw new Error('Groq devolvió una respuesta vacía.');
            }

            // Cobrar solo después de generar el código correctamente.
            economiaGlobal.set(userId, monedasUsuario - 50);
            guardarBanco();

            const nuevoSaldo = economiaGlobal.get(userId);
            await interaction.editReply({
                content: `🪙 **Gastaste 50 monedas.** Tu saldo actual es: 🪙 **${nuevoSaldo}**\\n\\n${codigoResultado}`
            });
        } catch (error) {
            console.error('Error en el comando /codigo:', error);
            await interaction.editReply({
                content: '❌ Hubo un error al generar el código. No se descontaron tus 50 monedas.'
            });
        }
    },
};
