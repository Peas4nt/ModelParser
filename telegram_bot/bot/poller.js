import path           from 'path';
import fs             from 'fs';
import { QueryTypes } from 'sequelize';
import { sequelize, TgJobRequest } from '../database/models/index.js';

const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS || '7000', 10);
const DOWNLOADS_DIR    = process.env.DOWNLOADS_DIR || './downloads';

let pollerInterval = null;
let botInstance    = null;

async function checkPendingJobs() {
    const pending = await TgJobRequest.findAll({ where: { notified: false } });

    if (pending.length === 0) {
        stopPoller();
        return;
    }

    for (const request of pending) {
        try {
            const [job] = await sequelize.query(
                `SELECT status, zip_file_name, zip_file_size_bytes, scrape_duration_ms, error_message
                   FROM sb_scrap_jobs
                  WHERE id = :jobId
                  LIMIT 1`,
                { replacements: { jobId: request.jobId }, type: QueryTypes.SELECT }
            );

            if (!job) continue;

            if (job.status === 'done') {
                await notifySuccess(request, job);
                await request.update({ notified: true });
            } else if (job.status === 'error') {
                await notifyError(request, job);
                await request.update({ notified: true });
            }
        } catch (err) {
            console.error(`[Poller] Error checking job ${request.jobId}:`, err.message);
        }
    }
}

async function notifySuccess(request, job) {
    const { telegramUserId, modelUrl } = request;
    const sizeMB      = job.zip_file_size_bytes
        ? (Number(job.zip_file_size_bytes) / 1024 / 1024).toFixed(2)
        : '?';
    const durationSec = job.scrape_duration_ms
        ? (job.scrape_duration_ms / 1000).toFixed(1)
        : '?';

    const caption =
        `✅ *Done!*\n\n` +
        `📦 \`${job.zip_file_name || 'model.zip'}\`\n` +
        `📏 ${sizeMB} MB  ⏱ ${durationSec}s\n` +
        `🔗 ${modelUrl}`;

    try {
        const zipPath = path.join(DOWNLOADS_DIR, request.jobId, job.zip_file_name);

        if (!fs.existsSync(zipPath)) {
            await botInstance.sendMessage(
                telegramUserId,
                `✅ Done, but couldn't locate the file on disk.\nExpected: \`${job.zip_file_name}\``,
                { parse_mode: 'Markdown' }
            );
            return;
        }

        await botInstance.sendDocument(telegramUserId, zipPath, {
            caption,
            parse_mode: 'Markdown',
        });
    } catch (sendErr) {
        console.error(`[Poller] Failed to send document to ${telegramUserId}:`, sendErr.message);
        await botInstance.sendMessage(
            telegramUserId,
            `✅ Done! Couldn't send the file automatically.\nFind it at: \`${path.join(DOWNLOADS_DIR, request.jobId, job.zip_file_name || '')}\``,
            { parse_mode: 'Markdown' }
        ).catch(() => {});
    }
}

async function notifyError(request, job) {
    const reason = job.error_message || 'Unknown error';
    await botInstance.sendMessage(
        request.telegramUserId,
        `❌ *Failed*\n\n🔗 ${request.modelUrl}\n💬 ${reason}`,
        { parse_mode: 'Markdown' }
    ).catch((err) => console.error('[Poller] Failed to send error message:', err.message));
}

export function startPoller(bot) {
    botInstance = bot;
    if (pollerInterval) return;
    console.log(`[Poller] Starting — interval ${POLL_INTERVAL_MS / 1000}s`);
    pollerInterval = setInterval(checkPendingJobs, POLL_INTERVAL_MS);
}

export function stopPoller() {
    if (!pollerInterval) return;
    clearInterval(pollerInterval);
    pollerInterval = null;
    console.log('[Poller] Stopped — no pending jobs.');
}

export function isPollerRunning() {
    return pollerInterval !== null;
}
