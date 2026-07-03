const fs = require('fs');
const path = require('path');

// ==========================================
// 🛡️ CONFIGURACIÓN DE RUTA UNIFICADA (RENDER)
// ==========================================
// AJUSTA ESTA RUTA si tu disco persistente tiene otro nombre o ubicación.
// Ejemplo: path.join('/opt/render/project/src/', 'mi_disco_recursos', 'billeteras_central.json')
const RUTA_PERSISTENTE_RENDER = path.join('/opt/render/project/src/', 'recursos', 'billeteras_central.json');

const economiaGlobal = new Map();

// ==========================================
// 📥 CARGAR DATOS DESDE EL DISCO CENTRALIZADO
// ==========================================
function cargarBancoUnificado() {
    try {
        if (fs.existsSync(RUTA_PERSISTENTE_RENDER)) {
            const datosRaw = fs.readFileSync(RUTA_PERSISTENTE_RENDER, 'utf-8');
            // Si el archivo está vacío, no hacemos nada
            if (!datosRaw.trim()) return;

            const objetoDatos = JSON.parse(datosRaw);
            // Pasar los datos del objeto JSON de vuelta al Map de Discord
            for (const [userId, saldo] of Object.entries(objetoDatos)) {
                economiaGlobal.set(userId, Number(saldo));
            }
            console.log(`📥 [BANCO CENTRAL] Se cargaron las billeteras desde el disco persistente de recursos.`);
        } else {
            // Si el archivo no existe, no lo creamos aquí para evitar errores si la ruta persistente aún no está montada.
            // Se creará en el primer guardado.
            console.log(`📁 [BANCO CENTRAL] El archivo de billeteras aún no existe. Se creará al primer guardado.`);
        }
    } catch (error) {
        console.error("❌ Error grave al cargar el archivo de economía central JSON:", error);
    }
}

// ==========================================
// 💾 GUARDAR DATOS EN EL DISCO CENTRALIZADO
// ==========================================
// Esta función debe llamarse CADA VEZ que un comando modifique el saldo.
function guardarBancoUnificado() {
    try {
        // Convertimos nuestro mapa de Discord a un objeto común de JavaScript
        const objetoParaGuardar = Object.fromEntries(economiaGlobal);
        // Escribimos el JSON de forma bonita con espacios
        fs.writeFileSync(RUTA_PERSISTENTE_RENDER, JSON.stringify(objetoParaGuardar, null, 4), 'utf-8');
        // console.log(`💾 [BANCO CENTRAL] Billeteras centralizadas guardadas con éxito.`);
    } catch (error) {
        console.error("❌ Error grave al escribir en el archivo de economía central JSON:", error);
        // Protocolo de contingencia: si el disco persistente falla, escribimos un log de advertencia
        // pero NO detenemos la ejecución del bot.
    }
}

// ==========================================
// 🕰️ CARGA INICIAL AUTOMÁTICA
// ==========================================
cargarBancoUnificado();

// Exportamos el mapa y la función de guardado
module.exports = { 
    economiaGlobal, 
    guardarBanco: guardarBancoUnificado // Exportamos con el nombre original para no romper los comandos
};