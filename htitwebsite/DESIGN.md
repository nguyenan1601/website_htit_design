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

<!-- impeccable:design-map -->
Name: HTIT — Haiphong Port TIL International Terminal
Colors: primary: night-harbour #04173a; secondary: sand-light #e7cf7f; tertiary: signal-blue #406ab3; neutral: fog-grey #eef2f7; news surface: container-blue #2d559b, stencil-white #f4f1e8, container-ground #f6f3ec, container-rule #cfc8b6 (+11 more in the sidecar)
Fonts: Big Shoulders Display (display, headline, marking-label); Be Vietnam Pro (title, body, label); Big Shoulders Stencil Display (stencil-masthead, stencil-code; news surface only)
Spacing: xs 0.55rem, sm 0.9rem, md 1.25rem, lg 2rem, section clamp(4rem, 3rem + 5vw, 7.5rem)
Radius: square 0px, sm 4px, md 6px, pill 999px (dots only)
North Star: "The Harbour Blueprint"
Scoped sub-world: Container Marking on the news surface (NewsList, PostView); shared CSS is the "news: container marking" block at the end of src/styles/global.css; every other page keeps navy/sand.
Rules:
- The One Light Rule. Sand is the only warm hue in the system; the container surface's warm whites are neutrals, not a second accent.
- The Ruled Surface Rule. On blueprint surfaces, separation is a 1px `--line` rule or a fog/paper step — never a thick border, never a shadow at rest. The container surface is the scoped exception (stencil-weight 2–3px rules).
- The One Ink Rule. The news surface uses one ink (container blue on the wall, navy on the ground) plus stencil white, sand as the single accent. State is a mark, never a colour.
- The Condensed Headline Rule. Headlines and figures use Big Shoulders at 800 with line-height ≤ 1.0; body copy never uses the display face.
- The Painted Mark Rule. The stencil face sets only what would be painted on a container — masthead word, markings, counts, stamps — and never leaves the news surface.
- The Reserved Night Rule. Night is reserved for the hero, opening bands, key-figures strip and the two capability sections; container blue takes that role on the news surface.
- The Dated Rail Rule. Story lists hang off one continuous dated line with year markers, never a card grid.
- The Flat At Rest Rule. Content surfaces have no shadow until hover or focus.
- The Light Source Rule. Every shadow is warm-neutral navy, thrown downward.
- The Painted Ribs Rule. The container corrugation is a flat two-tone repeat (26px clear, 18px navy at 16%) with hard edges; no simulated light.
- The No Pill Rule. No radius above 8px; service tiles and every container element stay square.
Elevation:
- Chrome raised: 0 6px 14px -4px rgba(4, 23, 58, 0.45)
- Chrome hover: 0 10px 20px -5px rgba(4, 23, 58, 0.55)
- Card lift, news card: 0 20px 44px -28px rgba(4, 23, 58, 0.24)
- Card lift, featured: 0 24px 52px -30px rgba(4, 23, 58, 0.28)
- Tile lift: 0 22px 40px -28px rgba(0, 0, 0, 0.95)
- Container surface: none; depth is the painted ribs
Signature (news): door plate of figure rows; HTIT · YYMMDD · boxed check-digit marking; stencil stamps HẾT HẠN / ĐÃ ĐỌC (rotated −5°); expired markings struck through; dated rail rows with ticks and year markers; outline chips whose fill rises from the floor.
Don't:
- Don't introduce a second warm hue; sand is the only one.
- Don't round corners above 8px or build pill buttons and pill cards; service tiles and container elements stay square.
- Don't use pure black (`#000`) for text or ground; the darkest value is Night Harbour Navy.
- Don't put shadows on content surfaces at rest, and none at all on the container surface.
- Don't set body copy, titles or sentences in the display or stencil face.
- Don't add decorative gradients outside the established ones: the night radial bloom, the opening band's navy wash, the sand chamfer face, the container ribs and the preloader's blue/gold radial.
- Don't carry the stencil face, the ribbed wall or stencil-weight borders onto pages outside the news surface.
- Don't invent an owner code; the marking prefix is `HTIT`, the company's own name.
- Don't hold above-the-fold content hidden after paint; the hero is primed in the head and released by the motion layer, with a 2.6s no-script fallback.
Full: .impeccable/design-full.md (read a section when you need its detail)
