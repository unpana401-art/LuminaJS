const { Client, GatewayIntentBits } = require('discord.js');
const http = require('http');

// 1. Servidor mínimo para calmar a Render
http.createServer((req, res) => {
  res.writeHead(200);
  res.end("LuminaJS - Modo Diagnostico Activo");
}).listen(process.env.PORT || 3000);

// 2. Cliente con los 3 Intents obligatorios
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,           // Para saber en qué servidores está
    GatewayIntentBits.GuildMessages,    // Para detectar mensajes en los canales
    GatewayIntentBits.MessageContent    // CRÍTICO: Para poder leer el texto del mensaje
  ]
});

// 3. Aviso de encendido (Corregido el DeprecationWarning)
client.once('ready', (c) => {
  console.log(`✅ SISTEMA OPERATIVO LUMINAS EN LÍNEA: ${c.user.tag}`);
  console.log(`⚠️ Esperando mensajes en los canales...`);
});

// 4. Lógica de lectura y respuesta
client.on('messageCreate', async (message) => {
  // ESTA LÍNEA ES LA CLAVE: Imprimirá en Render todo lo que el bot alcance a "escuchar"
  console.log(`[RADAR] ${message.author.username} escribió: ${message.content}`);

  // Ignorar otros bots (incluido él mismo)
  if (message.author.bot) return;

  const texto = message.content.toLowerCase();

  // Comando de prueba de vida
  if (texto === '!ping') {
    return message.reply('¡PONG! 🏓 Conexión exitosa, Einstein. Te leo fuerte y claro.');
  }
});

// 5. Conexión segura
client.login(process.env.TOKEN).catch(err => {
  console.error("❌ ERROR CRÍTICO AL INICIAR SESIÓN (Revisa tu TOKEN):", err);
});