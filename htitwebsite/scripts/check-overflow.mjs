// Scrolls a page at 390px and reports any element wider than the viewport: node scripts/check-overflow.mjs /path/
import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const P = process.argv[2] || '/';
await page.goto((process.env.BASE || 'http://localhost:4321') + P, { waitUntil: 'load', timeout: 90000 });
for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 500) {
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
    if (sw <= vw) return null;
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect();
      if (b.right > vw + 1) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${getComputedStyle(el).position} r=${Math.round(b.right)} w=${Math.round(b.width)} tf=${getComputedStyle(el).transform.slice(0,40)}`);
    }
    return { sw, out: out.slice(0, 12) };
  });
  if (r) console.log(P, y, JSON.stringify(r, null, 1));
}
await browser.close();
