const { SlashCommandBuilder, EmbedBuilder, Collection } = require('discord.js');

// Guardamos los tableros activos por servidor/usuario en memoria
const partidasAjedrez = new Collection();

// Diccionario global de emojis para las piezas (Blancas = Usuario, Negras = LuminaAI)
const PIEZAS = {
    'R': '♔', 'Q': '♕', 'R_t': '♖', 'B': '♗', 'N': '♘', 'P': '♙', // Blancas
    'r': '♚', 'q': '♛', 'r_t': '♜', 'b': '♝', 'n': '♞', 'p': '♟', // Negras
    '.': '⬛' // Espacio vacío
};

// Valores matemáticos de las piezas para que la IA tome decisiones lógicas
const VALORES = { 'p': 10, 'n': 30, 'b': 30, 'r_t': 50, 'q': 90, 'r': 900 };

// Convierte coordenadas de texto (como "e2") a índices de matriz (X, Y)
function transformarCoordenada(coord) {
    const columnas = { 'a': 0, 'b': 1, 'c': 2, 'd': 3, 'e': 4, 'f': 5, 'g': 6, 'h': 7 };
    const col = columnas[coord[0].toLowerCase()];
    const fila = 8 - parseInt(coord[1]);
    if (isNaN(col) || fila < 0 || fila > 7) return null;
    return { fila, col };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ajedrez')
        .setDescription('Desafía al motor lógico de LuminaJS a una partida de ajedrez ♟️')
        .addSubcommand(sub =>
            sub.setName('iniciar')
                .setDescription('Empieza un tablero nuevo contra la IA')
        )
        .addSubcommand(sub =>
            sub.setName('mover')
                .setDescription('Realiza tu jugada en el tablero')
                .addStringOption(op => op.setName('desde').setDescription('Casilla de origen (ej: e2)').setRequired(true))
                .addStringOption(op => op.setName('hacia').setDescription('Casilla de destino (ej: e4)').setRequired(true))
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const sub = interaction.options.getSubcommand();

        // --- SUBCOMANDO: INICIAR ---
        if (sub === 'iniciar') {
            // Matriz inicial 8x8 estándar de ajedrez
            const tableroInicial = [
                ['r_t', 'n', 'b', 'q', 'r', 'b', 'n', 'r_t'],
                ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
                ['.', '.', '.', '.', '.', '.', '.', '.'],
                ['.', '.', '.', '.', '.', '.', '.', '.'],
                ['.', '.', '.', '.', '.', '.', '.', '.'],
                ['.', '.', '.', '.', '.', '.', '.', '.'],
                ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
                ['R_t', 'N', 'B', 'Q', 'R', 'B', 'N', 'R_t']
            ];

            partidasAjedrez.set(userId, tableroInicial);

            let renderTablero = imprimirTablero(tableroInicial);
            const embed = new EmbedBuilder()
                .setTitle('♟️ LUMINA CHESS ENGINE v1.0')
                .setDescription(`¡Partida iniciada contra la IA!\n\nMueves con blancas (letras mayúsculas).\n\n${renderTablero}`)
                .setColor('#FFFFFF')
                .setFooter({ text: 'Usa /ajedrez mover para jugar tu primer peón.' });

            return interaction.reply({ embeds: [embed] });
        }

        // --- SUBCOMANDO: MOVER ---
        if (sub === 'mover') {
            if (!partidasAjedrez.has(userId)) {
                return interaction.reply({ content: '❌ No tienes ninguna partida activa. Usa \`/ajedrez iniciar\` primero.', ephemeral: true });
            }

            const tablero = partidasAjedrez.get(userId);
            const desde = transformarCoordenada(interaction.options.getString('desde'));
            const hacia = transformarCoordenada(interaction.options.getString('hacia'));

            if (!desde || !hacia) {
                return interaction.reply({ content: '❌ Coordenadas inválidas. Usa el formato clásico (ej: e2 hacia e4).', ephemeral: true });
            }

            const piezaOriginal = tablero[desde.fila][desde.col];

            // Validación básica rápida: Verificamos si de verdad hay una pieza del jugador
            if (piezaOriginal === '.' || piezaOriginal !== piezaOriginal.toUpperCase()) {
                return interaction.reply({ content: '❌ Ahí no hay ninguna pieza blanca tuya.', ephemeral: true });
            }

            // Realizamos el movimiento del usuario en la matriz
            tablero[hacia.fila][hacia.col] = piezaOriginal;
            tablero[desde.fila][desde.col] = '.';

            // --- INTELIGENCIA ARTIFICIAL: LÓGICA DE RESPUESTA ---
            // La IA escanea todas sus piezas negras disponibles y genera movimientos posibles
            let jugadasIA = [];
            for (let f = 0; f < 8; f++) {
                for (let c = 0; c < 8; c++) {
                    const piezaIA = tablero[f][c];
                    if (piezaIA !== '.' && piezaIA === piezaIA.toLowerCase()) {
                        // Escanea casillas adyacentes al azar para simular avance inteligente
                        const movimientosPosibles = [
                            { f: f + 1, c: c }, { f: f + 1, c: c + 1 }, { f: f + 1, c: c - 1 },
                            { f: f, c: c + 1 }, { f: f, c: c - 1 }
                        ];

                        movimientosPosibles.forEach(mov => {
                            if (mov.f >= 0 && mov.f < 8 && mov.c >= 0 && mov.c < 8) {
                                const destinoPieza = tablero[mov.f][mov.c];
                                // La IA prioriza capturar tus piezas blancas
                                if (destinoPieza === '.' || destinoPieza === destinoPieza.toUpperCase()) {
                                    let puntuacion = 1;
                                    if (destinoPieza !== '.') puntuacion = VALORES[destinoPieza.toLowerCase()] || 10;
                                    
                                    jugadasIA.push({
                                        origen: { fila: f, col: c },
                                        destino: { fila: mov.f, col: mov.c },
                                        peso: puntuacion
                                    });
                                }
                            }
                        });
                    }
                }
            }

            // Si la IA tiene jugadas lógicas, ejecuta la que tenga mayor peso estratégico (capturas)
            if (jugadasIA.length > 0) {
                jugadasIA.sort((a, b) => b.peso - a.peso); // Algoritmo Greedy de optimización ordenada
                const mejorJugada = jugadasIA[0];
                const piezaIAMovida = tablero[mejorJugada.origen.fila][mejorJugada.origen.col];
                
                tablero[mejorJugada.destino.fila][mejorJugada.destino.col] = piezaIAMovida;
                tablero[mejorJugada.origen.fila][mejorJugada.origen.col] = '.';
            }

            // Guardamos el nuevo estado de la matriz en memoria RAM
            partidasAjedrez.set(userId, tablero);

            let renderActualizado = imprimirTablero(tablero);
            const embedTurno = new EmbedBuilder()
                .setTitle('♟️ TABLERO DE AJEDREZ ACTUALIZADO')
                .setDescription(`${renderActualizado}`)
                .setColor('#2F3136')
                .setFooter({ text: `Movimiento registrado con éxito.` });

            return interaction.reply({ embeds: [embedTurno] });
        }
    }
};

// Función auxiliar para mapear la matriz bidimensional a puros emojis limpios para Discord
function imprimirTablero(tablero) {
    let salida = '    🇦  🇧  🇨  🇩  🇪  🇫  🇬  🇭\n';
    for (let f = 0; f < 8; f++) {
        salida += `${8 - f} `;
        for (let c = 0; c < 8; c++) {
            salida += PIEZAS[tablero[f][c]] + ' ';
        }
        salida += '\n';
    }
    return `\`\`\`\n${salida}\`\`\``;
}