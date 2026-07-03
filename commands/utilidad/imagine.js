const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, Collection } = require('discord.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Inicialización corregida
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const cooldowns = new Collection();
const dailyLimits = new Collection();

// --- CONFIGURACIÓN ---
const DAILY_MAX = 5;
const COOLDOWN_SECONDS = 10;

// Filtro básico de palabras inapropiadas (puedes agregar las que quieras aquí)
const forbiddenWords = ['nsfw', 'gore', 'sangre', 'desnudo', 'violencia', 'Rule 34', '+18', 'porno'];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('imagine')
        .setDescription('Genera una imagen con IA de forma segura')
        .addStringOption(option =>
            option.setName('prompt')
                .setDescription('¿Qué quieres que imagine Lumina?')
                .setRequired(true)
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const now = Date.now();
        const prompt = interaction.options.getString('prompt').toLowerCase(); // Lo pasamos a minúsculas para revisar

        // --- 1. FILTRO DE PALABRAS PROHIBIDAS ---
        const containsForbidden = forbiddenWords.some(word => prompt.includes(word));
        if (containsForbidden) {
             return interaction.reply({ 
                 content: '🚨 ¡Oye, oye, más despacio cerebrito! Lumina no genera imágenes raras o inapropiadas. Intenta con algo familiar ✌️', 
                 ephemeral: true 
             });
        }

        // --- 2. LÓGICA DE COOLDOWN (10 SEGUNDOS) ---
        if (cooldowns.has(userId)) {
            const expirationTime = cooldowns.get(userId) + (COOLDOWN_SECONDS * 1000);
            if (now < expirationTime) {
                const timeLeft = ((expirationTime - now) / 1000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ Tranquilo viejo, LuminaJS está procesando. Espera **${timeLeft} segundos**.`, 
                    ephemeral: true 
                });
            }
        }

        // --- 3. LÓGICA DE LÍMITE DIARIO ---
        const today = new Date().toISOString().split('T')[0]; 
        let userStats = dailyLimits.get(userId);
        
        if (!userStats || userStats.date !== today) {
            userStats = { count: 0, date: today };
        }

        if (userStats.count >= DAILY_MAX) {
            return interaction.reply({ 
                content: `🛑 Límite alcanzado. Ya generaste tus **${DAILY_MAX} imágenes** de hoy. ¡Intenta de nuevo mañana!`, 
                ephemeral: true 
            });
        }

        // --- PASÓ LOS FILTROS, EMPEZAMOS A GENERAR ---
        await interaction.deferReply();

        cooldowns.set(userId, now);
        userStats.count += 1;
        dailyLimits.set(userId, userStats);

        try {
            // Usamos el modelo correcto de Google
            const model = ai.getGenerativeModel({ model: "imagen-3.0-generate-002" });

            const result = await model.generateImages({
                prompt: interaction.options.getString('prompt'), // Usamos el prompt original con mayúsculas/minúsculas
                numberOfImages: 1,
                outputMimeType: "image/jpeg",
                aspectRatio: "1:1"
            });

            const base64Image = result.generatedImages[0].image.imageBytesBase64;
            const buffer = Buffer.from(base64Image, 'base64');
            const attachment = new AttachmentBuilder(buffer, { name: 'lumina_imagine.jpg' });

            const embed = new EmbedBuilder()
                .setTitle('✨ Lumina AI Imaginó:')
                .setDescription(`**Prompt:** *${interaction.options.getString('prompt')}*\n\n📈 *Usos hoy: ${userStats.count}/${DAILY_MAX}*`)
                .setImage('attachment://lumina_imagine.jpg')
                .setColor('#7289DA')
                .setFooter({ text: 'LuminaJS Core' });

            await interaction.editReply({ embeds: [embed], files: [attachment] });

        } catch (error) {
            console.error('Error en el comando imagine:', error);
            
            userStats.count -= 1;
            dailyLimits.set(userId, userStats);

            // Verificamos si el error viene de los filtros internos de Google
            if (error.message && error.message.includes("SAFETY")) {
                 return interaction.editReply({ 
                    content: '🛑 La Inteligencia Artificial de Google bloqueó tu prompt por seguridad. Intenta pedir algo más tranquilo.', 
                });
            }

            await interaction.editReply({ 
                content: '❌ Error de conexión con Google AI. Intenta de nuevo más tarde.', 
            });
        }
    },
};