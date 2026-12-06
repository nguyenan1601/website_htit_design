/**
 * The preloader's score, synthesised with Web Audio: nothing to download. Cue times mirror the CSS
 * timeline in global.css (0.7 s glide, 1.8 s link, 2.9–4.0 s merge, 4.0 s flash, 4.15 s mark,
 * 6.4 s exit + 0.7 s fade).
 *
 * Sound is on by default, with no control on the curtain. Browsers still decide when a page may make
 * sound: it plays straight away where autoplay is allowed (for instance arriving from another page of
 * the site), and otherwise from the visitor's first tap, click or key press, joining the visuals at
 * that moment.
 */
const EXIT = 6.4;
const FADE = 0.7;

type Win = Window & {
  __htitPreloaderStart?: number;
  webkitAudioContext?: typeof AudioContext;
};
type Out = { dry: AudioNode; wet: AudioNode };

export function initPreloaderSound() {
  const pre = document.querySelector<HTMLElement>('[data-preloader]');
  const w = window as Win;
  const Ctx = window.AudioContext ?? w.webkitAudioContext;
  if (!pre || !Ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = w.__htitPreloaderStart ?? performance.now();
  const elapsed = () => (performance.now() - t0) / 1000;
  if (elapsed() > EXIT - 0.6) return;

  let ctx: AudioContext | null = null;
  let started = false;
  let closed = false;
  const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
  const unlisten = () => gestures.forEach((t) => window.removeEventListener(t, unlock, true));

  const begin = () => {
    if (started || closed || !ctx || ctx.state !== 'running' || elapsed() > EXIT) return;
    started = true;
    score(ctx, elapsed());
    unlisten();
  };

  // Create AudioContext only once the document has seen user activation (e.g. navigating from an
  // inner page or on the first tap/click/key press), avoiding console autoplay warnings on fresh loads.
  const unlock = () => {
    if (started || closed || elapsed() > EXIT) return;
    try {
      if (!ctx) ctx = new Ctx();
    } catch {
      unlisten();
      return;
    }
    if (ctx.state === 'running') begin();
    else ctx.resume().then(begin, () => {});
  };

  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } }).userActivation;
  if (ua?.hasBeenActive) unlock();
  if (!started) gestures.forEach((t) => window.addEventListener(t, unlock, true));

  // the curtain is gone by EXIT + FADE: stop listening and release the audio device just after
  setTimeout(
    () => {
      closed = true;
      unlisten();
      ctx?.close().catch(() => {});
    },
    (EXIT + FADE - elapsed() + 0.5) * 1000,
  );
}

/** Schedules every cue still ahead of `e` seconds into the preloader. */
function score(ctx: AudioContext, e: number) {
  const now = ctx.currentTime;
  // audio-clock time of preloader second s; a cue a few ms late plays now (Web Audio rejects past or
  // negative times, which happens on a fresh context whose clock is still at 0)
  const at = (s: number) => Math.max(now, now - e + s);
  const ahead = (s: number) => now - e + s >= now - 0.03;

  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(0.55, now + 0.2);
  master.gain.setValueAtTime(0.55, Math.max(now + 0.2, at(EXIT)));
  master.gain.linearRampToValueAtTime(0, at(EXIT + FADE));

  // one shared hall so every voice sits in the same space
  const verb = ctx.createConvolver();
  verb.buffer = hall(ctx, 2.8);
  const wetGain = ctx.createGain();
  wetGain.gain.value = 0.4;
  verb.connect(wetGain).connect(master);
  const out: Out = { dry: master, wet: verb };

  // the partners glide in from each side and settle
  if (ahead(0)) {
    whoosh(ctx, out, at(0.02), 0.8, -0.95, -0.4);
    whoosh(ctx, out, at(0.07), 0.8, 0.95, 0.4);
  }
  if (ahead(0.68)) {
    bell(ctx, out, at(0.7), 440, 0.09, -0.4);
    bell(ctx, out, at(0.76), 659.25, 0.07, 0.4);
  }
  // the bridge meets in the core
  if (ahead(1.78)) {
    bell(ctx, out, at(1.8), 880, 0.1, 0);
    bell(ctx, out, at(1.87), 1318.5, 0.06, 0);
  }
  // the spiral into the core, cut by the flash
  if (e < 4) riser(ctx, out, Math.max(now, at(2.9)), at(4));
  if (ahead(4)) {
    boom(ctx, out, at(4));
    shimmer(ctx, out, at(4.03));
  }
  // the HTIT mark: a warm D major chord that rings out with the curtain
  if (ahead(4.15)) pad(ctx, out, at(4.15), at(EXIT + FADE));
  if (ahead(4.9)) bell(ctx, out, at(4.92), 1174.66, 0.045, 0);
}

