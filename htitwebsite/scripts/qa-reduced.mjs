import { chromium } from 'playwright-core';
import fs from 'node:fs';
fs.mkdirSync('.qa3', { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4321/dich-vu/', { waitUntil: 'load' });
await page.waitForTimeout(1200);
const state = await page.evaluate(() => {
  const h1 = document.querySelector('.page-hero h1');
  const cs = h1 ? getComputedStyle(h1) : null;
  return {
    h1: h1?.textContent,
    opacity: cs?.opacity,
    transform: cs?.transform,
    intro: document.documentElement.className,
    rail: !!document.querySelector('.route-rail'),
    progress: !!document.querySelector('.page-progress'),
    lenis: document.documentElement.classList.contains('lenis'),
  };
});
await page.evaluate(() => scrollTo(0, 1600));
await page.waitForTimeout(800);
const active = await page.textContent('[data-journey] [aria-current="true"] .journey__name').catch(() => null);
console.log(JSON.stringify({ state, active, errors }, null, 2));
await page.screenshot({ path: '.qa3/reduced-services.png' });
await browser.close();
