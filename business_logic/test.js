/**
 * test.js — ES6 module version.
 * Manual test runner for SketchfabScraper.
 */

import SketchfabScraper  from './helpers/SketchfabScraper.js';
import path              from 'path';
import { fileURLToPath } from 'url';
import { dirname }       from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

async function main() {
    const models = [
        'https://sketchfab.com/3d-models/ai-girl-b2b0405c8b1347f3929869d5c8e552d4',
    ];

    const outputDir = path.join(__dirname, 'downloads');
    console.log('Initializing Sketchfab Scraper (Automated Headless Mode)...');

    let successCount = 0;
    let failCount    = 0;

    for (const modelUrl of models) {
        const scraper = new SketchfabScraper(true);
        try {
            console.log(`\n================================`);
            console.log(`[+] Starting download for: ${modelUrl}`);

            const success = await scraper.downloadModel(modelUrl, outputDir);

            if (success) {
                successCount++;
                console.log(`[+] Successfully completed ${modelUrl}`);
            } else {
                failCount++;
                console.log(`[-] Failed to download ${modelUrl}`);
            }
        } catch (error) {
            failCount++;
            console.error(`[!] An error occurred during extraction for ${modelUrl}:`, error.message);
        }
    }

    console.log('\n================================');
    console.log('Final Statistics:');
    console.log(`Successfully downloaded: ${successCount}`);
    console.log(`Failed downloads: ${failCount}`);
    console.log('================================');
    console.log('All automation tasks finished!');
}

main();