/* ------------------------------------------------------------------ voices */
let noiseCache: AudioBuffer | null = null;
function noise(ctx: AudioContext) {
  if (noiseCache && noiseCache.sampleRate === ctx.sampleRate) return noiseCache;
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (noiseCache = b);
}

/** Stereo impulse response: decaying noise, a touch darker in the tail. */
function hall(ctx: AudioContext, seconds: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const k = i / len;
      lp += (Math.random() * 2 - 1 - lp) * (0.6 - 0.45 * k);
      d[i] = lp * Math.pow(1 - k, 3);
    }
  }
  return b;
}

function pan(ctx: AudioContext, from: number, to = from, t = 0, dur = 0) {
  const p = ctx.createStereoPanner();
  p.pan.setValueAtTime(from, t);
  if (dur > 0) p.pan.linearRampToValueAtTime(to, t + dur);
  return p;
}

/** Filtered air sweeping past, panned along the disc's path. */
function whoosh(ctx: AudioContext, out: Out, t: number, dur: number, from: number, to: number) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(320, t);
  bp.frequency.exponentialRampToValueAtTime(2200, t + dur * 0.55);
  bp.frequency.exponentialRampToValueAtTime(700, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.2, t + dur * 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = pan(ctx, from, to, t, dur);
  src.connect(bp).connect(g).connect(p);
  p.connect(out.dry);
  p.connect(out.wet);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

/** Glassy bell: a fundamental plus two inharmonic partials that die away faster. */
function bell(ctx: AudioContext, out: Out, t: number, f: number, level: number, side: number) {
  const p = pan(ctx, side, side, t);
  p.connect(out.dry);
  p.connect(out.wet);
  for (const [ratio, amp, decay] of [
    [1, 1, 2.4],
    [2.756, 0.28, 1.3],
    [5.404, 0.09, 0.7],
  ]) {
    const o = ctx.createOscillator();
    o.frequency.value = f * ratio;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level * amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(p);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

/** Rising tone and air as the partners spiral in; it stops dead on the flash. */
function riser(ctx: AudioContext, out: Out, t: number, end: number) {
  const dur = end - t;
  if (dur < 0.05) return;
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(440, end);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.exponentialRampToValueAtTime(3200, end);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.09, end - 0.02);
  g.gain.linearRampToValueAtTime(0, end + 0.03);
  o.connect(lp).connect(g);
  g.connect(out.dry);
  g.connect(out.wet);
  o.start(t);
  o.stop(end + 0.05);

  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(1200, t);
  hp.frequency.exponentialRampToValueAtTime(5000, end);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.exponentialRampToValueAtTime(0.07, end - 0.02);
  ng.gain.linearRampToValueAtTime(0, end + 0.03);
  n.connect(hp).connect(ng).connect(out.wet);
  n.start(t);
  n.stop(end + 0.05);
}

/** A soft, deep impact under the flash. */
function boom(ctx: AudioContext, out: Out, t: number) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.55, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
  o.connect(g);
  g.connect(out.dry);
  g.connect(out.wet);
  o.start(t);
  o.stop(t + 1.8);

  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.22, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  n.connect(lp).connect(ng).connect(out.dry);
  n.start(t);
  n.stop(t + 0.55);
}

/** High D-major sparkle scattering out of the flash. */
function shimmer(ctx: AudioContext, out: Out, t: number) {
  [2349.3, 2959.96, 3520, 4698.6, 3135.96].forEach((f, i) => {
    const s = t + i * 0.045;
    const o = ctx.createOscillator();
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.022, s + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6 + i * 0.2);
    const p = pan(ctx, (i % 2 ? 1 : -1) * 0.5);
    o.connect(g).connect(p).connect(out.wet);
    p.connect(out.dry);
    o.start(s);
    o.stop(s + 2.6);
  });
}

/** Warm pad: detuned saws through an opening low-pass, swelling in and releasing with the curtain. */
function pad(ctx: AudioContext, out: Out, t: number, end: number) {
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.4;
  lp.frequency.setValueAtTime(380, t);
  lp.frequency.exponentialRampToValueAtTime(1500, t + 1.4);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.05, t + 0.9);
  g.gain.setValueAtTime(0.05, Math.max(t + 0.9, end - 1.2));
  g.gain.linearRampToValueAtTime(0, end);
  lp.connect(g);
  g.connect(out.dry);
  g.connect(out.wet);
  for (const f of [146.83, 220, 293.66, 369.99, 440]) {
    for (const cents of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = cents;
      o.connect(lp);
      o.start(t);
      o.stop(end + 0.05);
    }
  }
}
