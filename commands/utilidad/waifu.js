const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, Collection } = require('discord.js');

const cooldowns = new Collection();

// --- CONFIGURACIÓN ---
const COOLDOWN_SECONDS = 5; // Solo 5 segundos para que puedan usarlo rápido

module.exports = {
    data: new SlashCommandBuilder()
        .setName('waifu')
        .setDescription('Muestra una imagen de anime aleatoria de alta calidad ✨')
        .addStringOption(option =>
            option.setName('categoria')
                .setDescription('Elige qué tipo de imagen quieres ver')
                .setRequired(false)
                .addChoices(
                    { name: 'Waifu (Chicas de anime)', value: 'waifu' },
                    { name: 'Neko (Chicas gato)', value: 'neko' },
                    { name: 'Shinobu', value: 'shinobu' },
                    { name: 'Megumin', value: 'megumin' }
                )
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const now = Date.now();

        // --- ANTI SPAM (COOLDOWN) ---
        if (cooldowns.has(userId)) {
            const expirationTime = cooldowns.get(userId) + (COOLDOWN_SECONDS * 1000);
            if (now < expirationTime) {
                const timeLeft = ((expirationTime - now) / 1000).toFixed(1);
                return interaction.reply({ 
                    content: `⏳ ¡No te la vivas! Espera **${timeLeft} segundos** antes de pedir otra waifu.`, 
                    ephemeral: true 
                });
            }
        }

        // Si no seleccionan categoría, por defecto ponemos 'waifu'
        const categoria = interaction.options.getString('categoria') || 'waifu';

        // Le avisamos a Discord que el bot está buscando en los archivos de anime
        await interaction.deferReply();
        cooldowns.set(userId, now);

        try {
            // Hacemos una petición dinámica a la API para que nos devuelva un JSON con la URL de la imagen
            // Usamos fetch nativo (disponible a partir de Node.js v18+, y tu Render usa Node v22, así que jala perfecto)
            const response = await fetch(`https://api.waifu.pics/sfw/${categoria}`);
            const data = await response.json();

            if (!data.url) {
                throw new Error("No se recibió una URL válida de la API.");
            }

            // Creamos un Embed estético para mostrar la imagen
            const embed = new EmbedBuilder()
                .setTitle(`✨ Aquí tienes tu imagen (${categoria})`)
                .setImage(data.url)
                .setColor('#FF69B4') // Un color rosa chido
                .setFooter({ text: 'LuminaJS Fun Core' });

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('Error en el comando waifu:', error);
            await interaction.editReply({ 
                content: '❌ F, ocurrió un error al conectar con la base de datos de anime. Intenta de nuevo.', 
            });
        }
    },
};