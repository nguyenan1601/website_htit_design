# About Cinematic Port Archive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `/gioi-thieu/` and `/en/about/` as a cinematic, image-led port archive with continuous natural scrolling and deliberate GSAP/ScrollTrigger motion across the About sections.

**Architecture:** Keep About content and bilingual data in `src/views/About.astro`. Create a focused `src/scripts/about-motion.ts` module for About-only timelines. Keep route styling in `About.astro`; reuse the existing GSAP, ScrollTrigger, Lenis, image assets, and HTIT design tokens.

**Tech Stack:** Astro, TypeScript, GSAP, ScrollTrigger, Lenis, semantic HTML, CSS transforms/opacity/clip-path/background positioning, Playwright Core.

## Global Constraints

- Do not redesign the home page or other routes.
- Do not change About content, URLs, language data, forms, or ePort links.
- Do not add an animation dependency.
- Do not reintroduce the removed dossier carousel or wheel interception.
- Natural page scrolling always wins; no `preventDefault()` wheel handlers.
- Prefer `transform`, `opacity`, `clip-path`, and background position/scale; do not animate layout properties.
- Every animation has a `prefers-reduced-motion` path and content remains readable without JavaScript.
- Preserve semantic headings, lists, `time`, links, buttons, focus states, and accessible image labels.
- Preserve the existing uncommitted changes in `htitwebsite/src/styles/global.css`, `htitwebsite/src/views/About.astro`, and `htitwebsite/src/assets/`; inspect before editing and never reset them.

## File Map

- **Modify:** `htitwebsite/src/views/About.astro` — opening, stable animation hooks, route CSS, and motion initialization.
- **Create:** `htitwebsite/src/scripts/about-motion.ts` — opening, index, timeline, image, structure, gateway, logistics, and commitment motion.
- **Modify:** `htitwebsite/scripts/qa-interactions.mjs` — replace obsolete About dossier assertions.
- **Create:** `htitwebsite/scripts/qa-about.mjs` — focused bilingual, responsive, reduced-motion, keyboard, and console checks.

---

### Task 1: Establish the About motion test contract

**Files:**
- Modify: `htitwebsite/scripts/qa-interactions.mjs:80-100`
- Create: `htitwebsite/scripts/qa-about.mjs`

**Interfaces:**
- Consumes: `/gioi-thieu/`, `/en/about/`, existing section IDs, and Chrome/Playwright setup.
- Produces: assertions for `[data-about-archive]`, `[data-about-opening]`, all section IDs, no dossier hooks, no overflow, and anchor behavior.

- [ ] **Step 1: Replace the obsolete dossier assertion**

Remove checks for `[data-ds-jump]`, `[data-ds-next]`, and `data-sel` from `qa-interactions.mjs`. Replace them with:

```js
await go('/gioi-thieu/');
const aboutContract = await page.evaluate(() => ({
  archive: !!document.querySelector('[data-about-archive]'),
  opening: !!document.querySelector('[data-about-opening]'),
  sections: ['gioi-thieu', 'hanh-trinh', 'tam-nhin', 'su-menh', 'bo-may', 'vi-tri', 'logistics', 'cam-ket']
    .every((id) => !!document.getElementById(id)),
  dossierHooks: document.querySelectorAll('[data-dossier], [data-ds-jump], [data-ds-next]').length,
}));
if (!aboutContract.archive || !aboutContract.opening || !aboutContract.sections || aboutContract.dossierHooks !== 0) {
  throw new Error(`About contract failed: ${JSON.stringify(aboutContract)}`);
}
out.about = aboutContract;
```

- [ ] **Step 2: Create `qa-about.mjs`**

The script must loop over both routes and fail on any console/page error, missing opening, missing section, visible `[hidden]` content, or horizontal overflow. It must then click `[data-subnav="tam-nhin"]` and assert `scrollY` increases and `#tam-nhin.getBoundingClientRect().top` is between `0` and `180`. Add a 390×844 check for the same opening and overflow contract. Use the existing Chrome executable path and `waitUntil: 'load'`, matching `qa-smoke.mjs`.

