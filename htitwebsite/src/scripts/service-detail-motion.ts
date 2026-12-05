import { gsap, reducedMotion } from './smooth';
import { initMagnets } from './services-motion';

/* the opening photo sinks and the copy lifts away as it scrolls off */
function initHero(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>('.sdx-hero');
  if (!hero) return;
  const scroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  const media = hero.querySelector<HTMLElement>('.sdx-hero__media');
  const inner = hero.querySelector<HTMLElement>('.sdx-hero__inner');
  if (media) gsap.to(media, { yPercent: 10, ease: 'none', scrollTrigger: scroll });
  if (inner) gsap.to(inner, { yPercent: -8, opacity: 0.2, ease: 'none', scrollTrigger: scroll });
}

/* group the words of a paragraph into its rendered lines, each wrapped in a clipping mask */
function wrapLines(el: HTMLElement): HTMLElement[] {
  const text = el.textContent ?? '';
  const words = text.trim().split(/\s+/).map((w) => {
    const span = document.createElement('span');
    span.textContent = w;
    return span;
  });
  el.replaceChildren(...words.flatMap((w, i) => (i ? [document.createTextNode(' '), w] : [w])));
  const lines: HTMLElement[][] = [];
  let top = Number.NaN;
  words.forEach((w) => {
    if (w.offsetTop !== top) {
      top = w.offsetTop;
      lines.push([]);
    }
    lines[lines.length - 1].push(w);
  });
  const inners = lines.map((line) => {
    const mask = document.createElement('span');
    mask.className = 'sdx-line';
    const inner = document.createElement('span');
    inner.className = 'sdx-line__in';
    inner.textContent = line.map((w) => w.textContent).join(' ');
    mask.append(inner);
    return { mask, inner };
  });
  el.replaceChildren(...inners.flatMap(({ mask }, i) => (i ? [document.createTextNode(' '), mask] : [mask])));
  return inners.map(({ inner }) => inner);
}

/* the lead rises line by line from behind its own baseline, once, then goes back to plain text */
function initLeadLines(root: HTMLElement) {
  const lead = root.querySelector<HTMLElement>('.sdx-lead');
  if (!lead?.textContent?.trim()) return;
  const original = lead.textContent ?? '';
  // hold the lead back until the web font has settled, so the measured lines are the real ones
  gsap.set(lead, { autoAlpha: 0 });
  document.fonts.ready.then(() => {
    gsap.set(lead, { autoAlpha: 1 });
    riseLines(lead, original);
  });
}

function riseLines(lead: HTMLElement, original: string) {
  const lines = wrapLines(lead);
  gsap.fromTo(
    lines,
    { yPercent: 110, rotate: 1.5 },
    {
      yPercent: 0,
      rotate: 0,
      duration: 1.1,
      stagger: 0.09,
      ease: 'expo.out',
      scrollTrigger: { trigger: lead, start: 'top 82%', once: true },
      // restore the untouched paragraph so it reflows normally on resize
      onComplete: () => {
        lead.textContent = original;
      },
    },
  );
}

/* the framed photo opens from a tight crop, then drifts inside its frame */
function initFigure(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>('[data-sdx-frame]');
  const img = frame?.querySelector<HTMLElement>('img');
  if (!frame) return;
  gsap.fromTo(
    frame,
    { clipPath: 'inset(14% 14% 14% 14% round 6px)' },
    {
      clipPath: 'inset(0% 0% 0% 0% round 6px)',
      duration: 1.3,
      ease: 'expo.out',
      clearProps: 'clipPath',
      scrollTrigger: { trigger: frame, start: 'top 85%', once: true },
    },
  );
  if (img) {
    gsap.fromTo(
      img,
      { yPercent: -6 },
      { yPercent: 0, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  }
}

/* rows and pager halves arrive in a short cascade */
function initArrivals(root: HTMLElement) {
  const groups: Array<[string, string]> = [
    ['.sdx-kin', '.sdx-kin__head, .sdx-kin__rows > li'],
    ['.sdx-pager', '.sdx-pager__item'],
    ['.sdx-read', '.sdx-label, .sdx-body, .sdx-stage'],
  ];
  groups.forEach(([section, items]) => {
    const host = root.querySelector<HTMLElement>(section);
    const els = host?.querySelectorAll<HTMLElement>(items);
    if (!host || !els?.length) return;
    gsap.fromTo(
      els,
      { y: 32, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        stagger: 0.08,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: host, start: 'top 80%', once: true },
      },
    );
  });
}

export function initServiceDetailMotion() {
  const root = document.querySelector<HTMLElement>('[data-service-detail]');
  if (!root || reducedMotion) return;
  initHero(root);
  initLeadLines(root);
  initFigure(root);
  initArrivals(root);
  initMagnets(root);
}
