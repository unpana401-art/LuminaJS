const logger = require('../logger');
const { getPool, closePool } = require('./database/connection');
const { checkDatabase } = require('./database/health');
const { createSchema } = require('./database/schema');
const { createUsersService } = require('./services/users');
const { createEconomyService } = require('./services/economy');
const { createTestEconomyService } = require('./services/test-economy');
const { createProposalsService } = require('./services/proposals');
const { createImagineUsageService } = require('./services/imagine-usage');
const { createProposalEvaluator } = require('./services/proposal-evaluator');

class LuminaCore {
    constructor() {
        this.pool = null;
        this.users = null;
        this.economy = null;
        this.testEconomy = null;
        this.proposals = null;
        this.imagineUsage = null;
        this.proposalEvaluator = null;
        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) return this;

        logger.info('[LUMINA CORE] Iniciando núcleo...');

        try {
            this.pool = getPool();
            await checkDatabase(this.pool);
            await createSchema(this.pool);
            this.users = createUsersService(this.pool);
            this.economy = createEconomyService(this.pool);
            this.testEconomy = createTestEconomyService(this.pool);
            this.proposals = createProposalsService(this.pool);
            this.imagineUsage = createImagineUsageService(this.pool);
            this.proposalEvaluator = createProposalEvaluator();
            this.initialized = true;
            logger.info('[LUMINA CORE] Conexión con Neon PostgreSQL verificada.');
            return this;
        } catch (error) {
            logger.error('[LUMINA CORE] No fue posible inicializar el núcleo.', error);
            await closePool().catch(() => {});
            this.pool = null;
            this.initialized = false;
            throw new Error('Lumina Core no pudo conectarse con Neon. El arranque fue cancelado.', {
                cause: error
            });
        }
    }

    isReady() {
        return this.initialized;
    }

    async shutdown() {
        if (!this.pool) return;

        logger.info('[LUMINA CORE] Cerrando conexión con Neon...');
        await closePool();
        this.pool = null;
        this.users = null;
        this.economy = null;
        this.testEconomy = null;
        this.proposals = null;
        this.imagineUsage = null;
        this.proposalEvaluator = null;
        this.initialized = false;
        logger.info('[LUMINA CORE] Núcleo detenido correctamente.');
    }
}

module.exports = LuminaCore;
