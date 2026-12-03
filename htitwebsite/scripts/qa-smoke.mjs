import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

const routes = [
  '/gioi-thieu/',
  '/dich-vu/',
  '/dich-vu/lai-dat-tau/',
  '/tin-tuc-su-kien/',
  '/thu-moi-bay-to-quan-tam-goi-cung-cap-dich-vu-bao-hiem-cho-hoat-dong-cua-htit-nam-2027/',
  '/tra-cuu-bieu-cuoc/',
  '/tai-lieu-huong-dan/',
  '/thu-vien/',
  '/lien-he/',
  '/tuyen-dung/',
  '/bao-cao-tai-chinh/',
  '/en/services/',
  '/en/tariffs/',
  '/en/contact/',
  '/404',
];
const report = [];
for (const path of routes) {
  await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(1000);
  const info = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('h1')?.textContent?.trim().slice(0, 60),
    progress: !!document.querySelector('.page-progress, .read-progress'),
    rail: !!document.querySelector('.route-rail'),
    hero: !!document.querySelector('.page-hero, .post-head, .nf, .ds-stage'),
    revealHidden: [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity === '0').length,
  }));
  report.push({ path, ...info });
}

// mobile menu
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '/gioi-thieu/', { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.click('.menu-toggle');
await page.waitForTimeout(500);
const menuOpen = await page.locator('.site-header').evaluate((el) => el.classList.contains('is-open'));
const navVisible = await page.locator('#site-nav').isVisible();
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
const menuClosed = await page.locator('.site-header').evaluate((el) => !el.classList.contains('is-open'));

// "/" shortcut + counters
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base + '/tin-tuc-su-kien/', { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.keyboard.press('/');
const focused = await page.evaluate(() => document.activeElement?.id);
await page.goto(base + '/gioi-thieu/', { waitUntil: 'load' });
await page.evaluate(() => scrollTo(0, 2350));
await page.waitForTimeout(2200);
const units = await page.evaluate(() => [...document.querySelectorAll('.fig dd')].map((el) => el.textContent?.trim()));

console.log(JSON.stringify({ routes: report, menuOpen, navVisible, menuClosed, focused, units, errors: [...new Set(errors)] }, null, 2));
await browser.close();
