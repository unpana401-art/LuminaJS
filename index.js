const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. SERVIDOR PARA RENDER
http.createServer((req, res) => {
  res.write("LuminaJS: Cerebro Activo");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CONFIGURACIÓN
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.once('ready', (c) => {
  console.log(`✅ ¡LOGRADO! LuminaJS en línea como ${c.user.tag}`);
});

// 3. LÓGICA SIN FILTROS (Responderá a todo)
client.on('messageCreate', async (message) => {
  // Ver en consola lo que llega
  console.log(`[RADAR] ${message.author.username} dice: ${message.content}`);

  if (message.author.bot) return;

  // Comando rápido de prueba
  if (message.content.toLowerCase() === '!ping') {
    return message.reply('¡PONG! 🏓 Estoy lista.');
  }

  // --- RESPUESTA DE IA PARA CUALQUIER MENSAJE ---
  // Quitamos el "if" de cuantica/html para que siempre conteste
  await message.channel.sendTyping();
  
  try {
    const completion = await groq.chat.completions.create({
      messages: [
        { 
          role: "system", 
          content: "Eres LuminaJS, una IA épica experta en física y programación. Responde de forma breve y técnica." 
        },
        { role: "user", content: message.content }
      ],
      model: "llama-3.1-8b-instant",
    });

    let respuestaIA = completion.choices[0].message.content;

    // Protección de 2000 caracteres
    if (respuestaIA.length > 1950) {
      respuestaIA = respuestaIA.substring(0, 1900) + "... (Cortado)";
    }

    await message.reply(respuestaIA);

  } catch (error) {
    console.error("Error de Groq:", error);
    // Si sale este error en el log, es que la API KEY está mal pegada en Render
    await message.reply("⚠️ Mi núcleo de IA no responde. Revisa los logs en Render.");
  }
});

client.login(process.env.TOKEN);