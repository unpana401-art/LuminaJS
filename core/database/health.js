async function checkDatabase(pool) {
    if (!pool) {
        throw new Error('No existe una conexión PostgreSQL inicializada.');
    }

    const result = await pool.query('SELECT 1 AS connected');

    if (Number(result.rows[0]?.connected) !== 1) {
        throw new Error('Neon no devolvió una respuesta válida en la prueba de conexión.');
    }

    return true;
}

module.exports = { checkDatabase };
