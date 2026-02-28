const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yt')
        .setDescription('📺 Busca el enlace directo de un video en YouTube.')
        .addStringOption(option => 
            option.setName('busqueda')
                .setDescription('El título de lo que quieres buscar')
                .setRequired(true)),
                
    async execute(interaction) {
        // Activamos el escudo temporal para que Discord no cancele la interacción
        await interaction.deferReply(); 
        
        const q = interaction.options.getString('busqueda');
        const apiKey = process.env.YOUTUBE_API_KEY;

        if (!apiKey) {
            return interaction.editReply("❌ Falla en la matriz: Falta la API Key de YouTube.");
        }

        try {
            const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${encodeURIComponent(q)}&key=${apiKey}`;
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
                const videoId = data.items[0].id.videoId;
                const title = data.items[0].snippet.title;
                const cleanTitle = title.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
                
                await interaction.editReply(`📺 **${cleanTitle}**\nhttps://www.youtube.com/watch?v=${videoId}`);
            } else {
                await interaction.editReply("❌ Nada encontrado en la matriz de YouTube.");
            }
        } catch (error) {
            console.error("Error en API YT (Slash):", error);
            await interaction.editReply("❌ Error de conexión con los servidores de Google.");
        }
    },
};