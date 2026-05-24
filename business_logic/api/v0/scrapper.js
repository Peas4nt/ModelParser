/**
 * api/v0/scrapper.js — ES6 module version.
 *
 * Route definitions for the Sketchfab scraper API.
 * Mounted at: /api/v0/scrapper
 *
 * POST   /api/v0/scrapper       → start a new scrape job
 * GET    /api/v0/scrapper       → list all jobs
 * GET    /api/v0/scrapper/:id   → get a single job by ID
 */

import { Router }                   from 'express';
import { startJob, getJob, listJobs } from '../../controllers/ScrapperController.js';

const router = Router();

router.post('/',    startJob);
router.get('/',     listJobs);
router.get('/:id',  getJob);

export default router;
