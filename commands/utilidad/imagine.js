const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, Collection } = require('discord.js');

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
            // Limpiamos el prompt para que sea seguro ponerlo en una URL
            const encodedPrompt = encodeURIComponent(rawPrompt);
            
            // Usamos el motor de Pollinations que genera imágenes al instante mediante una URL estructurada
            // Le añadimos un número aleatorio al final para evitar que repita la misma imagen si piden el mismo prompt
            const imageUrl = `https://image.pollinations.ai/p/${encodedPrompt}?width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;

            // Creamos el archivo adjunto directamente desde la URL de la IA
            const attachment = new AttachmentBuilder(imageUrl, { name: 'lumina_imagine.png' });

            const embed = new EmbedBuilder()
                .setTitle('✨ Lumina AI Imaginó:')
                .setDescription(`**Prompt:** *${rawPrompt}*\n\n📈 *Usos hoy: ${userStats.count}/${DAILY_MAX}*`)
                .setImage('attachment://lumina_imagine.png')
                .setColor('#7289DA')
                .setFooter({ text: 'LuminaJS Core' });

            await interaction.editReply({ embeds: [embed], files: [attachment] });

        } catch (error) {
            console.error('Error en el comando imagine:', error);
            
            // Si algo sale mal, devolvemos el contador
            userStats.count -= 1;
            dailyLimits.set(userId, userStats);

            await interaction.editReply({ 
                content: '❌ Ocurrió un problema al renderizar la imagen. Intenta con otro concepto un poco más descriptivo.', 
            });
        }
    },
};