- [ ] **Step 3: Run the contract**

Run `node scripts/qa-about.mjs`. Expected: FAIL because the new data attributes do not exist yet. Keep the assertions strict.

- [ ] **Step 4: Commit**

```sh
git add htitwebsite/scripts/qa-interactions.mjs htitwebsite/scripts/qa-about.mjs
git commit -m "test: define cinematic about route contract"
```

---

### Task 2: Add the cinematic archive opening and stable markup hooks

**Files:**
- Modify: `htitwebsite/src/views/About.astro:51-72,73-268`

**Interfaces:**
- Consumes: `a`, `figs`, `orgChart`, `pledge`, `routes`, and current About section IDs.
- Produces: `[data-about-archive]`, `[data-about-opening]`, `[data-archive-index]`, and section-specific hooks consumed by `about-motion.ts`.

- [ ] **Step 1: Add the opening before the current subnav**

Set `transparentHeader={true}` on `Base`. Insert this progressive-enhancement-safe markup before the subnav:

```astro
<div data-about-archive>
  <section class="archive-opening" id="about-opening" data-about-opening data-hero data-header-hold aria-labelledby="about-opening-title">
    <div class="archive-opening__media" aria-hidden="true">
      <div class="archive-opening__image" />
      <span class="archive-opening__beam" />
    </div>
    <div class="wrap archive-opening__inner">
      <p class="archive-kicker">01 · {lang === 'vi' ? 'Hồ sơ cảng' : 'Port archive'}</p>
      <h2 id="about-opening-title"><span>{a.title}</span><em>{lang === 'vi' ? 'Một hành trình được xây bằng nước sâu' : 'A story built in deep water'}</em></h2>
      <p class="archive-opening__lead">{a.profile[0]}</p>
      <span class="archive-opening__stamp" aria-hidden="true">HTIT / 2026</span>
    </div>
  </section>
```

Use existing `/images/banner-slider2.jpg`; do not add a new asset.

- [ ] **Step 2: Move the closing `</div>` to wrap all existing About content**

Keep all existing sections and IDs inside the new archive wrapper. Add `data-archive-index` to the current subnav. Do not duplicate or remove content.

- [ ] **Step 3: Add section ownership hooks**

Add these attributes to existing sections/children without changing their content:

```astro
data-milestones data-archive-section="milestones"
data-vision-panel data-archive-section="vision"
data-org-chart data-archive-section="structure"
data-gateway data-archive-section="gateway"
data-logistics data-archive-section="logistics"
data-commitment data-archive-section="commitment"
data-reveal-copy data-image-drift data-reveal-plate data-image-grid data-commitment-list
```

Add `data-org-exec`, `data-org-aide`, and `data-org-division` to generated organization items. Add `data-milestone-item` and `data-figure` to generated milestone/figure items.

- [ ] **Step 4: Run and commit**

Run `node scripts/qa-about.mjs`; opening/section assertions must pass before motion is added. Commit with `git add htitwebsite/src/views/About.astro && git commit -m "feat: add cinematic about archive structure"`.

---

### Task 3: Create About motion module and opening/editorial reveals

**Files:**
- Create: `htitwebsite/src/scripts/about-motion.ts`
- Modify: `htitwebsite/src/views/About.astro:271-306`

**Interfaces:**
- Consumes: Task 2 data attributes plus `gsap`, `ScrollTrigger`, `reducedMotion`, and `getLenis` from `./smooth`.
- Produces: `initAboutMotion(): void`, called once by About.

- [ ] **Step 1: Create the module shell**

Use this public contract and null-guard every helper:

```ts
import { gsap, ScrollTrigger, reducedMotion, getLenis } from './smooth';

export function initAboutMotion() {
  const archive = document.querySelector<HTMLElement>('[data-about-archive]');
  if (!archive) return;
  if (reducedMotion) {
    archive.classList.add('motion-reduced');
    return;
  }
  initOpening(archive);
  initArchiveIndex(archive);
  initMilestones(archive);
  initVision(archive);
  initStructure(archive);
  initGatewayAndLogistics(archive);
  initCommitment(archive);
}
```

