import TelegramBot from 'node-telegram-bot-api';
import { sequelize }                             from './database/models/index.js';
import { handleStart, handleHelp, handleScrape } from './bot/commands.js';
import { startPoller, stopPoller }               from './bot/poller.js';
import { TgJobRequest }                          from './database/models/index.js';

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN || BOT_TOKEN === 'your_telegram_bot_token_here') {
    console.error('[Bot] BOT_TOKEN is not set — exiting.');
    process.exit(1);
}

try {
    await sequelize.authenticate();
    console.log('[DB] Connected.');
} catch (err) {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
console.log('[Bot] Started.');

bot.onText(/\/start/, (msg) => handleStart(bot, msg));
bot.onText(/\/help/,  (msg) => handleHelp(bot, msg));
bot.onText(/\/scrape(?:\s+(.+))?/, (msg, match) => handleScrape(bot, msg, match));

bot.on('polling_error', (err) => console.error('[Bot] Polling error:', err.message));
bot.on('error',         (err) => console.error('[Bot] Error:', err.message));

// Resume polling for any jobs that were in progress before restart
const pendingCount = await TgJobRequest.count({ where: { notified: false } });
if (pendingCount > 0) {
    console.log(`[Bot] Resuming poller for ${pendingCount} pending job(s).`);
    startPoller(bot);
}

function shutdown(signal) {
    console.log(`\n[Bot] ${signal} received, shutting down...`);
    stopPoller();
    bot.stopPolling();
    sequelize.close();
    process.exit(0);
}

process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
