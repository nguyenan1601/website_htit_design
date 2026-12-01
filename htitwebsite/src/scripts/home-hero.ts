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
    const go = () => ('requestIdleCallback' in window ? requestIdleCallback(() => resolve(), { timeout: 1200 }) : setTimeout(resolve, 200));
    if (document.readyState === 'complete') go();
    else addEventListener('load', go, { once: true });
  });
}

function setup() {
  if (!hero) return;
  const stage = hero.querySelector<HTMLElement>('.hero__stage')!;
  const canvas = hero.querySelector<HTMLCanvasElement>('canvas')!;
  const hint = hero.querySelector<HTMLElement>('.hero__hint');
  const stations = [...hero.querySelectorAll<HTMLElement>('[data-station]')];
  const stops = [...hero.querySelectorAll<HTMLElement>('[data-stop]')];

  const notifyReady = () => {
    (window as unknown as { __htitReady?: boolean }).__htitReady = true;
    window.dispatchEvent(new Event('htit:ready'));
  };

  // Decide the layout immediately (cheap), so the title reveal and scroll length never jump later.
  if (!supportsWebGL()) {
    hero.dataset.mode = 'fallback';
    notifyReady();
    return;
  }
  hero.dataset.mode = reducedMotion ? 'still' : 'journey';

  let current = -1;
  const setActive = (p: number) => {
    const x = p * (stations.length - 1);
    const idx = Math.round(x);
    stations.forEach((el, i) => el.toggleAttribute('data-active', Math.abs(x - i) < 0.34));
    if (idx !== current) {
      current = idx;
      stops.forEach((el, i) => {
        el.toggleAttribute('data-active', i === idx);
        el.toggleAttribute('data-passed', i < idx);
        if (i === idx) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
    }
    if (hint) hint.style.opacity = String(Math.max(0, 1 - p * 30));
  };

  let scene: import('./port-scene').PortScene | null = null;
  // Phones drive the walk with a horizontal swipe; the page itself keeps native vertical scrolling.
  const mobile = matchMedia('(max-width: 760px)').matches;
  const last = stops.length - 1;
  let progress = 0;
  const glide = { p: 0 };

  const apply = (p: number, immediate = false) => {
    progress = Math.min(1, Math.max(0, p));
    setActive(progress);
    scene?.setProgress(progress, immediate);
  };

  const glideTo = (p: number) => {
    gsap.killTweensOf(glide);
    glide.p = progress;
    gsap.to(glide, { p, duration: 0.55, ease: 'power3.out', onUpdate: () => apply(glide.p) });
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
          // a vertical gesture belongs to the page: let native scrolling take it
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
      // a short flick still advances one station instead of snapping back
      if (Math.abs(dx) > 24 && idx === startIdx) idx = startIdx - Math.sign(dx);
      glideTo(Math.min(last, Math.max(0, idx)) / last);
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

    // the drag must not activate a link or button it started on, or start a native link drag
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

    // jump links on the progress rail (through Lenis when it is driving the scroll)
    stops.forEach((el, i) =>
      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (mobile) {
          glideTo(i / last);
          return;
        }
        const top = hero.offsetTop + (hero.offsetHeight - window.innerHeight) * (i / last);
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(top, { duration: 1.6 });
        else window.scrollTo({ top, behavior: 'smooth' });
      }),
    );
  }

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
      notifyReady();
      return;
    }
    const s = scene;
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
      });
    }
    new ResizeObserver(() => s.resize()).observe(stage);
    if (reducedMotion) return;

    // one loop for everything: Lenis → ScrollTrigger → camera → render, in that order each frame
    gsap.ticker.add(s.frame);
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? s.start() : s.stop()), { rootMargin: '100px' }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? s.stop() : s.start()));

    // the one orchestrated moment: approach from open sea while the canvas fades in
    // On the home page the approach waits for the preloader to lift, so it is seen, not spent behind it.
    if (window.scrollY < 40) {
      const end = (window as unknown as { __htitPreloaderEnd?: number }).__htitPreloaderEnd ?? 0;
      s.intro = 0;
      gsap.to(s, { intro: 1, duration: 3.2, ease: 'power2.inOut', delay: Math.max(0, (end - performance.now()) / 1000 - 0.15) });
    }
    s.start();
  });
}

setup();
