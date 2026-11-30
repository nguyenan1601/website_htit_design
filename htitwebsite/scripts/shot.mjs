// Visual QA helper: node scripts/shot.mjs <path> <outPrefix> [width] [height] [scrollFractions...]
// e.g. node scripts/shot.mjs / out/home 1440 900 0 0.25 0.5
import { chromium } from 'playwright-core';

const [, , path = '/', out = 'shot', w = '1440', h = '900', ...fractions] = process.argv;
const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(`${m.type()}: ${m.text()}`));
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(4200);
const fr = fractions.length ? fractions : ['full'];
for (const f of fr) {
  if (f === 'full') {
    // load lazy images first
    await page.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach((i) => (i.loading = 'eager')));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}-full.png`, fullPage: true });
    continue;
  }
  if (f.startsWith('y')) {
    await page.evaluate((y) => window.scrollTo(0, y), +f.slice(1));
  } else {
    await page.evaluate((p) => {
      const hero = document.querySelector('[data-hero]');
      const max = hero ? hero.offsetHeight - innerHeight : document.body.scrollHeight - innerHeight;
      window.scrollTo(0, max * p);
    }, +f);
  }
  await page.waitForTimeout(+(process.env.WAIT || 1800));
  await page.screenshot({ path: `${out}-${f}.png` });
}
if (logs.length) console.log(logs.join('\n'));
await browser.close();