- [ ] **Step 2: Implement opening arrival**

Animate only transform/opacity/clip-path/background scale. The opening image uses `scale: 1.08` → `1`; kicker/title/lead/stamp use `y: 24, opacity: 0` → `y: 0, opacity: 1` with a stagger. Add a scrubbed image drift from `yPercent: 0` to `10` between opening top/bottom. Do not set permanent hidden state in CSS.

- [ ] **Step 3: Implement archive index**

Use existing `data-subnav` links and section IDs. Active state must update with a passive scroll listener and `aria-current="location"`. Anchor clicks use `getLenis()` when available, otherwise `scrollTo({ behavior: 'smooth' })`; offset must subtract fixed header and subnav heights. Preserve keyboard links and deep links.

- [ ] **Step 4: Implement generic editorial reveal**

Add a local helper with this behavior:

```ts
function revealBlock(el: HTMLElement, start = 'top 82%') {
  gsap.fromTo(el, { y: 28, opacity: 0, clipPath: 'inset(0 0 12% 0)' }, {
    y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.85, ease: 'expo.out',
    clearProps: 'transform,opacity,clipPath',
    scrollTrigger: { trigger: el, start, once: true },
  });
}
```

Apply it to `[data-reveal-copy]`, section headings, values, and figures. Apply a scrubbed background/image drift only to `[data-image-drift] img`.

- [ ] **Step 5: Wire and remove duplicate ownership**

Import and call `initAboutMotion()` from About. Move the current milestone GSAP block into the new module or remove it; one element must not have two animation owners.

- [ ] **Step 6: Verify and commit**

Run `npm run build` and `node scripts/qa-about.mjs`; then commit `feat: animate about archive opening and editorial reveals`.

---

### Task 4: Animate milestones and figures

**Files:**
- Modify: `htitwebsite/src/scripts/about-motion.ts`
- Modify: `htitwebsite/src/views/About.astro` milestone/figure hooks and route CSS

**Interfaces:**
- Consumes: `[data-milestones]`, `.milestones__fill`, `[data-milestone-item]`, `[data-figure]`, existing `[data-count]`.
- Produces: natural-scroll line progress, staggered milestone cards, and figure entrances without changing values.

- [ ] **Step 1: Implement milestone progress**

Use `gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top 78%', end: 'bottom 64%', scrub: 0.5 } })`. Reveal each item with `y: 38, opacity: 0` → `y: 0, opacity: 1` using one ScrollTrigger per item. Do not pin the document or intercept wheel input.

- [ ] **Step 2: Coordinate figures with shared counters**

Animate only `.fig` entrance in the new module. Let existing `route-motion.ts` own `[data-count]` writing; do not create a second counter implementation.

- [ ] **Step 3: Verify reduced motion and commit**

Run `node scripts/qa-about.mjs` and `node scripts/qa-reduced.mjs`; verify four figures remain readable and no content is opacity zero. Commit `feat: animate about milestones and figures`.

---

### Task 5: Animate structure, gateway, logistics, and commitment

**Files:**
- Modify: `htitwebsite/src/scripts/about-motion.ts`
- Modify: `htitwebsite/src/views/About.astro` route CSS/hooks

**Interfaces:**
- Consumes: organization, gateway, logistics, and commitment hooks from Task 2.
- Produces: staged org chart, map/contact-sheet reveals, and night-to-sand commitment transition.

- [ ] **Step 1: Animate organization ownership order**

Reveal the organization chart root, then `[data-org-exec]`, `[data-org-aide]`, and `[data-org-division]` in separate staggered groups. Animate existing connector opacity/scale only; do not change chart geometry or invent roles. Keep cards readable without hover and preserve keyboard focus.

- [ ] **Step 2: Animate gateway and logistics**

