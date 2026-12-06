/**
 * Motion for the newsroom pages (news index, single story, contact).
 * Every effect is opt-in by attribute, so each page only gets what it marks up:
 *   [data-nr-parallax]  photo drifts slower than the page while its section scrolls by
 *   [data-nr-reveal]    children marked [data-nr-item] rise in, in a short cascade, once
 *   [data-nr-unveil]    a photo frame opens from a clipped band as it enters
 *   [data-nr-hover]     rows marked [data-nr-row][data-img] show their photo following the cursor
 *   [data-nr-draw]      a section head's rule: a sand trolley runs the full width, then parks short
 */
import { gsap, reducedMotion, ScrollTrigger } from './smooth';

const CURSOR_GAP = 36;
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function initParallax() {
  document.querySelectorAll<HTMLElement>('[data-nr-parallax]').forEach((img) => {
    const host = img.closest<HTMLElement>('section, header') ?? img;
    gsap.fromTo(
      img,
      { yPercent: 0 },
      { yPercent: 14, ease: 'none', scrollTrigger: { trigger: host, start: 'top top', end: 'bottom top', scrub: true } },
    );
  });
}

function initReveal() {
  document.querySelectorAll<HTMLElement>('[data-nr-reveal]').forEach((host) => {
    const items = host.querySelectorAll<HTMLElement>('[data-nr-item]');
    if (!items.length) return;
    gsap.fromTo(
      items,
      { y: 40, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1,
        stagger: 0.08,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: host, start: 'top 82%', once: true },
      },
    );
  });
}

function initUnveil() {
  document.querySelectorAll<HTMLElement>('[data-nr-unveil]').forEach((frame) => {
    gsap.fromTo(
      frame,
      { clipPath: 'inset(18% 0% 18% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.4,
        ease: 'expo.out',
        clearProps: 'clipPath',
        scrollTrigger: { trigger: frame, start: 'top 88%', once: true },
      },
    );
  });
}

/* a photo that trails the cursor over a list of rows, swapping to each row's picture */
function initHoverPhoto() {
  document.querySelectorAll<HTMLElement>('[data-nr-hover]').forEach((list) => {
    const float = document.createElement('div');
    float.className = 'nr-float';
    float.setAttribute('aria-hidden', 'true');
    const pic = document.createElement('img');
    pic.alt = '';
    float.append(pic);
    document.body.append(float);
    // sits just right of the cursor so the headline under it stays readable
    gsap.set(float, { xPercent: 0, yPercent: -50, scale: 0.7, autoAlpha: 0, transformOrigin: '0% 50%' });
    const x = gsap.quickTo(float, 'x', { duration: 0.55, ease: 'power3.out' });
    const y = gsap.quickTo(float, 'y', { duration: 0.55, ease: 'power3.out' });

    list.addEventListener('pointermove', (e) => {
      x(e.clientX + CURSOR_GAP);
      y(e.clientY);
    });
    list.addEventListener('pointerover', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-nr-row]');
      const src = row?.dataset.img;
      if (!row || !src) return;
      if (!pic.src.endsWith(src)) pic.src = src;
      gsap.to(float, { scale: 1, autoAlpha: 1, duration: 0.4, ease: 'expo.out', overwrite: 'auto' });
    });
    list.addEventListener('pointerleave', () => {
      gsap.to(float, { scale: 0.7, autoAlpha: 0, duration: 0.3, ease: 'power2.in', overwrite: 'auto' });
    });
  });
}

/* the trolley rule: CSS draws it once the head is marked [data-drawn]; without this script (or with
   reduced motion) the short parked segment simply shows */
function initDraw() {
  document.querySelectorAll<HTMLElement>('[data-nr-draw]').forEach((head) => {
    ScrollTrigger.create({
      trigger: head,
      start: 'top 85%',
      once: true,
      onEnter: () => head.setAttribute('data-drawn', ''),
    });
  });
}

export function initNewsroomMotion() {
  if (reducedMotion) return;
  document.documentElement.classList.add('nr-motion');
  initDraw();
  initParallax();
  initReveal();
  initUnveil();
  if (FINE_POINTER) initHoverPhoto();
}
