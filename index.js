const { Client, GatewayIntentBits } = require('discord.js');
const { Groq } = require('groq-sdk');
const http = require('http');

// 1. SERVIDOR HTTP PARA RENDER (Para que no se apague por inactividad)
http.createServer((req, res) => {
  res.write("LuminaJS esta 100% activa en la 5ta dimension");
  res.end();
}).listen(process.env.PORT || 3000);

// 2. CLIENTE DE DISCORD (Con los permisos vitales)
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // ¡EL PERMISO QUE PERMITE LEER MENSAJES!
  ]
});

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// 3. EVENTO DE ENCENDIDO
client.on('ready', () => {
  console.log(`¡Éxito total! LuminaJS ha despertado como ${client.user.tag}`);
});

// 4. EVENTO DE MENSAJES (Súper simplificado)
client.on('messageCreate', async (message) => {
  // Ignoramos a otros bots
  if (message.author.bot) return;

  const texto = message.content.toLowerCase();

  // --- PRUEBA DE VIDA (Prueba esto primero) ---
  if (texto === '!ping') {
    return message.reply('¡Pong! Te leo fuerte y claro, Einstein. Mi sistema funciona.');
  }

  // --- RESPUESTA CON IA (Groq) ---
  if (texto.includes('cuantica') || texto.includes('html') || texto.includes('css')) {
    await message.channel.sendTyping();
    
    try {
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: "Eres LuminaJS. Responde de forma muy breve y épica." },
          { role: "user", content: message.content }
        ],
        model: "llama-3.1-8b-instant",
      });

      let respuestaIA = completion.choices[0].message.content;
      
      // Protección contra el error de 2000 caracteres
      if (respuestaIA.length > 1900) {
        respuestaIA = respuestaIA.substring(0, 1900) + "... \n[Mensaje cortado]";
      }
      
      await message.reply(respuestaIA);
    } catch (error) {
      console.error("Error en la IA:", error);
      await message.reply("⚠️ Error en el núcleo dimensional. Groq no responde.");
    }
  }
});

// 5. INICIAR SESIÓN CON EL TOKEN
client.login(process.env.TOKEN);