function loadConfig() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl || !databaseUrl.trim()) {
        throw new Error('Falta DATABASE_URL. Configura la variable de entorno de Neon en Render.');
    }

    return {
        databaseUrl: databaseUrl.trim(),
        databaseSsl: {
            rejectUnauthorized: false
        },
        connectionTimeoutMillis: 10000,
        poolMax: 5
    };
}

module.exports = { loadConfig };
