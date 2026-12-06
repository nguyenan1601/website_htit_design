import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';

const hero = document.querySelector<HTMLElement>('[data-hero]');

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/** Run after the page has painted and the browser is idle, so the 3D build never blocks first input. */
function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    const go = () => ('requestIdleCallback' in window ? requestIdleCallback(() => resolve(), { timeout: 900 }) : setTimeout(resolve, 160));
    if (document.readyState === 'complete') go();
    else addEventListener('load', go, { once: true });
  });
}

function setup() {
  if (!hero) return;
  const stage = hero.querySelector<HTMLElement>('.hero__stage')!;
  const canvas = hero.querySelector<HTMLCanvasElement>('canvas')!;
  const hint = hero.querySelector<HTMLElement>('.hero__hint');
  const live = hero.querySelector<HTMLElement>('[data-hero-live]');
  const stations = [...hero.querySelectorAll<HTMLElement>('[data-station]')];
  const stops = [...hero.querySelectorAll<HTMLButtonElement>('[data-stop]')];
  const shiftBtns = [...hero.querySelectorAll<HTMLButtonElement>('[data-shift-mode]')];

  const notifyReady = () => {
    (window as unknown as { __htitReady?: boolean }).__htitReady = true;
    window.dispatchEvent(new Event('htit:ready'));
  };

  const releaseAllStations = () => {
    stations.forEach((el) => {
      el.removeAttribute('aria-hidden');
      el.inert = false;
    });
  };

  // Decide layout immediately (cheap), so title reveal and scroll height never jump later.
  if (!supportsWebGL()) {
    hero.dataset.mode = 'fallback';
    releaseAllStations();
    notifyReady();
    return;
  }
  hero.dataset.mode = reducedMotion ? 'still' : 'journey';
  if (reducedMotion) releaseAllStations();

  let current = -1;
  const setActive = (p: number, announce = false) => {
    const x = p * (stations.length - 1);
    const idx = Math.round(x);
    stations.forEach((el, i) => {
      const on = Math.abs(x - i) < 0.36;
      el.toggleAttribute('data-active', on);
      if (on) {
        el.removeAttribute('aria-hidden');
        el.inert = false;
      } else {
        el.setAttribute('aria-hidden', 'true');
        el.inert = true;
      }
    });
    if (idx !== current) {
      current = idx;
      stops.forEach((el, i) => {
        el.toggleAttribute('data-active', i === idx);
        el.toggleAttribute('data-passed', i < idx);
        if (i === idx) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      if (announce && live) {
        const heading = stations[idx]?.querySelector('h1, h2')?.textContent?.replace(/\s+/g, ' ').trim();
        if (heading) live.textContent = heading;
      }
    }
    if (hint) hint.style.opacity = String(Math.max(0, 1 - p * 28));
  };

  let scene: import('./port-scene').PortScene | null = null;
  let shiftMode: 'day' | 'night' = 'day';

  const applyShiftUi = (mode: 'day' | 'night', immediate = false) => {
    shiftMode = mode;
    hero.dataset.shift = mode;
    shiftBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.shiftMode === mode)));
    scene?.setShift(mode, immediate);
  };
  shiftBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const next = btn.dataset.shiftMode === 'night' ? 'night' : 'day';
      if (next !== shiftMode) applyShiftUi(next);
    }),
  );

  // Phones drive the walk with a horizontal swipe; the page itself keeps native vertical scrolling.
  const mobile = matchMedia('(max-width: 760px)').matches;
  const last = stops.length - 1;
  let progress = 0;
  const glide = { p: 0 };

  const apply = (p: number, immediate = false, announce = false) => {
    progress = Math.min(1, Math.max(0, p));
    setActive(progress, announce);
    scene?.setProgress(progress, immediate);
  };

  const glideTo = (p: number, announce = false) => {
    gsap.killTweensOf(glide);
    glide.p = progress;
    gsap.to(glide, { p, duration: 0.55, ease: 'power3.out', onUpdate: () => apply(glide.p, false, announce) });
  };

  const jumpToStop = (i: number) => {
    const clamped = Math.min(last, Math.max(0, i));
    if (mobile) {
      glideTo(clamped / last, true);
      return;
    }
    const top = hero.offsetTop + (hero.offsetHeight - window.innerHeight) * (clamped / last);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { duration: 1.4 });
    else window.scrollTo({ top, behavior: 'smooth' });
    const heading = stations[clamped]?.querySelector('h1, h2')?.textContent?.replace(/\s+/g, ' ').trim();
    if (live && heading) live.textContent = heading;
  };

  // one swipe ≈ 55% of the screen width, released onto the nearest station
  function setupSwipe() {
    const step = innerWidth * 0.55 * last;
    let x0 = 0;
    let y0 = 0;
    let base = 0;
    let active = false;
    let drag = false;
    let decided = false;
    let ended = -1e9;

    stage.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if ((e.target as HTMLElement | null)?.closest('button, a')) return;
      active = true;
      drag = false;
      decided = false;
      base = progress;
      x0 = e.clientX;
      y0 = e.clientY;
      gsap.killTweensOf(glide);
    });

    addEventListener(
      'pointermove',
      (e) => {
        if (!active || !e.isPrimary) return;
        const dx = e.clientX - x0;
        const dy = e.clientY - y0;
        if (!decided) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          decided = true;
          if (Math.abs(dy) >= Math.abs(dx)) {
            active = false;
            return;
          }
          drag = true;
          try {
            stage.setPointerCapture(e.pointerId);
          } catch {
            /* drags still work without capture */
          }
        }
        if (drag) apply(base - dx / step);
      },
      { passive: true },
    );

    addEventListener('pointerup', (e) => {
      if (!active) return;
      active = false;
      if (!drag) return;
      const dx = e.clientX - x0;
      const startIdx = Math.round(base * last);
      let idx = Math.round(progress * last);
      if (Math.abs(dx) > 24 && idx === startIdx) idx = startIdx - Math.sign(dx);
      glideTo(Math.min(last, Math.max(0, idx)) / last, true);
      ended = performance.now();
      drag = false;
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch {
        /* pointer already released */
      }
    });

    addEventListener('pointercancel', () => {
      if (drag) glideTo(Math.round(progress * last) / last);
      active = false;
      drag = false;
    });

    stage.addEventListener('dragstart', (e) => e.preventDefault());
    stage.addEventListener(
      'click',
      (e) => {
        if (performance.now() - ended < 350) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
  }

  if (!reducedMotion) {
    if (mobile) {
      apply(0);
      setupSwipe();
    } else {
      const st = ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => apply(self.progress),
      });
      apply(st.progress, true);
    }

    // Jump buttons + keyboard arrow navigation on the station rail
    stops.forEach((el, i) => {
      el.addEventListener('click', () => jumpToStop(i));
      el.addEventListener('keydown', (e) => {
        let targetIdx = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') targetIdx = Math.min(last, i + 1);
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') targetIdx = Math.max(0, i - 1);
        else if (e.key === 'Home') targetIdx = 0;
        else if (e.key === 'End') targetIdx = last;
        if (targetIdx < 0) return;
        e.preventDefault();
        stops[targetIdx]?.focus();
        jumpToStop(targetIdx);
      });
    });

    // Subtle pointer parallax on fine-pointer desktop screens
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      stage.addEventListener(
        'pointermove',
        (e) => {
          if (!scene) return;
          const r = stage.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
          const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
          scene.setPointer(nx, ny);
        },
        { passive: true },
      );
      stage.addEventListener('pointerleave', () => scene?.setPointer(0, 0), { passive: true });
    }
  }

  // Graceful fallback if the GPU context is lost at runtime
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    scene?.stop();
    hero.classList.remove('is-ready');
    hero.dataset.mode = 'fallback';
    releaseAllStations();
  });

  whenIdle().then(async () => {
    const { PortScene } = await import('./port-scene');
    const lite = window.innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator as { deviceMemory?: number }).deviceMemory! <= 4;
    const labels = JSON.parse(hero.dataset.labels || '{}');
    try {
      scene = new PortScene(stage, canvas, labels, { lite, still: reducedMotion });
      await scene.init();
    } catch (e) {
      console.warn('3D scene unavailable', e);
      hero.dataset.mode = 'fallback';
      releaseAllStations();
      notifyReady();
      return;
    }
    const s = scene;
    s.setShift(shiftMode, true);
    s.setProgress(progress, true);
    hero.classList.add('is-ready');
    notifyReady();
    if (location.search.includes('perf')) {
      const info = s.renderer.info;
      (window as unknown as { __sceneInfo: () => unknown }).__sceneInfo = () => ({
        calls: info.render.calls,
        triangles: info.render.triangles,
        programs: info.programs?.length,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        pixelRatio: s.renderer.getPixelRatio(),
        shift: shiftMode,
      });
    }
    const ro = new ResizeObserver(() => s.resize());
    ro.observe(stage);
    if (reducedMotion) return;

    // one loop for everything: Lenis → ScrollTrigger → camera → render, in that order each frame
    gsap.ticker.add(s.frame);
    let inView = true;
    const syncRunning = () => (!document.hidden && inView ? s.start() : s.stop());
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncRunning();
      },
      { rootMargin: '100px' },
    ).observe(hero);
    document.addEventListener('visibilitychange', syncRunning);

    if (window.scrollY < 40) {
      const end = (window as unknown as { __htitPreloaderEnd?: number }).__htitPreloaderEnd ?? 0;
      s.intro = 0;
      gsap.to(s, { intro: 1, duration: 3.1, ease: 'power2.inOut', delay: Math.max(0, (end - performance.now()) / 1000 - 0.15) });
    }
    syncRunning();
  });
}

setup();
