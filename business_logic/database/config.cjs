'use strict';
/**
 * database/config.cjs — Sequelize config for the business logic API.
 * Kept as .cjs because sequelize-cli uses require() to load it.
 * Loads env vars from the root .env (two directories up from database/).
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Resolve a required environment variable.
 * Throws clearly at startup if anything is missing, rather than silently failing later.
 * @param {string} key
 */
function requireEnv(key) {
    const value = process.env[key];
    if (!value) throw new Error(`[DB Config] Missing required environment variable: ${key}`);
    return value;
}

module.exports = {
    /**
     * "production" is the defaultEnv used by sequelize-cli unless
     * NODE_ENV is explicitly set to something else.
     */
    production: {
        username: requireEnv('DB_USER'),
        password: requireEnv('DB_PASSWORD'),
        database: requireEnv('DB_NAME'),
        host:     requireEnv('DB_HOST'),
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        // Principle of Least Privilege: the DB user should only have
        // SELECT / INSERT / UPDATE on sb_* tables — never root/admin.
        pool: {
            max: 10,
            min: 0,
            acquire: 30_000,
            idle:    10_000,
        },
        logging: false, // Disable query logging in prod (avoids leaking data)
    },

    development: {
        username: process.env.DB_USER     || 'scrapper_app',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'scrapper_dev',
        host:     process.env.DB_HOST     || '127.0.0.1',
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        logging:  (msg) => console.log('[Sequelize]', msg),
    },

    test: {
        username: process.env.DB_USER     || 'scrapper_app',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'scrapper_test',
        host:     '127.0.0.1', // MUST be localhost for test environments
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        logging:  false,
    },
};
