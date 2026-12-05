import { gsap, ScrollTrigger, reducedMotion } from './smooth';

const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ------------------------------------------------------------------ viewer
   The framed photo follows the row under the pointer; with no pointer on the list it follows
   the row crossing the middle of the screen. Works with reduced motion too (CSS drops the wipe). */
function initViewer(root: HTMLElement) {
  const viewer = root.querySelector<HTMLElement>('[data-viewer]');
  const index = root.querySelector<HTMLElement>('[data-index]');
  if (!viewer || !index) return;
  const rows = [...index.querySelectorAll<HTMLAnchorElement>('[data-row]')];
  const shots = [...viewer.querySelectorAll<HTMLElement>('[data-shot]')];
  const caption = viewer.querySelector<HTMLElement>('.svx-viewer__caption');
  const code = viewer.querySelector<HTMLElement>('[data-viewer-code]');
  const title = viewer.querySelector<HTMLElement>('[data-viewer-title]');
  const stage = viewer.querySelector<HTMLElement>('[data-viewer-stage]');
  const n = viewer.querySelector<HTMLElement>('[data-viewer-n]');
  const bar = viewer.querySelector<HTMLElement>('[data-viewer-bar]');
  if (!rows.length || !shots.length) return;

  let active = 0;
  let pointerInside = false;

  const activate = (i: number) => {
    if (i === active || !shots[i]) return;
    /* the outgoing shot stays open underneath while the new one wipes in on top */
    shots.forEach((shot, k) => {
      shot.classList.toggle('is-active', k === i);
      shot.classList.toggle('is-prev', k === active);
    });
    active = i;
    rows.forEach((row, k) => row.classList.toggle('is-active', k === i));

    const row = rows[i];
    if (code) code.textContent = row.dataset.code ?? '';
    if (title) title.textContent = row.querySelector('.svx-row__name')?.textContent ?? '';
    if (stage) stage.textContent = row.dataset.stage ?? '';
    if (n) n.textContent = String(i + 1).padStart(2, '0');
    bar?.style.setProperty('--p', String((i + 1) / rows.length));
    if (caption) {
      caption.classList.remove('is-swapping');
      void caption.offsetWidth; // restart the lift animation
      caption.classList.add('is-swapping');
    }
  };

  rows[0].classList.add('is-active');
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => activate(i));
    row.addEventListener('focus', () => activate(i));
    /* scroll spy: the row crossing the middle band wins while the pointer is off the list */
    ScrollTrigger.create({
      trigger: row,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        if (self.isActive && !pointerInside) activate(i);
      },
    });
  });
  index.addEventListener('pointerenter', () => (pointerInside = finePointer()));
  index.addEventListener('pointerleave', () => (pointerInside = false));
}

/* ------------------------------------------------------------------ arrivals */
function initHero(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>('.svx-hero');
  const media = hero?.querySelector<HTMLElement>('.svx-hero__media');
  const inner = hero?.querySelector<HTMLElement>('.svx-hero__inner');
  if (!hero) return;
  const scroll = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  if (media) gsap.to(media, { yPercent: 10, ease: 'none', scrollTrigger: scroll });
  if (inner) gsap.to(inner, { yPercent: -10, opacity: 0.2, ease: 'none', scrollTrigger: scroll });
}

function initStages(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('.svx-stage').forEach((stage) => {
    const rows = stage.querySelectorAll<HTMLElement>('.svx-rows > li');
    const head = stage.querySelectorAll<HTMLElement>('.svx-stage__zone, .svx-stage h2, .svx-stage__lead');
    const num = stage.querySelector<HTMLElement>('[data-stage-num]');
    const tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top 80%', once: true } });
    if (num) tl.fromTo(num, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity' }, 0);
    if (head.length) tl.fromTo(head, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.07, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.08);
    if (rows.length) tl.fromTo(rows, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.2);
  });
}

function initViewerArrival(root: HTMLElement) {
  const frame = root.querySelector<HTMLElement>('.svx-viewer__frame');
  if (!frame) return;
  gsap.fromTo(
    frame,
    { clipPath: 'inset(12% 12% 12% 12% round 6px)', opacity: 0.4 },
    {
      clipPath: 'inset(0% 0% 0% 0% round 6px)',
      opacity: 1,
      duration: 1.3,
      ease: 'expo.out',
      clearProps: 'clipPath,opacity',
      scrollTrigger: { trigger: frame, start: 'top 85%', once: true },
    },
  );
}

/* call-to-action pieces lean toward the cursor */
export function initMagnets(root: ParentNode) {
  if (!finePointer()) return;
  const PULL = 0.3;
  root.querySelectorAll<HTMLElement>('[data-magnet]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, {
        x: (e.clientX - (r.left + r.width / 2)) * PULL,
        y: (e.clientY - (r.top + r.height / 2)) * PULL,
        duration: 0.4,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
    });
  });
}

export function initServicesMotion() {
  const root = document.querySelector<HTMLElement>('[data-services]');
  if (!root) return;
  initViewer(root);
  if (reducedMotion) return;
  initHero(root);
  initStages(root);
  initViewerArrival(root);
  initMagnets(root);
}
