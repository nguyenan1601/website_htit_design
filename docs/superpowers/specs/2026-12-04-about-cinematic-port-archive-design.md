# HTIT About — Cinematic Port Archive

## Status

Approved direction: implement after this spec is reviewed.

## Goal

Redesign the Vietnamese and English About routes (`/gioi-thieu/` and `/en/about/`) as one cinematic port archive. The page should feel like a continuous documentary about HTIT: image-led, editorial, measured, and more animated than the current static route treatment without turning scrolling into a locked slide show.

## Non-goals

- Do not redesign the home page or other routes in this slice.
- Do not change the About content, URLs, language data, forms, or external ePort links.
- Do not add a new animation dependency; reuse GSAP/ScrollTrigger, existing CSS tokens, and existing image assets.
- Do not make any section dependent on JavaScript for readability or navigation.
- Do not reintroduce the removed dossier carousel or wheel interception.

## Experience

### 1. Archive opening

- Replace the plain section entry with a full-bleed photographic opening using an existing port image.
- Keep the fixed header readable over the opening and transition it to the solid treatment once the opening has passed.
- Use an oversized Big Shoulders title, a small archive identifier, a short lead, and one restrained annotation layer.
- On entry, animate image scale/position and reveal the title/lead with transform and opacity; no long blocking preloader.

### 2. Sticky archive navigation

- Keep the existing three anchors: Introduction, Vision/Mission/Core Values, and Company Structure.
- Present them as an editorial archive rail or compact sticky index, not a second hero.
- The active item must update from the actual section position and remain keyboard accessible.
- Anchor clicks must scroll naturally below the fixed header and sticky index.

### 3. Milestone filmstrip

- Turn the existing milestones into the narrative spine of the page.
- Desktop: a sticky or pinned timeline may hold the timeline while the page scrolls through four milestones; mobile must become a normal vertical sequence.
- Each milestone gets a line/dot draw, image reveal, date emphasis, and copy stagger.
- The section must release normally at its end; no wheel hijacking.

### 4. Vision, mission, and values

- Use an alternating split composition: existing image on one side, vision/mission copy on the other.
- The image drifts subtly within its frame while copy reveals by block/line group.
- Figures and values should enter as a measured data strip, with numbers animated only when they enter the viewport.
- Maintain legibility on small screens by collapsing to image → copy → figures.

### 5. Company structure

- Keep the existing semantic organization chart and all roles.
- Animate the central spine first, then leadership nodes, then divisions/staff cards in a controlled stagger.
- Hover/focus may lift a division and dim unrelated cards, but the structure must remain readable without hover.
- SVG/CSS lines are preferred over canvas; avoid a second dependency.

### 6. Gateway and logistics

- Reveal the existing map as a framed archive plate with a mask/clip-path entrance.
- Animate a restrained route line or marker layer only if it can be built from existing DOM/SVG assets; do not invent inaccurate geography.
- Use the logistics image pair as an editorial contact sheet with staggered image masks and a small services link.

### 7. Closing commitment

- Keep the existing commitment copy, hotline, CTA, and three pledge items.
- Transition from night to sand as the final narrative beat.
- Reveal the headline and pledge rows in a staggered sequence; the CTA remains immediately usable.

## Motion contract

- Natural page scrolling always wins. No `preventDefault()` wheel handlers and no scroll-jacked sections.
- Prefer `transform`, `opacity`, `clip-path`, and CSS background position/scale. Avoid layout animation.
- Default timings: 160–280ms for feedback, 520ms for layout, 700–1000ms for authored reveals, following the existing design tokens.
- Every animated sequence must have a `prefers-reduced-motion: reduce` path that removes pinning, scrubbing, and decorative transitions while preserving content order.
- Above-the-fold copy must be visible if JavaScript fails or loads late.
- Do not stack multiple independent animations on the same element; one section timeline owns each reveal.

## Implementation shape

### Existing page boundary

Keep `src/views/About.astro` as the route view and preserve the existing content data imports from `src/i18n/content`. Refactor only where needed to give each narrative section a clear animation root and stable data attributes.

### Motion boundary

Add a focused About motion module under `src/scripts/` (or a clearly bounded section in the existing route script if that is demonstrably smaller). It owns:

- opening arrival;
- archive index state;
- milestone timeline progress;
- vision/mission split reveal;
- organization chart sequence;
- gateway/logistics masks;
- commitment transition.

It must use the existing GSAP/ScrollTrigger setup and avoid duplicating global smooth-scroll initialization.

### CSS boundary

Keep route-specific presentation in `About.astro` unless a token or shared behavior is genuinely reusable. Reuse `DESIGN.md` colors, typography, spacing, radius, and elevation rules. No new global visual language for this route.

## Accessibility and failure behavior

- Preserve semantic headings, lists, `time`, links, buttons, and organization-chart labels.
- Maintain visible focus states and keyboard access to archive navigation, CTA, hotline, and interactive organization divisions.
- Decorative images remain empty-alt; meaningful map/location imagery retains its current accessible label.
- If GSAP fails, content appears in source order with normal CSS layout.
- If an image is slow or unavailable, its surrounding copy and layout remain usable.
- Ensure no horizontal overflow at 390px and no content hidden behind the fixed header.

## Verification

1. `npm run build` passes for Vietnamese and English routes.
2. Browser smoke checks confirm all About content remains present, anchor navigation reaches the correct section, and no console/page errors are introduced.
3. Verify at desktop widths 1440px and 1920px, plus mobile 390px and 844px.
4. Verify reduced motion: no pinned/scrubbed animation, no content opacity left at zero, and normal scroll remains usable.
5. Verify keyboard flow: archive index, CTAs, phone link, and organization cards/focus states.
6. Run the existing overflow and interaction checks, updating About-specific assertions only when the page contract changes.
7. Capture before/after screenshots at the opening, milestone, vision, structure, gateway/logistics, and commitment states.

## Acceptance criteria

- The About page reads as one visual story rather than a stack of unrelated sections.
- At least five distinct but restrained motion beats are visible during normal scrolling: opening reveal, timeline progress, split-image drift/reveal, organization spine draw, and closing transition.
- Users can scroll continuously from the opening to the footer without scroll interception.
- Both languages preserve the same layout and motion behavior with localized content.
- All existing About information remains reachable and readable.
- Reduced-motion users receive the complete page without decorative motion.
- No new runtime dependency is added.
