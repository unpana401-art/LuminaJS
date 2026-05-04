const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. SERVIDOR PARA RENDER (Solución definitiva al timeout)
// Esto responde al escaneo de puertos que viste en tu captura
http.createServer((req, res) => {
  res.write("LuminaJS: Sistema Operativo");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CONFIGURACIÓN DE CLIENTE (¡Importante activar MessageContent!)
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // Sin esto, el bot no lee lo que escribes
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

client.on('ready', () => {
  console.log(`LuminaJS activada como ${client.user.tag}`);
});

// 3. LÓGICA DE RESPUESTA Y YOUTUBE
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const contenido = message.content.toLowerCase();

  // COMANDO DE YOUTUBE (Búsqueda rápida)
  if (contenido.startsWith('!yt ')) {
    const busqueda = message.content.slice(4).split(' ').join('+');
    return message.reply(`📺 **Aquí tienes tu búsqueda en YouTube:**\nhttps://www.youtube.com/results?search_query=${busqueda}`);
  }

  // RESPUESTA DE IA (Cuántica y Código)
  if (contenido.includes('cuantica') || contenido.includes('html') || contenido.includes('css')) {
    await message.channel.sendTyping();
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: "Eres LuminaJS, experto en física y programación. Responde de forma técnica y épica." },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });
      await message.reply(completion.choices[0].message.content);
    } catch (e) {
      await message.reply("⚠️ Error en el núcleo dimensional. Revisa tu API Key en Render.");
    }
  }
});

client.login(process.env.TOKEN);