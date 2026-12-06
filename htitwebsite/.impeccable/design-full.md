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
  container-blue: "#2d559b"
  stencil-white: "#f4f1e8"
  container-ground: "#f6f3ec"
  container-rule: "#cfc8b6"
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
  title:
    fontFamily: "Be Vietnam Pro, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 600
    lineHeight: 1.4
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
  stencil-masthead:
    fontFamily: "Big Shoulders Stencil Display, Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "clamp(4rem, 2rem + 6vw, 8rem)"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "0.01em"
  stencil-code:
    fontFamily: "Big Shoulders Stencil Display, Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 800
    letterSpacing: "0.08em"
    fontFeature: "tnum"
  marking-label:
    fontFamily: "Big Shoulders Display, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    letterSpacing: "0.05em"
rounded:
  square: "0px"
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
    rounded: "{rounded.square}"
    padding: "1.5rem 1.5rem 1.4rem"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-navy}"
    rounded: "{rounded.sm}"
    height: "50px"
  cx-wall:
    backgroundColor: "{colors.container-blue}"
    textColor: "{colors.stencil-white}"
    rounded: "{rounded.square}"
  cx-plate:
    backgroundColor: "transparent"
    textColor: "{colors.stencil-white}"
    typography: "{typography.marking-label}"
    rounded: "{rounded.square}"
    padding: "0.6rem 1.25rem"
  cx-code:
    textColor: "{colors.container-blue}"
    typography: "{typography.stencil-code}"
  cx-stamp:
    backgroundColor: "transparent"
    textColor: "{colors.night-harbour}"
    rounded: "{rounded.square}"
    padding: "0.12em 0.5em"
  cx-chip:
    backgroundColor: "transparent"
    textColor: "{colors.night-harbour}"
    typography: "{typography.marking-label}"
    rounded: "{rounded.square}"
    padding: "0.4rem 0.9rem"
    height: "44px"
  cx-chip-active:
    backgroundColor: "{colors.night-harbour}"
    textColor: "{colors.stencil-white}"
  cx-button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.night-harbour}"
    typography: "{typography.marking-label}"
    rounded: "{rounded.square}"
    padding: "0.6rem 1.4rem"
    height: "48px"
  cx-button-outline-hover:
    backgroundColor: "{colors.night-harbour}"
    textColor: "{colors.stencil-white}"
---

# Design System: HTIT

## Overview

**Creative North Star: "The Harbour Blueprint"**

HTIT reads as a working terminal drawn at night: a deep navy ground, hairline rules the way an engineering sheet is ruled, and one warm sand light that stands in for the floodlights over the quay. The 3D vessel hero is the world, not decoration on top of it — every static section has to feel like it belongs to the same operation.

The voice is cinematic and industrial at once. Cinematic comes from scale and contrast: display headlines set tight and large, full-bleed imagery, a camera that moves with the scroll. Industrial comes from measurement: figures set in tabular numbers, equipment listed with quantities and 1px rules, an oversized outlined sheet numeral per section. Nothing is soft, rounded or playful; the interface behaves like equipment on deck.

Density is disciplined. Night surfaces are reserved for the hero, the opening bands and the capability blocks, light sections step between paper and fog, content sits inside a 1240px ruled container, and whitespace is generous enough that the numbers carry the page.

**Container Marking (news surface, scoped).** The news index and story pages (`NewsList`, `PostView`) are a scoped sub-world of the blueprint, not a replacement for it: the frame is the side of an HTIT container. A ribbed container-blue wall carries a stencilled masthead and a door plate of figures; every story carries an ISO-6346-style marking (owner prefix `HTIT`, the publishing date as `YYMMDD`, a boxed check digit); state is stencilled on as a stamp, never signalled by a hue; the list hangs off one continuous dated rail. The reading column inside stays calm in the site's body face on a warm container-white ground. Every other page keeps the navy/sand identity.

**Key Characteristics:**
- Navy-first, with fog and paper as the only light surfaces site-wide
- One warm accent (sand) used as light, never as fill for large areas
- Display type condensed and heavy; body type neutral and quiet
- 1px hairlines and tonal steps do the separating on blueprint surfaces, not borders or shadows at rest
- Motion is scroll-driven and cinematic, with a lite path and a reduced-motion path
- The news surface swaps navy for container blue and hairlines for stencil-weight 2–3px rules, in one ink plus stencil white

## Colors

