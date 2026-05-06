const { REST, Routes } = require('discord.js');
require('dotenv').config();

// 📝 AQUÍ AGREGAMOS AMBOS COMANDOS PARA QUE DISCORD LOS VEA
const commands = [
    {
        name: 'yt',
        description: 'Busca en YouTube con filtro de IA',
        integration_types: [0, 1], // 0: Guild, 1: User
        contexts: [0, 1, 2],       // 0: Guilds, 1: Bot DM, 2: Private Channels
        options: [
            {
                name: 'busqueda',
                description: '¿Qué quieres buscar?',
                type: 3, 
                required: true
            }
        ]
    },
    {
        name: 'preguntar',
        description: 'Habla con LuminaJS en cualquier lugar',
        integration_types: [0, 1], 
        contexts: [0, 1, 2],
        options: [
            {
                name: 'duda',
                description: '¿Qué quieres saber?',
                type: 3, 
                required: true
            }
        ]
    }
];

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log(`🚀 Registrando comandos en modo GLOBAL (yt y preguntar)...`);

        await rest.put(
            Routes.applicationCommands(process.env.clientId), 
            { body: commands },
        );

        console.log(`✅ ¡LISTO! Ahora /yt y /preguntar son globales.`);
    } catch (error) {
        console.error('❌ Error al registrar:', error);
    }
})();