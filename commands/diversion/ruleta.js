const { SlashCommandBuilder, EmbedBuilder, Collection } = require('discord.js');

// Guardamos las partidas activas en el servidor
const partidas = new Collection(); 
// Colección para contar cuántas veces ha sobrevivido cada usuario en total
const records = new Collection();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ruleta')
        .setDescription('El clásico juego de la ruleta rusa. ¿Te la juegas? 🎲'),

    async execute(interaction) {
        const guildId = interaction.guild.id;
        const userId = interaction.user.id;

        // Si no hay una partida activa en este servidor, creamos un tambor nuevo con 6 recámaras
        if (!partidas.has(guildId)) {
            // Un array con 6 espacios, donde el '1' es la bala y los '0' son recámaras vacías
            const tambor = [0, 0, 0, 0, 0, 0];
            const posicionBala = Math.floor(Math.random() * 6);
            tambor[posicionBala] = 1;

            partidas.set(guildId, {
                tambor: tambor,
                intentos: 0
            });
        }

        const partida = partidas.get(guildId);
        // Sacamos el primer tiro del tambor
        const tiro = partida.tambor.shift(); 
        partida.intentos += 1;

        // Inicializamos el récord del usuario si es su primera vez jugando
        if (!records.has(userId)) records.set(userId, 0);

        if (tiro === 1) {
            // ¡PUM! Explotó. Reiniciamos la partida del servidor
            partidas.delete(guildId);
            const rachas = records.get(userId);
            records.set(userId, 0); // Pierde su racha actual

            const embedMuerte = new EmbedBuilder()
                .setTitle('💥 ¡💥 P U M ! 💥')
                .setDescription(`💀 **${interaction.user.username}** presionó el gatillo y la bala impactó. Su racha de supervivencia ha vuelto a 0.`)
                .setColor('#FF0000')
                .addFields(
                    { name: '🔫 Intentos soportados por el tambor:', value: `${partida.intentos} de 6`, inline: true }
                )
                .setFooter({ text: 'El tambor ha sido recargado...' });

            return interaction.reply({ embeds: [embedMuerte] });
        } else {
            // Sobrevivió. Aumentamos su racha en memoria
            const nuevaRacha = records.get(userId) + 1;
            records.set(userId, nuevaRacha);

            // Actualizamos la partida en el servidor
            partidas.set(guildId, partida);

            const embedSuerte = new EmbedBuilder()
                .setTitle('⏳ *Clic...*')
                .setDescription(`😮💨 **${interaction.user.username}** jaló el gatillo... y la recámara estaba vacía. ¡Te salvaste!`)
                .setColor('#00FF00')
                .addFields(
                    { name: '🔥 Racha actual:', value: `${nuevaRacha} seguidas`, inline: true },
                    { name: '🔮 Quedan en el tambor:', value: `${partida.tambor.length} recámaras`, inline: true }
                )
                .setFooter({ text: 'El siguiente en usar /ruleta corre más peligro...' });

            return interaction.reply({ embeds: [embedSuerte] });
        }
    },
};