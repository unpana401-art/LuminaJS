const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, Collection } = require('discord.js');
const { GoogleGenAI } = require('@google/generative-ai');

const ai = new GoogleGenAI(process.env.GEMINI_API_KEY);

// Colecciones en memoria para guardar los tiempos y usos de los usuarios
const cooldowns = new Collection();
const dailyLimits = new Collection();

// --- CONFIGURACIÓN DE LÍMITES ---
const DAILY_MAX = 5; // Cuántas imágenes puede pedir un usuario al día
const COOLDOWN_SECONDS = 10; // Segundos de espera entre cada comando

module.exports = {
    data: new SlashCommandBuilder()
        .setName('imagine')
        .setDescription('Genera una imagen con IA (Límite diario y espera de 10s)')
        .addStringOption(option =>
            option.setName('prompt')
                .setDescription('¿Qué quieres que imagine Lumina?')
                .setRequired(true)
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const now = Date.now();

        // --- 1. LÓGICA DE COOLDOWN (10 SEGUNDOS) ---
        if (cooldowns.has(userId)) {
            const expirationTime = cooldowns.get(userId) + (COOLDOWN_SECONDS * 1000);
            if (now < expirationTime) {
                const timeLeft = ((expirationTime - now) / 1000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ Aguanta, Lumina está procesando. Espera **${timeLeft} segundos** antes de volver a imaginar.`, 
                    ephemeral: true 
                });
            }
        }

        // --- 2. LÓGICA DE LÍMITE DIARIO ---
        // Obtenemos la fecha de hoy (ej. "2026-07-02") para saber cuándo resetear el contador
        const today = new Date().toISOString().split('T')[0]; 
        let userStats = dailyLimits.get(userId);
        
        // Si el usuario no tiene registros o ya cambió de día, reseteamos a 0
        if (!userStats || userStats.date !== today) {
            userStats = { count: 0, date: today };
        }

        // Verificamos si ya llegó a su límite
        if (userStats.count >= DAILY_MAX) {
            return interaction.reply({ 
                content: `🛑 Límite alcanzado. Ya generaste tus **${DAILY_MAX} imágenes** de hoy. ¡Vuelve mañana!`, 
                ephemeral: true 
            });
        }

        // --- PASÓ LOS LÍMITES, EMPEZAMOS A GENERAR ---
        const prompt = interaction.options.getString('prompt');
        await interaction.deferReply();

        // Actualizamos los contadores ANTES de generar para evitar doble spam
        cooldowns.set(userId, now);
        userStats.count += 1;
        dailyLimits.set(userId, userStats);

        try {
            const model = ai.getGenerativeModel({ model: "imagen-3.0-generate-002" });

            const result = await model.generateImages({
                prompt: prompt,
                numberOfImages: 1,
                outputMimeType: "image/jpeg",
                aspectRatio: "1:1"
            });

            const base64Image = result.generatedImages[0].image.imageBytesBase64;
            const buffer = Buffer.from(base64Image, 'base64');
            const attachment = new AttachmentBuilder(buffer, { name: 'lumina_imagine.jpg' });

            const embed = new EmbedBuilder()
                .setTitle('✨ Lumina AI Imaginó:')
                .setDescription(`**Prompt:** *${prompt}*\n\n📈 *Usos hoy: ${userStats.count}/${DAILY_MAX}*`)
                .setImage('attachment://lumina_imagine.jpg')
                .setColor('#7289DA')
                .setFooter({ text: 'LuminaJS Core' });

            await interaction.editReply({ embeds: [embed], files: [attachment] });

        } catch (error) {
            console.error('Error en el comando imagine:', error);
            
            // Si Google falla, le devolvemos su "ficha" al usuario para que no pierda su intento
            userStats.count -= 1;
            dailyLimits.set(userId, userStats);

            await interaction.editReply({ 
                content: '❌ F, ocurrió un error intentando conectar con Google AI. Intenta con otro prompt.', 
            });
        }
    },
};