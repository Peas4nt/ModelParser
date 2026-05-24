'use strict';
/**
 * database/config.cjs — Sequelize config for the Telegram bot.
 * Kept as .cjs because sequelize-cli uses require() to load it.
 * Loads env vars from the root .env (two directories up from database/).
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });


function requireEnv(key) {
    const value = process.env[key];
    if (!value) throw new Error(`[Bot DB Config] Missing required env var: ${key}`);
    return value;
}

module.exports = {
    development: {
        username: process.env.DB_USER     || 'admin',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'scrapper',
        host:     process.env.DB_HOST     || '127.0.0.1',
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        logging:  (msg) => console.log('[Sequelize]', msg),
    },
    production: {
        username: requireEnv('DB_USER'),
        password: requireEnv('DB_PASSWORD'),
        database: requireEnv('DB_NAME'),
        host:     requireEnv('DB_HOST'),
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
        logging: false,
    },
    test: {
        username: process.env.DB_USER     || 'admin',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME     || 'scrapper_test',
        host:     '127.0.0.1',
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        dialect:  'postgres',
        logging:  false,
    },
};
