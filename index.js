const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. SERVIDOR PARA RENDER (Mantiene el bot Live y evita el Timeout)
http.createServer((req, res) => {
  res.write("LuminaJS esta funcionando correctamente");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CONFIGURACIÓN DEL BOT
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // Vital para leer comandos sin "/"
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.on('ready', () => {
  console.log(`LuminaJS conectada como ${client.user.tag}`);
});

// 3. LÓGICA DE MENSAJES
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const contenido = message.content.toLowerCase();

  // COMANDO DE YOUTUBE
  if (contenido.startsWith('!yt ')) {
    const busqueda = message.content.slice(4).split(' ').join('+');
    return message.reply(`📺 **Resultados de búsqueda:**\nhttps://www.youtube.com/results?search_query=${busqueda}`);
  }

  // RESPUESTA DE IA (CUÁNTICA, HTML, CSS)
  if (contenido.includes('cuantica') || contenido.includes('html') || contenido.includes('css')) {
    await message.channel.sendTyping();
    
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { 
            role: "system", 
            content: "Eres LuminaJS, experto en física y programación. Responde de forma técnica. Si el código es largo, sé muy resumido." 
          },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      let respuesta = completion.choices[0].message.content;

      // SOLUCIÓN AL ERROR DiscordAPIError[50035] (Screenshot_20260503-232837.png)
      if (respuesta.length > 2000) {
        respuesta = respuesta.substring(0, 1900) + "... \n\n⚠️ **Nota:** El mensaje era demasiado largo para Discord y fue recortado.";
      }

      await message.reply(respuesta);

    } catch (error) {
      console.error("Error en Groq:", error);
      await message.reply("⚠️ Hubo un fallo en la conexión con la IA. Intenta de nuevo.");
    }
  }

  // BROMA DE BORRADO (FAKE NUKE)
  if (contenido === '!nuke') {
    const msg = await message.reply("⚠️ **INICIANDO ELIMINACIÓN DEL CANAL...**");
    setTimeout(() => msg.edit("💥 **¡BOOM!** ... Es broma, Einstein. Todo sigue en su lugar."), 3000);
  }
});

client.login(process.env.TOKEN);