A night-harbour blue ground with a single sand light and a signal blue reserved for links and data; the news surface adds a container-blue wall, a stencil white and a warm container ground.

### Primary
- **Night Harbour Navy** (#04173a): the ground of hero, night sections, opening bands, footer and chip fills; the identity colour before anything else is added. On the news surface it is the ink: rails, outlines, active chips.
- **Night Rise** (#071e49): the gradient partner of navy in night sections, always paired with a radial signal-blue bloom at the top-right.
- **Night 2** (#0b2856) / **Night 3** (#143567): the two lift steps used for radial depth inside the preloader and the About-page panel. Tonal steps of the same navy, never separate colours.

### Secondary
- **Sand Light** (#e7cf7f): the one warm light. Hero title line two, section numbers, accent rules, icon strokes and the `↗` affordances; on the news wall it sets the `& SỰ KIỆN` line, the code line and the story code. Never a page background.
- **Sand Glow** (#f1dd9c) / **Sand Deep** (#c9a94a): hover lift and shadow-side of the same sand, for gradients and pressed states.

### Tertiary
- **Signal Blue** (#406ab3): links, hover titles and the focus ring on blueprint surfaces.
- **Signal Blue Deep** (#2d559b): text-weight blue on light surfaces where #406ab3 would be too light. The preloader's blue (`#5b8def`) and gold (`#f4c55c`) are its own pair, not these tokens.

### Container Marking (news surface only)
- **Container Blue** (#2d559b): the ribbed wall behind the news masthead, the post header and the "next container" band; also the story codes, year markers and the check-digit fill on hover. Same value as Signal Blue Deep, held as its own token (`--cx-blue`) so the surface can move independently.
- **Stencil White** (#f4f1e8): every mark painted on the wall — masthead, door plate, crumbs at 82% — and the light text on navy fills inside the news surface. Warm off-white, never pure white on the wall.
- **Container Ground** (#f6f3ec): the warm container-white ground of the news yard, the reading column and the related list, replacing fog on this surface.
- **Container Rule** (#cfc8b6): the 1px row rule between stories and the gauge track; the warm counterpart of Hairline.

### Neutral
- **Fog Grey** (#eef2f7): the light section surface and image placeholder.
- **Paper** (#ffffff): cards, inputs and editorial surfaces on fog; row hover tint on the container ground.
- **Ink Navy** (#0c1a30): body text on light surfaces; never pure black.
- **Steel Grey** (#52627a): secondary text, dates, captions, read-story titles.
- **Hairline** (#d6dde8): 1px rules on light surfaces.
- **Hairline Night** (rgba(231, 207, 127, 0.28)): 1px rules on navy, a sand-tinted line rather than a grey one.

### Named Rules
**The One Light Rule.** Sand is the only warm hue in the system. A second warm colour (orange, amber, gold-brown) reads as a different port and is banned; warmth enters through sand or not at all. The container surface's warm whites are neutrals, not a second accent.

**The Ruled Surface Rule.** On blueprint surfaces, separation is a 1px `--line` rule or a step from fog to paper — never a thick border, never a shadow at rest. The container-marking surface is the scoped exception: its rules are stencil weight (see Shapes).

**The One Ink Rule.** The news surface uses one ink — container blue on the wall, navy on the ground — plus stencil white, with sand as the single accent. State is a mark (a stamp, a strike), never a colour.

## Typography

**Display Font:** Big Shoulders Display (with Arial Narrow)
**Body Font:** Be Vietnam Pro (with system-ui)
**Stencil Font (news surface):** Big Shoulders Stencil Display (with Big Shoulders Display), loaded at 700–900 alongside the display face

**Character:** A condensed American-industrial display face against a neutral humanist body. The pairing is deliberately unequal: headlines shout in a straight line, body copy stays quiet and legible in Vietnamese diacritics. The stencil cut of the same family is reserved for things painted on a box.

### Hierarchy
- **Display** (800, `clamp(3.1rem, 1.3rem + 4.6vw, 6.2rem)`, 0.98): hero title lines. Monumental figures (`750 m`, `47 ha`, `2025`) use `clamp(3.6rem, 1.6rem + 8vw, 7.6rem)`. Opening-band titles run `clamp(3rem, 1rem + 5vw, 6rem)` at 0.95.
- **Headline** (800, `clamp(2.6rem, 1.8rem + 3.4vw, 3.25rem)`, 1.0): section h2s.
- **Title** (600, 1.08rem, 1.4): card titles and list headings — body face, not display. News row titles sit at 1.05rem/600.
- **Body** (400, 1.0625rem, 1.65): paragraphs, 30em max measure in hero copy, 68–72ch in prose.
- **Label** (700, 0.78rem, 0.14em, uppercase): card kinds, dates and equipment notes.
- **Stencil Masthead** (900, `clamp(4rem, 2rem + 6vw, 8rem)`, 0.82, uppercase): the one word `TIN TỨC` on the news wall; letters spray on one by one.
- **Stencil Code** (800, 1.35rem in rows, up to 1.9rem on the lead, 0.08em, tabular): story markings, the per-section counts, list counts and the remaining-stories count.
- **Marking Label** (Big Shoulders Display 800, 1rem, 0.05–0.06em, uppercase): door-plate keys, section chips and the outline buttons of the news surface.

### Named Rules
**The Condensed Headline Rule.** Headlines and figures use Big Shoulders at 800 with line-height ≤ 1.0 (story h1s and lead titles may open to 1.05 for Vietnamese stacks). Body copy never uses the display face. Outside the news surface the display face stays at 1.65rem or larger, except the 1rem index numeral on service tiles; on the news surface it also sets uppercase marking labels at 1rem.

**The Painted Mark Rule.** The stencil face sets only what would be painted on a container: the masthead word, markings, counts and stamps. It never sets a sentence, a title or a paragraph, and it never leaves the news surface.

## Layout

A 1240px ruled container (`.wrap`) with a `clamp(1rem, 0.4rem + 2.6vw, 2.5rem)` gutter, under a fixed 72px header whose own wrap widens to 1400px. Sections breathe with `clamp(4rem, 3rem + 5vw, 7.5rem)` block padding. The home hero is a 520vh scroll stage with the copy pinned inside it.

Composition is asymmetric by default: hero copy occupies the left 54rem while the 3D stage runs full-bleed; the service grid is 4-up of separated tiles, collapsing to 2-up at 900px and stacked rows at 600px. Breakpoints in use: 1180, 1100, 1060 (header collapses to the menu sheet), 1000, 960, 900, 860, 760, 640, 600 and 560.

**Opening band.** Inner index pages (services, library, guides) open with a low photographic band: a navy-washed photograph under a left-to-right and top/bottom navy gradient, breadcrumb, a display title and one line of lead, with an optional aside at the band's foot so the page's own content starts inside the first screen.

**Dossier sheet.** The static content below the hero is one continuous terminal dossier. Every section increments a sheet counter rendered as an oversized outlined numeral in its top padding; light sections carry a 56px hairline grid that fades at the edges; section heads open with a 1px rule on a 1.35fr / 0.65fr split; a vertical `HTIT · PORT DOSSIER` label sits outside the wrap at 1200px and above.

**Container yard (news).** The wall is a two-column grid, copy left and a 280–360px door plate right, aligned to the foot, about 330–380px tall under the header. Below it, the yard on container ground splits 5fr / 7fr: a sticky lead story left, chips, search and the dated rail right. The rail is a 3px navy top rule and a 2px vertical line set at a 9.5rem code column; each story is a tick on the line, each year a 14px square marker with the year stencilled beside it. The story page keeps the wall, then a rail / reading column / contents grid on container ground that drops the contents column when a story has no headings. Below 960px everything stacks and the plate caps at 420px; below 640px the code column collapses to the line itself and the plate becomes a 2-up grid.

**The Reserved Night Rule.** Night is reserved for the hero, the opening bands, the key-figures strip and the two capability sections (services, location). Every other content section sits on paper or fog. Consecutive night blocks are joined by a 1px sand-tinted rule; light sections step between paper and fog where a block begins. On the news surface container blue takes night's role for the wall and the next-story band.

**The Dated Rail Rule.** Lists of stories (the news index and the related list) hang off one continuous dated line, newest first, with year markers on the line; they are never laid out as a card grid.

## Elevation & Depth

Structural on chrome, state-driven on content. Header controls (language switch, ePort) are physically raised: a skewed face with a persistent navy drop and an inset top highlight, because they sit over live imagery. Content cards are flat at rest and lift only when touched, with a wide soft shadow that reads as distance. The news surface carries no shadows at all: its depth is the corrugation, painted flat as two tones with hard edges and no simulated light.

### Shadow Vocabulary
- **Chrome raised** (`0 6px 14px -4px rgba(4, 23, 58, 0.45)` + `inset 0 1px 0 rgba(255,255,255,0.55)`): language switch and ePort face at rest.
- **Chrome hover** (`0 10px 20px -5px rgba(4, 23, 58, 0.55)`): same controls on hover/focus.
- **Card lift, news card** (`0 20px 44px -28px rgba(4, 23, 58, 0.24)`): home news cards on hover.
- **Card lift, featured** (`0 24px 52px -30px rgba(4, 23, 58, 0.28)`): the large home news lead on hover.
- **Tile lift** (`0 22px 40px -28px rgba(0, 0, 0, 0.95)`): dark service tiles on hover.

### Named Rules
**The Flat At Rest Rule.** Content surfaces have no shadow until hover or focus. If a card looks raised while idle, it is wrong.

**The Light Source Rule.** Every shadow is warm-neutral navy, thrown downward; no coloured glows except the sand drop-shadow on a hovered icon.

**The Painted Ribs Rule.** The container wall's corrugation is a flat repeat — 26px clear, 18px of navy at 16% — with hard edges. No gradient shading, highlight or shadow simulates the steel.

## Shapes

Square by default: 4px on buttons, inputs, chips and story covers, 6px on home news cards, 0px on the dark service tiles — their edge is a plain 1px sand-tinted rule. The one expressive blueprint form is the chamfer: header controls are parallelograms from a `skewX(-18deg)` face with contents un-skewed, a signboard cut rather than a rounded pill. Circles appear only as 6–8px status dots, flag discs and the play control.

The container-marking surface is perfectly square (0px) and stencil-weighted: the door plate is a 3px border with 1px rows at 35% of its ink; chips, outline buttons, the search field and the arrow boxes are 2px navy outlines; the rail top rule is 3px; the check digit is a 2px box; stamps are 3px borders rotated −5°. An expired marking is struck through by a 0.16em bar rotated −4°.

**The No Pill Rule.** Buttons, chips and cards never take a full-radius pill or a radius above 8px; service tiles and every container-marking element stay perfectly square. The chamfer is the only blueprint flourish; the stamp's tilt is the only container flourish.

## Components

### Buttons
- **Shape:** 4px radius, 1px border matching its fill (ghost uses `currentColor`), 48px minimum height.
- **Sand (primary):** sand background, night text, `0.7em 1.3em` padding; hover steps to sand glow.
- **Ghost (secondary):** transparent, `currentColor` border and label, 8% white wash on hover over dark, 8% blue wash on light.
- **Link arrow:** blue, 600 weight, transparent 1px underline that appears on hover; the arrow slides 3px.
- **Container outline (news):** square, 2px navy outline, marking-label type, 48px minimum; hover fills navy with stencil-white text and the arrow slides 4px. The remaining count sits inside in the stencil face.

### Chips
- **Tech chip:** night fill, white label, 4px radius, 1px `rgba(4,23,58,0.14)` border, 0.88rem/600 with a 6px sand dot; static.
- **Section chip (news):** square 2px navy outline, marking-label type, 44px minimum, stencil count at 75%. The navy fill rises from the floor like a box lifted into place: 30% on hover, full when pressed (`aria-pressed`), 0.97 scale on press. One chip move re-lays the whole list.

### Cards / Containers
- **Corner Style:** 6px for home news cards and featured lead, 0px for service tiles and the news lead.
- **Background:** paper on fog for editorial cards; `rgba(255,255,255,0.015)` on navy for service tiles.
- **Shadow Strategy:** flat at rest, card lift on hover (see Elevation).
- **Border:** 1px hairline on news cards; 1px `--line-dark` on service tiles, turning sand at 45% with a −4px lift on hover.
- **Internal Padding:** 0.9rem on news cards, 1.5rem / 1.4rem on service tiles, 1.5–1.7rem on the featured body.

### Inputs / Fields
- **Style:** paper fill, 1px `#b9c4d4` border, 4px radius, 50px minimum height, 1rem text. On the news surface the search field is a square 2px navy outline, 46px, with a `/` key hint.
- **Focus:** border shifts to signal blue plus a 3px `rgba(64, 106, 179, 0.25)` ring; the news search takes a 3px sand outline at 2px offset.
- **Error:** border `#b3261e` via `aria-invalid`, message at 0.85rem in the same red.

### Navigation
- Fixed 72px header, transparent over the hero and opening bands; once scrolled it fades to full night behind a 1px `--line-dark` line. Links are 500 weight, 0.94rem, `rgba(255,255,255,0.86)`, brightening to white on hover, with the current page marked by an inset 2px sand underline. No backdrop blur.
- Below 1060px the links collapse into a full-height navy sheet; the language switch and ePort remain visible as chamfered controls.

### Door Plate (news, signature)
A bordered panel of figure rows set like an ISO door marking: 3px stencil-white border on the wall, each row a marking-label key left and a stencil figure right (1.7rem, tabular), separated by 1px rules at 35% of the ink. On the index it states the per-section counts; on a story it states kind, date, code and reading time. It wipes down into view and its rows arrive in an 80ms stagger.

### Container Marking (news, signature)
`HTIT · YYMMDD · [check]` in the stencil code face, 0.4em gaps, tabular, the check digit boxed in a 2px frame. Derived from the publishing date (the check digit is the digit sum of the full timestamp mod 10). Container blue on the ground, sand on the wall; the check box fills blue on row hover. When an invitation's deadline has passed the marking is struck through with a thick rotated bar.

### Stencil Stamp (news, signature)
A 3px-bordered stencil word at 1.05rem/800, 0.12em tracking, rotated −5°, in navy: `HẾT HẠN` for a passed deadline, `ĐÃ ĐỌC` for a story already read (persisted). On the lead it sits top-right on a stencil-white patch. It is the only state signal; no badge colours.

### Dated Rail Row (news, signature)
A four-column row (code column, title and meta, stamps, 2.5rem arrow box) on a 1px container-rule base. The tick on the line grows from 10px to 22px on hover, a paper tint slides in from the line, the title turns container blue and the arrow box fills navy and slides 4px. Read stories drop their title to steel.

### Preloader (signature)
A two-logo convergence: Port of Hai Phong and TIL discs drawn together across a dotted energy bridge over a navy radial, resolving into the HTIT mark. Runs on its own `#5b8def` / `#f4c55c` pair, capped at 3.8s on the 3D hero and 3.4s on static pages. Reduced motion shows the resolved logo.

### Hero stage (signature)
A full-viewport 3D terminal scene driven by scroll through five camera stations (fairway, quay, yard, barge, gate). The headline advances with the camera, a station rail tracks progress, and a lite renderer plus `prefers-reduced-motion` fallback replace the journey with a static frame.

## Do's and Don'ts

### Do:
- **Do** keep the ground navy-first and let fog/paper appear only as deliberate light sections.
- **Do** use Big Shoulders 800 with line-height ≤ 1.0 for every headline and figure.
- **Do** separate blueprint surfaces with 1px hairlines (`--line`, `--line-dark`) or tonal steps.
- **Do** give every card a hover state, kept subtle: a 3-4px lift, a border shift or an image scale under 5%.
- **Do** keep sand to accent duty: rules, numbers, icon strokes, single CTAs.
- **Do** keep container marking scoped to the news surface: container-blue wall, stencil white, container ground, square stencil-weight outlines.
- **Do** mark every story with its `HTIT · YYMMDD · check` code and signal state with a stencil stamp or a strike, never a colour.
- **Do** hang story lists off one continuous dated rail with year markers.

### Don't:
- **Don't** introduce a second warm hue; sand is the only one.
- **Don't** round corners above 8px or build pill buttons and pill cards; service tiles and container elements stay square.
- **Don't** use pure black (`#000`) for text or ground; the darkest value is Night Harbour Navy.
- **Don't** put shadows on content surfaces at rest, and none at all on the container surface.
- **Don't** set body copy, titles or sentences in the display or stencil face.
- **Don't** add decorative gradients outside the established ones: the night radial bloom, the opening band's navy wash, the sand chamfer face, the container ribs and the preloader's blue/gold radial.
- **Don't** carry the stencil face, the ribbed wall or stencil-weight borders onto pages outside the news surface.
- **Don't** invent an owner code; the marking prefix is `HTIT`, the company's own name.
- **Don't** float a duplicate image over a card that already shows its own photo; one image per service.
- **Don't** hold above-the-fold content hidden after paint; the hero is primed in the head and released by the motion layer, with a 2.6s no-script fallback.
- **Don't** make the solid header 97% opaque; full night, so no hero title ghosts through the chrome.
