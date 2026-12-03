/**
 * Inner-route motion: the terminal's instrument layer.
 *
 * The home page has its own authored 3D choreography. Every other route gets this
 * lighter, operational language — a surveyor's rail, a hairline progress beam,
 * a scan-lit hero, read-out counters and surfaces that answer the pointer.
 * Everything animates transform, opacity, clip-path or background only.
 */
import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';

const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

/* ------------------------------------------------------------------ progress beam */
function initProgressBeam() {
  if (document.querySelector('[data-article]')) return; // article pages use the reading beam
  const bar = document.createElement('span');
  bar.className = 'page-progress__bar';
  const track = document.createElement('div');
  track.className = 'page-progress';
  track.setAttribute('aria-hidden', 'true');
  track.append(bar);
  document.body.append(track);
  const set = gsap.quickSetter(bar, 'scaleX');
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    set(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
  };
  update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
}

/* ------------------------------------------------------------------ surveyor rail */
function initRouteRail() {
  if (matchMedia('(max-width: 1319px)').matches) return;
  const sections = [...document.querySelectorAll<HTMLElement>('main section[id]')].filter((s) => {
    const h = s.querySelector('h1, h2');
    return !!(s.dataset.rail || h?.textContent?.trim());
  });
  if (sections.length < 3) return;

  const labelOf = (s: HTMLElement) => {
    if (s.dataset.rail) return s.dataset.rail;
    const h = s.querySelector('h1, h2');
    return (h?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 42);
  };
  const esc = (v: string) =>
    v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  const lang = document.documentElement.lang === 'en' ? 'en' : 'vi';
  const nav = document.createElement('nav');
  nav.className = 'route-rail';
  nav.setAttribute('aria-label', lang === 'vi' ? 'Mục lục trang' : 'Page sections');
  nav.innerHTML = `
    <span class="route-rail__track"><span class="route-rail__fill"></span></span>
    <ol>${sections
      .map(
        (s, i) =>
          `<li><a href="#${s.id}" data-rail-link="${i}"><span class="route-rail__tick"></span><span class="route-rail__label">${esc(
            labelOf(s),
          )}</span></a></li>`,
      )
      .join('')}</ol>
    <span class="route-rail__count">01 / ${String(sections.length).padStart(2, '0')}</span>`;
  document.body.append(nav);

  const fill = nav.querySelector<HTMLElement>('.route-rail__fill')!;
  const count = nav.querySelector<HTMLElement>('.route-rail__count')!;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[data-rail-link]')];

  nav.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-rail-link]');
    if (!a) return;
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    const lenis = getLenis();
    const sticky = document.querySelector<HTMLElement>('.subnav, [data-journey]');
    const extra = sticky ? sticky.offsetHeight : 0;
    const top = target.getBoundingClientRect().top + scrollY - headerH() - extra - 16;
    if (lenis) lenis.scrollTo(top);
    else scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash);
  });

  let active = -1;
  const update = () => {
    nav.classList.toggle('is-on', scrollY > innerHeight * 0.55);
    const line = innerHeight * 0.42;
    let next = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= line) next = i;
    });
    const max = document.documentElement.scrollHeight - innerHeight;
    const tail = scrollY >= max - 4;
    if (tail) next = sections.length - 1;
    if (next === active) return;
    active = next;
    links.forEach((a, i) => {
      if (i === active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    gsap.to(fill, {
      scaleY: (active + 1) / sections.length,
      duration: reducedMotion ? 0 : 0.5,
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

/* ------------------------------------------------------------------ hero arrival */
function initHeroArrival() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  if (hero.hasAttribute('data-dossier-stage')) {
    document.documentElement.classList.remove('motion-primed');
    return;
  }

  const cue = hero.querySelector<HTMLButtonElement>('[data-scroll-cue]');
  cue?.addEventListener('click', () => {
    const lenis = getLenis();
    const top = hero.offsetHeight - headerH();
    if (lenis) lenis.scrollTo(top);
    else scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  if (reducedMotion) return;
  hero.classList.add('is-arriving');

  const root = document.documentElement;
  const primed = root.classList.contains('motion-primed');
  root.classList.remove('motion-primed');
  // a late bundle must not re-hide copy the fallback already released
  if (!primed) return;

  const copy = hero.querySelectorAll<HTMLElement>('.crumbs, h1, .page-hero__lead, .page-hero__meta, .page-hero__copy > .hero-actions');
  const side = hero.querySelectorAll<HTMLElement>('.page-hero__stamp, .page-hero__cue');

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (copy.length) tl.fromTo(copy, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.09 }, 0.06);
  if (side.length) tl.fromTo(side, { x: 18, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, stagger: 0.1 }, 0.26);

  // once the hero is behind us the arrival classes are no longer needed
  ScrollTrigger.create({
    trigger: hero,
    start: 'bottom top+=20%',
    once: true,
    onEnter: () => hero.classList.remove('is-arriving'),
  });
}

/* ------------------------------------------------------------------ section headings */
function initHeadingReveals() {
  if (reducedMotion) return;
  document
    .querySelectorAll<HTMLElement>('main .section-head h2, main .section-head > div > h2, main > section > .wrap > h2')
    .forEach((h) => {
      if (h.closest('[data-hero]')) return;
      // already on screen: let it be, do not clip it after paint
      if (h.getBoundingClientRect().top < innerHeight * 0.96) return;
      gsap.fromTo(
        h,
        { clipPath: 'inset(0 0 100% 0)', yPercent: 14 },
        {
          clipPath: 'inset(0 0 0% 0)',
          yPercent: 0,
          duration: 0.9,
          ease: 'expo.out',
          clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: h, start: 'top 88%', once: true },
        },
      );
    });
}

/* ------------------------------------------------------------------ numeric read-outs */
function initCounters() {
  const els = [...document.querySelectorAll<HTMLElement>('[data-count]:not(.console__result)')];
  if (!els.length) return;
  els.forEach((el) => {
    const raw = (el.dataset.count || el.textContent || '').trim();
    if (!/\d/.test(raw)) return;
    const token = raw.match(/[\d.,]+/);
    if (!token) return;
    const part = token[0];
    const sep = part.includes('.') ? '.' : part.includes(',') ? ',' : '';
    const num = parseInt(part.replace(/[.,]/g, ''), 10);
    if (!Number.isFinite(num)) return;
    const pad = !sep && part.length > 1 && part.startsWith('0') ? part.length : 0;
    const state = { p: 0 };
    const format = (v: number) => {
      const rounded = Math.round(v);
      if (sep) return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      return pad ? String(rounded).padStart(pad, '0') : String(rounded);
    };
    const write = () => {
      el.textContent = raw.replace(part, format(num * state.p));
    };
    if (reducedMotion) {
      el.textContent = raw;
      return;
    }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 99%',
      once: true,
      onEnter: () => {
        state.p = 0;
        write();
        gsap.to(state, {
          p: 1,
          duration: 1.5,
          ease: 'expo.out',
          onUpdate: write,
          onComplete: () => (el.textContent = raw),
        });
      },
    });
  });
}

/* ------------------------------------------------------------------ pointer surfaces */
function initSpotlights() {
  if (reducedMotion || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  for (const el of document.querySelectorAll<HTMLElement>('[data-spotlight]')) {
    el.addEventListener(
      'pointermove',
      (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      },
      { passive: true },
    );
    el.addEventListener('pointerleave', () => {
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    });
  }
}

function initMagnetic() {
  if (reducedMotion || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  for (const el of document.querySelectorAll<HTMLElement>('[data-magnetic]')) {
    const quickX = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const quickY = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      quickX(((e.clientX - r.left) / r.width - 0.5) * 10);
      quickY(((e.clientY - r.top) / r.height - 0.5) * 6);
    });
    el.addEventListener('pointerleave', () => {
      quickX(0);
      quickY(0);
    });
  }
}

/* ------------------------------------------------------------------ reading tools
   Article pages grow a reading beam and a table of contents from their own headings. */
function initReadingTools() {
  const prose = document.querySelector<HTMLElement>('[data-article] .prose');
  const slot = document.querySelector<HTMLElement>('[data-toc]');
  if (!prose) return;

  const progress = document.createElement('div');
  progress.className = 'read-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.append(progress);
  const fill = progress.firstElementChild as HTMLElement;
  const set = gsap.quickSetter(fill, 'scaleX');
  const update = () => {
    const start = prose.getBoundingClientRect().top + scrollY - headerH() - 40;
    const total = prose.offsetHeight - (innerHeight - headerH()) * 0.6;
    const p = total > 0 ? (scrollY - start) / total : 0;
    set(Math.min(1, Math.max(0, p)));
  };
  update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);

  if (!slot) return;
  const heads = [...prose.querySelectorAll<HTMLElement>('h2, h3')];
  if (heads.length < 2) {
    slot.closest<HTMLElement>('.post-toc')?.remove();
    return;
  }
  const lang = document.documentElement.lang === 'en' ? 'en' : 'vi';
  slot.innerHTML = `<p class="toc-title">${lang === 'vi' ? 'Trong bài này' : 'In this article'}</p><ol class="toc"></ol>`;
  const ol = slot.querySelector('ol')!;
  heads.forEach((h, i) => {
    if (!h.id) h.id = `post-sec-${i + 1}`;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${h.id}`;
    a.textContent = h.textContent ?? '';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const lenis = getLenis();
      const top = h.getBoundingClientRect().top + scrollY - headerH() - 20;
      if (lenis) lenis.scrollTo(top);
      else scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', `#${h.id}`);
    });
    li.append(a);
    ol.append(li);
  });
  const links = [...ol.querySelectorAll<HTMLAnchorElement>('a')];
  const spy = () => {
    const line = headerH() + innerHeight * 0.28;
    let active = 0;
    heads.forEach((h, i) => {
      if (h.getBoundingClientRect().top <= line) active = i;
    });
    links.forEach((a, i) => (i === active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  let frame = 0;
  addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(() => ((frame = 0), spy()));
    },
    { passive: true },
  );
  spy();
}

/* ------------------------------------------------------------------ boot */
export function initRouteMotion() {
  if (!document.querySelector('.page-hero, .post-head, [data-dossier-stage]')) return;
  initProgressBeam();
  initHeroArrival();
  initRouteRail();
  initHeadingReveals();
  initCounters();
  initSpotlights();
  initMagnetic();
  initReadingTools();
}
