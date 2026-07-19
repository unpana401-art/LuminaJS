import { SlashCommandBuilder } from 'discord.js';
import Groq from 'groq-sdk';
// Importamos tu mapa de economía y la función de guardado directo
// Ajusta la ruta ('../../banco.js') dependiendo de qué tan al fondo esté tu comando en la carpeta utilidad
import { economiaGlobal, guardarBanco } from '../../banco.js'; 

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

export default {
    data: new SlashCommandBuilder()
        .setName('codigo')
        .setDescription('Genera bloques de código puro sin explicaciones (Cuesta 50 monedas).')
        .addStringOption(option =>
            option.setName('prompt')
                .setDescription('¿Qué código necesitas que genere?')
                .setRequired(true)
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const promptCodigo = interaction.options.getString('prompt');

        // 1. Obtener las monedas del usuario desde tu Map en memoria (si no existe, su saldo es 0)
        const monedasUsuario = economiaGlobal.get(userId) || 0;

        // 2. Verificar si le alcanza para las 50 monedas
        if (monedasUsuario < 50) {
            return interaction.reply({ 
                content: `❌ No te alcanzan las monedas, bro. Tienes 🪙 **${monedasUsuario}** y necesitas **50** de tu /trabajo.`, 
                ephemeral: true 
            });
        }

        // Deferimos la respuesta porque Groq puede tomarse un par de segundos
        await interaction.deferReply();

        try {
            // 3. Restar las 50 monedas del mapa en memoria y guardar en el JSON central
            economiaGlobal.set(userId, monedasUsuario - 50);
            guardarBanco(); // Tu función que escribe en recursos/billeteras_central.json

            // 4. Petición a Groq con el System Prompt estricto
            const chatCompletion = await groq.chat.completions.create({
                messages: [
                    { 
                        role: 'system', 
                        content: 'Eres un generador de código puro. Tu única tarea es escribir el script o código que pida el usuario. Está ABSOLUTAMENTE PROHIBIDO que saludes, expliques, pongas notas, dejes comentarios de texto o hables. Devuelve ÚNICAMENTE el bloque de código limpio dentro de sus marcas (```).' 
                    },
                    { 
                        role: 'user', 
                        content: promptCodigo 
                    }
                ],
                model: 'llama3-8b-8192',
            });

            const codigoResultado = chatCompletion.choices[0]?.message?.content || '// Error al generar el script.';

            // 5. Mandar el bloque final con el saldo actualizado
            const nuevoSaldo = economiaGlobal.get(userId);
            await interaction.editReply({
                content: `🪙 **Gastaste 50 monedas.** Tu saldo actual es: 🪙 **${nuevoSaldo}**\n\n${codigoResultado}`
            });

        } catch (error) {
            console.error('Error en el comando /codigo:', error);
            await interaction.editReply({ 
                content: 'Hubo un fallo en la matriz de Groq al generar tu código. 💀' 
            });
        }
    },
};