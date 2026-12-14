const MAX_TEST_AMOUNT = 1000000000n;

function normalizeAmount(value) {
    if (!Number.isSafeInteger(value) || value <= 0) {
        throw new Error('La cantidad debe ser un entero positivo.');
    }
    const amount = BigInt(value);
    if (amount > MAX_TEST_AMOUNT) {
        throw new Error('La cantidad máxima por operación es de 1,000,000,000 monedas de prueba.');
    }
    return amount;
}

function createTestEconomyService(pool) {
    if (!pool) throw new Error('TestEconomyService requiere PostgreSQL.');

    async function moveFunds({ userId, amount, type, referenceId }) {
        if (!userId) throw new Error('Se requiere un ID de usuario.');
        if (!['credit', 'debit'].includes(type)) throw new Error('Movimiento inválido.');
        if (!referenceId || typeof referenceId !== 'string') {
            throw new Error('Se requiere una referencia única para la operación.');
        }

        const delta = normalizeAmount(amount);
        const client = await pool.connect();

        try {
            await client.query('BEGIN');
            await client.query(
                'INSERT INTO users (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
                [String(userId)]
            );
            await client.query(
                'INSERT INTO test_wallets (user_id, balance) VALUES ($1, 0) ON CONFLICT (user_id) DO NOTHING',
                [String(userId)]
            );

            const result = await client.query(
                'SELECT balance FROM test_wallets WHERE user_id = $1 FOR UPDATE',
                [String(userId)]
            );
            const previousBalance = BigInt(result.rows[0].balance);

            if (type === 'debit' && previousBalance < delta) {
                throw new Error('Saldo de prueba insuficiente.');
            }

            const nextBalance = type === 'credit'
                ? previousBalance + delta
                : previousBalance - delta;

            await client.query(
                'UPDATE test_wallets SET balance = $2, updated_at = NOW() WHERE user_id = $1',
                [String(userId), nextBalance.toString()]
            );

            await client.query(
                'INSERT INTO test_transactions (user_id, amount, transaction_type, description, reference_id) VALUES ($1, $2, $3, $4, $5)',
                [
                    String(userId),
                    (type === 'credit' ? delta : -delta).toString(),
                    type,
                    type === 'credit' ? 'Depósito de prueba' : 'Retiro de prueba',
                    referenceId
                ]
            );

            await client.query('COMMIT');
            return {
                previousBalance: previousBalance.toString(),
                balance: nextBalance.toString(),
                amount: delta.toString(),
                type
            };
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            if (error.code === '23505') {
                throw new Error('Esta operación ya fue procesada; no se aplicó dos veces.');
            }
            throw error;
        } finally {
            client.release();
        }
    }

    return {
        async getBalance(userId) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');
            const result = await pool.query(
                'SELECT balance FROM test_wallets WHERE user_id = $1',
                [String(userId)]
            );
            return result.rows[0] ? String(result.rows[0].balance) : '0';
        },
        async getHistory(userId, limit = 10) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');
            const safeLimit = Math.min(20, Math.max(1, Math.trunc(Number(limit) || 10)));
            const result = await pool.query(
                `SELECT transaction_id, amount, transaction_type, description, created_at
                 FROM test_transactions
                 WHERE user_id = $1
                 ORDER BY created_at DESC, transaction_id DESC
                 LIMIT $2`,
                [String(userId), safeLimit]
            );
            return result.rows.map(row => ({
                id: String(row.transaction_id),
                amount: String(row.amount),
                type: row.transaction_type,
                description: row.description || 'Movimiento de prueba',
                createdAt: row.created_at
            }));
        },
        async credit(userId, amount, referenceId) {
            return moveFunds({ userId, amount, type: 'credit', referenceId });
        },
        async debit(userId, amount, referenceId) {
            return moveFunds({ userId, amount, type: 'debit', referenceId });
        }
    };
}

module.exports = { createTestEconomyService };
