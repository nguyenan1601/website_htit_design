# Inner routes — the instrument layer

The home page keeps its 3D port and preloader. Every other route now shares a lighter,
operational motion language built around the terminal's own instruments.

## What was added

- **Hero arrival** — `PageHero` gained `meta` (live read-outs), a surveyor ruler, corner
  crosshairs, an animated scroll cue and a sand scan sweep. Copy is primed in the document
  head and released by `initHeroArrival`, with a 2.6 s no-script fallback; the photo settles
  from 1.075 via CSS. No flash of the final state.
- **Surveyor rail** — `src/scripts/route-motion.ts` builds a fixed left rail on routes with
  three or more `section[id]` landmarks. Ticks track reading position, labels appear on
  hover/focus, and clicks offset themselves for the sticky chrome.
- **Progress beam** — a 2 px sand beam under the header on every inner route; article routes
  swap it for the longer reading beam.
- **Live indexes** — news, tariffs and guides carry a search console with accent-folded
  search, live counts, GSAP re-flow and a real empty state. `/` focuses the search.
- **Services journey dock** — four stages on a sticky track, a container marker that follows
  the active stage, per-stage service counts and scroll-synced active states.
- **Contact desk** — team router that addresses the message form and highlights the matching
  direct line, copy-to-clipboard hotlines, completion meter, map card and directions.
- **About** — a wheel-stepped dossier stage: six full-bleed scenes that swap with a clip reveal
  and a sand scan line, survey annotations, a numbered edge index and live read-outs. The page
  takes over at the last scene; below it sit the count-up figures, the scroll-filled milestone
  track and the section rail. `[data-header-hold]` keeps the header transparent until the stage
  is scrolled past.
- **Library / Careers / Reports** — stacked reel card, animated tab switches, expandable
  report briefs and application notes.
- **Post** — reading beam, share-link copy and a generated TOC when the body has headings.
- **404** — a misrouted-container scene with pointer tilt, route shortcuts and no floating
  contact button covering the last link.

## Verification

```bash
npm run build                 # 142 pages, complete
node scripts/check-overflow.mjs /dich-vu/   # 390 px, no findings
node scripts/qa-interactions.mjs            # search/sort/journey/router/tabs, 0 console errors
node scripts/qa-smoke.mjs                   # 15 routes + menu + "/" + counters
node scripts/qa-reduced.mjs                 # reduced-motion path, no errors
node scripts/perf.mjs /dich-vu 1440 900     # median 10.0 ms, p95 10.1 ms, no long tasks
```

Reduced motion is an explicit path: no Lenis, no hero tween, no spotlight/magnetic handlers;
counters show their final value and the rail/dock stay usable. The solid header is fully
opaque, the surveyor rail only appears after the hero, and above-the-fold content is never
hidden after paint.
