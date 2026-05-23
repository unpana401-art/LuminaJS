const { SlashCommandBuilder, IntegrationType, ContextType } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('fractal_aleatorio')
		.setDescription('Genera un fractal geométrico aleatorio en arte ASCII utilizando matemáticas del caos.')
		.setIntegrationTypes([IntegrationType.GuildInstall, IntegrationType.UserInstall])
		.setContexts([ContextType.Guild, ContextType.BotDM, ContextType.PrivateChannel]),
	async execute(interaction) {
		// Diferentes tipos de fractales que el bot puede generar procedimentalmente
		const tiposFractales = ['Mandelbrot', 'Julia', 'Sierpinski', 'Seno Cuántico'];
		const fractalElegido = tiposFractales[Math.floor(Math.random() * tiposFractales.length)];

		const ancho = 12;
		const alto = 8;
		let render = '';

		// Un generador matemático simple para renderizar patrones geométricos repetitivos
		const semillaX = Math.random() * 2 - 1;
		const semillaY = Math.random() * 2 - 1;

		for (let y = 0; y < alto; y++) {
			let fila = '';
			for (let x = 0; x < ancho; x++) {
				// Normalizamos las coordenadas entre -1 y 1
				const nx = (x / ancho) * 2 - 1;
				const ny = (y / alto) * 2 - 1;

				let valor;
				if (fractalElegido === 'Sierpinski') {
					// Operación a nivel de bits (AND) para simular el triángulo de Sierpinski
					valor = ((x & y) === 0) ? '▲' : ' ';
				} else if (fractalElegido === 'Mandelbrot') {
					// Simulación de iteraciones de Mandelbrot en miniatura
					const dist = Math.sqrt(nx * nx + ny * ny);
					valor = dist < 0.7 ? '▓' : (dist < 0.9 ? '▒' : '░');
				} else if (fractalElegido === 'Julia') {
					// Conjunto de Julia simplificado usando la constante de la semilla aleatoria
					const val = Math.sin(nx * semillaX + ny * semillaY);
					valor = val > 0.5 ? '█' : (val > 0 ? '▒' : ' ');
				} else {
					// Onda sinusoidal simulando fluctuación cuántica de Lumina
					const val = Math.sin(nx * 5) * Math.cos(ny * 5);
					valor = val > 0.3 ? '✦' : (val < -0.3 ? '✧' : '·');
				}
				fila += valor + ' ';
			}
			render += fila + '\n';
		}

		await interaction.reply(
			`🌀 **GENERADOR DE FRACTALES LUMINA** 🌀\n` +
			`🔬 **Tipo detectado:** Sistema Caótico de *${fractalElegido}*\n` +
			`\`\`\`text\n${render}\`\`\`\n` +
			`*Matemáticas del caos aplicadas al plano de visualización de Discord.*`
		);
	},
};