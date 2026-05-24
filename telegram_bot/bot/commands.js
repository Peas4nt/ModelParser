import { TgUser, TgJobRequest } from '../database/models/index.js';
import { startScrapeJob }       from '../services/apiClient.js';
import { startPoller }          from './poller.js';

const ALLOWED_HOSTNAME = process.env.TARGET_HOSTNAME || 'sketchfab.com';

function validateModelUrl(raw) {
    let parsed;
    try { parsed = new URL(raw); } catch { return null; }
    if (parsed.protocol !== 'https:') return null;
    if (
        parsed.hostname !== ALLOWED_HOSTNAME &&
        parsed.hostname !== `www.${ALLOWED_HOSTNAME}`
    ) return null;
    if (!parsed.pathname.includes('/3d-models/')) return null;
    return parsed.href;
}

async function upsertUser(from) {
    const [user] = await TgUser.findOrCreate({
        where: { telegramId: from.id },
        defaults: {
            telegramId: from.id,
            username:   from.username   || null,
            firstName:  from.first_name || null,
            lastName:   from.last_name  || null,
        },
    });

    await user.update({
        username:  from.username   || null,
        firstName: from.first_name || null,
        lastName:  from.last_name  || null,
    });

    return user;
}

export async function handleStart(bot, msg) {
    await upsertUser(msg.from);

    const name = msg.from.first_name || 'there';
    const text =
        `👋 Hey, ${name}! Welcome to *ModelParser Bot*.\n\n` +
        `I download 3D models as ZIP files.\n\n` +
        `Send me a model URL to get started:\n` +
        `\`/scrape <url>\`\n\n` +
        `Type /help for more info.`;

    await bot.sendMessage(msg.chat.id, text, { parse_mode: 'Markdown' });
}

export async function handleHelp(bot, msg) {
    await upsertUser(msg.from);

    const text =
        `📖 *Commands*\n\n` +
        `▪ /start — Welcome message\n` +
        `▪ /help — Show this help\n` +
        `▪ /scrape \`<url>\` — Download a 3D model\n\n` +
        `*How it works:*\n` +
        `1. Send \`/scrape <model_url>\`\n` +
        `2. Job gets queued, you'll be notified when done\n` +
        `3. ZIP file is sent directly to this chat\n\n` +
        `⏳ Usually takes 1–3 minutes.`;

    await bot.sendMessage(msg.chat.id, text, { parse_mode: 'Markdown' });
}

export async function handleScrape(bot, msg, match) {
    await upsertUser(msg.from);

    const rawUrl = (match[1] || '').trim();

    if (!rawUrl) {
        return bot.sendMessage(
            msg.chat.id,
            `⚠️ Please provide a model URL.\n\nExample:\n\`/scrape https://<model-url>\``,
            { parse_mode: 'Markdown' }
        );
    }

    const modelUrl = validateModelUrl(rawUrl);
    if (!modelUrl) {
        return bot.sendMessage(
            msg.chat.id,
            `❌ *Invalid URL*\n\nThat doesn't look like a supported model link.`,
            { parse_mode: 'Markdown' }
        );
    }

    const ackMsg = await bot.sendMessage(
        msg.chat.id,
        `⏳ *Queuing...*\n\n🔗 ${modelUrl}`,
        { parse_mode: 'Markdown' }
    );

    let jobId;
    try {
        const result = await startScrapeJob(modelUrl);
        jobId = result.job_id;
    } catch (err) {
        console.error('[commands] API error:', err.message);
        return bot.editMessageText(
            `❌ *Failed to start*\n\n${err.message}`,
            { chat_id: msg.chat.id, message_id: ackMsg.message_id, parse_mode: 'Markdown' }
        );
    }

    await TgJobRequest.create({
        telegramUserId: msg.from.id,
        jobId,
        modelUrl,
        notified: false,
    });

    startPoller(bot);

    await bot.editMessageText(
        `✅ *Job queued!*\n\n` +
        `🆔 \`${jobId}\`\n` +
        `🔗 ${modelUrl}\n\n` +
        `⏳ I'll send you the ZIP when it's ready (usually 1–3 min).`,
        { chat_id: msg.chat.id, message_id: ackMsg.message_id, parse_mode: 'Markdown' }
    );
}
