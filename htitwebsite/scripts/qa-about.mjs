import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4321';
const routes = ['/gioi-thieu/', '/en/about/'];
const sections = ['gioi-thieu', 'hanh-trinh', 'tam-nhin', 'su-menh', 'bo-may', 'vi-tri', 'logistics', 'cam-ket'];
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
let currentPath = '';

page.on('console', (message) => {
  if (message.type() === 'error' || message.type() === 'warning') {
    errors.push(`${message.type()}: ${message.text()} @ ${currentPath}`);
  }
});
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message} @ ${currentPath}`));

const checkRoute = async (path) => {
  currentPath = path;
  try {
    await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(1800);

    const state = await page.evaluate((requiredSections) => ({
      archive: !!document.querySelector('[data-about-archive]'),
      opening: !!document.querySelector('[data-about-opening]'),
      sections: Object.fromEntries(requiredSections.map((id) => [id, !!document.getElementById(id)])),
      hiddenVisible: [...document.querySelectorAll('[hidden]')].filter((el) => {
        const style = getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
      }).length,
      overflow: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0) > document.documentElement.clientWidth,
      obsolete: document.querySelectorAll('[data-dossier], [data-ds-jump], [data-ds-next]').length,
      orgDivisions: document.querySelectorAll('[data-org-chart] [data-org-division]').length,
      gatewayCaption: document.querySelector('[data-gateway] figcaption')?.textContent?.trim() ?? '',
      logisticsCta: document.querySelector('[data-logistics] a.link-arrow')?.getAttribute('href') ?? '',
      hotline: document.querySelector('[data-commitment] a[href^="tel:"]')?.getAttribute('href') ?? '',
      pledges: document.querySelectorAll('[data-commitment-list] > li').length,
    }), sections);

    if (!state.archive) errors.push(`${path}: missing [data-about-archive]`);
    if (!state.opening) errors.push(`${path}: missing [data-about-opening]`);
    for (const [id, present] of Object.entries(state.sections)) {
      if (!present) errors.push(`${path}: missing #${id}`);
    }
    if (state.hiddenVisible) errors.push(`${path}: ${state.hiddenVisible} [hidden] element(s) are visible`);
    if (state.overflow) errors.push(`${path}: horizontal overflow`);
    if (state.obsolete) errors.push(`${path}: ${state.obsolete} obsolete About selector element(s)`);
    if (state.orgDivisions < 1) errors.push(`${path}: no organization divisions`);
    if (!state.gatewayCaption) errors.push(`${path}: missing gateway caption`);
    if (!state.logisticsCta) errors.push(`${path}: missing logistics CTA`);
    if (!state.hotline.startsWith('tel:')) errors.push(`${path}: missing hotline tel link`);
    if (state.pledges !== 3) errors.push(`${path}: expected 3 pledge items, found ${state.pledges}`);

    const before = await page.evaluate(() => window.scrollY);
    await page.click('[data-subnav="tam-nhin"]');
    await page.waitForTimeout(1600);
    const anchor = await page.evaluate(() => ({
      scrollY: window.scrollY,
      top: document.querySelector('#tam-nhin')?.getBoundingClientRect().top,
    }));
    if (anchor.scrollY <= before) errors.push(`${path}: tam-nhin anchor did not increase scrollY`);
    if (anchor.top == null || anchor.top < 0 || anchor.top > 180) {
      errors.push(`${path}: tam-nhin anchor top is ${anchor.top}`);
    }
  } catch (error) {
    errors.push(`${path}: ${error.message}`);
  }
};

for (const path of routes) await checkRoute(path);

currentPath = '/gioi-thieu/ @ 390x844';
try {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/gioi-thieu/', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(1200);
  const mobile = await page.evaluate(() => ({
    opening: !!document.querySelector('[data-about-opening]'),
    overflow: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0) > document.documentElement.clientWidth,
  }));
  if (!mobile.opening) errors.push('/gioi-thieu/ @ 390x844: missing [data-about-opening]');
  if (mobile.overflow) errors.push('/gioi-thieu/ @ 390x844: horizontal overflow');
} catch (error) {
  errors.push(`${currentPath}: ${error.message}`);
}

console.log(JSON.stringify({ routes, errors }, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
