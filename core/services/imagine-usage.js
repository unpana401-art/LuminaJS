function createImagineUsageService(pool) {
    if (!pool) throw new Error('ImagineUsageService requiere un pool PostgreSQL.');

    return {
        async reserveFreeUse(userId) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');
            const client = await pool.connect();

            try {
                await client.query('BEGIN');
                await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [String(userId)]);
                await client.query(
                    'INSERT INTO users (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING',
                    [String(userId)]
                );

                const result = await client.query(
                    `SELECT COUNT(*)::int AS used
                     FROM imagine_usage
                     WHERE user_id = $1
                       AND created_at >= NOW() - INTERVAL '24 hours'
                       AND status IN ('pending', 'completed')`,
                    [String(userId)]
                );

                const used = Number(result.rows[0].used);
                if (used >= 5) {
                    await client.query('COMMIT');
                    return { isPremium: true, used, usageId: null };
                }

                const inserted = await client.query(
                    `INSERT INTO imagine_usage (user_id, status)
                     VALUES ($1, 'pending')
                     RETURNING usage_id`,
                    [String(userId)]
                );

                await client.query('COMMIT');
                return { isPremium: false, used: used + 1, usageId: inserted.rows[0].usage_id };
            } catch (error) {
                await client.query('ROLLBACK').catch(() => {});
                throw error;
            } finally {
                client.release();
            }
        },

        async completeFreeUse(usageId) {
            if (!usageId) return;
            await pool.query(
                `UPDATE imagine_usage
                 SET status = 'completed'
                 WHERE usage_id = $1 AND status = 'pending'`,
                [usageId]
            );
        },

        async releaseFreeUse(usageId) {
            if (!usageId) return;
            await pool.query(
                `DELETE FROM imagine_usage
                 WHERE usage_id = $1 AND status = 'pending'`,
                [usageId]
            );
        },

        async getUsage(userId) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');
            const result = await pool.query(
                `SELECT COUNT(*)::int AS used
                 FROM imagine_usage
                 WHERE user_id = $1
                   AND created_at >= NOW() - INTERVAL '24 hours'
                   AND status IN ('pending', 'completed')`,
                [String(userId)]
            );
            return Number(result.rows[0].used);
        }
    };
}

module.exports = { createImagineUsageService };
