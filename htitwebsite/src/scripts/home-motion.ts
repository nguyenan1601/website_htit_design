import { gsap, ScrollTrigger, reducedMotion } from './smooth';

/** Animate all numeric tokens inside a string (handles "47", "06", "165.000", "165,000", "02 + 01"). */
function animateCounter(el: HTMLElement, fromRatio = 0, duration = 1.35) {
  const raw = (el.dataset.count ?? el.textContent ?? '').trim();
  if (!raw) return;

  type Token = { text: string; num?: number; sep?: string; pad?: number };
  const tokens: Token[] = [];
  const re = /\d[\d.,]*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    if (m.index > last) tokens.push({ text: raw.slice(last, m.index) });
    const part = m[0];
    const sep = part.includes('.') ? '.' : part.includes(',') ? ',' : '';
    const digits = part.replace(/[.,]/g, '');
    const num = parseInt(digits, 10);
    const pad = !sep && part.length > 1 && part.startsWith('0') ? part.length : 0;
    tokens.push({ text: part, num, sep, pad });
    last = m.index + part.length;
  }
  if (last < raw.length) tokens.push({ text: raw.slice(last) });
  if (!tokens.some((t) => t.num !== undefined)) return;

  const format = (val: number, sep: string, pad: number) => {
    const rounded = Math.round(val);
    if (sep) return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    return pad ? String(rounded).padStart(pad, '0') : String(rounded);
  };

  const state = { p: fromRatio };
  gsap.to(state, {
    p: 1,
    duration,
    ease: 'expo.out',
    onUpdate: () => {
      el.textContent = tokens
        .map((t) => (t.num !== undefined ? format(t.num * state.p, t.sep || '', t.pad || 0) : t.text))
        .join('');
    },
    onComplete: () => {
      el.textContent = raw;
    },
  });
}

