---
name: HTIT — Haiphong Port TIL International Terminal
description: Cinematic industrial identity for a deep-water container terminal, drawn like a harbour blueprint.
colors:
  night-harbour: "#04173a"
  night-rise: "#071e49"
  night-2: "#0b2856"
  night-3: "#143567"
  signal-blue: "#406ab3"
  signal-blue-deep: "#2d559b"
  sand-light: "#e7cf7f"
  sand-glow: "#f1dd9c"
  sand-deep: "#c9a94a"
  fog-grey: "#eef2f7"
  paper: "#ffffff"
  ink-navy: "#0c1a30"
  steel-grey: "#52627a"
  hairline: "#d6dde8"
  hairline-night: "rgba(231, 207, 127, 0.28)"
typography:
  display:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(3.1rem, 1.3rem + 4.6vw, 6.2rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "0.005em"
  headline:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(2.6rem, 1.8rem + 3.4vw, 3.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.005em"
  body:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.14em"
rounded:
  sm: "4px"
  md: "6px"
  pill: "999px"
spacing:
  xs: "0.55rem"
  sm: "0.9rem"
  md: "1.25rem"
  lg: "2rem"
  section: "clamp(4rem, 3rem + 5vw, 7.5rem)"
components:
  button-sand:
    backgroundColor: "{colors.sand-light}"
    textColor: "{colors.night-harbour}"
    rounded: "{rounded.sm}"
    padding: "0.7em 1.3em"
  button-sand-hover:
    backgroundColor: "{colors.sand-glow}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.7em 1.3em"
  chip-tech:
    backgroundColor: "{colors.night-harbour}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.46rem 0.8rem"
  card-news:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.md}"
    padding: "0.9rem"
  card-service:
    backgroundColor: "rgba(255, 255, 255, 0.015)"
    textColor: "{colors.paper}"
    rounded: "0px"
    padding: "1.5rem 1.5rem 1.4rem"
---

# Design System: HTIT

## Overview

**Creative North Star: "The Harbour Blueprint"**

HTIT reads as a working terminal drawn at night: a deep navy ground, hairline rules the way an engineering sheet is ruled, and one warm sand light that stands in for the floodlights over the quay. The 3D vessel hero is the world, not decoration on top of it — every static section has to feel like it belongs to the same operation.

The voice is cinematic and industrial at once. Cinematic comes from scale and contrast: display headlines set tight and large, full-bleed imagery, a camera that moves with the scroll. Industrial comes from measurement: kickers numbered like drawing callouts (`02 · ePort & Dịch vụ`), figures set in tabular numbers, equipment listed with quantities and 1px rules. Nothing is soft, rounded or playful; the interface behaves like equipment on deck.

Density is disciplined. Night surfaces are reserved for the hero and the capability blocks, light sections step between paper and fog, content sits inside a 1240px ruled container, and whitespace is generous enough that the numbers carry the page.

**Key Characteristics:**
- Navy-first, with fog and paper as the only light surfaces
- One warm accent (sand) used as light, never as fill for large areas
- Display type condensed and heavy; body type neutral and quiet
- 1px hairlines and tonal steps do the separating, not borders or shadows at rest
- Motion is scroll-driven and cinematic, with a lite path and a reduced-motion path

## Colors

A night-harbour blue ground with a single sand light and a signal blue reserved for links, kickers and data.

### Primary
- **Night Harbour Navy** (#04173a): the ground of hero, night sections, footer and chip fills; the identity colour before anything else is added.
- **Night Rise** (#071e49): the gradient partner of navy in `.section--night`, always paired with a radial signal-blue bloom at the top-right.
- **Night 2** (#0b2856) / **Night 3** (#143567): the two lift steps used for radial depth inside the preloader and the About-page panel. They are tonal steps of the same navy, never separate colours.

### Secondary
- **Sand Light** (#e7cf7f): the one warm light. Hero title line two, section numbers, accent rules, icon strokes and the `↗` affordances. Never used as a page background.
- **Sand Glow** (#f1dd9c) / **Sand Deep** (#c9a94a): hover lift and shadow-side of the same sand, for gradients and pressed states.

### Tertiary
- **Signal Blue** (#406ab3): links, kickers, hover titles and the focus ring.
- **Signal Blue Deep** (#2d559b): text-weight blue on light surfaces where #406ab3 would be too light. The preloader's blue (`#5b8def`) and gold (`#f4c55c`) are its own pair, not these tokens — see Components.

### Neutral
- **Fog Grey** (#eef2f7): the light section surface and image placeholder.
- **Paper** (#ffffff): cards, inputs and editorial surfaces on fog.
- **Ink Navy** (#0c1a30): body text on light surfaces; never pure black.
- **Steel Grey** (#52627a): secondary text, dates, captions, card excerpts.
- **Hairline** (#d6dde8): 1px rules on light surfaces.
- **Hairline Night** (rgba(231, 207, 127, 0.28)): 1px rules on navy, a sand-tinted line rather than a grey one.

### Named Rules
**The One Light Rule.** Sand is the only warm hue in the system. A second warm colour (orange, amber, gold-brown) reads as a different port and is banned; warmth enters through sand or not at all.

**The Ruled Surface Rule.** Separation on light surfaces is a 1px `--line` rule or a step from fog to paper — never a thick border, never a shadow at rest.

## Typography

**Display Font:** Big Shoulders Display (with Arial Narrow)
**Body Font:** Be Vietnam Pro (with system-ui)

**Character:** A condensed American-industrial display face against a neutral humanist body. The pairing is deliberately unequal: headlines shout in a straight line, body copy stays quiet and legible in Vietnamese diacritics.

### Hierarchy
- **Display** (800, `clamp(3.1rem, 1.3rem + 4.6vw, 6.2rem)`, 0.98): hero title lines. Monumental figures (`750 m`, `47 ha`, `2025`) use `--step-7`, `clamp(3.6rem, 1.6rem + 8vw, 7.6rem)`.
- **Headline** (800, `clamp(2.6rem, 1.8rem + 3.4vw, 3.25rem)`, 1.0): section h2s and the news lead title.
- **Title** (600, 1.08rem, 1.4): card titles and list headings — body face, not display.
- **Body** (400, 1.0625rem, 1.65): paragraphs, 30em max measure in hero copy, 72ch in prose.
- **Label** (700, 0.78rem, 0.14em, uppercase): section kickers, card kinds, dates and equipment notes.

### Named Rules
**The Condensed Headline Rule.** Headlines and figures use Big Shoulders at 800 with line-height ≤ 1.0. Body copy never uses the display face. The one small display size allowed is the 1rem index numeral on service tiles (`01`–`08`); everything else in the display face is 1.65rem or larger.

**The Kicker Rule.** Editorial sections are numbered in source order (`01 · Tổng quan` … `05 · Tin tức & Sự kiện`) and open with that kicker in signal blue, preceded by a 24px rule in sand deep. The hero, the key-figures strip and the shipping-lines strip are unnumbered and carry no kicker.

## Layout

A 1240px ruled container (`.wrap`) with a `clamp(1rem, 0.4rem + 2.6vw, 2.5rem)` gutter, under a fixed 72px header whose own wrap widens to 1400px so the controls sit closer to the edge. Sections breathe with `clamp(4rem, 3rem + 5vw, 7.5rem)` block padding. The home hero is a 520vh scroll stage with the copy pinned inside it for the whole journey.

Composition is asymmetric by default: hero copy occupies the left 54rem while the 3D stage runs full-bleed; the news block splits 1.1fr / 1fr with a featured card beside a 2×2 list; the service grid is 4-up of separated tiles with a gap, collapsing to 2-up at 900px and a stacked row layout at 600px. Breakpoints in use: 1180, 1060 (header collapses to the menu sheet), 1000, 960 (news to one column), 900 (grids to 2-up, split heads), 860, 760, 640, 600 and 560 (cards to horizontal rows).

**The Reserved Night Rule.** Night is reserved for the hero, the key-figures strip and the two capability sections (services, location). Every other content section sits on paper or fog. Consecutive night blocks are joined by a 1px sand-tinted rule rather than a gap; light sections step between paper and fog where a block begins.

### Dossier sheet (2026)

The static content below the hero is one continuous terminal dossier, not a series of unrelated blocks. Every `.section` increments a sheet counter rendered as an oversized outlined numeral in the section's top padding; light sections carry a 56px hairline grid that fades at the section edges; section heads open with a 1px rule and use a 1.35fr / 0.65fr split on desktop; a vertical `HTIT · PORT DOSSIER` label sits outside the wrap at 1200px and above. The customer-service block is a two-column manifest of ruled rows — icon plate, display label, tabular index, arrow — rather than a card grid.

## Elevation & Depth

Structural on chrome, state-driven on content. Header controls (language switch, ePort) are physically raised surfaces: a skewed face with a persistent `0 6px 14px -4px rgba(4, 23, 58, 0.45)` drop and an inset top highlight, because they sit over live imagery. Content cards are flat at rest and lift only when touched, with a wide soft shadow that reads as distance rather than a glow.

### Shadow Vocabulary
- **Chrome raised** (`0 6px 14px -4px rgba(4, 23, 58, 0.45)` + `inset 0 1px 0 rgba(255,255,255,0.55)`): language switch and ePort face at rest.
- **Chrome hover** (`0 10px 20px -5px rgba(4, 23, 58, 0.55)`): same controls on hover/focus.
- **Card lift, news card** (`0 20px 44px -28px rgba(4, 23, 58, 0.24)`): list cards on hover.
- **Card lift, featured** (`0 24px 52px -30px rgba(4, 23, 58, 0.28)`): the large news lead on hover.
- **Tile lift** (`0 22px 40px -28px rgba(0, 0, 0, 0.95)`): dark service tiles on hover.

### Named Rules
**The Flat At Rest Rule.** Content surfaces have no shadow until hover or focus. If a card looks raised while idle, it is wrong.

**The Light Source Rule.** Every shadow is warm-neutral navy, thrown downward; no coloured glows except the sand drop-shadow on a hovered icon.

## Shapes

Square by default: 4px on buttons, inputs and chips, 6px on news cards and the news lead, **0px on the dark service tiles** — their edge is a plain 1px sand-tinted rule. The one expressive form is the **chamfer**: header controls are parallelograms produced by `transform: skewX(-18deg)` on a pseudo-element face, with contents un-skewed, echoing a signboard cut rather than a rounded pill. Circles appear only as 6–8px status dots, flag discs and the play control — never as avatar or badge geometry.

**The No Pill Rule.** Buttons, chips and cards never take a full-radius pill or a radius above 8px; the service tiles stay perfectly square. The chamfer is the only allowed flourish.

## Components

### Buttons
- **Shape:** 4px radius, 1px border matching its fill (ghost uses `currentColor`), 48px minimum height.
- **Sand (primary):** sand background, night text, `0.7em 1.3em` padding; hover steps to `#f1dd9c`.
- **Ghost (secondary):** transparent, `currentColor` border and label, 8% white wash on hover over dark, 8% blue wash on light.
- **Link arrow:** blue, 600 weight, transparent 1px underline that appears on hover; the arrow slides 3px.
- **Hover / Focus:** colour or wash only; no scale, no lift. Focus visible is a 2px outline in the surface's opposite tone.

### Chips
- **Style:** night fill, white label, 4px radius, 1px `rgba(4,23,58,0.14)` border, 0.88rem/600 with a 6px sand dot.
- **State:** static (technology list); no selected state exists.

### Cards / Containers
- **Corner Style:** 6px for news cards and the featured lead, 0px for service tiles.
- **Background:** paper on fog for editorial cards; `rgba(255,255,255,0.015)` on navy for service tiles.
- **Shadow Strategy:** flat at rest, card lift on hover (see Elevation).
- **Border:** 1px hairline (`--line`) on news; 1px `--line-dark` on service tiles, turning sand at 45% with a −4px lift on hover.
- **Internal Padding:** 0.9rem on news cards, 1.5rem / 1.4rem on service tiles (184px minimum height, 2.75rem gap between icon and label), 1.5–1.7rem on the featured body.

### Inputs / Fields
- **Style:** paper fill, 1px `#b9c4d4` border, 4px radius, 50px minimum height, 1rem text.
- **Focus:** border shifts to signal blue plus a 3px `rgba(64, 106, 179, 0.25)` ring; the native outline is removed only when the ring is present.
- **Error:** border `#b3261e` via `aria-invalid`, message at 0.85rem in the same red.

### Navigation
- Fixed 72px header, transparent over the hero; once scrolled it fades in `rgba(4, 23, 58, 0.97)` behind a 1px `--line-dark` line. Links are 500 weight, 0.94rem, `rgba(255,255,255,0.86)`, brightening to white on hover, with the current page marked by an inset 2px sand underline. No backdrop blur — the backdrop is a solid pseudo-element so it can fade.
- Below 1060px the links collapse into a full-height navy sheet opened from the menu toggle; the language switch and ePort remain visible as chamfered controls.

### Preloader (signature)
A two-logo convergence: Port of Hai Phong and TIL discs are drawn together across a dotted energy bridge over a navy radial, then resolve into the HTIT mark. It runs on its own two-light palette — `#5b8def` (blue) and `#f4c55c` (gold) — not the page tokens, and caps itself at 3.8s on the 3D hero and 3.4s on static pages. Reduced motion shows the resolved logo without the journey.

### Hero stage (signature)
A full-viewport 3D terminal scene behind the copy, driven by scroll progress through five camera stations (fairway, quay, yard, barge, gate). The headline advances with the camera, the station rail on the right tracks progress, and a lite renderer plus `prefers-reduced-motion` fallback replace the journey with a static frame.

## Do's and Don'ts

### Do:
- **Do** keep the ground navy-first and let fog/paper appear only as deliberate light sections.
- **Do** use Big Shoulders 800 with line-height ≤ 1.0 for every headline and figure.
- **Do** open editorial sections with a numbered kicker and a 24px sand-deep rule.
- **Do** separate with 1px hairlines (`--line`, `--line-dark`) or tonal steps.
- **Do** give every card a hover state, kept subtle: a 3-4px lift, a border shift or an image scale under 4%.
- **Do** keep sand to accent duty: rules, numbers, icon strokes, single CTAs.
- **Do** number editorial sections in source order and keep the hero, key figures and shipping-lines strips unnumbered.

### Don't:
- **Don't** introduce a second warm hue; sand is the only one.
- **Don't** round corners above 8px or build pill buttons and pill cards; service tiles stay square.
- **Don't** use pure black (`#000`) for text or ground; the darkest value is Night Harbour Navy.
- **Don't** put shadows on content surfaces at rest.
- **Don't** set body copy in the display face.
- **Don't** add decorative gradients outside the established ones: the night radial bloom, the sand chamfer face and the preloader's blue/gold radial.
