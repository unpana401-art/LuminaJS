const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const Groq = require('groq-sdk');
const fs = require('fs');
const express = require('express');
const yts = require('yt-search');
require('dotenv').config();

// --- CONFIGURACIÓN ---
const NOMBRE_BOT = "Lumina2 Strategist"; 
const MODELO_IA = "llama-3.1-8b-instant"; // Modelo rápido y eficiente
const ARCHIVO_MEMORIA = './memoria_usuarios.json';
// ⚠️ CORRECCIÓN RENDER: Usar el puerto que Render asigna o el 3000 por defecto
const PORT = process.env.PORT || 3000; 

// 🛑 ANTIVIRUS: LISTA NEGRA
const TERMINOS_PROHIBIDOS = ["rule34", "rule 34", "r34", "porn", "hentai", "xxx", "nude", "sexo", "toriel x"];

// --- SERVIDOR WEB (CORRECCIÓN PARA RENDER) ---
const app = express();
app.get('/', (req, res) => res.send(`✅ SISTEMA LUMINA EN LÍNEA. Puerto: ${PORT}`));

// Escuchar explícitamente en 0.0.0.0 para que Render lo detecte
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Servidor Web escuchando en puerto ${PORT}`);
});

// --- CLIENTE DISCORD ---
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, 
    GatewayIntentBits.GuildMessages, 
    GatewayIntentBits.MessageContent 
  ],
});

// --- CLIENTE GROQ (IA) ---
let groq;
if (process.env.GROQ_API_KEY) {
    groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
} else {
    console.warn("⚠️ FALTA GROQ_API_KEY. La IA no responderá.");
}

// --- MEMORIA ---
let memoriaUsuarios = {};
if (fs.existsSync(ARCHIVO_MEMORIA)) {
    try { memoriaUsuarios = JSON.parse(fs.readFileSync(ARCHIVO_MEMORIA, 'utf8')); } 
    catch (e) { memoriaUsuarios = {}; }
}

function guardarMemoria() {
    try { fs.writeFileSync(ARCHIVO_MEMORIA, JSON.stringify(memoriaUsuarios, null, 2)); } catch (e) {}
}

// ✅ EVENTO READY
client.once('ready', () => {
    console.log(`🤖 ${client.user.tag} conectado.`);
    client.user.setActivity('Simulando Multiversos...', { type: 3 });
});

// 📨 EVENTO MENSAJES
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  const content = message.content.toLowerCase();
  const userId = message.author.id;

  // 1️⃣ ESCUDO ANTIVIRUS
  if (TERMINOS_PROHIBIDOS.some(p => content.includes(p))) {
    await message.delete().catch(() => {});
    const alerta = new EmbedBuilder()
      .setTitle("🛡️ ANOMALÍA DETECTADA")
      .setColor('#FF0000')
      .setDescription(`🚫 <@${userId}>, solicitud bloqueada por protocolos de seguridad académica.`)
      .setFooter({ text: "Lumina2 Security System" });
    return message.channel.send({ embeds: [alerta] });
  }

  // 2️⃣ MENÚ PRINCIPAL
  if (content === '!menu' || content === '!ayuda') {
    const menuEmbed = new EmbedBuilder()
      .setTitle(`⚔️ Panel de Control: ${NOMBRE_BOT}`)
      .setColor('#9B59B6')
      .setDescription("Sistemas listos. Selecciona tu módulo:")
      .addFields(
        { name: '⚛️ Módulo Cuántico', value: '`!cuantica` - Simulador de superposición y entrelazamiento.', inline: true },
        { name: '📐 Retos Matemáticos', value: '`!retofisica [tema]` - Genera problemas nivel universitario.', inline: true },
        { name: '💻 Física & Código', value: '`!fisicacode [tema]` - Explicación de física en JS/Python.', inline: true },
        { name: '🌌 Multimedia', value: '`!yt [busqueda]` - Búsqueda segura de videos.', inline: true },
        { name: '🧠 IA Estratega', value: '`Menciona al bot (@Lumina)` para debatir o resolver dudas.', inline: false }
      );
    return message.channel.send({ embeds: [menuEmbed] });
  }

  // 3️⃣ ⚛️ SIMULADOR CUÁNTICO (NUEVO)
  if (content.startsWith('!cuantica')) {
    const args = content.split(' ');
    // Sub-comando: !cuantica gato (Schrodinger)
    if (args[1] === 'gato') {
        const estado = Math.random() < 0.5 ? "💀 MUERTO" : "🐱 VIVO";
        const embed = new EmbedBuilder()
            .setTitle("📦 La Caja de Schrödinger")
            .setColor(estado === "🐱 VIVO" ? '#00FF00' : '#000000')
            .setDescription(`Se ha abierto la caja.\nEl colapso de la función de onda determina que el gato está: **${estado}**`)
            .setFooter({ text: "Superposición colapsada." });
        return message.channel.send({ embeds: [embed] });
    }
    // Sub-comando: !cuantica medir (Qubit)
    const probCero = Math.random(); // Probabilidad |0>
    const resultado = Math.random() > probCero ? "|1⟩" : "|0⟩";
    const embed = new EmbedBuilder()
        .setTitle("⚛️ Medición de Qubit")
        .setColor('#0099FF')
        .addFields(
            { name: 'Estado Inicial (Superposición)', value: `|Ψ⟩ = √${probCero.toFixed(2)}|0⟩ + √${(1-probCero).toFixed(2)}|1⟩` },
            { name: 'Resultado de la Medición', value: `**${resultado}**` }
        );
    return message.channel.send({ embeds: [embed] });
  }

  // 4️⃣ 📐 GENERADOR DE RETOS DE FÍSICA (NUEVO)
  if (content.startsWith('!retofisica')) {
    const tema = message.content.slice(12) || "Mecánica Lagrangiana";
    return consultaRapida(message, 
        `Genera un problema de física matemática difícil sobre "${tema}". 
        Incluye ecuaciones en formato texto bonito. 
        Pon la solución al final oculta con un spoiler de Discord (||solución||). 
        Actúa como un profesor estricto de universidad.`);
  }

  // 5️⃣ COMANDOS ANTERIORES
  if (content.startsWith('!yt ')) {
    const query = message.content.slice(4);
    if (TERMINOS_PROHIBIDOS.some(p => query.toLowerCase().includes(p))) return;
    try {
        const r = await yts(query);
        const v = r.videos[0];
        return v ? message.channel.send(`🎥 **${v.title}**\n🔗 ${v.url}`) : message.channel.send("❌ Nada encontrado.");
    } catch { return message.channel.send("❌ Error en búsqueda."); }
  }

  if (content.startsWith('!fisicacode ')) return consultaRapida(message, `Explica cómo programar una simulación de: ${message.content.slice(12)}. Dame el código en Python o JS.`);
  if (content.startsWith('!guerra ')) return consultaRapida(message, `Analiza estratégicamente este conflicto: ${message.content.slice(8)}`);

  // 6️⃣ CEREBRO IA (Menciones)
  if (message.mentions.has(client.user)) {
    if (!groq) return message.channel.send("❌ Cerebro desconectado (Falta API Key).");
    
    const prompt = message.content.replace(/<@(!?)\d+>/g, "").trim();
    if (!prompt) return message.channel.send("Esperando input de datos...");

    let historial = memoriaUsuarios[userId] || [];
    historial.push({ role: "user", content: prompt });
    if (historial.length > 6) historial = historial.slice(-6);

    try {
      await message.channel.sendTyping();
      const completion = await groq.chat.completions.create({
        messages: [
            { role: "system", content: "Eres Lumina2. Un asistente experto en física, matemáticas y estrategia. Tu tono es calmado, técnico y superior, como un arquitecto de la realidad. Usas LaTeX simple o formato claro para matemáticas." },
            ...historial
        ],
        model: MODELO_IA,
      });

      const respuesta = completion.choices[0]?.message?.content || "Error en la matriz.";
      historial.push({ role: "assistant", content: respuesta });
      memoriaUsuarios[userId] = historial;
      guardarMemoria();

      const chunks = respuesta.match(/[\s\S]{1,1900}/g) || [];
      for (const chunk of chunks) await message.channel.send(chunk);
    } catch (e) { message.channel.send("❌ Error de cálculo neuronal."); }
  }
});

async function consultaRapida(message, prompt) {
    if (!groq) return message.channel.send("❌ API Key no configurada.");
    try {
        await message.channel.sendTyping();
        const c = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }], model: MODELO_IA
        });
        const res = c.choices[0]?.message?.content || "Error.";
        const chunks = res.match(/[\s\S]{1,1900}/g) || [];
        for (const chunk of chunks) await message.channel.send(chunk);
    } catch(e) { message.channel.send("❌ Error de procesamiento."); }
}

client.login(process.env.DISCORD_TOKEN);