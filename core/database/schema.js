async function createSchema(pool) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                username TEXT,
                global_name TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS wallets (
                user_id TEXT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
                balance BIGINT NOT NULL DEFAULT 0,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS transactions (
                transaction_id BIGSERIAL PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
                amount BIGINT NOT NULL,
                transaction_type TEXT NOT NULL,
                description TEXT,
                reference_id TEXT,
                metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS guild_config (
                guild_id TEXT PRIMARY KEY,
                config JSONB NOT NULL DEFAULT '{}'::jsonb,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_transactions_user_created
            ON transactions (user_id, created_at DESC)
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_transactions_reference
            ON transactions (reference_id)
            WHERE reference_id IS NOT NULL
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS test_wallets (
                user_id TEXT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
                balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS test_transactions (
                transaction_id BIGSERIAL PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
                amount BIGINT NOT NULL,
                transaction_type TEXT NOT NULL CHECK (transaction_type IN ('credit', 'debit')),
                description TEXT,
                reference_id TEXT NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                UNIQUE (user_id, reference_id)
            )
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_test_transactions_user_created
            ON test_transactions (user_id, created_at DESC)
        `);

        await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            ['001_initial_core_schema']
        );

        await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            ['002_isolated_test_economy']
        );


        await client.query(`
            CREATE TABLE IF NOT EXISTS proposals (
                proposal_id BIGSERIAL PRIMARY KEY,
                guild_id TEXT NOT NULL,
                user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected', 'changes_requested')),
                ai_score INTEGER CHECK (ai_score BETWEEN 0 AND 100),
                ai_evaluation JSONB NOT NULL DEFAULT '{}'::jsonb,
                reviewer_id TEXT,
                reviewer_note TEXT,
                review_channel_id TEXT,
                review_message_id TEXT,
                published_channel_id TEXT,
                published_message_id TEXT,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                reviewed_at TIMESTAMPTZ
            )
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_proposals_guild_status_created
            ON proposals (guild_id, status, created_at DESC)
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_proposals_user_created
            ON proposals (user_id, created_at DESC)
        `);

        await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            ['003_proposals_system']
        );

        await client.query(`
            CREATE TABLE IF NOT EXISTS imagine_usage (
                usage_id BIGSERIAL PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                status TEXT NOT NULL CHECK (status IN ('pending', 'completed')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_imagine_usage_user_created
            ON imagine_usage (user_id, created_at DESC)
        `);

        await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            ['004_imagine_usage_tracking']
        );

        await client.query('COMMIT');
        return true;
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { createSchema };