export function initHomeMotion() {
  // The shared reveal observer owns generic pages. Home has authored timelines;
  // release its descendants first so a deep-link/fast-scroll cannot strand a block at opacity:0.
  document.querySelectorAll<HTMLElement>('[data-motion] [data-reveal]').forEach((el) => {
    delete el.dataset.reveal;
    el.style.removeProperty('opacity');
    el.style.removeProperty('transform');
    el.style.removeProperty('filter');
    el.style.removeProperty('--reveal-delay');
  });

  // Scroll progress hairline across the page
  const rail = document.querySelector<HTMLElement>('[data-scroll-rail]');
  if (rail && !reducedMotion) {
    gsap.to(rail, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.25 },
    });
  }

  if (reducedMotion) return;

  // 1. Key Figures Bridge: rule draw + staggered rise + live counters
  const metrics = document.querySelector<HTMLElement>('[data-motion="metrics"]');
  if (metrics) {
    const items = metrics.querySelectorAll<HTMLElement>('.metric');
    const rules = metrics.querySelectorAll<HTMLElement>('.quay-rule');
    const nums = metrics.querySelectorAll<HTMLElement>('[data-count]');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: metrics, start: 'top 86%', once: true },
    });
    tl.from(rules, { scaleX: 0, transformOrigin: 'left center', duration: 0.75, stagger: 0.08, ease: 'expo.out' })
      .from(items, { y: 26, opacity: 0, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }, '<0.08')
      .add(() => nums.forEach((el) => animateCounter(el, 0, 1.45)), '<0.1');
  }

  // 2. Intro Overview: editorial text stagger + curtain clip-path frame + watermark drift
  const intro = document.querySelector<HTMLElement>('[data-motion="intro"]');
  if (intro) {
    const copy = intro.querySelectorAll<HTMLElement>('.intro__text > *');
    const media = intro.querySelector<HTMLElement>('.intro__media');
    const watermark = intro.querySelector<HTMLElement>('.intro__watermark');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: intro, start: 'top 80%', once: true },
    });
    tl.from(copy, { y: 28, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'power3.out' });
    if (media) {
      tl.fromTo(
        media,
        { clipPath: 'inset(10% 0% 0% 0% round 8px)', opacity: 0, y: 24 },
        { clipPath: 'inset(0% 0% 0% 0% round 8px)', opacity: 1, y: 0, duration: 0.95, ease: 'expo.out', clearProps: 'clipPath', immediateRender: false },
        '<0.12',
      );
    }
    if (watermark) {
      gsap.fromTo(
        watermark,
        { yPercent: -12 },
        { yPercent: 16, ease: 'none', scrollTrigger: { trigger: intro, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    }
  }

  // 3. Customer Tools: header reveal, then the card rail glides in from the right
  const tools = document.querySelector<HTMLElement>('[data-motion="tools"]');
  if (tools) {
    const head = tools.querySelectorAll<HTMLElement>('.section-head > *');
    // the lens moves as one piece: the endless track inside it is positioned by tools-slider.ts
    const lens = tools.querySelector<HTMLElement>('.tools__lens');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: tools, start: 'top 82%', once: true },
    });
    tl.from(head, { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, ease: 'power3.out' });
    if (lens) tl.from(lens, { x: 140, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' }, '-=0.35');
    const nav = tools.querySelector<HTMLElement>('.tools__nav');
    if (nav) tl.from(nav, { y: 12, opacity: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=0.7');
  }

  // 4. Operations & Equipment: monumental year count-up + video frame + equipment bars + tech pills
  const ops = document.querySelector<HTMLElement>('[data-motion="ops"]');
  if (ops) {
    const yearEl = ops.querySelector<HTMLElement>('[data-year-count]');
    const leftItems = ops.querySelectorAll<HTMLElement>('.ops__year > *');
    const equipRows = ops.querySelectorAll<HTMLElement>('.equip li');
    const equipQtys = ops.querySelectorAll<HTMLElement>('.equip__qty');
    const equipBars = ops.querySelectorAll<HTMLElement>('.equip__bar i');
    const techPills = ops.querySelectorAll<HTMLElement>('.tech li');

    const tl = gsap.timeline({
      scrollTrigger: { trigger: ops, start: 'top 80%', once: true },
    });
    tl.from(leftItems, { y: 28, opacity: 0, duration: 0.7, stagger: 0.09, ease: 'power3.out' });
    if (yearEl) tl.add(() => animateCounter(yearEl, 0, 1.2), '<0.1');

    if (equipRows.length) {
      const equipTl = gsap.timeline({
        scrollTrigger: { trigger: '.equip', start: 'top 85%', once: true },
      });
      equipTl
        .from(equipRows, { x: -20, opacity: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' })
        .from(equipBars, { scaleX: 0, transformOrigin: 'left center', duration: 0.9, stagger: 0.08, ease: 'expo.out' }, '<0.15')
        .add(() => equipQtys.forEach((el) => animateCounter(el, 0, 1.1)), '<0.05');
    }

    if (techPills.length) {
      gsap.from(techPills, {
        y: 18,
        opacity: 0,
        scale: 0.92,
        duration: 0.48,
        stagger: 0.055,
        ease: 'back.out(1.4)',
        clearProps: 'transform',
        scrollTrigger: { trigger: '.tech', start: 'top 88%', once: true },
      });
    }
  }

  // 5. Gateway: title + lead, the map surfacing from the night, the pin card dropping in,
  // then the shipping-line tiles. The map is never scaled: the pin and card are placed in
  // percentages of it and must stay on Lach Huyen.
  const loc = document.querySelector<HTMLElement>('[data-motion="location"]');
  if (loc) {
    const head = loc.querySelectorAll<HTMLElement>('.location__title, .location__lead');
    const map = loc.querySelector<HTMLElement>('.location__map');
    const card = loc.querySelector<HTMLElement>('.location__card');
    const tiles = loc.querySelectorAll<HTMLElement>('.location__lines li');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: loc, start: 'top 82%', once: true },
    });
    tl.from(head, { y: 24, opacity: 0, duration: 0.65, stagger: 0.1, ease: 'power3.out' });
    if (map) tl.from(map, { y: 28, opacity: 0, duration: 0.9, ease: 'expo.out', clearProps: 'transform' }, '<0.15');
    if (card) tl.from(card, { y: 14, opacity: 0, duration: 0.55, ease: 'back.out(1.6)', clearProps: 'transform' }, '-=0.35');
    if (tiles.length) {
      gsap.from(tiles, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: tiles[0], start: 'top 92%', once: true },
      });
    }
  }

  // 7. News & Updates: split header + editorial lead + staggered 4-card cascade
  const news = document.querySelector<HTMLElement>('[data-motion="news"]');
  if (news) {
    const head = news.querySelectorAll<HTMLElement>('.section-head > *');
    const lead = news.querySelector<HTMLElement>('.news-lead');
    const cards = news.querySelectorAll<HTMLElement>('.news__lens, .news__nav');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: news, start: 'top 82%', once: true },
    });
    tl.from(head, { y: 24, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' });
    if (lead) {
      tl.from(lead, { y: 32, opacity: 0, duration: 0.75, ease: 'power3.out', clearProps: 'transform' }, '-=0.3');
    }
    if (cards.length) {
      tl.from(cards, { y: 26, opacity: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }, '<0.12');
    }
  }
}
