/**
 * services/apiClient.js
 * HTTP client for communicating with the business logic API.
 * Uses the built-in fetch (Node.js 18+).
 */

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:3000';

/**
 * Start a new scrape job via the business logic API.
 * @param {string} modelUrl - Validated Sketchfab URL
 * @returns {{ job_id: string, status: string, model_url: string }}
 */
export async function startScrapeJob(modelUrl) {
    const response = await fetch(`${BASE_URL}/api/v0/scrapper`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ url: modelUrl }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `API error: HTTP ${response.status}`);
    }

    return data;
}

/**
 * Fetch a single job's current status from the business logic API.
 * @param {string} jobId
 */
export async function getJobStatus(jobId) {
    const response = await fetch(`${BASE_URL}/api/v0/scrapper/${jobId}`);
    const data     = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `API error: HTTP ${response.status}`);
    }

    return data;
}
