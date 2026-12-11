import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';

const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

/** Animate numeric measurements (e.g. "47", "06", "165.000", "02 + 01"). Never used for calendar years. */
function animateCounter(el: HTMLElement, fromRatio = 0, duration = 1.25) {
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

/** Left surveyor rail (DESIGN.md Instrument Rail Rule): appears only after the 3D hero scrolls past. */
function initHomeSurveyorRail() {
  if (document.querySelector('.route-rail')) return;
  if (!matchMedia('(min-width: 1320px) and (hover: hover)').matches) return;
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const sections = [...document.querySelectorAll<HTMLElement>('main section[id][data-rail]')];
  if (sections.length < 3) return;

  const esc = (v: string) =>
    v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  const lang = document.documentElement.lang === 'en' ? 'en' : 'vi';
  const nav = document.createElement('nav');
  nav.className = 'route-rail';
  nav.setAttribute('aria-label', lang === 'vi' ? 'Mục lục trang chủ' : 'Home sections');
  nav.innerHTML = `
    <span class="route-rail__track"><span class="route-rail__fill"></span></span>
    <ol>${sections
      .map(
        (s, i) =>
          `<li><a href="#${s.id}" data-rail-link="${i}"><span class="route-rail__tick"></span><span class="route-rail__label">${esc(
            s.dataset.rail ?? '',
          )}</span></a></li>`,
      )
      .join('')}</ol>
    <span class="route-rail__count">01 / ${String(sections.length).padStart(2, '0')}</span>`;
  document.body.append(nav);

  const fill = nav.querySelector<HTMLElement>('.route-rail__fill')!;
  const count = nav.querySelector<HTMLElement>('.route-rail__count')!;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[data-rail-link]')];
  const nightBands = [...document.querySelectorAll<HTMLElement>('.metrics, .section--night, .site-footer')];

  nav.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-rail-link]');
    if (!a) return;
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    const lenis = getLenis();
    const top = target.getBoundingClientRect().top + scrollY - headerH() - 12;
    if (lenis) lenis.scrollTo(top, { duration: 1.1 });
    else scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash);
  });

  let active = -1;
  const update = () => {
    const pastHero = hero ? hero.getBoundingClientRect().bottom <= innerHeight * 0.45 : scrollY > innerHeight * 0.55;
    nav.classList.toggle('is-on', pastHero);

    const mid = innerHeight * 0.5;
    const overNight = nightBands.some((b) => {
      const r = b.getBoundingClientRect();
      return r.top <= mid && r.bottom >= mid;
    });
    nav.classList.toggle('is-night', overNight);

    const line = innerHeight * 0.42;
    let next = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) next = i;
    });
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 6) next = sections.length - 1;
    if (next === active) return;
    active = next;
    links.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    gsap.to(fill, {
      scaleY: (active + 1) / sections.length,
      duration: reducedMotion ? 0 : 0.45,
      ease: 'power3.out',
      overwrite: true,
    });
    count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(sections.length).padStart(2, '0')}`;
  };

  let frame = 0;
  addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(() => ((frame = 0), update()));
    },
    { passive: true },
  );
  addEventListener('resize', update);
  update();
}

export function initHomeMotion() {
  // Release any generic reveal attributes so Home's authored timelines stay the single owner.
  document.querySelectorAll<HTMLElement>('[data-motion] [data-reveal]').forEach((el) => {
    delete el.dataset.reveal;
    el.style.removeProperty('opacity');
    el.style.removeProperty('transform');
    el.style.removeProperty('filter');
    el.style.removeProperty('--reveal-delay');
  });

  initHomeSurveyorRail();

  if (reducedMotion) return;

  // 1. Key Figures Bridge: crisp horizontal rise + live counters
  const metrics = document.querySelector<HTMLElement>('[data-motion="metrics"]');
  if (metrics) {
    const bar = metrics.querySelector<HTMLElement>('.metrics__bar');
    const items = metrics.querySelectorAll<HTMLElement>('.metric');
    const nums = metrics.querySelectorAll<HTMLElement>('[data-count]');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: metrics, start: 'top 92%', once: true },
    });
    if (bar) {
      tl.from(bar, { y: 8, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
    tl.from(items, { y: 14, opacity: 0, duration: 0.5, stagger: 0.055, ease: 'power3.out', clearProps: 'transform,opacity' }, bar ? '<0.06' : 0)
      .add(() => nums.forEach((el) => animateCounter(el, 0, 1.15)), '<0.06');
  }

  // 2. Intro Overview: editorial text stagger + masked figure + subtle watermark drift
  const intro = document.querySelector<HTMLElement>('[data-motion="intro"]');
  if (intro) {
    const copy = intro.querySelectorAll<HTMLElement>('.intro__text > *');
    const media = intro.querySelector<HTMLElement>('.intro__media');
    const watermark = intro.querySelector<HTMLElement>('.intro__watermark');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: intro, start: 'top 82%', once: true },
    });
    tl.from(copy, { y: 24, opacity: 0, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' });
    if (media) {
      tl.fromTo(
        media,
        { clipPath: 'inset(8% 0% 0% 0% round 6px)', opacity: 0, y: 20 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 6px)',
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: 'expo.out',
          clearProps: 'clipPath,transform,opacity',
          immediateRender: false,
        },
        '<0.12',
      );
    }
    if (watermark) {
      gsap.fromTo(
        watermark,
        { yPercent: -10 },
        { yPercent: 14, ease: 'none', scrollTrigger: { trigger: intro, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    }
  }

  // 3. Customer Tools: header reveal, then concave card rail glides in cleanly
  const tools = document.querySelector<HTMLElement>('[data-motion="tools"]');
  if (tools) {
    const head = tools.querySelectorAll<HTMLElement>('.section-head > *');
    const lens = tools.querySelector<HTMLElement>('.tools__lens');
    const nav = tools.querySelector<HTMLElement>('.tools__nav');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: tools, start: 'top 84%', once: true },
    });
    tl.from(head, { y: 22, opacity: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out', clearProps: 'transform,opacity' });
    if (lens) tl.from(lens, { x: 96, opacity: 0, duration: 0.95, ease: 'expo.out', clearProps: 'transform,opacity' }, '-=0.3');
    if (nav) tl.from(nav, { y: 12, opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=0.55');
  }

  // 4. Operations & Equipment: masked year reveal (always truthful "2025"), video frame, ruled rows & tech chips
  const ops = document.querySelector<HTMLElement>('[data-motion="ops"]');
  if (ops) {
    const yearEl = ops.querySelector<HTMLElement>('[data-year-reveal]');
    const otherLeft = ops.querySelectorAll<HTMLElement>('.ops__year > :not([data-year-reveal])');
    const equipRows = ops.querySelectorAll<HTMLElement>('.equip li');
    const equipQtys = ops.querySelectorAll<HTMLElement>('.equip__qty');
    const equipBars = ops.querySelectorAll<HTMLElement>('.equip__bar i');
    const techChips = ops.querySelectorAll<HTMLElement>('.tech li');

    const tl = gsap.timeline({
      scrollTrigger: { trigger: ops, start: 'top 82%', once: true },
    });
    if (yearEl) {
      tl.fromTo(
        yearEl,
        { clipPath: 'inset(0 0 100% 0)', y: 24 },
        { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.85, ease: 'expo.out', clearProps: 'clipPath,transform' },
      );
    }
    tl.from(otherLeft, { y: 22, opacity: 0, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }, yearEl ? '<0.12' : 0);

    if (equipRows.length) {
      const equipTl = gsap.timeline({
        scrollTrigger: { trigger: '.equip', start: 'top 86%', once: true },
      });
      equipTl
        .from(equipRows, { x: -16, opacity: 0, duration: 0.5, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' })
        .from(equipBars, { scaleX: 0, transformOrigin: 'left center', duration: 0.8, stagger: 0.07, ease: 'expo.out', clearProps: 'transform' }, '<0.12')
        .add(() => equipQtys.forEach((el) => animateCounter(el, 0, 1.05)), '<0.05');
    }

    if (techChips.length) {
      gsap.from(techChips, {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '.tech', start: 'top 90%', once: true },
      });
    }
  }

  // 5. Gateway Location: split head, map dissolving into night harbour, pin card, shipping lines
  const loc = document.querySelector<HTMLElement>('[data-motion="location"]');
  if (loc) {
    const head = loc.querySelectorAll<HTMLElement>('.section-head > *');
    const map = loc.querySelector<HTMLElement>('.location__map');
    const card = loc.querySelector<HTMLElement>('.location__card');
    const linesWrap = loc.querySelector<HTMLElement>('.location__partners-head');
    const tiles = loc.querySelectorAll<HTMLElement>('.location__lines li');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: loc, start: 'top 84%', once: true },
    });
    tl.from(head, { y: 22, opacity: 0, duration: 0.6, stagger: 0.09, ease: 'power3.out', clearProps: 'transform,opacity' });
    if (map) tl.from(map, { y: 24, opacity: 0, duration: 0.85, ease: 'expo.out', clearProps: 'transform,opacity' }, '<0.12');
    if (card) tl.from(card, { y: 14, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=0.35');
    if (linesWrap) {
      gsap.from(linesWrap, {
        y: 12,
        opacity: 0,
        duration: 0.5,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: linesWrap, start: 'top 92%', once: true },
      });
    }
    if (tiles.length) {
      gsap.from(tiles, {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: tiles[0], start: 'top 92%', once: true },
      });
    }
  }

  // 6. News & Updates: split header + editorial lead + horizontal rail
  const news = document.querySelector<HTMLElement>('[data-motion="news"]');
  if (news) {
    const head = news.querySelectorAll<HTMLElement>('.section-head > *');
    const lead = news.querySelector<HTMLElement>('.news-lead');
    const railParts = news.querySelectorAll<HTMLElement>('.news__lens, .news__nav');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: news, start: 'top 84%', once: true },
    });
    tl.from(head, { y: 22, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' });
    if (lead) {
      tl.from(lead, { y: 28, opacity: 0, duration: 0.72, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=0.28');
    }
    if (railParts.length) {
      tl.from(railParts, { y: 22, opacity: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }, '<0.12');
    }
  }
}
