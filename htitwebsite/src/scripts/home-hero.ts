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

  if (!reducedMotion) {
    ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        scene?.setProgress(self.progress);
        setActive(self.progress);
      },
    });
    setActive(0);

    // jump links on the progress rail (through Lenis when it is driving the scroll)
    stops.forEach((el, i) =>
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const top = hero.offsetTop + (hero.offsetHeight - window.innerHeight) * (i / (stops.length - 1));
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
    const st = ScrollTrigger.getAll().find((t) => t.trigger === hero);
    s.setProgress(st ? st.progress : 0, true);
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
    if (window.scrollY < 40) {
      s.intro = 0;
      gsap.to(s, { intro: 1, duration: 3.2, ease: 'power2.inOut' });
    }
    s.start();
  });
}

setup();
