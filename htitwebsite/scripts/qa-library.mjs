// BASE=http://127.0.0.1:4326 OUT=... node scripts/qa-library.mjs
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const base = process.env.BASE || 'http://localhost:4321';
const errors = [];
if (process.env.OUT) await mkdir(process.env.OUT, { recursive: true });

async function scrollToChapter(page, id) {
  await page.evaluate((sel) => {
    const el = document.getElementById(sel);
    if (!el) return;
    const header = document.querySelector('.site-header');
    const rail = document.querySelector('[data-lb-rail]');
    const offset = (header?.offsetHeight ?? 72) + (rail?.offsetHeight ?? 52);
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: 'instant' });
  }, id);
}

async function pauseReelByHover(page) {
  const reelBox = await page.locator('[data-reel-viewport]').boundingBox();
  assert.ok(reelBox, 'Reel viewport visible before clicking slide');
  await page.mouse.move(reelBox.x + reelBox.width / 2, reelBox.y + reelBox.height / 2);
  await page.waitForTimeout(350);
}

try {
  for (const width of [1440, 1100, 900, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on('pageerror', (e) => errors.push(`[${width}] pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) errors.push(`[${width}] ${m.type()}: ${m.text()}`);
    });

    for (const path of ['/thu-vien/', '/en/library/']) {
      const imageId = path === '/thu-vien/' ? 'hinh-anh' : 'images';
      await page.goto(base + path, { waitUntil: 'load' });
      await page.locator('.lb-hero').waitFor();
      await page.waitForTimeout(1300);

      // Core landmarks & full-viewport hero on desktop
      assert.equal(await page.locator('.lb-hero').isVisible(), true, `Hero visible on ${path}`);
      if (width >= 900) {
        const heroBox = await page.locator('.lb-hero').boundingBox();
        assert.ok((heroBox?.height ?? 0) >= 600, `Hero should span full viewport height on ${path} at ${width}px`);
      }
      assert.equal(await page.locator('.lb-rail').isVisible(), true, `Rail visible on ${path}`);
      assert.equal(await page.locator('#video').isVisible(), true, `#video visible on ${path}`);
      assert.equal(await page.locator(`#${imageId}`).isVisible(), true, `#${imageId} visible on ${path}`);
      assert.equal(await page.locator('#slide').isVisible(), true, `#slide visible on ${path}`);

      // Zero redundant file-count badges
      assert.equal(await page.locator('.lb-rail__badge').count(), 0, 'No count badges on rail');
      assert.equal(await page.locator('.lb-facts').count(), 0, 'No count block in hero');
      assert.equal(await page.locator('.lb-head__c').count(), 0, 'No count numbers in section heads');

      // Single-source lightbox count (8 reel anchors + 8 proxy anchors)
      assert.equal(await page.locator('a[data-lightbox="library"]').count(), 8, `8 lightbox anchors on ${path}`);
      assert.equal(await page.locator('a[data-lightbox-proxy]').count(), 8, `8 proxy grid anchors on ${path}`);
      assert.equal(await page.locator('.lb-film__trigger').count(), 1, `1 featured film trigger on ${path}`);
      assert.equal(await page.locator('.lb-deck__card').count(), 1, `1 deck card on ${path}`);

      // No Pill Rule: radius <= 16px on buttons/chips/cards; circular on .lb-play & .lb-ambient-btn
      const overRounded = await page.evaluate(() => {
        const sel =
          '.lb-action, .lb-modes button, .lb-filters button, .lb-reel__card, .lb-plate, .lb-stage, .lb-deck__card, .lb-deck__cover, .lb-film__badge, .lb-reel__btn';
        return [...document.querySelectorAll(sel)]
          .filter((el) => getComputedStyle(el).display !== 'none')
          .map((el) => ({ cls: el.className || el.tagName, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) }))
          .filter((x) => x.r > 16);
      });
      assert.deepEqual(overRounded, [], `Radius beyond 16px at ${width}px on ${path}`);

      const playShape = await page
        .locator('.lb-play')
        .first()
        .evaluate((el) => {
          const cs = getComputedStyle(el);
          return { r: parseFloat(cs.borderTopLeftRadius), w: el.getBoundingClientRect().width };
        });
      assert.ok(playShape.r >= playShape.w / 2, `Play puck must be circular at ${width}px on ${path}`);

      // Flat At Rest Rule: no box-shadow at rest
      await page.mouse.move(0, 0);
      const restShadows = await page.evaluate(() => {
        const sel = '.lb-stage, .lb-reel__card, .lb-plate, .lb-deck__card, .lb-deck__cover';
        return [...document.querySelectorAll(sel)]
          .filter((el) => getComputedStyle(el).display !== 'none')
          .map((el) => ({ cls: el.className, shadow: getComputedStyle(el).boxShadow }))
          .filter((x) => x.shadow !== 'none');
      });
      assert.deepEqual(restShadows, [], `Shadows at rest found at ${width}px on ${path}`);

      // Zero infinite CSS animations on Library sections
      const infiniteAnims = await page.evaluate(() => {
        const bad = [];
        const scope =
          '.lb-shift, .lb-shift *, .lb-hero, .lb-hero *, .lb-rail, .lb-rail *, .lb-screen, .lb-screen *, .lb-gallery, .lb-gallery *, .lb-deck, .lb-deck *';
        for (const el of document.querySelectorAll(scope)) {
          for (const pseudo of [null, '::before', '::after']) {
            const cs = getComputedStyle(el, pseudo);
            if (cs.animationName !== 'none' && cs.animationIterationCount === 'infinite') {
              bad.push({ cls: el.className || el.tagName, pseudo, anim: cs.animationName });
            }
          }
        }
        return bad;
      });
      assert.deepEqual(infiniteAnims, [], `Infinite animations found at ${width}px on ${path}`);

      // Zero oversized SVGs inside main
      const giantSvgs = await page.evaluate(() =>
        [...document.querySelectorAll('main svg')]
          .map((el) => ({ w: Math.round(el.getBoundingClientRect().width), cls: el.getAttribute('class') || '' }))
          .filter((s) => s.w > 48),
      );
      assert.deepEqual(giantSvgs, [], `Oversized SVG at ${width}px on ${path}`);

      // Zero horizontal overflow
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `Horizontal overflow at ${width}px on ${path}`,
      );

      // Continuous horizontal loop, removed HUD bar, and eager image load across viewports
      assert.equal(await page.locator('.lb-reel__hud').count(), 0, `No exhibition HUD bar at ${width}px on ${path}`);
      assert.equal(await page.locator('.pin-spacer').count(), 0, `No pin spacer at ${width}px on ${path}`);
      assert.equal(await page.locator('a[data-lightbox="library"]').count(), 8, `8 lightbox anchors at ${width}px on ${path}`);
      assert.equal(await page.locator('a[data-lightbox-proxy]').count(), 8, `8 proxy anchors at ${width}px on ${path}`);

      await scrollToChapter(page, 'video');
      await page.waitForTimeout(400);
      await scrollToChapter(page, imageId);
      await page.waitForTimeout(500);
      await scrollToChapter(page, 'slide');
      await page.waitForTimeout(500);

      const brokenImgs = await page.evaluate(() =>
        [...document.querySelectorAll('main img')]
          .filter((img) => {
            if (img.closest('[hidden], .lb-hero__layer')) return false;
            const rect = img.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
          })
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src')),
      );
      assert.deepEqual(brokenImgs, [], `Broken images at ${width}px on ${path}`);

      // Presentation links
      const deckChecks = await page.locator('.lb-deck__actions').evaluate((el) => {
        const view = el.querySelector('a[target="_blank"]');
        const dl = el.querySelector('a[download]');
        return {
          viewHref: view?.getAttribute('href') || '',
          dlHref: dl?.getAttribute('href') || '',
          hasDownload: dl?.hasAttribute('download') ?? false,
        };
      });
      assert.ok(deckChecks.viewHref.includes('view.officeapps.live.com'), `Office viewer link missing on ${path}`);
      assert.ok(deckChecks.dlHref.endsWith('.pptx') && deckChecks.hasDownload, `PPTX download link malformed on ${path}`);

      // EN screenshot & lightbox check at 1440px
      if (width === 1440 && path === '/en/library/') {
        await page.goto(base + path, { waitUntil: 'load' });
        await page.waitForTimeout(1300);
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-en-1440-hero.png` });
        }
        await scrollToChapter(page, imageId);
        await page.waitForTimeout(500);
        await pauseReelByHover(page);
        await page.locator('.lb-reel__track a[data-lightbox="library"]').first().click();
        assert.equal(await page.locator('dialog.viewer[open]').count(), 1);
        assert.equal(await page.locator('dialog.viewer .viewer__count').textContent(), '1 / 8');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('dialog.viewer[open]').count(), 0);
      }

      // Full interactive verification & screenshots at 1440px on VI
      if (width === 1440 && path === '/thu-vien/') {
        await page.goto(base + path, { waitUntil: 'load' });
        await page.waitForTimeout(1500);

        // Header transparent at top, solid when scrolled
        assert.equal(await page.locator('.site-header').getAttribute('data-solid'), 'false', 'Header transparent at top');
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-hero.png` });
        }

        // Video section + solid header + YouTube modal
        await scrollToChapter(page, 'video');
        await page.waitForTimeout(600);
        assert.equal(await page.locator('.site-header').getAttribute('data-solid'), 'true', 'Header solid when scrolled');
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-video.png` });
        }

        await page.locator('.lb-film__trigger').click();
        assert.equal(await page.locator('dialog.viewer[open]').count(), 1);
        const iframeSrc = await page.locator('dialog.viewer iframe').getAttribute('src');
        assert.ok((iframeSrc || '').includes('youtube-nocookie.com/embed/'), 'Video iframe src invalid');
        assert.equal(await page.locator('dialog.viewer .viewer__caption').isHidden(), true, 'Video caption hidden');
        assert.equal(await page.locator('dialog.viewer .viewer__dl').isHidden(), true, 'Video download hidden');
        assert.equal(await page.locator('dialog.viewer .viewer__strip').isHidden(), true, 'Video strip hidden');
        await page.locator('dialog.viewer [data-close]').click();
        assert.equal(await page.locator('dialog.viewer[open]').count(), 0);

        // Reel mode default: check slow horizontal auto-glide, hover pause/leave resume, touch hold/release, click -> darkroom lightbox
        await page.mouse.move(0, 0);
        await scrollToChapter(page, 'hinh-anh');
        await page.waitForTimeout(650);

        const readTrackX = () =>
          page.locator('[data-reel-track]').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);

        const glideX1 = await readTrackX();
        await page.waitForTimeout(900);
        const glideX2 = await readTrackX();
        const glideDelta = glideX1 - glideX2;
        assert.ok(glideDelta >= 10 && glideDelta <= 45, `Slow auto-glide delta expected 10..45px over 900ms, got ${glideDelta}`);

        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-reel.png` });
        }

        // Hover pauses smoothly
        const vpBox = await page.locator('[data-reel-viewport]').boundingBox();
        assert.ok(vpBox, 'Reel viewport bounding box present');
        await page.mouse.move(vpBox.x + vpBox.width / 2, vpBox.y + vpBox.height / 2);
        await page.waitForTimeout(400);
        const hoverX1 = await readTrackX();
        await page.waitForTimeout(450);
        const hoverX2 = await readTrackX();
        assert.ok(Math.abs(hoverX2 - hoverX1) < 1, `Track expected steady while hovered: ${hoverX1} -> ${hoverX2}`);

        // Moving pointer away resumes slow glide
        await page.mouse.move(0, 0);
        await page.waitForTimeout(300);
        const resumeX1 = await readTrackX();
        await page.waitForTimeout(900);
        const resumeX2 = await readTrackX();
        assert.ok(resumeX1 - resumeX2 >= 10, `Mouse leave expected track to resume left: ${resumeX1} -> ${resumeX2}`);

        // Touch press-hold pauses and release resumes
        await page.evaluate(() => {
          const vp = document.querySelector('[data-reel-viewport]');
          vp?.dispatchEvent(
            new PointerEvent('pointerdown', {
              pointerType: 'touch',
              pointerId: 99,
              bubbles: true,
              clientX: 400,
              clientY: 400,
            }),
          );
        });
        const touchX1 = await readTrackX();
        await page.waitForTimeout(400);
        const touchX2 = await readTrackX();
        assert.ok(Math.abs(touchX2 - touchX1) < 1, `Track expected steady while touch pressed: ${touchX1} -> ${touchX2}`);
        await page.evaluate(() => {
          window.dispatchEvent(
            new PointerEvent('pointerup', {
              pointerType: 'touch',
              pointerId: 99,
              bubbles: true,
              clientX: 400,
              clientY: 400,
            }),
          );
        });
        await page.waitForTimeout(300);
        const touchResumeX1 = await readTrackX();
        await page.waitForTimeout(900);
        const touchResumeX2 = await readTrackX();
        assert.ok(touchResumeX1 - touchResumeX2 >= 10, `Touch release expected track to resume: ${touchResumeX1} -> ${touchResumeX2}`);

        // Clicking a photo card opens Darkroom lightbox and keeps track paused until closed
        await pauseReelByHover(page);
        await page.locator('.lb-reel__track a[data-lightbox="library"]').first().click();
        assert.equal(await page.locator('dialog.viewer[open]').count(), 1);
        assert.equal(await page.locator('dialog.viewer .viewer__count').textContent(), '1 / 8');
        assert.ok((await page.locator('dialog.viewer .viewer__caption').textContent())?.trim().length, 'Caption populated');
        assert.equal(await page.locator('dialog.viewer .viewer__dl[download]').isVisible(), true, 'Download link visible');
        assert.equal(await page.locator('dialog.viewer .viewer__strip button').count(), 8, '8 strip thumbnails in lightbox');

        const modalX1 = await readTrackX();
        await page.waitForTimeout(400);
        const modalX2 = await readTrackX();
        assert.ok(Math.abs(modalX2 - modalX1) < 1, `Track expected steady while lightbox open: ${modalX1} -> ${modalX2}`);

        await page.locator('dialog.viewer .viewer__strip button').nth(1).click();
        assert.equal(await page.locator('dialog.viewer .viewer__count').textContent(), '2 / 8');
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-lightbox.png` });
        }

        await page.keyboard.press('ArrowRight');
        assert.equal(await page.locator('dialog.viewer .viewer__count').textContent(), '3 / 8');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
        assert.equal(await page.locator('dialog.viewer[open]').count(), 0);
        assert.equal(
          await page.locator('[data-reel-viewport]').evaluate((el) => el.scrollLeft),
          0,
          'Closing lightbox preserves zero scrollLeft on reel viewport',
        );

        await page.mouse.move(0, 0);
        await page.waitForTimeout(350);
        const afterCloseX1 = await readTrackX();
        await page.waitForTimeout(900);
        const afterCloseX2 = await readTrackX();
        assert.ok(afterCloseX1 - afterCloseX2 >= 10, `Track expected to resume after lightbox close: ${afterCloseX1} -> ${afterCloseX2}`);

        // Switch to Grid mode + category filter + proxy lightbox
        await page.locator('[data-view-btn="grid"]').click();
        await page.waitForTimeout(600);
        assert.equal(await page.locator('[data-view-panel="reel"]').isHidden(), true, 'Reel hidden in grid mode');
        assert.equal(await page.locator('[data-view-panel="grid"]').isVisible(), true, 'Grid shown');
        const visibleGrid = await page.locator('[data-lb-grid] > li:not([hidden])').count();
        assert.equal(visibleGrid, 8, 'All 8 grid items visible initially');
        await scrollToChapter(page, 'hinh-anh');
        await page.waitForTimeout(600);
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-grid.png` });
        }

        await page.locator('[data-filter-btn="quay"]').click();
        await page.waitForTimeout(500);
        assert.equal(
          await page.locator('[data-lb-grid]').evaluate((el) => el.classList.contains('is-filtered')),
          true,
          '.is-filtered applied on category filter',
        );
        const filteredCount = await page.locator('[data-lb-grid] > li:not([hidden])').count();
        assert.ok(filteredCount >= 1 && filteredCount < 8, `Filtered quay count expected < 8, got ${filteredCount}`);
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-grid-filtered.png` });
        }

        await page.locator('[data-filter-btn="all"]').click();
        await page.waitForTimeout(500);
        assert.equal(await page.locator('[data-lb-grid] > li:not([hidden])').count(), 8, 'Reset filter restores all 8');

        // Proxy lightbox click from Grid
        await page.locator('a[data-lightbox-proxy]').first().click();
        assert.equal(await page.locator('dialog.viewer[open]').count(), 1);
        assert.equal(await page.locator('dialog.viewer .viewer__count').textContent(), '1 / 8');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(120);
        assert.equal(
          await page.evaluate(() => document.activeElement?.getAttribute('data-lightbox-proxy') === '0'),
          true,
          'Closing lightbox from grid proxy restores focus to clicked plate',
        );

        // Switch back to Reel mode cleanly
        await page.locator('[data-view-btn="reel"]').click();
        await page.waitForTimeout(450);
        assert.equal(await page.locator('[data-view-panel="reel"]').isVisible(), true);

        // Chapter curtain link to #slide
        await page.locator('.lb-rail a[href="#slide"]').click();
        await page.waitForTimeout(1050);
        assert.equal(
          await page.locator('.lb-rail a[href="#slide"]').getAttribute('aria-current'),
          'location',
          'Rail active state updates to #slide after chapter jump',
        );
        if (process.env.OUT) {
          await page.screenshot({ path: `${process.env.OUT}/v2-1440-deck.png` });
        }
      }

      // Mobile screenshots at 390px
      if (width === 390 && path === '/thu-vien/' && process.env.OUT) {
        await page.goto(base + path, { waitUntil: 'load' });
        await page.waitForTimeout(1400);
        await page.screenshot({ path: `${process.env.OUT}/v2-390-hero.png` });
        await scrollToChapter(page, 'hinh-anh');
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${process.env.OUT}/v2-390-reel.png` });
        await scrollToChapter(page, 'slide');
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${process.env.OUT}/v2-390-deck.png` });
      }

      console.log(`PASS ${path} at ${width}px`);
    }

    await page.close();
  }

  // Deep-link hash navigation check
  const hashPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const [route, id] of [
    ['/thu-vien/#hinh-anh', 'hinh-anh'],
    ['/en/library/#images', 'images'],
    ['/thu-vien/#slide', 'slide'],
  ]) {
    await hashPage.goto(base + route, { waitUntil: 'load' });
    await hashPage.waitForTimeout(500);
    assert.equal(await hashPage.locator(`#${id}`).isVisible(), true, `Hash target ${route} visible`);
  }
  await hashPage.close();

  // Reduced motion: video paused, no .lb-beam, no .pin-spacer, no .lb-reel__hud, no clones, immediate visibility
  const reduced = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  await reduced.goto(base + '/thu-vien/', { waitUntil: 'load' });
  await reduced.waitForTimeout(500);
  assert.equal(
    await reduced.locator('[data-lb-video]').evaluate((v) => v.paused),
    true,
    'Ambient video stays paused under reduced motion',
  );
  assert.equal(await reduced.locator('.lb-beam').count(), 0, 'No progress beam under reduced motion');
  assert.equal(await reduced.locator('.pin-spacer').count(), 0, 'No pinned spacer under reduced motion');
  assert.equal(await reduced.locator('.lb-reel__hud').count(), 0, 'No HUD bar under reduced motion');
  assert.equal(await reduced.locator('[data-reel-clone]').count(), 0, 'No cloned slides under reduced motion');
  assert.equal(
    await reduced.locator('[data-reel-track]').evaluate((el) => getComputedStyle(el).transform),
    'none',
    'Reel track un-transformed under reduced motion',
  );
  const redOpacities = await reduced
    .locator('.lb-reel__card, .lb-deck__card')
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
  assert.deepEqual(redOpacities, Array(9).fill('1'), 'All cards opacity 1 under reduced motion');
  await reduced.close();

  // No-JS: hero, poster, screening bay, all 8 reel links, and deck readable
  const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  await plain.goto(base + '/thu-vien/', { waitUntil: 'load' });
  assert.equal(await plain.locator('.lb-hero').isVisible(), true);
  assert.equal(await plain.locator('.lb-hero__poster').isVisible(), true);
  assert.equal(await plain.locator('.lb-stage').isVisible(), true);
  assert.equal(await plain.locator('.lb-reel__card').count(), 8);
  assert.equal(await plain.locator('.lb-deck__card').isVisible(), true);
  const plainHrefs = await plain
    .locator('.lb-reel__card')
    .evaluateAll((els) => els.every((el) => /\.(webp|jpe?g|png)$/i.test(el.getAttribute('href') || '')));
  assert.equal(plainHrefs, true, 'All no-JS reel cards link to full image files');
  await plain.close();

  assert.deepEqual(errors, [], `Console/page errors: ${errors.join('; ')}`);
  console.log('PASS hashes, reduced-motion, no-JS, clean console');
} finally {
  await browser.close();
}
