// node scripts/check-guides.mjs — search, format filter and quick tasks on /tai-lieu-huong-dan/
// needs the dev server (or BASE=http://localhost:4400 for a build)
import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(base + '/tai-lieu-huong-dan/', { waitUntil: 'load' });
await page.waitForTimeout(2500);

const rows = () => page.locator('li.gd-row:not([hidden])').count();
const count = () => page.locator('[data-result] strong').innerText();
const empty = () => page.locator('[data-empty]').isVisible();
const check = (label, ok, got) => {
  if (!ok) throw new Error(`${label}: got ${JSON.stringify(got)}`);
  console.log('ok', label);
};

check('all 20 rows', (await rows()) === 20 && (await count()) === '20', await count());

await page.fill('[data-search]', 'tách');
await page.waitForTimeout(600);
check('search "tách" → 1', (await rows()) === 1 && (await count()) === '1', await count());

await page.click('[data-kind="pdf"]');
await page.waitForTimeout(500);
check('PDF filter keeps it → 1', (await rows()) === 1, await rows());

await page.click('[data-task="hsse"]');
await page.waitForTimeout(600);
const total = await page.locator('[data-kind=""]').getAttribute('aria-pressed');
check('quick task resets format → 1', (await rows()) === 1 && total === 'true', { rows: await rows(), total });

await page.fill('[data-search]', 'zzz');
await page.waitForTimeout(500);
check('no match → empty state', (await empty()) && (await count()) === '0', await count());

await page.click('[data-reset]');
await page.waitForTimeout(500);
check('reset → 20', (await rows()) === 20 && !(await empty()), await rows());

await page.keyboard.press('/');
check('"/" focuses search', (await page.evaluate(() => document.activeElement?.id)) === 'guide-search');
check('no page errors', errs.length === 0, errs);

await browser.close();
