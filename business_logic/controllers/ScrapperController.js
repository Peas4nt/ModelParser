import path          from 'path';
import fs             from 'fs';
import { ScrapJob }   from '../database/models/index.js';
import ModelScraper   from '../helpers/SketchfabScraper.js';

const ALLOWED_HOSTNAME = process.env.TARGET_HOSTNAME;

function validateModelUrl(raw) {
    let parsed;
    try {
        parsed = new URL(raw);
    } catch {
        return null;
    }
    if (parsed.protocol !== 'https:') return null;
    if (
        parsed.hostname !== ALLOWED_HOSTNAME &&
        parsed.hostname !== `www.${ALLOWED_HOSTNAME}`
    ) return null;
    if (!parsed.pathname.includes('/3d-models/')) return null;
    return parsed.href;
}

async function startJob(req, res) {
    const rawUrl = req.body?.url;

    if (!rawUrl || typeof rawUrl !== 'string') {
        return res.status(400).json({ error: 'Missing required field: url' });
    }

    const modelUrl = validateModelUrl(rawUrl.trim());
    if (!modelUrl) {
        return res.status(400).json({
            error: 'Invalid URL. Must be a valid 3D model link.',
        });
    }

    let job;
    try {
        job = await ScrapJob.create({ modelUrl, status: 'idle' });
    } catch (err) {
        console.error('[ScrapperController] Failed to create job:', err.message);
        return res.status(500).json({ error: 'Failed to create job. Please try again.' });
    }

    res.status(202).json({
        job_id:    job.id,
        status:    job.status,
        model_url: job.modelUrl,
    });

    _runScrapeInBackground(job);
}

async function _runScrapeInBackground(job) {
    const startedAt    = Date.now();
    const headless     = process.env.SCRAPER_HEADLESS !== 'false';
    const jobOutputDir = path.resolve(
        process.env.DOWNLOADS_DIR || './downloads',
        job.id
    );

    try {
        fs.mkdirSync(jobOutputDir, { recursive: true });

        const scraper = new ModelScraper(headless);
        const success = await scraper.downloadModel(job.modelUrl, jobOutputDir);
        const durationMs = Date.now() - startedAt;

        if (!success) {
            await job.update({
                status:           'error',
                scrapeDurationMs: durationMs,
                errorMessage:     'Could not download the model. The page may have loaded too slowly or the model format is not supported.',
            });
            return;
        }

        const files   = fs.readdirSync(jobOutputDir);
        const zipFile = files.find((f) => f.endsWith('.zip'));

        let zipFileSizeBytes = null;
        let zipFileName      = null;

        if (zipFile) {
            try {
                const safeName   = path.basename(zipFile);
                const zipPath    = path.join(jobOutputDir, safeName);
                zipFileSizeBytes = fs.statSync(zipPath).size;
                zipFileName      = safeName;
            } catch (statErr) {
                console.warn('[ScrapperController] Could not stat ZIP file:', statErr.message);
            }
        }

        await job.update({
            status:           'done',
            scrapeDurationMs: durationMs,
            zipFileSizeBytes,
            zipFileName,
        });
    } catch (err) {
        const durationMs = Date.now() - startedAt;
        console.error('[ScrapperController] Scrape error for job', job.id, ':', err.message);
        try {
            await job.update({
                status:           'error',
                scrapeDurationMs: durationMs,
                errorMessage:     err.message.startsWith('404')
                    ? err.message
                    : 'An unexpected error occurred during scraping',
            });
        } catch (dbErr) {
            console.error('[ScrapperController] Failed to persist error status:', dbErr.message);
        }
    }
}

async function getJob(req, res) {
    const { id } = req.params;

    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!UUID_RE.test(id)) {
        return res.status(400).json({ error: 'Invalid job ID format.' });
    }

    try {
        const job = await ScrapJob.findByPk(id);
        if (!job) return res.status(404).json({ error: 'Job not found.' });
        return res.json(job);
    } catch (err) {
        console.error('[ScrapperController] getJob error:', err.message);
        return res.status(500).json({ error: 'Failed to retrieve job.' });
    }
}

async function listJobs(req, res) {
    try {
        const jobs = await ScrapJob.findAll({
            order: [['createdAt', 'DESC']],
            limit: 100,
        });
        return res.json({ jobs, total: jobs.length });
    } catch (err) {
        console.error('[ScrapperController] listJobs error:', err.message);
        return res.status(500).json({ error: 'Failed to retrieve jobs.' });
    }
}

export { startJob, getJob, listJobs };
