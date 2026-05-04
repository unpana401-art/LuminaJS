const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. MANTENER RENDER ACTIVO
http.createServer((req, res) => {
  res.write("LuminaJS esta funcionando");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CONFIGURACIÓN DE INTENTS (Aquí es donde suele fallar)
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // ESTO DEBE ESTAR AQUÍ
    GatewayIntentBits.DirectMessages
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.on('ready', () => {
  console.log(`✅ ${client.user.tag} esta lista para hablar.`);
});

// 3. LÓGICA DE RESPUESTA
client.on('messageCreate', async (message) => {
  // Ignorar si el mensaje es del propio bot
  if (message.author.bot) return;

  const msg = message.content.toLowerCase();

  // Prueba simple para ver si el bot te lee
  if (msg === 'hola lumina') {
    return message.reply('¡Hola! Estoy conectada. ¿En qué dimensión trabajamos hoy?');
  }

  // Lógica para Cuántica y Programación
  if (msg.includes('cuantica') || msg.includes('html') || msg.includes('css')) {
    await message.channel.sendTyping();
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: "Eres LuminaJS. Responde de forma breve y técnica." },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      let respuesta = completion.choices[0].message.content;
      if (respuesta.length > 2000) respuesta = respuesta.substring(0, 1900) + "...";
      
      await message.reply(respuesta);
    } catch (error) {
      console.error(error);
    }
  }
});

client.login(process.env.TOKEN);