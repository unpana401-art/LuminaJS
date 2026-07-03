const { Collection } = require('discord.js');

// Creamos la colección global en memoria para almacenar las monedas de todos los usuarios
const economiaGlobal = new Collection();

// Exportamos la colección para que cualquier comando pueda leerla y modificarla
module.exports = { economiaGlobal };