/**
 * Motion layer for the Contact dispatch docket (/lien-he/ & /en/contact/):
 * staged desk arrival, stamped section numbers, tear-off stubs, the slip landing
 * on the desk and the chart unrolling under one survey scan. Transform, opacity
 * and clip-path only; every scroll reveal fires once. Static under reduced motion.
 */
import { gsap, ScrollTrigger, reducedMotion } from './smooth';

export function initContactMotion() {
  const page = document.querySelector<HTMLElement>('[data-contact]');
  if (!page || reducedMotion) return;

  /* ------------------------------------------------------------------ masthead */
  const hero = page.querySelector<HTMLElement>('.lx-hero');
  if (hero) {
    // Every block arrives from its own edge and gathers on the sheet.
    const lines = hero.querySelectorAll<HTMLElement>('.lx-title__line');
    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onStart: () => document.documentElement.classList.remove('motion-primed'),
    });
    tl.fromTo('.lx-crumbs', { x: -22, y: -14, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.7 }, 0)
      .fromTo('.lx-kicker', { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 }, 0.06)
      .fromTo(lines[0], { xPercent: -38, yPercent: 16, opacity: 0 }, { xPercent: 0, yPercent: 0, opacity: 1, duration: 1.1 }, 0.1)
      .fromTo(lines[1], { xPercent: 38, yPercent: 16, opacity: 0 }, { xPercent: 0, yPercent: 0, opacity: 1, duration: 1.1 }, 0.18)
      .fromTo('.lx-clock', { x: 72, y: 18, rotate: 2.4, opacity: 0 }, { x: 0, y: 0, rotate: 0, opacity: 1, duration: 1 }, 0.34)
      .fromTo('.lx-hero__lead', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.5)
      .fromTo('.lx-ticker', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7 }, 0.6);

    // the clock sits a little deeper than the sheet as you leave
    gsap.to('.lx-clock', {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  /* ------------------------------------------------------------------ stamped section marks */
  page.querySelectorAll<HTMLElement>('.lx-head').forEach((head) => {
    if (head.getBoundingClientRect().top < innerHeight * 0.92) return;
    const no = head.querySelector('.lx-head__no');
    const title = head.querySelector('h2');
    const note = head.querySelector('p');
    const tl = gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 86%', once: true } });
    if (no) tl.from(no, { scale: 1.9, rotate: -10, opacity: 0, duration: 0.55, ease: 'back.out(2.2)' });
    if (title) tl.from(title, { yPercent: 30, clipPath: 'inset(0 0 110% 0)', duration: 0.9 }, 0.08);
    if (note) tl.from(note, { y: 12, opacity: 0, duration: 0.6 }, 0.28);
  });

  /* ------------------------------------------------------------------ stubs tear off the sheet */
  const stubs = page.querySelectorAll<HTMLElement>('.lx-stub');
  if (stubs.length) {
    ScrollTrigger.batch(stubs, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) =>
        gsap.from(batch, {
          y: 48,
          rotate: -1.4,
          opacity: 0,
          duration: 0.85,
          stagger: 0.12,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }),
    });
  }

  // choosing a desk presses that stub into the sheet
  page.querySelectorAll<HTMLButtonElement>('[data-team]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = page.querySelector<HTMLElement>(`[data-team-row="${btn.dataset.team}"]`);
      if (!row) return;
      gsap.fromTo(row, { scale: 0.985 }, { scale: 1, duration: 0.45, ease: 'back.out(2)', clearProps: 'transform' });
    });
  });

  /* ------------------------------------------------------------------ the slip */
  const steps = page.querySelector<HTMLElement>('.lx-steps');
  if (steps) {
    gsap.from(steps.querySelectorAll('li'), {
      x: -18,
      opacity: 0,
      duration: 0.55,
      stagger: 0.07,
      ease: 'power2.out',
      scrollTrigger: { trigger: steps, start: 'top 88%', once: true },
    });
  }
  const facts = page.querySelector<HTMLElement>('.lx-facts');
  if (facts) {
    gsap.from(facts.children, {
      y: 12,
      opacity: 0,
      duration: 0.5,
      stagger: 0.1,
      ease: 'power2.out',
      scrollTrigger: { trigger: facts, start: 'top 92%', once: true },
    });
  }

  const docket = page.querySelector<HTMLFormElement>('.lx-docket');
  if (docket) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: docket, start: 'top 88%', once: true } });
    tl.from(docket, { y: 60, rotate: -1.6, opacity: 0, duration: 1, ease: 'expo.out' }).from(
      docket.querySelectorAll('.lx-docket__head, .lx-to, .lx-field, .lx-docket__foot'),
      { y: 16, opacity: 0, duration: 0.55, stagger: 0.08, ease: 'power2.out' },
      0.25,
    );
  }

  /* ------------------------------------------------------------------ the chart unrolls */
  const chart = page.querySelector<HTMLElement>('.lx-chart');
  if (chart) {
    gsap.from(chart, {
      clipPath: 'inset(0 0 100% 0)',
      y: 30,
      duration: 1.1,
      ease: 'expo.out',
      clearProps: 'clipPath,transform',
      scrollTrigger: {
        trigger: chart,
        start: 'top 86%',
        once: true,
        onEnter: () => chart.classList.add('is-charted'),
      },
    });
    gsap.from(chart.querySelectorAll('.lx-chart__tick'), {
      y: 10,
      opacity: 0,
      duration: 0.5,
      stagger: 0.12,
      ease: 'power2.out',
      scrollTrigger: { trigger: chart, start: 'top 86%', once: true },
    });
  }
}
