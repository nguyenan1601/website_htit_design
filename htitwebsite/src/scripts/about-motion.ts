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
  };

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
  const spark = section.querySelector<HTMLElement>('.milestones__spark');
  const track = section.querySelector<HTMLElement>('.milestones ol');
  const items = [...section.querySelectorAll<HTMLElement>('[data-milestone-item]')];
  if (fill && track) {
    const vertical = matchMedia('(max-width: 900px)').matches;
    const last = items[items.length - 1];
    let fillTween: ReturnType<typeof gsap.fromTo> | undefined;
    let span = 1;

    // the beam ends on the last dot, not past the end of the track
    const measure = () => {
      const rail = track.getBoundingClientRect();
      const end = last ? (vertical ? last.getBoundingClientRect().top + 18 - rail.top : last.getBoundingClientRect().left + 8 - rail.left) : rail.width;
      span = Math.max(1, end);
      if (vertical) {
        fill.style.width = '2px';
        fill.style.height = `${span}px`;
      } else {
        fill.style.width = `${span}px`;
        if (preview) preview.style.width = `${span}px`;
      }
      return span;
    };

    // a dot lights when the visible fill head passes its centre along the rail
    const paintRail = (progress: number) => {
      const rail = track.getBoundingClientRect();
      const start = vertical ? rail.top : rail.left;
      for (const item of items) {
        const rect = item.getBoundingClientRect();
        const dot = ((vertical ? rect.top + 18 : rect.left + 8) - start) / span;
        item.classList.toggle('is-lit', progress >= dot - 0.003);
      }
      if (spark) {
        const distance = progress * span;
        spark.style.transform = vertical
          ? `translate3d(0, ${distance}px, 0)`
          : `translate3d(${distance}px, 0, 0)`;
        spark.style.opacity = progress > 0.003 ? '1' : '0';
      }
    };

    measure();

    fillTween = vertical
      ? gsap.fromTo(
          fill,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: 'top center',
            ease: 'none',
            onUpdate: () => fillTween && paintRail(fillTween.progress()),
            scrollTrigger: { trigger: track, start: 'top 72%', end: 'bottom 72%', scrub: 0.8 },
          },
        )
      : gsap.fromTo(
          fill,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            onUpdate: () => fillTween && paintRail(fillTween.progress()),
            scrollTrigger: { trigger: section, start: 'top 78%', end: 'bottom 64%', scrub: 0.8 },
          },
        );

    addEventListener(
      'resize',
      () => {
        measure();
        paintRail(fillTween?.progress() ?? 0);
      },
      { passive: true },
    );

    if (preview && !vertical) {
      const dotFraction = (item: HTMLElement) => {
        const rail = track.getBoundingClientRect();
        return (item.getBoundingClientRect().left + 8 - rail.left) / span;
      };
      const showPreview = (item: HTMLElement) => {
        section.classList.add('is-previewing');
        preview.style.transform = `scaleX(${dotFraction(item)})`;
        preview.style.opacity = '1';
      };
      const hidePreview = () => {
        preview.style.opacity = '0';
        section.classList.remove('is-previewing');
        paintRail(fillTween?.progress() ?? 0);
      };
      for (const item of items) {
        item.addEventListener('pointerenter', () => showPreview(item));
        item.addEventListener('pointerleave', hidePreview);
        item.addEventListener('focusin', () => showPreview(item));
        item.addEventListener('focusout', hidePreview);
      }
    }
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
    wires.querySelectorAll<SVGLineElement>('.org__wire').forEach((line, i) => line.classList.toggle('is-active', i === index));
  };

  const draw = () => {
    /* offset sizes ignore the fit transform, so the wire space matches the
       card coordinates (offsetLeft/offsetTop) at any scale */
    wires.setAttribute('viewBox', `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
    wires.replaceChildren(
      ...divisions.map((card) => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', String(board.offsetWidth / 2));
        line.setAttribute('y1', String(board.offsetHeight / 2));
        /* layout offsets stay put while the orbit animation turns the board */
        line.setAttribute('x2', String(card.offsetLeft));
        line.setAttribute('y2', String(card.offsetTop));
        line.setAttribute('class', 'org__wire');
        return line;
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
    const map = gateway.querySelector<HTMLElement>('figure img');
    if (map) {
      gsap.fromTo(
        map,
        { yPercent: -4, scale: 1.06 },
        {
          yPercent: 4,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: { trigger: map.closest('figure') ?? map, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    }
  }

  const logistics = archive.querySelector<HTMLElement>('[data-logistics]');
  const grid = logistics?.querySelectorAll<HTMLElement>('[data-image-grid] img');
  if (grid?.length) {
    gsap.fromTo(
      grid,
      { y: 26, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
      {
        y: 0,
        opacity: 1,
        clipPath: 'inset(0 0 0% 0)',
        duration: 0.8,
        stagger: 0.12,
        ease: 'expo.out',
        clearProps: 'transform,opacity,clipPath',
        scrollTrigger: { trigger: grid[0], start: 'top 88%', once: true },
      },
    );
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

/* ------------------------------------------------------------------ boot */
export function initAboutMotion() {
  const archive = document.querySelector<HTMLElement>('[data-about-archive]');
  if (!archive) return;
  if (reducedMotion) {
    archive.classList.add('motion-reduced');
    archive.querySelectorAll<HTMLElement>('.milestones__fill').forEach((el) => (el.style.transform = 'scaleX(1)'));
    archive.querySelectorAll<HTMLElement>('[data-milestone-item]').forEach((el) => el.classList.add('is-lit'));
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
}
