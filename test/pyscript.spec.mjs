import { expect, test } from '@playwright/test';

/**
 * These cover the PyScript blocks that replaced the JupyterLite notebooks.
 *
 * They assert markup only, and block the PyScript CDN so nothing downloads
 * Pyodide -- that keeps the suite inside a 30s CI budget. The test that really
 * runs the simulation is `.skip`ped; unskip it locally when touching the
 * simulation itself.
 */

const NBODY = '/2022/03/10/what-python-slow.html'; // front matter date, not filename
const LINEAR_PROGRAMMING = '/2023/05/12/what-is-linear-programming.html';
const VEG = '/2025/10/16/veg-o-matic.html';
const VISUALIZE = '/2025/10/28/how-do-you-visualize.html';
const ABOUT = '/about/';

/** Pyodide is tens of seconds of downloads and none of these tests need it. */
async function blockHeavyCdn(page) {
    await page.route(/pyscript\.net|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/, route => route.abort());
}

test('n-body post embeds the owned demo directly, not an iframe', async ({ page }) => {
    await page.route('**/blog/nbody/**', route => route.abort());
    await page.goto(NBODY, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('iframe[src="https://bur.gy/blog/nbody/"]')).toHaveCount(0);
    await expect(page.locator('.nbody-demo')).toHaveCount(1);
    await expect(page.locator('link[href="https://bur.gy/blog/nbody/nbody.css"]')).toHaveCount(1);
    await expect(page.locator('script[src="https://bur.gy/blog/nbody/nbody.mjs"]')).toHaveCount(1);
    await expect(page.locator('iframe[src*="/lite/"]')).toHaveCount(0);
});

test('veg-o-matic post embeds the data-grid demo directly, not an iframe', async ({ page }) => {
    await blockHeavyCdn(page);
    await page.route('**/data-grid/**', route => route.abort());
    await page.goto(VEG, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('iframe[src*="data-grid"]')).toHaveCount(0);
    await expect(page.locator('.data-grid-demo data-grid[data-vfs="memdb"]')).toHaveCount(1);
    await expect(page.locator('link[href="https://bur.gy/data-grid/demo.css"]')).toHaveCount(1);
    await expect(page.locator('script[src="https://bur.gy/data-grid/demo.mjs"]')).toHaveCount(1);
    await expect(page.locator('iframe[src*="/lite/"]')).toHaveCount(0);
});

test('linear-programming demo scopes rows to the diet table', async ({ page }) => {
    await blockHeavyCdn(page);
    await page.goto(LINEAR_PROGRAMMING, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#diet tbody tr')).toHaveCount(78);
});

test('visualization post uses the owned dc.js demo', async ({ page }) => {
    await page.route('**/blog/dc-demo/**', route => route.abort());
    await page.goto(VISUALIZE, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('iframe[src*="pyscriptapps.com"]')).toHaveCount(0);
    await expect(page.locator('iframe[src="https://bur.gy/blog/dc-demo/"]')).toHaveCount(0);
    await expect(page.locator('.dc-demo')).toHaveCount(1);
    await expect(page.locator('link[href="https://bur.gy/blog/dc-demo/demo.css"]')).toHaveCount(1);
    await expect(page.locator('script[src="https://bur.gy/blog/dc-demo/demo.mjs"]')).toHaveCount(1);
});

test('nothing still points at the retired JupyterLite instance', async ({ page }) => {
    await blockHeavyCdn(page);
    for (const path of [ABOUT, NBODY, VEG, '/']) {
        const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
        expect(response.status(), `${path} should exist`).toBe(200);
        await expect(page.locator('a[href*="/lite"], iframe[src*="/lite"]')).toHaveCount(0);
    }
});
