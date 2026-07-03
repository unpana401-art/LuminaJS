const { Collection } = require('discord.js');

// Una sola base de datos centralizada en RAM para evitar dependencias circulares
const economiaGlobal = new Collection();

module.exports = { economiaGlobal };