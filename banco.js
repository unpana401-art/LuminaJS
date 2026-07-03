const fs = require('fs');
const path = require('path');

// ==========================================
// 🛡️ CONFIGURACIÓN DE TU DISCO PERSISTENTE ACTUAL
// ==========================================
// Apuntamos directamente a tu carpeta centralizada de recursos para Render
const rutaJson = path.join(process.cwd(), 'recursos', 'billeteras_central.json');

// Mapa en memoria para acceso ultra-rápido durante el uso
const economiaGlobal = new Map();

// ==========================================
// 📥 CARGAR DATOS AL INICIAR EL BOT
// ==========================================
function cargarBanco() {
    try {
        // Asegurar que la carpeta 'recursos' existe antes de buscar el archivo
        const carpetaDir = path.dirname(rutaJson);
        if (!fs.existsSync(carpetaDir)) {
            fs.mkdirSync(carpetaDir, { recursive: true });
        }

        if (fs.existsSync(rutaJson)) {
            const datosRaw = fs.readFileSync(rutaJson, 'utf-8');
            // Si el archivo está vacío, no hacemos nada
            if (!datosRaw.trim()) return;

            const objetoDatos = JSON.parse(datosRaw);
            // Pasar los datos del objeto JSON de vuelta al Map
            for (const [userId, saldo] of Object.entries(objetoDatos)) {
                economiaGlobal.set(userId, Number(saldo));
            }
            console.log(`📥 [BANCO PERMANENTE] Se cargaron con éxito las billeteras desde el disco central.`);
        } else {
            // Crear el archivo JSON vacío si no existe en la carpeta central
            fs.writeFileSync(rutaJson, JSON.stringify({}), 'utf-8');
            console.log(`📁 [BANCO PERMANENTE] Archivo central creado por primera vez.`);
        }
    } catch (error) {
        console.error("❌ Error grave al cargar el archivo de economía JSON:", error);
    }
}

// ==========================================
// 💾 GUARDAR DATOS EN EL ARCHIVO JSON
// ==========================================
function guardarBanco() {
    try {
        // Convertimos el mapa a un objeto estándar para JSON
        const objetoParaGuardar = Object.fromEntries(economiaGlobal);
        // Escribimos con espacios para que sea legible (pretty print)
        fs.writeFileSync(rutaJson, JSON.stringify(objetoParaGuardar, null, 4), 'utf-8');
    } catch (error) {
        console.error("❌ Error grave al escribir en el archivo de economía JSON:", error);
    }
}

// Ejecutamos la carga automáticamente al requerir el archivo
cargarBanco();

// Exportamos el mapa y la función de guardado para los comandos
module.exports = { 
    economiaGlobal, 
    guardarBanco 
};