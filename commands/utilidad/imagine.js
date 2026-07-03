const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, Collection } = require('discord.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Inicialización correcta
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const cooldowns = new Collection();
const dailyLimits = new Collection();

// --- CONFIGURACIÓN ---
const DAILY_MAX = 5;
const COOLDOWN_SECONDS = 10;

// Filtro de palabras inapropiadas
const forbiddenWords = ['nsfw', 'gore', 'sangre', 'desnudo', 'violencia', 'rule 34', '+18', 'porno'];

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
        const rawPrompt = interaction.options.getString('prompt');
        const promptLower = rawPrompt.toLowerCase();

        // --- 1. FILTRO DE PALABRAS PROHIBIDAS ---
        const containsForbidden = forbiddenWords.some(word => promptLower.includes(word));
        if (containsForbidden) {
             return interaction.reply({ 
                 content: '🚨 ¡Oye, oye, más despacio cerebrito! Lumina no genera imágenes raras o inapropiadas. Intenta con otra cosa ✌️', 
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
            // Usamos un modelo multimodal nativo compatible con generación de imagen (Gemini 2.0/2.5 Flash)
            const model = ai.getGenerativeModel({ model: "gemini-2.0-flash" });

            // Le pedimos explícitamente que genere la imagen usando las modalidades de respuesta
            const response = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: `Genera una imagen basada en este prompt de forma detallada: ${rawPrompt}` }] }],
                generationConfig: {
                    responseModalities: ["IMAGE"],
                }
            });

            // Buscamos la parte de la respuesta que contenga los bytes de la imagen generada
            const candidates = response.response.candidates;
            const part = candidates[0].content.parts.find(p => p.inlineData);

            if (!part || !part.inlineData) {
                throw new Error("Google no devolvió datos de imagen válidos.");
            }

            const base64Image = part.inlineData.data;
            const buffer = Buffer.from(base64Image, 'base64');
            const attachment = new AttachmentBuilder(buffer, { name: 'lumina_imagine.png' });

            const embed = new EmbedBuilder()
                .setTitle('✨ Lumina AI Imaginó:')
                .setDescription(`**Prompt:** *${rawPrompt}*\n\n📈 *Usos hoy: ${userStats.count}/${DAILY_MAX}*`)
                .setImage('attachment://lumina_imagine.png')
                .setColor('#7289DA')
                .setFooter({ text: 'LuminaJS Core' });

            await interaction.editReply({ embeds: [embed], files: [attachment] });

        } catch (error) {
            console.error('Error en el comando imagine:', error);
            
            // Si falla, le devolvemos su uso del día
            userStats.count -= 1;
            dailyLimits.set(userId, userStats);

            await interaction.editReply({ 
                content: '❌ Ocurrió un problema al procesar la imagen con la IA. Asegúrate de que el prompt no sea muy extraño o intenta de nuevo.', 
            });
        }
    },
};