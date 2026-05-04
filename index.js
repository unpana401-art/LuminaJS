const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. MANTENER VIVO EL PROCESO EN RENDER
http.createServer((req, res) => {
  res.write("LuminaJS: Operativa");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CONFIGURACIÓN DEL CLIENTE
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.on('ready', () => {
  console.log(`✅ Sistema listo. Usuario: ${client.user.tag}`);
});

// 3. DETECTOR DE MENSAJES
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const msg = message.content.toLowerCase();

  // --- PRUEBA DE DIAGNÓSTICO ---
  if (msg === '!ping') {
    return message.reply('¡Pong! 🏓 El sistema de escucha está al 100%.');
  }

  // --- INTELIGENCIA ARTIFICIAL (CUÁNTICA Y WEB) ---
  if (msg.includes('cuantica') || msg.includes('html') || msg.includes('css')) {
    await message.channel.sendTyping();
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: "Eres LuminaJS, experta en dimensiones 4D/5D y programación. Responde de forma técnica y breve." },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      let respuestaIA = completion.choices[0].message.content;

      // CORRECCIÓN AUTOMÁTICA DE LONGITUD (PARA QUE NO SE TRABE)
      if (respuestaIA.length > 1950) {
        respuestaIA = respuestaIA.substring(0, 1900) + "... (Cortado por límite de Discord)";
      }

      await message.reply(respuestaIA);
    } catch (error) {
      console.error("Error en Groq:", error);
      await message.reply("⚠️ El núcleo de IA no respondió. Revisa la API Key.");
    }
  }
});

client.login(process.env.TOKEN);