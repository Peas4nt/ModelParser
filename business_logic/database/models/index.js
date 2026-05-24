/**
 * database/models/index.js
 *
 * Sequelize instance factory — ES6 module version.
 *
 * config.cjs is kept as CommonJS because sequelize-cli requires() it.
 * We load it here via createRequire so ESM code can use it.
 *
 *   import { sequelize, ScrapJob } from '../database/models/index.js';
 */

import { createRequire } from 'module';
import { Sequelize }     from 'sequelize';
import ScrapJobFactory   from './ScrapJob.js';

// Load the CommonJS config file from ESM using createRequire
const require   = createRequire(import.meta.url);
const config    = require('../config.cjs');

const env      = process.env.NODE_ENV || 'production';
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

// ─── Load models ──────────────────────────────────────────────────────────────
const ScrapJob = ScrapJobFactory(sequelize);

[ScrapJob].forEach((model) => {
    if (typeof model.associate === 'function') {
        model.associate({ ScrapJob });
    }
});

export { sequelize, Sequelize, ScrapJob };
