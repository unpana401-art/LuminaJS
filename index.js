const { Client, GatewayIntentBits, REST, Routes } = require('discord.js');
const { Groq } = require('groq-sdk');
require('dotenv').config();

// Inicializar Groq
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

// Inicializar Discord Client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// Definir los comandos de barra (Slash Commands)
const commands = [
    {
        name: 'ping',
        description: 'Verifica la latencia del bot.',
    },
    {
        name: 'info',
        description: 'Muestra información sobre LuminaJS.',
    }
];

// Evento: Cuando el bot se enciende
client.once('ready', async () => {
    console.log(`¡LuminaJS lista en todas las dimensiones! 🌀 Conectada como ${client.user.tag}`);

    // Registrar los comandos automáticamente al iniciar
    try {
        const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
        console.log('Registrando comandos de barra (/) globales...');

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log('¡Comandos registrados exitosamente!');
    } catch (error) {
        console.error('Error al registrar comandos:', error);
    }
});

// Evento: Manejar los comandos de barra cuando alguien los usa
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'ping') {
        await interaction.reply(`¡Pong! Latencia: ${client.ws.ping}ms. Lista para calcular física dimensional.`);
    }

    if (interaction.commandName === 'info') {
        await interaction.reply('Soy LuminaJS, un bot impulsado por IA. Puedes preguntarme sobre código, teoría de cuerdas, o cómo jugar Minecraft.');
    }
});

// Evento: Manejar los mensajes normales en el chat con la IA de Groq
client.on('messageCreate', async (message) => {
    // Ignorar mensajes de otros bots para evitar bucles infinitos
    if (message.author.bot) return;

    try {
        // Mostrar que el bot está "escribiendo..."
        await message.channel.sendTyping();

        // Enviar el mensaje a la IA
        const response = await groq.chat.completions.create({
            messages: [
                { 
                    role: 'system', 
                    content: 'Eres LuminaJS, una IA avanzada y amigable. Responde de manera clara y directa.' 
                },
                { role: 'user', content: message.content }
            ],
            model: 'llama3-8b-8192',
        });

        // Obtener la respuesta generada
        const aiReply = response.choices[0]?.message?.content || "Hubo una fluctuación en la red y no pude generar una respuesta.";
        
        // Discord tiene un límite de 2000 caracteres por mensaje. Lo cortamos si es muy largo.
        if (aiReply.length > 2000) {
            await message.reply(aiReply.substring(0, 1997) + '...');
        } else {
            await message.reply(aiReply);
        }

    } catch (error) {
        console.error("Error al conectar con Groq:", error);
        message.reply("Mi núcleo falló al intentar procesar tu mensaje. Revisa los logs de Render.");
    }
});

// Iniciar sesión en Discord
client.login(process.env.TOKEN);