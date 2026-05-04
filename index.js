const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. CONFIGURACIÓN DEL SERVIDOR PARA RENDER (Evita el Timeout)
http.createServer((req, res) => {
  res.write("LuminaJS está Live en la 5ta Dimensión");
  res.end();
}).listen(process.env.PORT || 3000); //

// 2. INICIALIZACIÓN DEL BOT Y LA IA
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY }); //

client.on('ready', () => {
  console.log(`Logueado como ${client.user.tag}!`);
});

// 3. LÓGICA DE RESPUESTA AUTOMÁTICA
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  const contenido = message.content.toLowerCase();

  // Trigger para Mecánica Cuántica o HTML/CSS
  if (contenido.includes('cuantica') || contenido.includes('html') || contenido.includes('css')) {
    
    // Efecto de "Escribiendo..." para que sepan que la IA está procesando
    message.channel.sendTyping();

    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { 
            role: "system", 
            content: "Eres LuminaJS. Eres un experto en física cuántica y programación web. Responde de forma épica, técnica y breve." 
          },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      const respuesta = completion.choices[0].message.content;
      
      // Si la respuesta es muy larga, la enviamos por partes
      if (respuesta.length > 2000) {
        const chunk = respuesta.substring(0, 2000);
        await message.reply(chunk);
      } else {
        await message.reply(respuesta);
      }

    } catch (error) {
      console.error("Error en la IA:", error);
      message.reply("⚠️ Mi procesador dimensional se sobrecalentó. Intenta preguntar de nuevo.");
    }
  }

  // Broma de "Borrar Canal" (Fake Nuke)
  if (contenido === '!nuke') {
    const msg = await message.reply("⚠️ **INICIANDO PROTOCOLO DE ELIMINACIÓN...** 5%");
    setTimeout(() => msg.edit("⚠️ **BORRANDO ARCHIVOS DEL SERVIDOR...** 45%"), 1500);
    setTimeout(() => msg.edit("💥 **¡BOOM!** ... Es broma, Einstein. El canal está a salvo."), 3000);
  }
});

client.login(process.env.TOKEN); //