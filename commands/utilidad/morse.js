const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    // 1. CONSTRUCCIÓN DEL COMANDO
    data: new SlashCommandBuilder()
        .setName('morse')
        .setDescription('Encripta un mensaje normal a Código Morse secreto 📡')
        .addStringOption(option => 
            option.setName('texto')
            .setDescription('El mensaje que quieres ocultar')
            .setRequired(true)),

    // 2. EJECUCIÓN DEL TRADUCTOR
    async execute(interaction) {
        // Obtenemos el texto y lo pasamos a minúsculas para que no haya errores
        const texto = interaction.options.getString('texto').toLowerCase();
        
        // El diccionario secreto de Lumina2
        const diccionarioMorse = {
            'a': '.-', 'b': '-...', 'c': '-.-.', 'd': '-..', 'e': '.', 'f': '..-.', 
            'g': '--.', 'h': '....', 'i': '..', 'j': '.---', 'k': '-.-', 'l': '.-..', 
            'm': '--', 'n': '-.', 'o': '---', 'p': '.--.', 'q': '--.-', 'r': '.-.', 
            's': '...', 't': '-', 'u': '..-', 'v': '...-', 'w': '.--', 'x': '-..-', 
            'y': '-.--', 'z': '--..', '0': '-----', '1': '.----', '2': '..---', 
            '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', 
            '8': '---..', '9': '----.', ' ': '   ' // Tres espacios para separar palabras
        };

        // Magia de programación: Letra por letra, la cambiamos a su versión Morse
        const morseTraducido = texto.split('').map(letra => diccionarioMorse[letra] || letra).join(' ');

        // Lumina envía el mensaje en formato de código (con las comillas invertidas ` `)
        await interaction.reply(`📡 **Transmisión Encriptada Interceptada:**\n\n\`${morseTraducido}\``);
    },
};