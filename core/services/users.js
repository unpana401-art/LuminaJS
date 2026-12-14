function createUsersService(pool) {
    if (!pool) throw new Error('UsersService requiere un pool PostgreSQL.');

    return {
        async upsertDiscordUser(user) {
            if (!user?.id) throw new Error('Se requiere un usuario válido de Discord.');

            const result = await pool.query(
                `INSERT INTO users (user_id, username, global_name)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (user_id) DO UPDATE SET
                    username = EXCLUDED.username,
                    global_name = EXCLUDED.global_name,
                    updated_at = NOW()
                 RETURNING user_id, username, global_name, created_at, updated_at`,
                [String(user.id), user.username ?? null, user.globalName ?? null]
            );

            return result.rows[0];
        },

        async getUser(userId) {
            if (!userId) throw new Error('Se requiere un ID de usuario.');

            const result = await pool.query(
                `SELECT user_id, username, global_name, created_at, updated_at
                 FROM users WHERE user_id = $1 LIMIT 1`,
                [String(userId)]
            );

            return result.rows[0] ?? null;
        }
    };
}

module.exports = { createUsersService };
