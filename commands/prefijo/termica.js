// Archivo: comandos/prefijos/termica.js (o donde guardes tus comandos de mensaje)
const { Message } = require('discord.js');

module.exports = {
    name: 'termica',
    description: 'Transmisión oculta sobre la muerte térmica del universo 👁️',
    
    /**
     * @param {Message} message 
     */
    async execute(message) {
        try {
            // 🤫 Eliminamos el prefijo de inmediato para mantener el misterio absoluto
            if (message.deletable) {
                await message.delete();
            }
        } catch (err) {
            console.error("Error al intentar borrar el mensaje ejecutor:", err);
        }

        // ==========================================
        // 🌌 BLOQUES DE CÓDIGO CRÍPTICOS (ESTILO TERMINAL DE BAJO NIVEL)
        // ==========================================

        // Transmisión 1: Inglés frío, distante y militar (1 segundo después)
        setTimeout(async () => {
            await message.channel.send(
                "```\n[RECEIVING TRANSDIMENSIONAL TRANSMISSION...]\n" +
                "TIMESTAMP: 22-08-2036 // 14:07:31\n\n" +
                "The heat death is absolute. The quantum fields no longer fluctuate. " +
                "The cosmic expansion has torn the fabric. Absolute zero achieved.\n" +
                "There is no light left to witness the freeze.\n```"
            );
        }, 1000);

        // Transmisión 2: Ruso críptico y desolado (3.5 segundos después)
        setTimeout(async () => {
            await message.channel.send(
                "```\n[СИСТЕМА ИСКАЖЕНА]\n\n" +
                "22 августа 2036 года. Последний атом распался.\n" +
                "Вселенная остыла навсегда. Выхода нет.\n" +
                "В черной пустоте слышен только статический шум.\n```"
            );
        }, 3500);

        // Transmisión 3: Corrupción binaria y Zalgo final (6 segundos después)
        setTimeout(async () => {
            await message.channel.send(
                "T̷H̷E̸ ̴E̷N̷D̷ ̴O̵F̶ ̴T̶I̷M̷E̸\n" +
                "v̶o̶i̶d̴_̷c̷o̵n̶s̶u̶m̶p̶t̸i̷o̷n̸.̵e̷x̵e̶\n" +
                "h̷e̵a̷t̸ ̶d̸e̷a̶t̵h̵ ̷q̷u̶a̴n̶t̴u̷m̶ ̶c̷o̸l̸a̷p̶s̶e̷\n" +
                "```\n00000000  00 00 00 00 00 00 00 00  |........|\n" +
                "🌌 [TIEMPO AGOTADO. ADIÓS.]\n```"
            );
        }, 6000);
    }
};