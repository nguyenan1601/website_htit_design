import { gsap, reducedMotion, getLenis } from './smooth';

const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

/* ------------------------------------------------------------------ opening */
function initOpening(archive: HTMLElement) {
  const opening = archive.querySelector<HTMLElement>('[data-about-opening]');
  if (!opening) return;
  const media = opening.querySelector<HTMLElement>('.archive-opening__image');
  const copy = opening.querySelectorAll<HTMLElement>('.archive-kicker, #about-opening-title, .archive-opening__lead, .archive-opening__stamp');

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (media) tl.fromTo(media, { scale: 1.08 }, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0);
  if (copy.length) tl.fromTo(copy, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.15);

  if (media) {
    gsap.fromTo(
      media,
      { yPercent: 0 },
      {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: { trigger: opening, start: 'top top', end: 'bottom top', scrub: true },
      },
    );
  }
}

/* ------------------------------------------------------------------ archive index */
function initArchiveIndex(archive: HTMLElement) {
  const index = archive.querySelector<HTMLElement>('[data-archive-index]');
  if (!index) return;
  const links = [...index.querySelectorAll<HTMLAnchorElement>('[data-subnav]')];
  const sections = links
    .map((l) => document.getElementById(l.dataset.subnav ?? ''))
    .filter((el): el is HTMLElement => !!el);
  if (!links.length || !sections.length) return;

  const setActive = () => {
    const line = innerHeight * 0.3;
    let active = sections[0]?.id ?? '';
    for (const s of sections) if (s.getBoundingClientRect().top <= line) active = s.id;
    links.forEach((l) => {
      if (l.dataset.subnav === active) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });
  };

  let frame = 0;
  addEventListener('scroll', () => (frame ||= requestAnimationFrame(() => ((frame = 0), setActive()))), { passive: true });
  setActive();

  index.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-subnav]');
    if (!link) return;
    const target = document.getElementById(link.dataset.subnav ?? '');
    if (!target) return;
    e.preventDefault();
    const lenis = getLenis();
    const offset = headerH() + index.offsetHeight + 12;
    const top = target.getBoundingClientRect().top + scrollY - offset;
    if (lenis) lenis.scrollTo(top);
    else scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', link.hash);
  });
}

/* ------------------------------------------------------------------ editorial reveal */
function revealBlock(el: HTMLElement, start = 'top 82%') {
  gsap.fromTo(
    el,
    { y: 28, opacity: 0, clipPath: 'inset(0 0 12% 0)' },
    {
      y: 0,
      opacity: 1,
      clipPath: 'inset(0 0 0% 0)',
      duration: 0.85,
      ease: 'expo.out',
      clearProps: 'transform,opacity,clipPath',
      scrollTrigger: { trigger: el, start, once: true },
    },
  );
}

function initVision(archive: HTMLElement) {
  const targets = archive.querySelectorAll<HTMLElement>('[data-reveal-copy], .section-head h2, .section-head p, .values li, .fig');
  targets.forEach((el) => {
    // content already on screen at boot keeps its natural paint; only animate it from below
    if (el.getBoundingClientRect().top < innerHeight * 0.96) return;
    revealBlock(el);
  });

  archive.querySelectorAll<HTMLElement>('[data-image-drift] img').forEach((img) => {
    gsap.fromTo(
      img,
      { yPercent: -4, scale: 1.06 },
      {
        yPercent: 4,
        scale: 1.06,
        ease: 'none',
        scrollTrigger: { trigger: img.closest('[data-image-drift]') ?? img, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  });
}

/* ------------------------------------------------------------------ boot */
export function initAboutMotion() {
  const archive = document.querySelector<HTMLElement>('[data-about-archive]');
  if (!archive) return;
  if (reducedMotion) {
    archive.classList.add('motion-reduced');
    return;
  }
  initOpening(archive);
  initArchiveIndex(archive);
  initVision(archive);
}
