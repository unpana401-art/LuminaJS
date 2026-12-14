function createProposalsService(pool) {
    if (!pool) throw new Error('ProposalsService requiere un pool PostgreSQL.');

    const validStatuses = new Set(['approved', 'rejected', 'changes_requested']);

    return {
        async createProposal({ guildId, userId, title, body, aiScore = null, aiEvaluation = {} }) {
            if (!guildId || !userId || !title?.trim() || !body?.trim()) {
                throw new Error('Se requieren guildId, userId, título y descripción.');
            }

            if (aiScore !== null && (!Number.isInteger(aiScore) || aiScore < 0 || aiScore > 100)) {
                throw new Error('La calificación de IA debe ser un entero entre 0 y 100.');
            }

            const result = await pool.query(
                `INSERT INTO proposals
                    (guild_id, user_id, title, body, ai_score, ai_evaluation)
                 VALUES ($1, $2, $3, $4, $5, $6::jsonb)
                 RETURNING proposal_id, guild_id, user_id, title, body, status,
                           ai_score, ai_evaluation, created_at`,
                [
                    String(guildId),
                    String(userId),
                    title.trim(),
                    body.trim(),
                    aiScore,
                    JSON.stringify(aiEvaluation ?? {})
                ]
            );

            return result.rows[0];
        },

        async getProposal(proposalId) {
            if (!Number.isSafeInteger(Number(proposalId)) || Number(proposalId) <= 0) {
                throw new Error('ID de propuesta inválido.');
            }

            const result = await pool.query(
                `SELECT proposal_id, guild_id, user_id, title, body, status,
                        ai_score, ai_evaluation, reviewer_id, reviewer_note,
                        review_channel_id, review_message_id,
                        published_channel_id, published_message_id,
                        created_at, reviewed_at
                 FROM proposals
                 WHERE proposal_id = $1
                 LIMIT 1`,
                [Number(proposalId)]
            );

            return result.rows[0] ?? null;
        },

        async listPending(guildId, limit = 20) {
            if (!guildId) throw new Error('Se requiere el ID del servidor.');

            const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
            const result = await pool.query(
                `SELECT proposal_id, guild_id, user_id, title, body,
                        ai_score, ai_evaluation, created_at
                 FROM proposals
                 WHERE guild_id = $1 AND status = 'pending'
                 ORDER BY created_at ASC
                 LIMIT $2`,
                [String(guildId), safeLimit]
            );

            return result.rows;
        },

        async reviewProposal({ proposalId, reviewerId, status, reviewerNote = null }) {
            if (!Number.isSafeInteger(Number(proposalId)) || Number(proposalId) <= 0) {
                throw new Error('ID de propuesta inválido.');
            }
            if (!reviewerId) throw new Error('Se requiere el ID del administrador.');
            if (!validStatuses.has(status)) throw new Error('Decisión de revisión inválida.');

            const result = await pool.query(
                `UPDATE proposals
                 SET status = $1,
                     reviewer_id = $2,
                     reviewer_note = $3,
                     reviewed_at = NOW()
                 WHERE proposal_id = $4 AND status = 'pending'
                 RETURNING proposal_id, guild_id, user_id, title, status,
                           reviewer_id, reviewer_note, reviewed_at`,
                [status, String(reviewerId), reviewerNote?.trim() || null, Number(proposalId)]
            );

            if (!result.rows[0]) {
                const existing = await this.getProposal(proposalId);
                if (!existing) throw new Error('La propuesta no existe.');
                throw new Error('La propuesta ya fue revisada; no se puede cambiar esta decisión.');
            }

            return result.rows[0];
        },

        async setReviewMessage(proposalId, channelId, messageId) {
            if (!channelId || !messageId) throw new Error('Se requieren los IDs del canal y mensaje.');
            const result = await pool.query(
                `UPDATE proposals
                 SET review_channel_id = $1, review_message_id = $2
                 WHERE proposal_id = $3
                 RETURNING proposal_id`,
                [String(channelId), String(messageId), Number(proposalId)]
            );
            return result.rows[0] ?? null;
        },

        async setPublishedMessage(proposalId, channelId, messageId) {
            if (!channelId || !messageId) throw new Error('Se requieren los IDs del canal y mensaje.');
            const result = await pool.query(
                `UPDATE proposals
                 SET published_channel_id = $1, published_message_id = $2
                 WHERE proposal_id = $3 AND status = 'approved'
                 RETURNING proposal_id`,
                [String(channelId), String(messageId), Number(proposalId)]
            );
            return result.rows[0] ?? null;
        }
    };
}

module.exports = { createProposalsService };