Use `clipPath: 'inset(0 100% 0 0)'` → `inset(0 0% 0 0)` for `[data-reveal-plate]`. Apply subtle map/image drift and stagger `[data-image-grid] img`. Do not draw inaccurate geography; use the existing map and caption.

- [ ] **Step 3: Animate commitment**

Use one timeline for `[data-commitment]`: transition its existing night/sand presentation, then stagger `h2`, `[data-commitment-list] > li`, and `.commit__actions`. Content must remain readable during the transition and the CTA/hotline must stay usable.

- [ ] **Step 4: Verify reachable content and commit**

Extend `qa-about.mjs` to check org divisions, gateway caption, logistics CTA, hotline link, and three pledge items. Run it and commit `feat: animate about structure gateway and commitment`.

---

### Task 6: Finish responsive and reduced-motion styling

**Files:**
- Modify: `htitwebsite/src/views/About.astro` route `<style>` block
- Modify: `htitwebsite/src/scripts/about-motion.ts` only for named class hooks

- [ ] **Step 1: Style the opening and archive index**

Use existing HTIT tokens only. Create full-bleed image, dark readable overlay, large display title, archive kicker, lead, and one hairline beam. Keep the subnav accessible, visually subordinate, and clear of anchor destinations.

- [ ] **Step 2: Add baseline visibility and mobile layout**

Content must be visible before JavaScript. At `max-width: 860px`, collapse split sections to one column, make milestones vertical, keep org cards readable, and preserve header/subnav offsets. Do not create horizontal overflow at 390px.

- [ ] **Step 3: Add reduced-motion CSS**

Use this pattern for About-owned elements:

```css
@media (prefers-reduced-motion: reduce) {
  [data-about-archive] [data-image-drift] img,
  [data-about-archive] [data-reveal-copy],
  [data-about-archive] [data-reveal-plate],
  [data-about-archive] [data-image-grid] img,
  [data-about-archive] [data-org-chart] > * {
    animation: none !important;
    transform: none !important;
    clip-path: none !important;
    opacity: 1 !important;
  }
}
```

- [ ] **Step 4: Run responsive checks and commit**

Run:

```sh
node scripts/shot.mjs /gioi-thieu/ out/about-cinematic-desktop 1440 900 0 0.25 0.5 0.75
node scripts/shot.mjs /gioi-thieu/ out/about-cinematic-mobile 390 844 0 0.35 0.7
node scripts/check-overflow.mjs /gioi-thieu/
```

Inspect opening, timeline, vision, structure, gateway/logistics, commitment, and mobile states. Commit `feat: polish cinematic about responsive motion`.

---

### Task 7: Full verification and delivery review

**Files:**
- Modify: `htitwebsite/scripts/qa-about.mjs` only for verified assertion corrections.
- No source changes unless a failing check identifies a real defect.

- [ ] **Step 1: Run build and route QA**

```sh
npm run build
node scripts/qa-about.mjs
node scripts/qa-interactions.mjs
```

Expected: build succeeds; both languages return 200; no console/page errors; anchors, keyboard links, CTAs, hotline, and mobile menu pass.

- [ ] **Step 2: Run reduced-motion and overflow QA**

```sh
node scripts/qa-reduced.mjs
node scripts/check-overflow.mjs /gioi-thieu/
node scripts/check-overflow.mjs /en/about/
```

Expected: complete readable content with reduced motion and no 390px horizontal overflow.

- [ ] **Step 3: Review final visual checkpoints**

Capture at 1440×900, 1920×1080, and 390×844 for opening, timeline, vision, structure, gateway/logistics, and commitment. Check that motion is cohesive, not a collection of unrelated effects.

- [ ] **Step 4: Review diff and commit only real fixes**

Run `git diff --check`, `git status --short`, and `git diff --stat`. Confirm no new dependency, unrelated route change, generated output, or user-owned `src/assets/` content is included. If a defect is found, fix the smallest relevant source, rerun the failed check, and commit `fix: close cinematic about verification gaps`; otherwise create no no-op commit.

