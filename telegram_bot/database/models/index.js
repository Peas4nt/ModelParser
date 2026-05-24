/**
 * database/models/index.js
 * Sequelize instance for the Telegram bot.
 *
 * This instance connects to the SAME database as business logic.
 * Bot tables: tg_*   |   Business logic tables: sb_* (queried raw via sequelize.query)
 *
 * Usage:
 *   import { sequelize, TgUser, TgJobRequest } from '../database/models/index.js';
 */

import { createRequire } from 'module';
import { Sequelize }     from 'sequelize';
import TgUserFactory        from './TgUser.js';
import TgJobRequestFactory  from './TgJobRequest.js';

const require   = createRequire(import.meta.url);
const config    = require('../config.cjs');

const env      = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    {
        host:    dbConfig.host,
        port:    dbConfig.port,
        dialect: dbConfig.dialect,
        pool:    dbConfig.pool,
        logging: dbConfig.logging,
    }
);

// ─── Load bot models ──────────────────────────────────────────────────────────
const TgUser       = TgUserFactory(sequelize);
const TgJobRequest = TgJobRequestFactory(sequelize);

[TgUser, TgJobRequest].forEach((model) => {
    if (typeof model.associate === 'function') {
        model.associate({ TgUser, TgJobRequest });
    }
});

export { sequelize, Sequelize, TgUser, TgJobRequest };
