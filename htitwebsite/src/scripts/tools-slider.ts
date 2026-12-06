import { gsap, reducedMotion } from './smooth';

/**
 * Customer-tools & news card rail as an endless loop. The set of cards is repeated once on each side
 * and the track is moved with a transform; its position wraps by one set's width, so there is no first
 * or last card. Drift pauses on hover, drag/swipe, keyboard focus, off-screen visibility, reduced
 * motion, or explicit Pause button press (WCAG 2.2.2).
 */
export function initToolsSlider() {
  document.querySelectorAll<HTMLElement>('[data-tools-slider]').forEach(initRail);
}

/** One endless rail; used by the customer-tools cards and the home news cards. */
function initRail(root: HTMLElement) {
  const view = root.querySelector<HTMLElement>('[data-tools-viewport]');
  const track = root.querySelector<HTMLElement>('[data-tools-track]');
  if (!view || !track) return;
  const originals = [...track.children] as HTMLElement[];
  const n = originals.length;
  if (n < 2) return;

  const pad2 = (v: number) => String(v).padStart(2, '0');

  // One hidden copy of the set before and one after the real cards.
  // Demote headings inside decorative clones so document heading outlines never duplicate titles.
  const copy = () =>
    originals.map((li) => {
      const c = li.cloneNode(true) as HTMLElement;
      c.dataset.clone = '';
      c.setAttribute('aria-hidden', 'true');
      c.inert = true;
      c.querySelectorAll('h2, h3, h4').forEach((h) => {
        const span = document.createElement('span');
        span.className = h.className ? `${h.className} news-card__title` : 'news-card__title';
        span.textContent = h.textContent;
        h.replaceWith(span);
      });
      return c;
    });
  track.prepend(...copy());
  track.append(...copy());

  const DRIFT = 30; // px per second
  const IDLE = 900; // ms after an interaction lands before drift resumes
  const ENTRY_CALM = 1800; // ms holding card 01 on the content column after entering view
  const mod = (a: number, m: number) => ((a % m) + m) % m;

  // ---- geometry
  let step = 1; // card width + gap
  let period = 1; // one full set
  let pad = 0; // where a card comes to rest: the left edge of the content column above
  const measure = () => {
    const old = step;
    step = originals[1].offsetLeft - originals[0].offsetLeft || originals[0].offsetWidth;
    period = step * n;
    // measured against the slider itself, which the entrance animation never moves
    const col = root.previousElementSibling as HTMLElement | null;
    if (col) {
      const left = col.getBoundingClientRect().left + parseFloat(getComputedStyle(col).paddingLeft) - root.getBoundingClientRect().left;
      pad = Math.max(0, Math.round(left));
    } else {
      pad = 0;
    }
    return old;
  };

  // ---- controls & readout
  const counterEl = root.querySelector<HTMLElement>('[data-tools-counter]');
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-tools-pause]');

  // ---- state
  const s = { pos: 0 }; // distance travelled, in px; any real number
  let tween: gsap.core.Tween | null = null;
  let goal = 0; // where the running tween lands (kept through a resize)
  let hovering = false;
  let focused = false;
  let dragging = false;
  let visible = false;
  let userPaused = reducedMotion;
  let calmAt = performance.now() + ENTRY_CALM;
  let shown = NaN;
  let activeIdx = -1;

  const syncPauseUi = () => {
    root.classList.toggle('is-paused', userPaused);
    if (!pauseBtn) return;
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    const lbl = userPaused ? pauseBtn.dataset.labelPlay : pauseBtn.dataset.labelPause;
    if (lbl) pauseBtn.setAttribute('aria-label', lbl);
  };
  syncPauseUi();
  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    if (!userPaused) calmAt = performance.now() + 250;
    syncPauseUi();
  });

  const updateCounter = () => {
    if (!counterEl || step <= 0) return;
    const idx = mod(Math.round(s.pos / step), n);
    if (idx === activeIdx) return;
    activeIdx = idx;
    counterEl.textContent = `${pad2(idx + 1)} / ${pad2(n)}`;
  };

  const render = () => {
    if (s.pos === shown) return;
    shown = s.pos;
    track.style.transform = `translate3d(${(pad - period - mod(s.pos, period)).toFixed(2)}px,0,0)`;
    updateCounter();
  };

  const settle = (ms = IDLE) => (calmAt = performance.now() + ms);
  const glide = (to: number, duration = 0.72) => {
    tween?.kill();
    goal = to;
    settle();
    if (reducedMotion) {
      s.pos = to;
      tween = null;
      render();
      return;
    }
    tween = gsap.to(s, {
      pos: to,
      duration,
      ease: 'power3.out',
      onUpdate: render,
      onComplete: () => {
        tween = null;
        settle();
      },
    });
  };
  const snap = (from: number) => glide(Math.round(from / step) * step);

  // ---- step arrows: one card per press, round the loop either way; quick presses add up
  const go = (dir: number) => {
    const from = tween ? goal : s.pos;
    const k = dir > 0 ? Math.floor(from / step + 1e-3) + 1 : Math.ceil(from / step - 1e-3) - 1;
    glide(k * step);
  };
  root.querySelector('[data-tools-prev]')?.addEventListener('click', () => go(-1));
  root.querySelector('[data-tools-next]')?.addEventListener('click', () => go(1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    }
  });

  // ---- drag (mouse) and swipe (touch, pen); vertical page scroll stays with the browser
  let pointer = -1;
  let startX = 0;
  let startY = 0;
  let startPos = 0;
  let lastX = 0;
  let lastT = 0;
  let vel = 0; // px per ms, finger direction
  let swallow = false;
  view.addEventListener('pointerdown', (e) => {
    if (pointer !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointer = e.pointerId; // pressing alone already holds the rail still
    startX = lastX = e.clientX;
    startY = e.clientY;
    startPos = s.pos;
    lastT = e.timeStamp;
    vel = 0;
    swallow = false;
  });
  view.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - startY)) return;
      dragging = swallow = true;
      tween?.kill();
      tween = null;
      startPos = s.pos;
      startX = e.clientX;
      view.classList.add('is-dragging');
      try {
        view.setPointerCapture(e.pointerId);
      } catch {
        /* capture optional */
      }
    }
    const dt = Math.max(1, e.timeStamp - lastT);
    vel = vel * 0.6 + ((e.clientX - lastX) / dt) * 0.4;
    lastX = e.clientX;
    lastT = e.timeStamp;
    s.pos = startPos - (e.clientX - startX);
    render();
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = -1;
    settle();
    if (!dragging) return;
    dragging = false;
    view.classList.remove('is-dragging');
    // a flick carries on a little before landing on the nearest card
    const fresh = e.timeStamp - lastT < 80 ? vel : 0;
    snap(s.pos - fresh * 260);
    setTimeout(() => (swallow = false), 0);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  view.addEventListener(
    'click',
    (e) => {
      if (swallow) {
        e.preventDefault();
        e.stopPropagation();
        swallow = false;
      }
    },
    true,
  );

  // ---- slow drift (always yields to explicit pause, hover, focus, drag, off-screen & reduced motion)
  gsap.ticker.add((_t, dt) => {
    if (!visible || reducedMotion || userPaused) return;
    if (!tween && pointer === -1 && !hovering && !focused && performance.now() > calmAt) {
      s.pos += (DRIFT * Math.min(dt, 64)) / 1000;
    }
    render();
  });
  new IntersectionObserver(
    ([entry]) => {
      const entering = entry.isIntersecting && !visible;
      visible = entry.isIntersecting;
      if (entering) {
        // Hold a whole card neatly aligned with the left column gutter when entering view.
        if (!tween && pointer === -1) {
          s.pos = Math.round(s.pos / step) * step;
          shown = NaN;
          render();
        }
        settle(ENTRY_CALM);
      }
    },
    { threshold: 0.12 },
  ).observe(view);

  // ---- sideways trackpad / shift-wheel scrolling
  let wheelEnd = 0;
  view.addEventListener(
    'wheel',
    (e) => {
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx) return;
      e.preventDefault();
      tween?.kill();
      tween = null;
      s.pos += dx;
      settle();
      render();
      clearTimeout(wheelEnd);
      wheelEnd = window.setTimeout(() => snap(s.pos), 140);
    },
    { passive: false },
  );

  // ---- hover pauses the drift so a card can be read and clicked
  view.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') hovering = true;
  });
  view.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') {
      hovering = false;
      settle();
    }
  });

  // ---- keyboard: a focused card is brought to the resting line; the clipped viewport never scrolls
  view.addEventListener('scroll', () => (view.scrollLeft = 0));
  track.addEventListener('focusin', (e) => {
    focused = true;
    const li = (e.target as HTMLElement).closest('li');
    const i = li ? originals.indexOf(li) : -1;
    if (i < 0) return;
    const base = Math.round((s.pos - i * step) / period) * period;
    glide(base + i * step, 0.6);
  });
  track.addEventListener('focusout', () => {
    focused = false;
    settle();
  });

  // ---- size
  const resize = () => {
    const old = measure();
    if (tween) {
      tween.kill();
      tween = null;
      s.pos = goal;
    }
    s.pos = old > 0 ? (s.pos / old) * step : 0;
    shown = NaN;
    render();
  };
  measure();
  render();
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(originals[0]);
}
