import puppeteer         from 'puppeteer';
import path              from 'path';
import fs                from 'fs';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname }       from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);
const require    = createRequire(import.meta.url);

export default class SketchfabScraper {
    constructor(headless = false) {
        this.headless = headless;
        this.browser  = null;
    }

    async init() {
        this.browser = await puppeteer.launch({
            headless: false,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--window-size=1280,720',
                '--disable-web-security',
                '--disable-features=IsolateOrigins,site-per-process',
                '--ignore-gpu-blocklist',
                '--enable-webgl',
                '--use-gl=swiftshader',
                '--disable-dev-shm-usage',
            ],
            defaultViewport: { width: 1280, height: 720 },
        });
    }

    async downloadModel(url, outputDir) {
        if (!this.browser) await this.init();

        const page = await this.browser.newPage();

        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );

        page.on('console', (msg) => console.log('BROWSER:', msg.text()));

        const absoluteOutputDir = path.resolve(outputDir);
        fs.mkdirSync(absoluteOutputDir, { recursive: true });
        const client = await page.target().createCDPSession();
        await client.send('Page.setDownloadBehavior', {
            behavior:     'allow',
            downloadPath: absoluteOutputDir,
        });

        const jsZipContent     = fs.readFileSync(require.resolve('jszip/dist/jszip.min.js'), 'utf-8');
        const fileSaverContent = fs.readFileSync(require.resolve('file-saver/dist/FileSaver.min.js'), 'utf-8');
        let messageJsContent   = fs.readFileSync(path.join(__dirname, 'message.js'), 'utf-8');

        messageJsContent = messageJsContent.replace(
            'var window = unsafeWindow;',
            'var window = unsafeWindow || window;'
        );

        await page.evaluateOnNewDocument(jsZipContent);
        await page.evaluateOnNewDocument(fileSaverContent);
        await page.evaluateOnNewDocument(`
            console.log("BROWSER: INJECTING KVALI SCRIPT");
            window.unsafeWindow = window;
            ${messageJsContent}
        `);

        // Attach response listener before navigation so we don't miss early requests
        let modelNotFound = false;
        page.on('response', (resp) => {
            if (resp.status() === 404 && /\/v3\/models\//.test(resp.url())) {
                modelNotFound = true;
            }
        });

        const autostartUrl = url.includes('?') ? url + '&autostart=1' : url + '?autostart=1';
        console.log(`[+] Navigating to ${autostartUrl}`);

        await page.goto(autostartUrl, { waitUntil: 'domcontentloaded', timeout: 90000 });

        console.log(`[+] Waiting maximum 2 minutes for the custom 'DOWNLOAD' button to appear...`);
        console.log(`[+] Moving mouse over the canvas to reveal UI...`);

        const mouseShake = setInterval(() => {
            page.mouse.move(600 + Math.random() * 100, 350 + Math.random() * 100).catch(() => {});
        }, 1000);

        try {
            let foundFrame = null;
            for (let i = 0; i < 120; i++) {
                if (modelNotFound) {
                    throw new Error(`404 Not Found: Model does not exist or is unavailable — ${url}`);
                }

                // Catch the platform's own 404 page
                const h1Text = await page.evaluate(() =>
                    document.querySelector('h1')?.innerText?.trim() || ''
                ).catch(() => '');
                if (h1Text === 'Error 404') {
                    throw new Error(`404 Not Found: The model page does not exist — ${url}`);
                }

                for (const frame of page.frames()) {
                    const btn = await frame.$('#download-btn').catch(() => null);
                    if (btn) {
                        foundFrame = frame;
                        break;
                    }
                }
                if (foundFrame) break;
                await new Promise((r) => setTimeout(r, 1000));
            }

            clearInterval(mouseShake);

            if (!foundFrame) {
                throw new Error('Timeout: Button never appeared in any frame!');
            }

            console.log(`[+] Button found! Waiting 5 seconds to ensure model data is captured...`);
            await new Promise((r) => setTimeout(r, 5000));

            const existingFiles = new Set(fs.readdirSync(absoluteOutputDir));

            await foundFrame.evaluate(() => {
                const btn = document.querySelector('#download-btn');
                if (btn) {
                    console.log('Found button in frame, clicking...');
                    btn.click();
                } else {
                    console.error('Button disappeared right before click!');
                }
            });

            console.log(`[+] Clicked! Waiting for the NEW ZIP file to finish downloading...`);

            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    clearInterval(interval);
                    reject(new Error('Download timeout: File never finished saving.'));
                }, 180000);

                const interval = setInterval(() => {
                    const currentFiles  = fs.readdirSync(absoluteOutputDir);
                    const newFiles      = currentFiles.filter((f) => !existingFiles.has(f));
                    const newZip        = newFiles.find((f) => f.endsWith('.zip'));
                    const isDownloading = currentFiles.some((f) => f.endsWith('.crdownload'));

                    if (newZip && !isDownloading) {
                        clearTimeout(timeout);
                        clearInterval(interval);
                        resolve();
                    }
                }, 2000);
            });

            console.log(`[+] File successfully downloaded! Process complete!`);
            return true;
        } catch (e) {
            console.log(`[!] Failed: ${e.message}`);
            return false;
        } finally {
            await this.browser.close();
        }
    }
}
