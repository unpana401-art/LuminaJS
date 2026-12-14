const { SlashCommandBuilder } = require('discord.js');
const Groq = require('groq-sdk');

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
        const economy = interaction.client.luminaCore?.economy;

        if (!economy) {
            return interaction.reply({
                content: '⚠️ La economía de Lumina Core no está disponible.',
                ephemeral: true
            });
        }

        try {
            const balance = BigInt(await economy.getBalance(userId) ?? '0');

            if (balance < 50n) {
                return interaction.reply({
                    content: `❌ No te alcanzan las monedas. Tienes 🪙 **${balance}** y necesitas **50**.`,
                    ephemeral: true
                });
            }

            await interaction.deferReply({ ephemeral: true });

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

            // El débito es atómico en Neon y solo ocurre tras generar el código.
            const movimiento = await economy.debit(userId, 50, {
                description: 'Generación de código',
                referenceId: `codigo:${userId}:${Date.now()}`,
                metadata: { source: 'codigo' }
            });

            await interaction.editReply({
                content: `🪙 **Gastaste 50 monedas.** Tu saldo actual es: 🪙 **${movimiento.balance}**\\n\\n${codigoResultado}`
            });
        } catch (error) {
            console.error('Error en el comando /codigo:', error);

            const mensaje = error.message === 'Saldo insuficiente.'
                ? '❌ Tu saldo cambió mientras se generaba el código y ya no alcanza para pagar las 50 monedas. No se realizó ningún cobro.'
                : '❌ Hubo un error al generar el código o registrar el cobro. Si el código se generó pero el cobro falló, no se entregó el resultado.';

            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: mensaje });
            } else {
                await interaction.reply({ content: mensaje, ephemeral: true });
            }
        }
    },
};
