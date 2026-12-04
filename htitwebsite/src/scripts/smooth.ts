import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis: Lenis | null = null;

export const getLenis = () => lenis;

/** Smooth scrolling (Lenis) driven by GSAP's ticker so ScrollTrigger stays in sync. */
export function initSmooth() {
  if (reducedMotion || lenis) return lenis;
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // no wheel scrolling under the preloader curtain; it lifts at __htitPreloaderEnd
  if (document.documentElement.classList.contains('is-preloading')) {
    lenis.stop();
    const end = (window as unknown as { __htitPreloaderEnd?: number }).__htitPreloaderEnd ?? 0;
    setTimeout(() => lenis?.start(), Math.max(0, end - performance.now()));
  }
  return lenis;
}

/** Parallax: inner-page hero drifts slower; [data-parallax='media'] glides inside framed figures. */
export function initHeroParallax() {
  if (reducedMotion) return;
  document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
    if (el.dataset.parallax === 'media') {
      gsap.fromTo(
        el,
        { yPercent: -5, scale: 1.12 },
        {
          yPercent: 5,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
      return;
    }
    gsap.to(el, {
      yPercent: 12,
      ease: 'none',
      scrollTrigger: { trigger: el.parentElement, start: 'top top', end: 'bottom top', scrub: true },
    });
  });
}

/** Scroll-reveal for content blocks below the hero. */
export function initReveals() {
  if (reducedMotion) return;
  const isGroup = (el: Element) => el.matches('ul, ol, dl, .news__list, .news-grid, .ops__specs, .news__layout');
  const targets: HTMLElement[] = [];
  const collect = (parent: Element) => {
    for (const child of parent.children) {
      if (child.matches('script, style')) continue;
      if (isGroup(child)) collect(child);
      else targets.push(child as HTMLElement);
    }
  };

  // [data-motion] sections run their own GSAP timelines; a CSS reveal here would fight them
  // (GSAP records the 0 baseline and animates the aside back to 0).
  document.querySelectorAll('main section:not([data-hero]):not([data-motion]):not(.page-hero):not([data-milestones])').forEach((sec) => {
    // the About archive runs its own reveal module; two owners double-animate the same nodes
    if (sec.closest('[data-about-archive]')) return;
    collect(sec.querySelector(':scope > .wrap') ?? sec);
  });
  document.querySelectorAll<HTMLElement>('.site-footer .footer-top > *').forEach((el) => targets.push(el));
  if (!targets.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      let batch = 0;
      for (const e of entries) {
        const { top, height } = e.boundingClientRect;
        if (!e.isIntersecting && !(height > 0 && top < 0)) continue;
        const el = e.target as HTMLElement;
        if (e.isIntersecting) el.style.setProperty('--reveal-delay', `${Math.min(batch++, 6) * 55}ms`);
        el.dataset.reveal = 'in';
        const done = (ev: TransitionEvent) => {
          if (ev.target !== el) return;
          delete el.dataset.reveal;
          el.style.removeProperty('--reveal-delay');
          el.removeEventListener('transitionend', done);
        };
        el.addEventListener('transitionend', done);
        io.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -32px 0px' },
  );
  // Only elements below the first view are held back; content already on screen at boot
  // must never blink out while the module initialises.
  targets.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.96) return;
    el.dataset.reveal = '';
    io.observe(el);
  });
}

export { gsap, ScrollTrigger };
