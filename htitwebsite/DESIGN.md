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
motion:
  ease-arrival: "cubic-bezier(0.16, 1, 0.3, 1)"
  duration-feedback: "160ms"
  duration-state: "280ms"
  duration-layout: "520ms"
  duration-authored: "900ms"
  focal: "Gantry scan: the hero image settles from 1.075 and a sand beam crosses the frame while the copy rises"
  supporting: "Surveyor rail, sticky journey dock, live search consoles, reading beam, scroll-filled milestone track"
  rule: "Primed in the document head, released by the motion layer in the same task; content is visible without JavaScript after 2.6s."
---

# Design System: HTIT

<!-- impeccable:design-map -->
Name: HTIT — Haiphong Port TIL International Terminal
Colors: primary: night-harbour #04173a; secondary: sand-light #e7cf7f; tertiary: signal-blue #406ab3; neutral: fog-grey #eef2f7; primary: night-rise #071e49; primary: night-2 #0b2856 (+9 more in the sidecar)
Fonts: Big Shoulders Display (display, headline); Be Vietnam Pro (body, label)
Spacing: xs 0.55rem, sm 0.9rem, md 1.25rem, lg 2rem, section clamp(4rem, 3rem + 5vw, 7.5rem)
Radius: sm 4px, md 6px, pill 999px
North Star: "The Harbour Blueprint"
Rules:
- The One Light Rule. Sand is the only warm hue in the system.
- The Ruled Surface Rule. Separation on light surfaces is a 1px `--line` rule or a step from fog to paper — never a thick border, never a shadow at rest.
- The Condensed Headline Rule. Headlines and figures use Big Shoulders at 800 with line-height ≤ 1.0.
- The Kicker Rule. Editorial sections are numbered in source order (`01 · Tổng quan` … `05 · Tin tức & Sự kiện`) and open with that kicker in signal blue, preceded by a 24px rule in sand deep.
- The Reserved Night Rule. Night is reserved for the hero, the key-figures strip and the two capability sections (services, location).
- The Flat At Rest Rule. Content surfaces have no shadow until hover or focus.
- The Light Source Rule. Every shadow is warm-neutral navy, thrown downward; no coloured glows except the sand drop-shadow on a hovered icon.
- The Instrument Rail Rule. Routes with three or more sections carry a left surveyor rail: one tick per section, the active tick in sand, the label only on hover or focus. It appears after the hero, never over it.
- The Live Index Rule. Every list longer than a screen carries a search console with a live count and a real empty state; filtering animates in place and never reorders without feedback.
- The Reading Beam Rule. Article routes carry a 2px reading beam and a generated table of contents when the body has two or more headings.
- The Journey Dock Rule. The services route reads as one container journey: four stages on a sticky track, with a container marker that follows the active stage.
- (+2 more)
Elevation:
- Chrome raised: 0 6px 14px -4px rgba(4, 23, 58, 0.45)
- Chrome hover: 0 10px 20px -5px rgba(4, 23, 58, 0.55)
- Card lift, news card: 0 20px 44px -28px rgba(4, 23, 58, 0.24)
- Card lift, featured: 0 24px 52px -30px rgba(4, 23, 58, 0.28)
- Tile lift: 0 22px 40px -28px rgba(0, 0, 0, 0.95)
Don't:
- Don't introduce a second warm hue; sand is the only one.
- Don't round corners above 8px or build pill buttons and pill cards; service tiles stay square.
- Don't use pure black (`#000`) for text or ground; the darkest value is Night Harbour Navy.
- Don't put shadows on content surfaces at rest.
- Don't set body copy in the display face.
- Don't add decorative gradients outside the established ones: the night radial bloom, the sand chamfer face and the preloader's blue/gold radial.
- Don't float a duplicate image over a card that already shows its own photo; one image per service.
- Don't hold above-the-fold content hidden after paint; the hero is primed in the head and released by the motion layer, with a 2.6s no-script fallback.
- Don't make the solid header 97% opaque; full night, so no hero title ghosts through the chrome.
Full: .impeccable/design-full.md (read a section when you need its detail)
