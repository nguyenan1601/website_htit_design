import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';

const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

const shiftVariants = ['rise', 'iris', 'slide', 'diagonal', 'stamp'] as const;
type ShiftVariant = (typeof shiftVariants)[number];

/* ------------------------------------------------------------------ opening */
function initOpening(archive: HTMLElement) {
  const opening = archive.querySelector<HTMLElement>('[data-about-opening]');
  if (!opening) return;
  const media = opening.querySelector<HTMLElement>('.archive-opening__image');
  const copy = opening.querySelectorAll<HTMLElement>('.archive-kicker, .archive-opening__stamp');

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

  const panel = archive.querySelector<HTMLElement>('.archive-shift');
  const panelNum = panel?.querySelector<HTMLElement>('.archive-shift__num');
  const panelLabel = panel?.querySelector<HTMLElement>('.archive-shift__label');
  let shift: gsap.core.Timeline | null = null;
  let recent: ShiftVariant[] = [];

  const commit = (top: number, hash: string) => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
    else scrollTo({ top });
    history.replaceState(null, '', hash);
    setActive();
  };

  const setActive = () => {
    const line = innerHeight * 0.3;
    let active = sections[0]?.id ?? '';
    for (const s of sections) if (s.getBoundingClientRect().top <= line) active = s.id;
    links.forEach((l) => {
      if (l.dataset.subnav === active) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });
    // reading progress runs along the lines between the numbered tabs: each fills as its section gives way to the next
    for (let i = 0; i < links.length - 1; i++) {
      const from = sections[i]?.getBoundingClientRect().top;
      const to = sections[i + 1]?.getBoundingClientRect().top;
      if (from === undefined || to === undefined || to === from) continue;
      const f = Math.min(1, Math.max(0, (line - from) / (to - from)));
      (links[i].nextElementSibling as HTMLElement | null)?.style.setProperty('--fill', f.toFixed(3));
    }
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
    // Lenis installs its own window click handler for hash links; without this it
    // re-scrolls to the bare anchor and overrides our header + subnav offset.
    e.stopPropagation();
    const lenis = getLenis();
    const offset = headerH() + index.offsetHeight + 12;
    const top = target.getBoundingClientRect().top + scrollY - offset;

    if (!panel || !panelNum || !panelLabel) {
      if (lenis) lenis.scrollTo(top);
      else scrollTo({ top, behavior: 'smooth' });
      history.replaceState(null, '', link.hash);
      return;
    }

    panelNum.textContent = link.querySelector('.subnav__num')?.textContent?.trim() ?? '';
    panelLabel.textContent = link.querySelector('.subnav__full')?.textContent?.trim() ?? '';

    const down = top > scrollY;
    const pool = shiftVariants.filter((v) => !recent.includes(v));
    const variant = pool[Math.floor(Math.random() * pool.length)];
    recent = [...recent, variant].slice(-2);
    panel.classList.remove(...shiftVariants.map((v) => `archive-shift--${v}`));
    panel.classList.add(`archive-shift--${variant}`);

    shift?.kill();
    const scrollCommit = () => commit(top, link.hash);
    const content = [panelNum, panelLabel];
    gsap.set(content, { clearProps: 'transform,opacity' });
    shift = gsap.timeline();

    if (variant === 'iris') {
      gsap.set(panel, { autoAlpha: 1, yPercent: 0, clipPath: 'circle(0% at 50% 50%)' });
      gsap.set(content, { y: 18, autoAlpha: 0 });
      shift
        .to(panel, { clipPath: 'circle(75% at 50% 50%)', duration: 0.55, ease: 'expo.inOut' })
        .to(content, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0.08)
        .add(scrollCommit)
        .to(panel, { clipPath: 'circle(0% at 50% 50%)', duration: 0.55, ease: 'expo.inOut' }, '+=0.14');
    } else if (variant === 'slide') {
      gsap.set(panel, { autoAlpha: 1, clipPath: 'inset(0% 0 0% 0)', yPercent: down ? 100 : -100 });
      gsap.set(content, { y: 22, autoAlpha: 0 });
      shift
        .to(panel, { yPercent: 0, duration: 0.55, ease: 'expo.out' })
        .to(content, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out' }, 0.1)
        .add(scrollCommit)
        .to(panel, { yPercent: down ? -100 : 100, duration: 0.55, ease: 'expo.in' }, '+=0.14');
    } else if (variant === 'diagonal') {
      const from = down ? 'polygon(100% 100%, 100% 100%, 100% 100%, 100% 100%)' : 'polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)';
      const to = down ? 'polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)' : 'polygon(100% 100%, 100% 100%, 100% 100%, 100% 100%)';
      gsap.set(panel, { autoAlpha: 1, yPercent: 0, clipPath: from });
      gsap.set(content, { y: 18, autoAlpha: 0 });
      shift
        .to(panel, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.55, ease: 'expo.inOut' })
        .to(content, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0.1)
        .add(scrollCommit)
        .to(panel, { clipPath: to, duration: 0.55, ease: 'expo.inOut' }, '+=0.14');
    } else if (variant === 'stamp') {
      gsap.set(panel, { autoAlpha: 0, yPercent: 0, clipPath: 'inset(0% 0 0% 0)' });
      gsap.set([panelNum, panelLabel], { scale: 1.22, autoAlpha: 0 });
      shift
        .to(panel, { autoAlpha: 1, duration: 0.24, ease: 'power2.out' })
        .to([panelNum, panelLabel], { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0.06)
        .add(scrollCommit)
        .to([panelNum, panelLabel], { scale: 0.94, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, '+=0.32')
        .to(panel, { autoAlpha: 0, duration: 0.32, ease: 'power2.in' }, '<');
    } else {
      const enterClip = down ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)';
      const exitClip = down ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
      gsap.set(panel, { autoAlpha: 1, yPercent: 0, clipPath: enterClip });
      gsap.set(content, { y: 18, autoAlpha: 0 });
      shift
        .to(panel, { clipPath: 'inset(0% 0 0 0)', duration: 0.55, ease: 'expo.inOut' })
        .to(content, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'expo.out' }, 0.1)
        .add(scrollCommit)
        .to(panel, { clipPath: exitClip, duration: 0.55, ease: 'expo.inOut' }, '+=0.14');
    }
    shift.set(panel, { autoAlpha: 0 });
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

/* ------------------------------------------------------------------ S-wave text */
const waveTargets = [
  '.archive-opening h2',
  '.archive-opening__lead',
  '.profile h2',
  '.profile__body p',
  '.section-head > h2',
  '.section-head > p',
  '.journey',
  '.milestones__head h2',
  '.vm__text h2',
  '.vm__text p',
  '.values h3',
  '.values p',
  '.gw h2',
  '.gw p',
  '.logi__text h2',
  '.logi__text h3',
  '.logi__text p',
  '.commit__lead h2',
].join(',');

function splitWords(el: HTMLElement) {
  if (el.dataset.wave) return [];
  el.dataset.wave = 'on';
  const words: HTMLElement[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    if (!node.textContent?.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (!part.trim()) {
        frag.append(part);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'wave-word';
      word.textContent = part;
      frag.append(word);
      words.push(word);
    }
    node.replaceWith(frag);
  }
  return words;
}

/** Reveal words left-to-right on every line, cascading down the block. */
function waveReveal(el: HTMLElement, immediate = false, baseDelay = 0) {
  const words = splitWords(el);
  if (!words.length) return;

  const rects = words.map((w) => w.getBoundingClientRect());
  const left = Math.min(...rects.map((r) => r.left));
  const width = Math.max(1, Math.max(...rects.map((r) => r.right)) - left);
  const tops: number[] = [];
  gsap.set(words, { y: 24, opacity: 0 });

  const tl = gsap.timeline({ paused: !immediate });
  words.forEach((word, i) => {
    const rect = rects[i];
    let row = tops.findIndex((top) => Math.abs(top - rect.top) < 8);
    if (row < 0) {
      tops.push(rect.top);
      row = tops.length - 1;
    }
    const x = (rect.left - left) / width;
    tl.to(
      word,
      { y: 0, opacity: 1, duration: 0.85, ease: 'expo.out', clearProps: 'transform,opacity' },
      baseDelay + row * 0.24 + x * 0.65,
    );
  });

  if (immediate) return;
  ScrollTrigger.create({ trigger: el, start: 'top 86%', once: true, onEnter: () => tl.play() });
}

function initTextWaves(archive: HTMLElement) {
  archive.querySelectorAll<HTMLElement>(waveTargets).forEach((el) => {
    const opening = !!el.closest('[data-about-opening]');
    // content already on screen at boot keeps its natural paint; only the opening arrives
    if (!opening && el.getBoundingClientRect().top < innerHeight * 0.96) return;
    waveReveal(el, opening, el.id === 'about-opening-title' ? 0.12 : opening ? 0.6 : 0);
  });
}

function initVision(archive: HTMLElement) {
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

/* ------------------------------------------------------------------ milestones + figures */
function initMilestones(archive: HTMLElement) {
  const section = archive.querySelector<HTMLElement>('[data-milestones]');
  if (!section) return;

  const fill = section.querySelector<HTMLElement>('.milestones__fill');
  const preview = section.querySelector<HTMLElement>('.milestones__preview');
  const track = section.querySelector<HTMLElement>('.milestones ol');
  const items = [...section.querySelectorAll<HTMLElement>('[data-milestone-item]')];
  const vertical = matchMedia('(max-width: 900px)').matches;

  /* phones have no hover: the vertical beam lights as far as the page is scrolled */
  if (fill && track && vertical) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const last = items[items.length - 1];
    let span = 1;
    const measure = () => {
      const rail = track.getBoundingClientRect();
      span = Math.max(1, last ? last.getBoundingClientRect().top + 18 - rail.top : rail.height);
      fill.style.height = `${span}px`;
    };
    // a milestone lights once the drawn beam has actually reached its dot
    const paint = () => {
      // re-measured each frame: images and fonts landing late stretch the rail
      measure();
      const tip = fill.getBoundingClientRect().bottom;
      for (const item of items) {
        const lit = item === items[0] || tip >= item.getBoundingClientRect().top + 18 - 2;
        item.classList.toggle('is-lit', lit);
        // the milestones the beam has not reached yet wait in the dark
        item.classList.toggle('is-dim', !lit && !reduced);
      }
    };
    paint();
    gsap.fromTo(
      fill,
      { scaleY: 0 },
      {
        scaleY: 1,
        transformOrigin: 'top center',
        ease: 'none',
        onUpdate: paint,
        scrollTrigger: {
          trigger: track,
          start: 'top 72%',
          end: 'bottom 72%',
          scrub: 0.8,
          onRefresh: paint,
        },
      },
    );
    addEventListener(
      'resize',
      paint,
      { passive: true },
    );
  }

  /* desktop: hover (or keyboard focus) is the only driver, the track never
     fills from scrolling */
  if (preview && track && !vertical) {
    let span = 1;

    // the beam spans the whole rail; the last milestone fills it end to end
    const measure = () => {
      const rail = track.getBoundingClientRect();
      span = Math.max(1, rail.width);
      preview.style.width = `${span}px`;
    };
    measure();
    addEventListener('resize', measure, { passive: true });

    const dotFraction = (item: HTMLElement) => {
      const rail = track.getBoundingClientRect();
      return (item.getBoundingClientRect().left + 8 - rail.left) / span;
    };
    const showPreview = (item: HTMLElement) => {
      const index = items.indexOf(item);
      /* the final stop completes the rail: every pixel of the bar lights up */
      const fraction = index === items.length - 1 ? 1 : dotFraction(item);
      preview.style.transform = `scaleX(${fraction})`;
      preview.style.opacity = '1';
      /* the picked run stays lit after the pointer leaves: the last hovered
         milestone is the remembered state */
      items.forEach((el, k) => {
        el.classList.toggle('is-lit', k <= index);
        el.classList.toggle('is-dim', k > index);
      });
    };
    for (const item of items) {
      item.addEventListener('pointerenter', () => showPreview(item));
      item.addEventListener('focusin', () => showPreview(item));
    }
    /* the page opens on the first milestone instead of a blank track */
    if (items.length) showPreview(items[0]);
  }

  section.querySelectorAll<HTMLElement>('[data-milestone-item]').forEach((item) => {
    if (item.getBoundingClientRect().top < innerHeight * 0.96) return;
    gsap.fromTo(
      item,
      { y: 38, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: item, start: 'top 88%', once: true },
      },
    );
  });

  archive.querySelectorAll<HTMLElement>('[data-figure]').forEach((fig) => {
    if (fig.getBoundingClientRect().top < innerHeight * 0.96) return;
    revealBlock(fig, 'top 90%');
  });
}

/* ------------------------------------------------------------------ structure, gateway, logistics, commitment */
function initStructure(archive: HTMLElement) {
  const root = archive.querySelector<HTMLElement>('[data-org-chart]');
  if (!root) return;
  const divisions = [...root.querySelectorAll<HTMLElement>('[data-org-division]')];
  const board = root.querySelector<HTMLElement>('.org');
  const wires = root.querySelector<SVGSVGElement>('.org__wires');
  const groups: Array<[HTMLElement[], boolean]> = [
    [[...root.querySelectorAll<HTMLElement>('[data-org-exec]')], true],
    [[...root.querySelectorAll<HTMLElement>('[data-org-aide]')], true],
    [divisions, false],
  ];
  groups.forEach(([els, move], gi) => {
    if (!els.length) return;
    gsap.fromTo(
      els,
      move ? { y: 18, opacity: 0 } : { opacity: 0 },
      {
        ...(move ? { y: 0 } : {}),
        opacity: 1,
        duration: 0.6,
        delay: gi * 0.08,
        stagger: 0.06,
        ease: 'expo.out',
        clearProps: move ? 'transform,opacity' : 'opacity',
        scrollTrigger: { trigger: root, start: 'top 78%', once: true },
      },
    );
  });

  if (!wires || !board || !divisions.length) return;

  let pinned = -1;
  let active = -1;
  const setActive = (index: number) => {
    active = index;
    board.classList.toggle('is-focus', index >= 0);
    divisions.forEach((card, i) => card.classList.toggle('is-active', i === index));
    wires.querySelectorAll<SVGGElement>('.org__link').forEach((link, i) => link.classList.toggle('is-active', i === index));
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const innerOrbit = root.querySelector<HTMLElement>('.org__orbit--in');
  const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  };

  /* each division hangs on a "link": a faint wire, a light pulse that runs
     from the hub outward, and a star where the wire crosses the inner ring */
  const draw = () => {
    /* offset sizes ignore the fit transform, so the wire space matches the
       card coordinates (offsetLeft/offsetTop) at any scale */
    const cx = board.offsetWidth / 2;
    const cy = board.offsetHeight / 2;
    const ring = (innerOrbit?.offsetWidth ?? 0) / 2;
    wires.setAttribute('viewBox', `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
    wires.replaceChildren(
      ...divisions.map((card, i) => {
        /* layout offsets stay put while the orbit animation turns the board */
        const ends = { x1: cx, y1: cy, x2: card.offsetLeft, y2: card.offsetTop };
        const link = svgEl('g', { class: 'org__link' });
        link.append(
          svgEl('line', { ...ends, class: 'org__wire' }),
          svgEl('line', { ...ends, class: 'org__pulse', pathLength: 100, style: `animation-delay:${(-i * 0.9).toFixed(1)}s` }),
        );
        const dist = Math.hypot(ends.x2 - cx, ends.y2 - cy);
        if (ring > 0 && dist > ring) {
          const t = ring / dist;
          link.append(svgEl('circle', { class: 'org__node', cx: cx + (ends.x2 - cx) * t, cy: cy + (ends.y2 - cy) * t, r: 3.5 }));
        }
        return link;
      }),
    );
    setActive(active);
  };

  /* keep the whole map inside one frame: on short viewports the board keeps
     its design height and is scaled down to what the screen leaves under the
     fixed header */
  const wide = matchMedia('(min-width: 1101px)');
  const header = document.querySelector<HTMLElement>('.site-header');
  const fitBoard = () => {
    if (!wide.matches) {
      board.style.removeProperty('--org-fit');
      return;
    }
    const design = board.offsetHeight;
    const avail = innerHeight - (header?.offsetHeight ?? 72) - 24;
    board.style.setProperty('--org-fit', Math.min(1, avail / design).toFixed(3));
  };

  draw();
  fitBoard();
  addEventListener('resize', fitBoard, { passive: true });
  wide.addEventListener('change', fitBoard);
  new ResizeObserver(draw).observe(board);
  gsap.fromTo(wires, { opacity: 0 }, { opacity: 1, duration: 0.9, scrollTrigger: { trigger: root, start: 'top 78%', once: true } });

  const toggles = divisions.map((card) => card.querySelector<HTMLButtonElement>('[data-org-toggle]'));
  const compact = matchMedia('(max-width: 1100px)');
  const setOpen = (card: HTMLElement, index: number, open: boolean) => {
    card.classList.toggle('is-open', open);
    toggles[index]?.setAttribute('aria-expanded', String(open));
  };
  const applyMode = () => {
    const collapsible = compact.matches;
    board.classList.toggle('is-collapsible', collapsible);
    divisions.forEach((card, i) => {
      setOpen(card, i, !collapsible);
      if (!collapsible) card.classList.remove('is-pinned');
    });
    pinned = -1;
    setActive(-1);
  };
  applyMode();
  compact.addEventListener('change', applyMode);

  toggles.forEach((toggle, i) => {
    toggle?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!board.classList.contains('is-collapsible')) return;
      setOpen(divisions[i], i, !divisions[i].classList.contains('is-open'));
    });
  });

  divisions.forEach((card, i) => {
    card.addEventListener('pointerenter', () => setActive(i));
    card.addEventListener('pointerleave', () => setActive(pinned));
    card.addEventListener('focus', () => setActive(i));
    card.addEventListener('blur', () => setActive(pinned));
    card.addEventListener('click', () => {
      if (board.classList.contains('is-collapsible')) {
        setOpen(card, i, !card.classList.contains('is-open'));
        return;
      }
      pinned = pinned === i ? -1 : i;
      divisions.forEach((c, idx) => c.classList.toggle('is-pinned', idx === pinned));
      setActive(pinned >= 0 ? pinned : i);
    });
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      pinned = -1;
      divisions.forEach((c) => c.classList.remove('is-pinned'));
      setActive(-1);
      return;
    }
    const index = divisions.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    if ((e.key === 'Enter' || e.key === ' ') && board.classList.contains('is-collapsible') && e.target === divisions[index]) {
      e.preventDefault();
      setOpen(divisions[index], index, !divisions[index].classList.contains('is-open'));
      return;
    }
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % divisions.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - 1 + divisions.length) % divisions.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = divisions.length - 1;
    if (next >= 0) {
      e.preventDefault();
      divisions[next].focus();
    }
  });

  document.addEventListener('click', (e) => {
    if (pinned < 0 || (e.target as HTMLElement).closest('[data-org-division]')) return;
    pinned = -1;
    divisions.forEach((c) => c.classList.remove('is-pinned'));
    setActive(-1);
  });
}

function initGatewayAndLogistics(archive: HTMLElement) {
  const gateway = archive.querySelector<HTMLElement>('[data-gateway]');
  if (gateway) {
    const plate = gateway.querySelector<HTMLElement>('[data-reveal-plate]');
    if (plate) {
      gsap.fromTo(
        plate,
        { clipPath: 'inset(0 100% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          duration: 1.1,
          ease: 'expo.out',
          clearProps: 'clipPath',
          scrollTrigger: { trigger: plate, start: 'top 82%', once: true },
        },
      );
    }
    const map = gateway.querySelector<HTMLElement>('[data-map-stage]');
    if (map) {
      gsap.fromTo(
        map,
        { yPercent: -3 },
        {
          yPercent: 3,
          ease: 'none',
          scrollTrigger: { trigger: map.closest('figure') ?? map, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    }
  }

  const logistics = archive.querySelector<HTMLElement>('[data-logistics]');
  const grid = logistics?.querySelectorAll<HTMLElement>('[data-image-grid] img');
  if (grid?.length) {
    const wrap = grid[0].closest<HTMLElement>('[data-image-grid]');
    // the sand outline draws itself first, then the two prints are laid onto the desk
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      scrollTrigger: { trigger: grid[0], start: 'top 88%', once: true },
    });
    if (wrap) tl.fromTo(wrap, { '--frame': 0 }, { '--frame': 1, duration: 1.4 }, 0);
    tl.fromTo(
      grid[0],
      { clipPath: 'inset(0 100% 0 0)', scale: 1.16, opacity: 0 },
      { clipPath: 'inset(0 0% 0 0)', scale: 1, opacity: 1, duration: 1.3, clearProps: 'transform,opacity,clipPath' },
      0.1,
    );
    if (grid[1]) {
      tl.fromTo(
        grid[1],
        { clipPath: 'inset(100% 0 0 0)', y: 70, scale: 1.12, opacity: 0 },
        { clipPath: 'inset(0% 0 0 0)', y: 0, scale: 1, opacity: 1, duration: 1.3, clearProps: 'transform,opacity,clipPath' },
        0.4,
      );
    }
  }
}

function initCommitment(archive: HTMLElement) {
  const section = archive.querySelector<HTMLElement>('[data-commitment]');
  if (!section) return;
  const items = section.querySelectorAll<HTMLElement>('.commit__list > li');
  const actions = section.querySelectorAll<HTMLElement>('.commit__actions > *');
  const targets: HTMLElement[] = [...items, ...actions];
  if (!targets.length) return;
  gsap.fromTo(
    targets,
    { y: 20, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.65,
      stagger: 0.08,
      ease: 'expo.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: section, start: 'top 78%', once: true },
    },
  );
}

/* ------------------------------------------------------------------ extra flourishes */
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/* the harbour photo leans toward the cursor, and the copy lifts away as the hero scrolls off */
function initHeroDepth(archive: HTMLElement) {
  const opening = archive.querySelector<HTMLElement>('[data-about-opening]');
  const image = opening?.querySelector<HTMLElement>('.archive-opening__image');
  const inner = opening?.querySelector<HTMLElement>('.archive-opening__inner');
  if (!opening) return;
  if (inner) {
    gsap.to(inner, {
      yPercent: -14,
      opacity: 0.15,
      ease: 'none',
      scrollTrigger: { trigger: opening, start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (!image || !finePointer()) return;
  const HERO_SHIFT = 18;
  opening.addEventListener('pointermove', (e) => {
    const r = opening.getBoundingClientRect();
    const nx = gsap.utils.clamp(-0.5, 0.5, (e.clientX - r.left) / r.width - 0.5);
    const ny = gsap.utils.clamp(-0.5, 0.5, (e.clientY - r.top) / r.height - 0.5);
    /* x/y compose with the intro scale and the scroll yPercent in GSAP's one transform */
    gsap.to(image, { x: -nx * HERO_SHIFT, y: -ny * HERO_SHIFT, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
  });
  opening.addEventListener('pointerleave', () => {
    gsap.to(image, { x: 0, y: 0, duration: 1.4, ease: 'power3.out', overwrite: 'auto' });
  });
}

/* the core values draw their rules in, one after another */
function initValues(archive: HTMLElement) {
  const values = archive.querySelector<HTMLElement>('.values');
  if (!values) return;
  ScrollTrigger.create({ trigger: values, start: 'top 85%', once: true, onEnter: () => values.classList.add('is-in') });
}

/* the two logistics photos slide past each other at different depths */
function initLogisticsDepth(archive: HTMLElement) {
  const imgs = archive.querySelectorAll<HTMLElement>('[data-image-grid] img');
  const depths = [36, -36];
  imgs.forEach((img, i) => {
    const d = depths[i % depths.length];
    gsap.fromTo(
      img,
      { '--py': `${d}px` },
      {
        '--py': `${-d}px`,
        ease: 'none',
        scrollTrigger: { trigger: img.closest('[data-image-grid]') ?? img, start: 'top bottom', end: 'bottom top', scrub: 1.2 },
      },
    );
  });

  // fine pointers: the prints drift against each other as the cursor moves over them
  const wrap = imgs[0]?.closest<HTMLElement>('[data-image-grid]');
  if (wrap && finePointer()) {
    const set = gsap.quickTo(wrap, '--mx', { duration: 0.9, ease: 'power3.out' });
    const setY = gsap.quickTo(wrap, '--my', { duration: 0.9, ease: 'power3.out' });
    wrap.addEventListener('pointermove', (e) => {
      const r = wrap.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width - 0.5) * 2);
      setY(((e.clientY - r.top) / r.height - 0.5) * 2);
    });
    wrap.addEventListener('pointerleave', () => {
      set(0);
      setY(0);
    });
  }
}

/* the commitment actions lean toward the cursor */
function initMagnetic(archive: HTMLElement) {
  if (!finePointer()) return;
  const PULL = 0.3;
  archive.querySelectorAll<HTMLElement>('.commit__btn').forEach((el) => {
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

/* ------------------------------------------------------------------ boot */
export function initAboutMotion() {
  const archive = document.querySelector<HTMLElement>('[data-about-archive]');
  if (!archive) return;
  if (reducedMotion) {
    archive.classList.add('motion-reduced');
    archive.querySelectorAll<HTMLElement>('[data-milestone-item]').forEach((el, i) => {
      el.classList.toggle('is-lit', i === 0);
      el.classList.toggle('is-dim', i > 0);
    });
    return;
  }
  initOpening(archive);
  initArchiveIndex(archive);
  initTextWaves(archive);
  initVision(archive);
  initMilestones(archive);
  initStructure(archive);
  initGatewayAndLogistics(archive);
  initCommitment(archive);
  initHeroDepth(archive);
  initValues(archive);
  initLogisticsDepth(archive);
  initMagnetic(archive);
}
