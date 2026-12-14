function normalizeAmount(value) {
    const amount = typeof value === 'bigint' ? value : BigInt(value);

    if (amount <= 0n) {
        throw new Error('El monto debe ser un entero positivo.');
    }

    return amount.toString();
}

function createEconomyService(pool) {
    if (!pool) throw new Error('EconomyService requiere un pool PostgreSQL.');

    async function moveFunds({ userId, amount, type, description = null, referenceId = null, metadata = {} }) {
        if (!userId) throw new Error('Se requiere un ID de usuario.');
        if (!['credit', 'debit'].includes(type)) throw new Error('Tipo de movimiento inválido.');

        const normalizedAmount = normalizeAmount(amount);
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            await client.query(
                `INSERT INTO users (user_id) VALUES ($1)
                 ON CONFLICT (user_id) DO NOTHING`,
                [String(userId)]
            );

            await client.query(
                `INSERT INTO wallets (user_id, balance) VALUES ($1, 0)
                 ON CONFLICT (user_id) DO NOTHING`,
                [String(userId)]
            );

            const walletResult = await client.query(
                'SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE',
                [String(userId)]
            );

            const currentBalance = BigInt(walletResult.rows[0].balance);
            const delta = BigInt(normalizedAmount);

            if (type === 'debit' && currentBalance < delta) {
                throw new Error('Saldo insuficiente.');
            }

            const nextBalance = type === 'credit'
                ? currentBalance + delta
                : currentBalance - delta;

            await client.query(
                'UPDATE wallets SET balance = $2, updated_at = NOW() WHERE user_id = $1',
                [String(userId), nextBalance.toString()]
            );

            await client.query(
                `INSERT INTO transactions
                    (user_id, amount, transaction_type, description, reference_id, metadata)
                 VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
                [
                    String(userId),
                    (type === 'credit' ? delta : -delta).toString(),
                    type,
                    description,
                    referenceId,
                    JSON.stringify(metadata ?? {})
                ]
            );

            await client.query('COMMIT');
            return { userId: String(userId), previousBalance: currentBalance.toString(), balance: nextBalance.toString(), amount: normalizedAmount, type };
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }
    }

    return {
        async getBalance(userId) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');

            const result = await pool.query(
                'SELECT balance FROM wallets WHERE user_id = $1 LIMIT 1',
                [String(userId)]
            );

            return result.rows[0] ? String(result.rows[0].balance) : null;
        },

        async getHistory(userId, limit = 10) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');
            const safeLimit = Math.min(25, Math.max(1, Math.trunc(Number(limit) || 10)));

            const result = await pool.query(
                `SELECT amount, transaction_type, description, created_at
                 FROM transactions
                 WHERE user_id = $1
                 ORDER BY created_at DESC, transaction_id DESC
                 LIMIT $2`,
                [String(userId), safeLimit]
            );

            return result.rows.map(row => ({
                amount: String(row.amount),
                type: row.transaction_type,
                description: row.description || 'Movimiento de monedas',
                createdAt: row.created_at
            }));
        },

        async credit(userId, amount, options = {}) {
            return moveFunds({ userId, amount, type: 'credit', ...options });
        },

        async debit(userId, amount, options = {}) {
            return moveFunds({ userId, amount, type: 'debit', ...options });
        }
    };
}

module.exports = { createEconomyService };
