import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()} @ ${currentPath} (${m.location().url}:${m.location().lineNumber})`);
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

const out = {};
let currentPath = '';
const go = async (path) => {
  currentPath = path;
  await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(1800);
};

// --- news search
await go('/tin-tuc-su-kien/');
const before = await page.locator('[data-list] > [data-kind]:visible').count();
await page.fill('#news-search', 'MSC');
await page.waitForTimeout(700);
const after = await page.locator('[data-list] > [data-kind]:visible').count();
const countText = await page.textContent('[data-result]');
await page.fill('#news-search', 'zzzzzz');
await page.waitForTimeout(500);
const empty = await page.locator('[data-empty]').isVisible();
out.news = { before, after, countText: countText?.trim(), empty };

// --- tariffs sort + search
await go('/tra-cuu-bieu-cuoc/');
const rows0 = await page.locator('[data-list] tr:visible').count();
await page.fill('#tariff-search', '2026');
await page.waitForTimeout(500);
const rows1 = await page.locator('[data-list] tr:visible').count();
await page.selectOption('[data-sort]', 'old');
await page.waitForTimeout(500);
const firstDoc = await page.textContent('[data-list] tr:not([hidden]) .num');
out.tariffs = { rows0, rows1, firstDoc: firstDoc?.trim() };

// --- services journey + rail
await go('/dich-vu/');
await page.evaluate(() => scrollTo(0, 2200));
await page.waitForTimeout(900);
const railOn = await page.locator('.route-rail').evaluate((el) => el.classList.contains('is-on')).catch(() => false);
const journeyActive = await page.textContent('[data-journey] [aria-current="true"] .journey__name').catch(() => null);
await page.click('[data-journey-stop="2"]');
await page.waitForTimeout(1200);
const journeyActive2 = await page.textContent('[data-journey] [aria-current="true"] .journey__name').catch(() => null);
const scrollY = await page.evaluate(() => Math.round(scrollY));
out.services = { railOn, journeyActive, journeyActive2, scrollY };

// --- contact team router + form meter
await go('/lien-he/');
await page.click('[data-team="com"]');
await page.waitForTimeout(300);
const subject = await page.inputValue('#f-title');
const meter = await page.textContent('[data-form-count]');
const teamRow = await page.locator('[data-team-row="com"]').evaluate((el) => el.classList.contains('is-teamed'));
await page.fill('#f-name', 'QA');
await page.fill('#f-email', 'qa@example.com');
await page.fill('#f-msg', 'Hello');
await page.waitForTimeout(200);
const meter2 = await page.textContent('[data-form-count]');
out.contact = { subject, meter, teamRow, meter2 };

// --- library tabs
await go('/thu-vien/');
await page.click('[role="tab"][data-tab="hinh-anh"]');
await page.waitForTimeout(600);
const galleryShown = await page.locator('[data-group="hinh-anh"]').isVisible();
const videoHidden = await page.locator('[data-group="video"]').isHidden();
out.library = { galleryShown, videoHidden };

// --- cinematic About archive contract
await go('/gioi-thieu/');
const aboutSections = ['gioi-thieu', 'hanh-trinh', 'tam-nhin', 'su-menh', 'bo-may', 'vi-tri', 'logistics', 'cam-ket'];
out.about = await page.evaluate((sections) => ({
  archive: !!document.querySelector('[data-about-archive]'),
  opening: !!document.querySelector('[data-about-opening]'),
  sections: Object.fromEntries(sections.map((id) => [id, !!document.getElementById(id)])),
  obsolete: document.querySelectorAll('[data-dossier], [data-ds-jump], [data-ds-next]').length,
}), aboutSections);
const aboutContractErrors = [];
if (!out.about.archive) aboutContractErrors.push('about: missing [data-about-archive]');
if (!out.about.opening) aboutContractErrors.push('about: missing [data-about-opening]');
for (const [id, present] of Object.entries(out.about.sections)) {
  if (!present) aboutContractErrors.push(`about: missing #${id}`);
}
if (out.about.obsolete) aboutContractErrors.push(`about: found ${out.about.obsolete} obsolete About selector element(s)`);
errors.push(...aboutContractErrors);

// --- post toc + reading progress
await go('/thu-moi-bay-to-quan-tam-goi-cung-cap-dich-vu-bao-hiem-cho-hoat-dong-cua-htit-nam-2027/');
const tocLinks = await page.locator('[data-toc] .toc a').count();
const progress = await page.locator('.read-progress').count();
out.post = { tocLinks, progress };

out.errors = errors.slice(0, 20);
console.log(JSON.stringify(out, null, 2));
await browser.close();
if (aboutContractErrors.length) process.exitCode = 1;
