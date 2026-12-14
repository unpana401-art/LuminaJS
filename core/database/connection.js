const { Pool } = require('pg');
const { loadConfig } = require('../config');

let pool;

function getPool() {
    if (pool) return pool;

    const config = loadConfig();

    pool = new Pool({
        connectionString: config.databaseUrl,
        ssl: config.databaseSsl,
        connectionTimeoutMillis: config.connectionTimeoutMillis,
        max: config.poolMax
    });

    pool.on('error', (error) => {
        console.error('[LUMINA CORE] Error inesperado en el pool PostgreSQL:', error.message);
    });

    return pool;
}

async function closePool() {
    if (!pool) return;

    const currentPool = pool;
    pool = undefined;
    await currentPool.end();
}

module.exports = { getPool, closePool };
