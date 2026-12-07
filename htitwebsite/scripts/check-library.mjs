// node scripts/check-library.mjs — the pinned library screen, its film drum and the shared viewer
// needs the dev server (or BASE=http://localhost:4400 for a build)
import { chromium } from 'playwright-core';

const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(base + '/thu-vien/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3500);

const check = (label, ok, got) => {
  if (!ok) throw new Error(`${label}: got ${JSON.stringify(got)}`);
  console.log('ok', label);
};
const scene = () =>
  page.evaluate(() => ({
    live: document.querySelector('[data-library]')?.classList.contains('is-live'),
    on: document.querySelector('.lj-scene.is-on')?.id || 'opening',
    hash: location.hash,
  }));

check('three doors on the opening', (await page.locator('.lj-door').count()) === 3, await page.locator('.lj-door').count());
check('screen is pinned on desktop', (await scene()).live, await scene());

// 01 → the film scene, then the viewer
await page.locator('.lj-door').first().click();
await page.waitForTimeout(1800);
let st = await scene();
check('door 01 opens the film scene', st.on === 'video' && st.hash === '#video', st);
await page.locator('#video .lj-film').first().click();
await page.waitForTimeout(900);
const dialog = page.locator('dialog.viewer');
check('film opens the viewer', await dialog.evaluate((d) => d.open), false);
await page.keyboard.press('Escape');
await page.waitForTimeout(400);

// 02 → the film drum: 32 facets, front and back on every facet
await page.locator('.lj-rail a[data-go="2"]').click();
await page.waitForTimeout(1800);
st = await scene();
check('rail opens the photo scene', st.on === 'hinh-anh' && st.hash === '#hinh-anh', st);
const reel = await page.evaluate(() => ({
  facets: document.querySelectorAll('.lj-frame').length,
  fronts: document.querySelectorAll('.lj-slice__front').length,
  backs: document.querySelectorAll('.lj-slice__back').length,
  backPhotos: document.querySelectorAll('.lj-slice__back .lj-slice__photo').length,
  gap: getComputedStyle(document.querySelector('.lj-slice.is-first .lj-slice__photo')).boxShadow,
  photos: document.querySelectorAll('.lj-slice__photo').length,
  gallery: document.querySelectorAll('.lj-slice[data-lightbox]').length,
  preserve: getComputedStyle(document.querySelector('.lj-drum')).transformStyle,
  spin: getComputedStyle(document.querySelector('.lj-shots')).animationName,
  sliceBg: parseFloat(getComputedStyle(document.querySelector('.lj-slice__photo')).backgroundSize),
  facetW: parseFloat(getComputedStyle(document.querySelector('.lj-slice')).width),
}));
check('the strip is cut into 32 facets', reel.facets === 32, reel.facets);
check('every facet has a front and a back', reel.fronts === 32 && reel.backs === 32, reel);
check('the back shows the frame too', reel.backPhotos === 32, reel.backPhotos);
check('frames are spaced apart', reel.gap.includes('inset') && reel.gap !== 'none', reel.gap);
check('photos are cut, not repeated', Math.abs(reel.sliceBg - reel.facetW * 4) < 1, reel);
check('eight gallery anchors, one per photograph', reel.gallery === 8, reel.gallery);
check('the drum is a 3D object', reel.preserve === 'preserve-3d', reel.preserve);
check('the drum turns', reel.spin === 'lj-turn', reel.spin);

// a non-anchor facet proxies to its photo's gallery anchor (touch path)
await page.locator('.lj-slice[data-open]').first().click({ force: true });
await page.waitForTimeout(800);
check('a back facet opens its photograph', await dialog.evaluate((d) => d.open), false);
const count = await dialog.innerText().then((t) => t.match(/\d+\s*\/\s*\d+/)?.[0]);
check('all 8 photographs in the strip', count === '1 / 8', count);
await page.keyboard.press('Escape');
check('no page errors', errs.length === 0, errs);

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + '/thu-vien/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2000);
const mob = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  clientW: document.documentElement.clientWidth,
  live: document.querySelector('[data-library]')?.classList.contains('is-live'),
  reelWidth: Math.round(document.querySelector('.lj-reel')?.getBoundingClientRect().width ?? 0),
}));
check('mobile: the scenes stack (no pin)', mob.live === false, mob);
check('mobile: no horizontal page overflow', mob.scrollW <= mob.clientW, mob);

await browser.close();
