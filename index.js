const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. SERVIDOR PARA RENDER
http.createServer((req, res) => {
  res.write("LuminaJS: Modo Selectivo Activo");
  res.end();
}).listen(process.env.PORT || 3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.once('ready', (c) => {
  console.log(`✅ LuminaJS lista. Solo respondera si la mencionan o responden a su mensaje.`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // --- LÓGICA DE DETECCIÓN ---
  // 1. ¿Mencionaron al bot?
  const fueMencionado = message.mentions.has(client.user.id);
  
  // 2. ¿Es una respuesta a un mensaje del bot?
  const esRespuestaABot = message.reference && 
                           (await message.channel.messages.fetch(message.reference.messageId)).author.id === client.user.id;

  // Solo actuamos si se cumple alguna de las dos
  if (fueMencionado || esRespuestaABot) {
    console.log(`[RADAR] ${message.author.username} contacto a Lumina.`);
    
    await message.channel.sendTyping();
    
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { 
            role: "system", 
            content: "Eres LuminaJS. Responde de forma breve, técnica y con un toque de superioridad intelectual (estilo Einstein)." 
          },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      let respuestaIA = completion.choices[0].message.content;

      if (respuestaIA.length > 1950) {
        respuestaIA = respuestaIA.substring(0, 1900) + "...";
      }

      await message.reply(respuestaIA);

    } catch (error) {
      console.error("Error de Groq:", error);
      await message.reply("⚠️ Mi núcleo de IA está procesando demasiadas dimensiones. Intenta de nuevo.");
    }
  }
});

client.login(process.env.TOKEN);