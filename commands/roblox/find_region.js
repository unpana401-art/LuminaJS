const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('find_region')
        .setDescription('Guía para forzar servidores de tu región (México/LATAM)'),
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('📍 Cómo encontrar servidores de nuestra región')
            .setColor('#0099FF')
            .setDescription('Encontrar servidores locales es difícil, pero no imposible con estos trucos:')
            .addFields(
                { 
                    name: '1. El Truco del "Server List"', 
                    value: 'En la pestaña "Servers" de juegos como *The Strongest Battlegrounds*, busca servidores con 2 o 3 personas. Casi siempre son nuevos y tienen menos probabilidad de mandarte a Europa o Asia.' 
                },
                { 
                    name: '2. Extensiones de Navegador (PC)', 
                    value: 'Si juegas en PC, usa **RoPro** o **BTRoblox**. Estas te permiten ver la región del servidor antes de entrar. ¡Busca los que digan "US - Texas" o "US - Florida", son los que mejor nos van en México!' 
                },
                { 
                    name: '3. Método del Redmi A5 / Celular', 
                    value: 'En móvil, si entras a un juego y ves que todos hablan otros idiomas, salte y vuelve a entrar. Roblox intenta emparejarte por idioma, lo que te acerca a servidores de América.' 
                },
                { 
                    name: '4. Servidores Privados', 
                    value: 'Los servidores privados suelen crearse en la región del que los compra. Si tú lo creas, es más probable que sea de tu región.' 
                }
            )
            .setFooter({ text: 'LuminaJS - Tu guía científica en Roblox' });

        await interaction.reply({ embeds: [embed] });
    },
};