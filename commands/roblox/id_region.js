const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('id_music')
        .setDescription('Busca IDs de canciones y sonidos para usar en Roblox'),
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🎵 Buscador de IDs de Música')
            .setColor('#1DB954') // Color verde tipo Spotify
            .setDescription('Aquí tienes las mejores formas de encontrar música para tus juegos favoritos:')
            .addFields(
                { 
                    name: '🔎 Bibliotecas Online', 
                    value: '• [RobloxSong.com](https://robloxsong.com/): La base de datos más grande.\n• [MusicID.cc](https://musicid.cc/): Muy rápida para buscar por nombre.' 
                },
                { 
                    name: '💡 Tip Pro', 
                    value: 'Si buscas una canción específica de un anime (como para *Jujutsu Shenanigans*), intenta buscar el nombre del tema + "Roblox ID" en el buscador.' 
                },
                { 
                    name: '⚠️ Nota importante', 
                    value: 'Debido a las actualizaciones de privacidad de Roblox, muchas canciones con copyright ahora están silenciadas. ¡Busca las que digan "Clean" o "Bypassed"!' 
                }
            )
            .setFooter({ text: 'LuminaJS - Tu asistente de juegos' });

        await interaction.reply({ embeds: [embed] });
    },
};