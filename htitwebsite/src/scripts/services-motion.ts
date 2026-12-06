/**
 * Shared motion for the services pages ("the journey"): presses, word and line splits, smooth
 * in-page glides and number count-ups. Each page builds its own timelines on top of these.
 * Everything here is a no-op under reduced motion.
 */
import { gsap, reducedMotion, getLenis } from './smooth';

/** everything clickable sinks a little under the pointer and springs back on release */
export function pressable(root: ParentNode, selector: string) {
  if (reducedMotion) return;
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    const down = () => gsap.to(el, { scale: 0.965, duration: 0.14, ease: 'power2.out', overwrite: 'auto' });
    const up = () => gsap.to(el, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  });
}

/** split text into word spans (kept on their lines); returns the inner spans */
export function splitWords(el: HTMLElement, cls = 'sw') {
  const words = (el.textContent ?? '').trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent?.trim() ?? '');
  el.innerHTML = words.map((w) => `<span class="${cls}" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return [...el.querySelectorAll<HTMLElement>(`.${cls} > span`)];
}

/** glide the page to a target (an element or a scroll position) */
export function glide(target: HTMLElement | number, offset = 0) {
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY + offset;
  scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
}

/** numbers count up from zero, keeping their leading zeros */
export function countUp(els: HTMLElement[], delay = 0) {
  if (reducedMotion) return;
  els.forEach((el, i) => {
    const raw = el.textContent?.trim() ?? '';
    const to = Number(raw);
    if (!Number.isFinite(to) || to === 0) return;
    const state = { n: 0 };
    el.textContent = raw.replace(/\d/g, '0');
    gsap.to(state, {
      n: to,
      duration: 1.3,
      delay: delay + i * 0.12,
      ease: 'expo.out',
      onUpdate: () => (el.textContent = String(Math.round(state.n)).padStart(raw.length, '0')),
      onComplete: () => (el.textContent = raw),
    });
  });
}
