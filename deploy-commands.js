const { REST, Routes, ApplicationIntegrationType, InteractionContextType } = require('discord.js');
require('dotenv').config();

// Definimos los comandos manualmente con los permisos de "App de Usuario"
const commands = [
    {
        name: 'yt',
        description: 'Busca en YouTube con Escudo de IA',
        integration_types: [0, 1], // 0: Guild, 1: User (Instalación de usuario)
        contexts: [0, 1, 2],       // 0: Guilds, 1: Bot DM, 2: Private Channels
        options: [
            {
                name: 'busqueda',
                description: '¿Qué quieres buscar?',
                type: 3, // String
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
        console.log(`🚀 Registrando comandos como APP GLOBAL...`);

        // Usamos Routes.applicationCommands porque son globales de la App
        await rest.put(
            Routes.applicationCommands(process.env.clientId), 
            { body: commands },
        );

        console.log(`✅ ¡LISTO! Ahora los comandos son globales.`);
        console.log(`💡 Nota: Si no aparecen, reinicia tu Discord (Ctrl+R o cierra la app).`);
    } catch (error) {
        console.error('❌ Error al registrar:', error);
    }
})();