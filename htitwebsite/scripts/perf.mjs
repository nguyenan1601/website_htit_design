// Measures load long-tasks and frame times while scrolling: node scripts/perf.mjs [path] [width] [height]
import { chromium } from 'playwright-core';
const [, , path = '/', w = '1440', h = '900'] = process.argv;
const base = process.env.BASE || 'http://localhost:4321';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--headless=new', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DPR || 1) });
await page.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
});
const t0 = Date.now();
await page.goto(base + path, { waitUntil: 'load', timeout: 90000 });
const loadMs = Date.now() - t0;
await page.waitForTimeout(5000);
const gpu = await page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2');
  const d = c && c.getExtension('WEBGL_debug_renderer_info');
  return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/a';
});
const longLoad = await page.evaluate(() => window.__long.slice());
// record frame intervals while wheel-scrolling through the page
await page.evaluate(() => {
  window.__frames = [];
  let last = performance.now();
  const f = (t) => { window.__frames.push(t - last); last = t; if (window.__rec) requestAnimationFrame(f); };
  window.__rec = true; requestAnimationFrame(f);
  window.__long = [];
});
await page.mouse.move(w / 2, h / 2);
const steps = +(process.env.STEPS || 60);
for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60); }
await page.waitForTimeout(800);
const res = await page.evaluate(() => {
  window.__rec = false;
  const f = window.__frames.slice(5).sort((a, b) => a - b);
  const pct = (p) => f[Math.floor(f.length * p)]?.toFixed(1);
  return { frames: f.length, median: pct(0.5), p95: pct(0.95), max: f[f.length - 1]?.toFixed(1), over33: f.filter((x) => x > 33.4).length, long: window.__long, info: window.__sceneInfo?.() };
});
console.log(JSON.stringify({ path, w, gpu, loadMs, longLoad, ...res }, null, 1));
await browser.close();
