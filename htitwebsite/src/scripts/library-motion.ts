/**
 * Motion & interaction layer for the Library route (/thu-vien/ & /en/library/).
 *   - Living ambient harbour video hero with chapter hover previews
 *   - Cinematic chapter transition curtain + sticky rail with sliding sand bar
 *   - Widescreen screening bay with scrubbed frame reveal & magnetic play puck
 *   - Slow continuous horizontal exhibition reel + filterable contact sheet
 *   - Perspective 3D-tilt presentation stack
 * All animations degrade cleanly to an immediate static layout under prefers-reduced-motion.
 */
import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';
import { pressable } from './services-motion';

const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const headerH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;

export function initLibraryMotion() {
  document.documentElement.classList.remove('motion-primed');

  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const rail = document.querySelector<HTMLElement>('[data-lb-rail]');
  const railInk = rail?.querySelector<HTMLElement>('[data-rail-ink]') ?? null;
  const railLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-lb-rail] a[data-chapter-link]')];
  const chapterLinks = [...document.querySelectorAll<HTMLAnchorElement>('a[data-chapter-link]')];
  const shiftEl = document.querySelector<HTMLElement>('[data-lb-shift]');
  const shiftNum = shiftEl?.querySelector<HTMLElement>('.lb-shift__num') ?? null;
  const shiftLabel = shiftEl?.querySelector<HTMLElement>('.lb-shift__label') ?? null;

  const railH = () => (rail ? rail.offsetHeight : 0);

  /* ------------------------------------------------------------------ hero ambient video */
  const video = hero?.querySelector<HTMLVideoElement>('[data-lb-video]') ?? null;
  const ambientBtn = hero?.querySelector<HTMLButtonElement>('[data-ambient-toggle]') ?? null;
  const saveData = Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

  if (video && ambientBtn) {
    if (reducedMotion || saveData) {
      ambientBtn.hidden = true;
    } else {
      let userPaused = false;
      let heroVisible = true;

      const syncAmbient = (playing: boolean) => {
        ambientBtn.setAttribute('aria-pressed', String(!playing));
        ambientBtn.classList.toggle('is-paused', !playing);
        const label = playing ? ambientBtn.dataset.labelPause : ambientBtn.dataset.labelPlay;
        if (label) ambientBtn.setAttribute('aria-label', label);
      };

      const startVideo = () => {
        if (userPaused || !heroVisible) return;
        const p = video.play();
        if (p) p.catch(() => syncAmbient(false));
      };

      video.addEventListener('playing', () => {
        video.classList.add('is-playing');
        syncAmbient(true);
      });
      video.addEventListener('pause', () => {
        if (userPaused) syncAmbient(false);
      });

      const io = new IntersectionObserver(
        (entries) => {
          heroVisible = Boolean(entries[0]?.isIntersecting);
          if (heroVisible) startVideo();
          else video.pause();
        },
        { threshold: 0.12 },
      );
      if (hero) io.observe(hero);
      startVideo();

      ambientBtn.addEventListener('click', () => {
        userPaused = !userPaused;
        if (userPaused) {
          video.pause();
          syncAmbient(false);
        } else {
          startVideo();
          syncAmbient(true);
        }
      });
    }
  }

  /* ------------------------------------------------------------------ hero chapter hover previews */
  if (hero) {
    const layers = [...hero.querySelectorAll<HTMLElement>('[data-hero-layer]')];
    const triggers = [...hero.querySelectorAll<HTMLElement>('[data-hero-preview]')];

    const showLayer = (idx: string | null) => {
      layers.forEach((layer) => {
        const active = idx !== null && layer.dataset.heroLayer === idx;
        if (reducedMotion) {
          layer.style.opacity = active ? '0.42' : '0';
        } else {
          gsap.to(layer, {
            opacity: active ? 0.42 : 0,
            duration: active ? 0.42 : 0.35,
            ease: 'power2.out',
            overwrite: true,
          });
        }
      });
    };

    triggers.forEach((el) => {
      const idx = el.dataset.heroPreview ?? null;
      el.addEventListener('pointerenter', () => showLayer(idx));
      el.addEventListener('focus', () => showLayer(idx));
      el.addEventListener('pointerleave', () => showLayer(null));
      el.addEventListener('blur', () => showLayer(null));
    });
  }

  /* ------------------------------------------------------------------ hero entrance & scroll exit */
  if (!reducedMotion && hero) {
    const heroMedia = hero.querySelector<HTMLElement>('.lb-hero__media');
    const heroInner = hero.querySelector<HTMLElement>('.lb-hero__inner');

    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro
      .from('.lb-line > span', { yPercent: 108, duration: 0.95, stagger: 0.09, clearProps: 'transform' }, 0.08)
      .from('.lb-hero__bar', { opacity: 0, y: 12, duration: 0.7, clearProps: 'transform,opacity' }, 0.06)
      .from('.lb-lead', { opacity: 0, y: 16, duration: 0.85, clearProps: 'transform,opacity' }, 0.32)
      .from('.lb-hero__actions', { opacity: 0, y: 16, duration: 0.8, clearProps: 'transform,opacity' }, 0.42)
      .from('.lb-hero__chapters > li', { opacity: 0, x: 18, duration: 0.75, stagger: 0.08, clearProps: 'transform,opacity' }, 0.36);

    if (heroMedia) {
      gsap.fromTo(
        heroMedia,
        { yPercent: 0, scale: 1 },
        {
          yPercent: 12,
          scale: 1.09,
          ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
        },
      );
    }
    if (heroInner) {
      gsap.fromTo(
        heroInner,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: -10,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
        },
      );
    }
  }

  /* ------------------------------------------------------------------ gallery exhibition reel & grid */
  const gallerySection = document.querySelector<HTMLElement>('[data-lb-gallery]');
  const galleryWrap = gallerySection?.querySelector<HTMLElement>('.wrap') ?? null;
  const viewButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-view-btn]')];
  const reelPanel = document.querySelector<HTMLElement>('[data-view-panel="reel"]');
  const gridPanel = document.querySelector<HTMLElement>('[data-view-panel="grid"]');
  const reelViewport = document.querySelector<HTMLElement>('[data-reel-viewport]');
  const reelTrack = document.querySelector<HTMLElement>('[data-reel-track]');
  const reelSlides = [...document.querySelectorAll<HTMLElement>('[data-reel-slide]')];
  const reelAnchors = [...document.querySelectorAll<HTMLAnchorElement>('.lb-reel__track a[data-lightbox="library"]')];
  const filterButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter-btn]')];
  const gridList = document.querySelector<HTMLElement>('[data-lb-grid]');
  const gridItems = [...document.querySelectorAll<HTMLElement>('[data-lb-grid] > li')];
  const proxyAnchors = [...document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox-proxy]')];
  const viewerDialog = document.querySelector<HTMLDialogElement>('dialog.viewer');

  let currentMode: 'reel' | 'grid' = 'reel';
  let restoreFocusEl: HTMLElement | null = null;

  let autoActive = false;
  let usedTab = false;
  let hoverPaused = false;
  let pressPaused = false;
  let focusPaused = false;
  let isDragging = false;
  let galleryInView = false;
  let origin = 0;
  let loopSpan = 0;
  let leadInset = 0;
  let reelPos = 0;
  let reelFrac = 0;
  let clones: HTMLElement[] = [];
  let headClones: HTMLElement[] = [];
  let tailClones: HTMLElement[] = [];
  let dragMoved = false;
  const glideState = { rate: 0 };

  const syncGlideRate = () => {
    const paused =
      !autoActive ||
      currentMode !== 'reel' ||
      hoverPaused ||
      pressPaused ||
      focusPaused ||
      isDragging ||
      !galleryInView ||
      Boolean(viewerDialog?.open) ||
      document.hidden;
    gsap.to(glideState, {
      rate: paused ? 0 : 1,
      duration: paused ? 0.25 : 0.45,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Tab') usedTab = true;
    },
    true,
  );
  window.addEventListener(
    'pointerdown',
    () => {
      usedTab = false;
    },
    true,
  );

  const syncFocusPaused = () => {
    const active = document.activeElement;
    focusPaused = Boolean(usedTab && reelViewport && active && reelViewport.contains(active));
    syncGlideRate();
  };

  const applyPos = (nextPos: number) => {
    if (!reelTrack || loopSpan <= 0) return;
    const wrapped = ((nextPos % loopSpan) + loopSpan) % loopSpan;
    reelPos = wrapped;
    reelFrac = wrapped / loopSpan;
    gsap.set(reelTrack, { x: leadInset - origin - wrapped });
  };

  const measureLoop = () => {
    if (!reelViewport || !reelTrack || !reelSlides.length) return false;
    leadInset = galleryWrap
      ? Math.max(0, galleryWrap.getBoundingClientRect().left - reelViewport.getBoundingClientRect().left)
      : 0;
    origin = reelSlides[0].offsetLeft;
    const firstTail = tailClones[0];
    loopSpan = firstTail ? Math.max(0, firstTail.offsetLeft - origin) : 0;
    return loopSpan > 8;
  };

  const onTick = (_time: number, deltaMs: number) => {
    if (!autoActive || currentMode !== 'reel' || isDragging || pressPaused) return;
    if (viewerDialog?.open || document.hidden || glideState.rate <= 0.001) return;
    const dt = Math.min(0.05, Math.max(0, deltaMs) / 1000);
    if (dt <= 0) return;
    const speed = window.innerWidth < 768 ? 22 : 28;
    applyPos(reelPos + speed * dt * glideState.rate);
  };

  const teardownAutoReel = () => {
    autoActive = false;
    isDragging = false;
    pressPaused = false;
    reelViewport?.classList.remove('is-dragging');
    gsap.ticker.remove(onTick);
    gsap.killTweensOf(glideState);
    glideState.rate = 0;
    reelPanel?.classList.remove('is-auto-ready');
    clones.forEach((c) => c.remove());
    clones = [];
    headClones = [];
    tailClones = [];
    if (reelTrack) gsap.set(reelTrack, { clearProps: 'transform' });
  };

  const makeClone = (srcSlide: HTMLElement, idx: number) => {
    const clone = srcSlide.cloneNode(true) as HTMLElement;
    clone.dataset.reelClone = String(idx);
    clone.removeAttribute('data-reel-slide');
    clone.setAttribute('aria-hidden', 'true');
    const link = clone.querySelector<HTMLAnchorElement>('a');
    if (link) {
      link.removeAttribute('data-lightbox');
      link.dataset.reelCloneProxy = String(idx);
      link.tabIndex = -1;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        if (dragMoved) return;
        const original = reelAnchors[idx];
        if (original) original.click();
      });
    }
    return clone;
  };

  const setupAutoReel = () => {
    teardownAutoReel();
    if (reducedMotion || currentMode !== 'reel') return;
    if (!reelViewport || !reelTrack || reelSlides.length < 2) return;

    reelViewport.scrollLeft = 0;
    const headIndices = reelSlides.length >= 2 ? [reelSlides.length - 2, reelSlides.length - 1] : [reelSlides.length - 1];
    headClones = headIndices.map((idx) => makeClone(reelSlides[idx], idx));
    tailClones = reelSlides.map((slide, idx) => makeClone(slide, idx));
    clones = [...headClones, ...tailClones];

    const firstReal = reelSlides[0];
    headClones.forEach((clone) => reelTrack.insertBefore(clone, firstReal));
    tailClones.forEach((clone) => reelTrack.appendChild(clone));
    reelPanel?.classList.add('is-auto-ready');

    if (!measureLoop()) {
      teardownAutoReel();
      return;
    }

    autoActive = true;
    applyPos(reelFrac * loopSpan);

    if (gallerySection) {
      const r = gallerySection.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) galleryInView = true;
    }

    gsap.ticker.add(onTick);
    syncGlideRate();
  };

  if (reelViewport) {
    reelViewport.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      hoverPaused = true;
      syncGlideRate();
    });
    reelViewport.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      hoverPaused = false;
      syncGlideRate();
    });
    reelViewport.addEventListener('focusin', syncFocusPaused);
    reelViewport.addEventListener('focusout', () => {
      requestAnimationFrame(syncFocusPaused);
    });

    let pointerDown = false;
    let pointerId = -1;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartPos = 0;

    reelViewport.addEventListener('pointerdown', (e) => {
      if (!autoActive || currentMode !== 'reel') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerDown = true;
      pointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartPos = reelPos;
      dragMoved = false;
      pressPaused = true;
      gsap.killTweensOf(glideState);
      glideState.rate = 0;
    });

    reelViewport.addEventListener('pointermove', (e) => {
      if (!pointerDown || e.pointerId !== pointerId || !autoActive) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (!isDragging) {
        if (Math.abs(dx) <= 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          pointerDown = false;
          return;
        }
        isDragging = true;
        dragMoved = true;
        reelViewport.classList.add('is-dragging');
        try {
          reelViewport.setPointerCapture(pointerId);
        } catch {}
      }
      applyPos(dragStartPos - dx);
    });

    const endPress = (e: PointerEvent) => {
      if (!pressPaused && !pointerDown) return;
      if (pointerId !== -1 && e.pointerId !== pointerId) return;
      pointerDown = false;
      pointerId = -1;
      pressPaused = false;
      if (isDragging) {
        isDragging = false;
        reelViewport.classList.remove('is-dragging');
        try {
          if (reelViewport.hasPointerCapture(e.pointerId)) reelViewport.releasePointerCapture(e.pointerId);
        } catch {}
        requestAnimationFrame(() => {
          dragMoved = false;
        });
      }
      syncGlideRate();
    };
    window.addEventListener('pointerup', endPress);
    window.addEventListener('pointercancel', endPress);

    reelTrack?.addEventListener(
      'click',
      (e) => {
        if (!dragMoved) return;
        e.preventDefault();
        e.stopPropagation();
        dragMoved = false;
      },
      true,
    );
  }

  if (gallerySection && 'IntersectionObserver' in window) {
    const galleryObs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        galleryInView = entry.isIntersecting;
        syncGlideRate();
      },
      { threshold: 0.12 },
    );
    galleryObs.observe(gallerySection);
  }

  document.addEventListener('visibilitychange', () => syncGlideRate());

  if (viewerDialog) {
    new MutationObserver(() => syncGlideRate()).observe(viewerDialog, {
      attributes: true,
      attributeFilter: ['open'],
    });
  }

  let resizeTimer = 0;
  addEventListener('resize', () => {
    if (!autoActive || currentMode !== 'reel') return;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const fracBefore = loopSpan > 0 ? reelPos / loopSpan : reelFrac;
      if (measureLoop()) {
        applyPos(fracBefore * loopSpan);
      }
    }, 90);
  });

  proxyAnchors.forEach((proxy) => {
    proxy.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = Number(proxy.dataset.lightboxProxy ?? 0);
      const anchor = reelAnchors[idx];
      if (!anchor) return;
      restoreFocusEl = proxy;
      anchor.click();
    });
  });

  viewerDialog?.addEventListener('close', () => {
    pressPaused = false;
    isDragging = false;
    reelViewport?.classList.remove('is-dragging');
    if (reelViewport && autoActive) reelViewport.scrollLeft = 0;
    const refreshAfterClose = () => {
      hoverPaused = Boolean(FINE_POINTER && reelViewport?.matches(':hover'));
      syncFocusPaused();
    };
    refreshAfterClose();
    requestAnimationFrame(refreshAfterClose);
    if (!restoreFocusEl) return;
    const target = restoreFocusEl;
    restoreFocusEl = null;
    if (target.isConnected && target.offsetParent !== null) {
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  });

  const setView = (mode: 'reel' | 'grid') => {
    if (mode === currentMode) return;
    currentMode = mode;
    viewButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.viewBtn === mode)));

    if (mode === 'grid') {
      teardownAutoReel();
      if (reelPanel) reelPanel.hidden = true;
      if (gridPanel) gridPanel.hidden = false;
      const shown = gridItems.filter((li) => !li.hidden);
      if (reducedMotion) {
        gsap.set(shown, { clearProps: 'transform,opacity' });
      } else {
        gsap.fromTo(
          shown,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.45, stagger: 0.04, ease: 'expo.out', clearProps: 'transform,opacity', overwrite: true },
        );
      }
      ScrollTrigger.refresh();
    } else {
      if (gridPanel) gridPanel.hidden = true;
      if (reelPanel) reelPanel.hidden = false;
      setupAutoReel();
      ScrollTrigger.refresh();
    }
  };

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.viewBtn === 'grid' ? 'grid' : 'reel'));
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.filterBtn ?? 'all';
      filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      gridList?.classList.toggle('is-filtered', key !== 'all');

      const shown: HTMLElement[] = [];
      gridItems.forEach((li) => {
        const match = key === 'all' || li.dataset.photoTag === key;
        li.hidden = !match;
        if (match) shown.push(li);
      });

      if (reducedMotion) {
        gsap.set(shown, { clearProps: 'transform,opacity' });
      } else {
        gsap.fromTo(
          shown,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.38, stagger: 0.04, ease: 'expo.out', clearProps: 'transform,opacity', overwrite: true },
        );
      }
      ScrollTrigger.refresh();
    });
  });

  setupAutoReel();

  /* ------------------------------------------------------------------ sticky rail spy & chapter curtain */
  const trackedIds = railLinks.map((a) => a.dataset.chapterTarget ?? '').filter(Boolean);
  const moveInk = (link: HTMLAnchorElement | undefined, immediate = false) => {
    if (!railInk || !link) return;
    const x = link.offsetLeft;
    const width = link.offsetWidth;
    if (reducedMotion || immediate) {
      gsap.set(railInk, { x, width, opacity: 1 });
    } else {
      gsap.to(railInk, { x, width, opacity: 1, duration: 0.34, ease: 'expo.out', overwrite: true });
    }
  };

  const updateSpy = (immediateInk = false) => {
    const line = headerH() + railH() + innerHeight * 0.28;
    let activeId = trackedIds[0] ?? '';
    for (const id of trackedIds) {
      const sec = document.getElementById(id);
      if (sec && sec.getBoundingClientRect().top <= line) activeId = id;
    }
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (maxScroll > 0 && scrollY >= maxScroll - 4) activeId = trackedIds[trackedIds.length - 1] ?? activeId;

    let activeLink: HTMLAnchorElement | undefined;
    railLinks.forEach((link) => {
      const isCurrent = link.dataset.chapterTarget === activeId;
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
        activeLink = link;
      } else {
        link.removeAttribute('aria-current');
      }
    });
    moveInk(activeLink, immediateInk);
  };

  let spyFrame = 0;
  addEventListener(
    'scroll',
    () => {
      if (!spyFrame) {
        spyFrame = requestAnimationFrame(() => {
          spyFrame = 0;
          updateSpy();
        });
      }
    },
    { passive: true },
  );
  addEventListener('resize', () => updateSpy(true));
  updateSpy(true);

  const targetTopFor = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return null;
    return Math.max(0, target.getBoundingClientRect().top + scrollY - headerH() - railH());
  };

  let shiftTl: gsap.core.Timeline | null = null;

  chapterLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.dataset.chapterTarget ?? '';
      const top = targetTopFor(id);
      if (top === null) return;
      e.preventDefault();
      e.stopPropagation();

      const lenis = getLenis();
      const commitScroll = () => {
        if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
        else scrollTo({ top });
        history.replaceState(null, '', `#${id}`);
        ScrollTrigger.update();
        updateSpy(true);
      };

      if (reducedMotion || !shiftEl || !shiftNum || !shiftLabel) {
        commitScroll();
        return;
      }

      shiftNum.textContent = link.dataset.chapterNum ?? '';
      shiftLabel.textContent = link.dataset.chapterLabel ?? '';

      const down = top >= scrollY;
      const enterClip = down ? 'inset(100% 0 0% 0)' : 'inset(0% 0 100% 0)';
      const exitClip = down ? 'inset(0% 0 100% 0)' : 'inset(100% 0 0% 0)';

      shiftTl?.kill();
      const texts = [shiftNum, shiftLabel];
      gsap.set(shiftEl, { autoAlpha: 1, clipPath: enterClip });
      gsap.set(texts, { y: 16, autoAlpha: 0 });

      shiftTl = gsap.timeline();
      shiftTl
        .to(shiftEl, { clipPath: 'inset(0% 0 0% 0)', duration: 0.3, ease: 'expo.inOut' })
        .to(texts, { y: 0, autoAlpha: 1, duration: 0.28, stagger: 0.04, ease: 'expo.out' }, 0.06)
        .add(commitScroll)
        .to(texts, { y: -10, autoAlpha: 0, duration: 0.22, ease: 'power2.in' }, '+=0.08')
        .to(shiftEl, { clipPath: exitClip, duration: 0.32, ease: 'expo.inOut' }, '<0.04')
        .set(shiftEl, { autoAlpha: 0 });
    });
  });

  /* ------------------------------------------------------------------ 01 · screening bay physics */
  const stageWrap = document.querySelector<HTMLElement>('.lb-stage__media-wrap');
  if (!reducedMotion && stageWrap) {
    gsap.fromTo(
      stageWrap,
      { clipPath: 'inset(0 4.5% 0 4.5% round 6px)' },
      {
        clipPath: 'inset(0 0% 0 0% round 6px)',
        ease: 'none',
        scrollTrigger: {
          trigger: stageWrap,
          start: 'top 92%',
          end: 'top 32%',
          scrub: 0.5,
        },
      },
    );
  }

  const filmTrigger = document.querySelector<HTMLElement>('.lb-film__trigger');
  const playPuck = filmTrigger?.querySelector<HTMLElement>('.lb-play') ?? null;
  if (filmTrigger && playPuck && FINE_POINTER && !reducedMotion) {
    const qx = gsap.quickTo(playPuck, 'x', { duration: 0.45, ease: 'power3.out' });
    const qy = gsap.quickTo(playPuck, 'y', { duration: 0.45, ease: 'power3.out' });
    filmTrigger.addEventListener('pointermove', (e) => {
      const tr = filmTrigger.getBoundingClientRect();
      const pr = playPuck.getBoundingClientRect();
      const curX = Number(gsap.getProperty(playPuck, 'x')) || 0;
      const curY = Number(gsap.getProperty(playPuck, 'y')) || 0;
      const baseLeft = pr.left - curX;
      const baseTop = pr.top - curY;
      const dx = e.clientX - (baseLeft + pr.width / 2);
      const dy = e.clientY - (baseTop + pr.height / 2);
      const pad = 16;
      qx(gsap.utils.clamp(tr.left + pad - baseLeft, tr.right - pad - pr.width - baseLeft, dx * 0.35));
      qy(gsap.utils.clamp(tr.top + pad - baseTop, tr.bottom - pad - pr.height - baseTop, dy * 0.35));
    });
    filmTrigger.addEventListener('pointerleave', () => {
      qx(0);
      qy(0);
    });
  }

  /* ------------------------------------------------------------------ 03 · 3D tilt deck stack */
  document.querySelectorAll<HTMLElement>('.lb-deck__stack').forEach((stack) => {
    if (!FINE_POINTER || reducedMotion) return;
    const inner = stack.querySelector<HTMLElement>('.lb-deck__stack-inner');
    const cover = stack.querySelector<HTMLElement>('.lb-deck__cover');
    const mid = stack.querySelector<HTMLElement>('.lb-deck__sheet--mid');
    const back = stack.querySelector<HTMLElement>('.lb-deck__sheet--back');
    if (!inner || !cover || !mid || !back) return;

    const qRx = gsap.quickTo(inner, 'rotateX', { duration: 0.45, ease: 'power3.out' });
    const qRy = gsap.quickTo(inner, 'rotateY', { duration: 0.45, ease: 'power3.out' });
    const qCx = gsap.quickTo(cover, 'x', { duration: 0.45, ease: 'power3.out' });
    const qCy = gsap.quickTo(cover, 'y', { duration: 0.45, ease: 'power3.out' });
    const qMx = gsap.quickTo(mid, 'x', { duration: 0.5, ease: 'power3.out' });
    const qMy = gsap.quickTo(mid, 'y', { duration: 0.5, ease: 'power3.out' });
    const qBx = gsap.quickTo(back, 'x', { duration: 0.55, ease: 'power3.out' });
    const qBy = gsap.quickTo(back, 'y', { duration: 0.55, ease: 'power3.out' });

    stack.addEventListener('pointermove', (e) => {
      const r = stack.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      qRy(nx * 6.5);
      qRx(ny * -5.5);
      qCx(-4 + nx * -8);
      qCy(-4 + ny * -6);
      qMx(nx * 4);
      qMy(ny * 3);
      qBx(8 + nx * 10);
      qBy(8 + ny * 8);
    });

    stack.addEventListener('pointerleave', () => {
      qRx(0);
      qRy(0);
      qCx(0);
      qCy(0);
      qMx(0);
      qMy(0);
      qBx(0);
      qBy(0);
    });
  });

  /* ------------------------------------------------------------------ rules, micro-physics & progress beam */
  if (!reducedMotion) {
    document.querySelectorAll<HTMLElement>('[data-lb-head]').forEach((head) => {
      if (head.getBoundingClientRect().top <= innerHeight * 0.96) return;
      const rule = head.querySelector('.lb-head__rule');
      if (rule) {
        gsap.from(rule, {
          scaleX: 0,
          transformOrigin: '0 50%',
          duration: 0.95,
          ease: 'expo.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: head, start: 'top 88%', once: true },
        });
      }
      gsap.from(head.querySelectorAll('.lb-head__n, .lb-head__copy > *'), {
        opacity: 0,
        y: 20,
        duration: 0.75,
        stagger: 0.06,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: head, start: 'top 88%', once: true },
      });
    });

    pressable(document, '.lb-action, .lb-modes button, .lb-filters button, .lb-play');

    const beam = document.createElement('div');
    beam.className = 'lb-beam';
    beam.setAttribute('aria-hidden', 'true');
    beam.innerHTML = '<span></span>';
    document.body.append(beam);
    const fill = beam.firstElementChild as HTMLElement;
    const setBeam = gsap.quickSetter(fill, 'scaleX');
    const updateBeam = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setBeam(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
    };
    updateBeam();
    addEventListener('scroll', updateBeam, { passive: true });
    addEventListener('resize', updateBeam);
  }

  ScrollTrigger.refresh();
}
