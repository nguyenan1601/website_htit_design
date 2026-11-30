# MSC KALINA Cinematic Vessel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current procedural hero vessel silhouette with a more realistic cinematic container ship model branded **MSC KALINA**, while preserving the existing hero content, camera stations, port scene, performance tiers, and reduced-motion behavior.

**Architecture:** Keep the existing procedural Three.js approach in `src/scripts/port-scene.ts`; do not add a GLB/GLTF dependency or external model. Refactor only the `vessel()` construction and its supporting local materials/helpers: create a layered hull, a more recognizable container profile, a detailed aft accommodation block, funnel/mast/lifeboat/deck equipment, and a high-resolution two-sided hull nameplate. The neighboring vessel continues to reuse the same vessel builder at reduced scale, but receives a separate context label only if the existing scene needs one.

**Tech Stack:** Astro 7, TypeScript, Three.js, procedural `BufferGeometry`/`MeshStandardMaterial`, existing `Parts` batching helper, existing `textTexture()` helper, GSAP/ScrollTrigger camera loop.

## Global Constraints

- Preserve the existing hero text, markers, camera poses, scroll stations, and port layout.
- Rename the main ship hull marking to exactly `MSC KALINA`; do not claim an IMO number, registry, or other unverified vessel fact.
- Keep the current unit scale: `1 unit = 10 m`; the vessel remains approximately `36.6 × 5.1` scene units unless visual verification proves a small adjustment is required.
- Keep the ship procedural; do not add a new runtime dependency or external 3D asset.
- Keep the lite/mobile path cheaper than desktop: fewer cargo stacks and no new high-cost per-frame animation.
- Preserve `prefers-reduced-motion`; vessel geometry and static lighting must remain visible when animation is reduced.
- Use the existing `Parts` batching path wherever possible; do not create one mesh per container or railing post when a merged geometry/material group can represent it.
- Keep the ship name readable from the existing quay camera station without changing the hero copy.

---

## File Map

- **Modify:** `src/scripts/port-scene.ts:1070-1235` — replace the current `vessel()` geometry and livery implementation.
- **Modify:** `src/scripts/port-scene.ts:17-32` — add only the vessel-specific material/livery tokens needed by the new model.
- **Modify:** `src/scripts/port-scene.ts:36` — update the deterministic scene seed comment if it remains inaccurate; do not change the seed unless visual output requires it.
- **Modify:** `src/scripts/port-scene.ts:221-230` — verify the neighboring vessel clone does not display the main vessel name as a false duplicate; use a builder option if needed.
- **Modify:** `src/scripts/port-scene.ts:231-234` — preserve mooring/water context and ensure it still attaches to the new vessel bounds.
- **Test/verification:** `npm run build`, the existing local browser at `/`, and the existing `scripts/check-overflow.mjs /` command at mobile width.

## Interfaces

- `PortScene.vessel(options?: { name?: string; scale?: number }): THREE.Group` produces one self-contained vessel group with local origin at its center, bow on `+x`, quay side on `+z`, and all cargo/deck details parented to the group.
- `vessel()` remains the main ship builder used by `buildSteps()`.
- The existing `Parts` class, `std()` material helper, `textTexture()`, and `stackMesh()` remain the shared construction primitives.
- No public page/component API changes are required.

---

### Task 1: Establish the vessel construction contract and livery tokens

**Files:**
- Modify: `src/scripts/port-scene.ts:17-32, 1072`

**Interfaces:**
- Consumes: existing `C`, `Parts`, `std`, `textTexture`, and `stackMesh` helpers.
- Produces: `vessel(options?: { name?: string; scale?: number }): THREE.Group` with stable local orientation and a readable `MSC KALINA` nameplate.

- [ ] **Step 1: Add vessel-specific constants without changing the global palette**

Add only semantic values next to the existing `C` object:

```ts
const VESSEL = {
  name: 'MSC KALINA',
  type: 'CONTAINER CARRIER',
  hull: '#202b3a',
  hullHighlight: '#354253',
  waterline: '#a82e28',
  boot: '#d8dde2',
  deck: '#3c4652',
  funnel: '#e7ebef',
  funnelBand: '#d9b44a',
  glass: '#34485d',
};
```

- [ ] **Step 2: Change the builder signature while preserving the existing no-argument call**

Use this exact shape:

```ts
type VesselOptions = {
  name?: string;
  scale?: number;
};

private vessel(options: VesselOptions = {}) {
  const name = options.name ?? VESSEL.name;
  const scale = options.scale ?? 1;
  const g = new THREE.Group();
  g.scale.setScalar(scale);
```

Move the current `const g = new THREE.Group()` into this implementation and leave all local coordinates expressed at the existing scale.

- [ ] **Step 3: Run the type/build check before changing geometry**

Run:

```bash
npm run build
```

Expected: PASS; the no-argument `this.vessel()` call continues to compile and the generated site still renders.

- [ ] **Step 4: Commit the contract-only change**

```bash
git add src/scripts/port-scene.ts
git commit -m "refactor: parameterize hero vessel livery"
```

---

### Task 2: Replace the hull silhouette with a layered container-ship form

**Files:**
- Modify: `src/scripts/port-scene.ts:1072-1120`

**Interfaces:**
- Consumes: `VesselOptions`, `VESSEL`, `Parts`, and existing scene scale.
- Produces: a ship hull with a recognizable raked bow, stern, waterline, boot stripe, sheer line, and deck edge.

- [ ] **Step 1: Replace the old rectangular `THREE.Shape` outline**

Use a more ship-like outline with a sloped bow and tapered stern. Keep the local coordinate contract (`bow +x`, quay side `+z`). The shape must include these control points conceptually:

```ts
const x0 = -len / 2;
const x1 = len / 2;
const hb = beam / 2;
const bowShoulder = x1 - 4.8;
const sternShoulder = x0 + 1.4;

shape.moveTo(sternShoulder, -hb);
shape.lineTo(bowShoulder, -hb);
shape.quadraticCurveTo(x1 - 1.0, -hb, x1, -hb * 0.38);
shape.lineTo(x1 + 0.65, 0);
shape.lineTo(x1, hb * 0.38);
shape.quadraticCurveTo(x1 - 1.0, hb, bowShoulder, hb);
shape.lineTo(sternShoulder, hb);
shape.quadraticCurveTo(x0 - 0.25, hb, x0, hb * 0.6);
shape.lineTo(x0, -hb * 0.6);
shape.quadraticCurveTo(x0 - 0.25, -hb, sternShoulder, -hb);
shape.closePath();
```

Use the existing `ExtrudeGeometry`, but create separate shallow overlay meshes for the boot stripe and sheer rather than scaling the entire hull in Y so the overlays do not distort the bow profile.

- [ ] **Step 2: Add the layered hull materials**

Build these layers in order:

1. Dark steel main hull at `y = -1.2`.
2. Narrow red waterline/anti-fouling strip around `y = -0.42`.
3. Thin white boot stripe around `y = 0.12`.
4. Dark deck slab at `deckY` with a slightly larger beam.
5. Thin edge rails along the visible quay side and bow.

Keep materials `MeshStandardMaterial` with moderate roughness and no animated shader. Use shadows already configured by `PortScene`.

- [ ] **Step 3: Add bow bulb and stern details with restrained geometry**

Use a flattened sphere or low-segment ellipsoid for the bulbous bow at the existing bow location. Add:

- two anchor recesses on the bow cheeks;
- a centerline anchor/windlass block;
- stern mooring winches;
- two small white/red navigation details.

All parts should be added to the existing `Parts` batches where possible.

- [ ] **Step 4: Verify the hull from the quay camera**

Run the dev server with the repository rule:

```bash
astro dev --background
```

Open `/`, wait for the hero scene, and inspect the quay station. Confirm:

- bow reads as pointed/raked rather than a rounded box;
- red and white waterline layers remain attached to the hull;
- no hull geometry clips through the water or quay;
- ship remains visible on the lite/mobile renderer.

- [ ] **Step 5: Commit the hull milestone**

```bash
git add src/scripts/port-scene.ts
git commit -m "feat: refine procedural MSC Kalina hull silhouette"
```

---

### Task 3: Build the MSC KALINA accommodation block, funnel, mast, and deck hardware

**Files:**
- Modify: `src/scripts/port-scene.ts:1124-1195`

**Interfaces:**
- Consumes: the new hull/deck coordinates and `Parts` material slots.
- Produces: a visually recognizable aft accommodation stack and ship superstructure without changing the camera.

- [ ] **Step 1: Rebuild the accommodation block as stepped volumes**

Replace the single oversized box with three stepped volumes:

```ts
P.box(0, 1.55, 2.4, 4.25, -10.6, deckY + 1.55, 0);
P.box(0, 1.42, 1.15, 4.05, -10.45, deckY + 3.28, 0);
P.box(0, 1.22, 0.5, 3.7, -10.35, deckY + 4.1, 0);
```

Apply window texture only to the visible side surfaces and keep the roof a pale warm grey. Preserve bridge wings, but make them slightly narrower than the hull beam.

- [ ] **Step 2: Add a recognizable funnel livery**

Use a pale funnel body with a dark exhaust cap and one gold/amber band. Keep the funnel aft of the bridge. Add two exhaust stacks and two side louvers. Do not use an MSC logo asset unless a verified local asset exists; use the text nameplate only.

- [ ] **Step 3: Improve mast and navigation equipment**

Retain the radar scanners and satellite domes, but add:

- a taller central mast with two crossbars;
- red port and green starboard lights;
- a small white masthead light;
- two antenna rods;
- a short forward mast near the forecastle.

Use the existing material indices and low-segment cylinders.

- [ ] **Step 4: Add lifeboats, davits, railings, and access stairs**

Add two lifeboat/davit sets on the visible side, repeated rail posts only along the bow and stern, and the existing companionway stairs. Keep rail geometry sparse enough for lite mode.

- [ ] **Step 5: Verify superstructure proportions at the close camera station**

Check desktop and 390px mobile:

- bridge is visibly aft and taller than the containers;
- funnel does not disappear behind a crane at the main quay station;
- no detail causes horizontal page overflow;
- no new frame-time spike is visible when scrolling through the quay station.

- [ ] **Step 6: Commit the superstructure milestone**

```bash
git add src/scripts/port-scene.ts
git commit -m "feat: add cinematic MSC Kalina superstructure details"
```

---

### Task 4: Add realistic cargo-bay rhythm and MSC KALINA markings

**Files:**
- Modify: `src/scripts/port-scene.ts:1197-1238`

**Interfaces:**
- Consumes: the new deck/hull dimensions and existing `Stack`/`stackMesh()` implementation.
- Produces: structured cargo bays with readable ship identity.

- [ ] **Step 1: Define cargo bay positions from fixed bay spacing**

Keep the existing deterministic random generator, but replace the current loop with explicit bay spacing:

```ts
const baySpacing = 1.28;
const firstBay = -17.4;
const lastBay = 16.0;
for (let bx = firstBay, bay = 0; bx <= lastBay; bx += baySpacing, bay++) {
  const fromBow = lastBay - bx;
  const taper = fromBow < 2.6 ? 5 : fromBow < 5.2 ? 2 : 0;
  // skip accommodation and funnel clearance bays, then create 20/40-foot rows
}
```

Maintain clear vertical sightlines to the bridge and funnel. Use a lower first tier, darker lower rows, and brighter upper tiers by passing/deriving the existing material slot.

- [ ] **Step 2: Add hatch covers and lashing bridges between bays**

Use low-height dark deck boxes and thin lashing bars. Do not add individual twist-lock meshes; the current scene scale does not justify that cost.

- [ ] **Step 3: Replace the incorrect hull marking**

Change:

```ts
textTexture('TIL · HAIPHONG EXPRESS', 1024, 96, C.hull, '#e6e9ee')
```

to a two-line high-resolution plate generated from `name`:

```ts
const hullMarkTex = textTexture(`${name}\nCONTAINER CARRIER`, 1536, 144, VESSEL.hull, '#f0f2f4');
```

If `textTexture()` does not support line breaks, add a small local `multiLineTextTexture()` helper near the existing texture helpers. It must set `textAlign = 'center'`, use a bold condensed font already loaded by the page, and draw `name` at 70% height with the type line at 28% height.

Place the plate on both visible hull sides, scale it to fit between bridge and bow, and set the quay-side plate orientation so the text reads from the existing camera.

- [ ] **Step 4: Add two small identity plates without false claims**

Add a small stern/deck plate reading `MSC KALINA` only. Do not add IMO, flag, port of registry, capacity, or call-sign data.

- [ ] **Step 5: Verify the marking at the main quay station**

At the quay station, confirm:

- `MSC KALINA` is legible;
- the text is not mirrored on the camera-facing side;
- it does not z-fight with the hull;
- the old `TIL · HAIPHONG EXPRESS` string is absent from the built scene source.

- [ ] **Step 6: Commit the cargo/livery milestone**

```bash
git add src/scripts/port-scene.ts
 git commit -m "feat: brand hero vessel as MSC Kalina"
```

---

### Task 5: Keep neighboring vessel/context and performance tiers correct

**Files:**
- Modify: `src/scripts/port-scene.ts:221-230, 1238+` only if verification requires it.

**Interfaces:**
- Consumes: `vessel(options)`.
- Produces: main `MSC KALINA` plus a smaller contextual neighbor without misleading duplicate identity.

- [ ] **Step 1: Make the main call explicit**

Change the main builder call to:

```ts
const ship = this.vessel({ name: VESSEL.name });
```

- [ ] **Step 2: Make the contextual copy unlabeled or context-labeled**

Use:

```ts
const other = this.vessel({ name: 'CONTEXT VESSEL', scale: 0.86 });
other.scale.x *= -1;
```

If the local nameplate cannot be hidden without overcomplicating the builder, omit its nameplate for `options.name === 'CONTEXT VESSEL'` and keep only a dark hull plate. Do not show `MSC KALINA` twice.

- [ ] **Step 3: Verify lite mode explicitly**

Use the existing `?`/device-based lite selection by opening the page at 390px and with a low-concurrency browser profile if available. Confirm the scene still initializes and the vessel is visible. Do not add a second rendering path.

- [ ] **Step 4: Commit context/performance corrections**

```bash
git add src/scripts/port-scene.ts
 git commit -m "perf: preserve lite hero vessel path"
```

---

### Task 6: Full verification and visual regression pass

**Files:**
- Test/verify: `src/scripts/port-scene.ts`, `src/views/Home.astro`, generated browser output.

**Interfaces:**
- Consumes: all completed vessel changes.
- Produces: verified desktop/mobile hero behavior with no regressions outside the vessel.

- [ ] **Step 1: Run the build**

```bash
npm run build
```

Expected: `Complete!` with no TypeScript/Astro errors.

- [ ] **Step 2: Run the local overflow check**

```bash
node scripts/check-overflow.mjs /
```

Expected: no overflow report at 390px.

- [ ] **Step 3: Verify the desktop camera sequence in a real browser**

Open `http://localhost:4321/`, wait for the hero to initialize, and capture/inspect these stations:

1. sea approach: overall silhouette and waterline;
2. main quay: `MSC KALINA` marking, container rhythm, bridge, funnel, cranes;
3. yard: deck cargo and superstructure depth;
4. barge: hull/wake relationship;
5. gate: no broken scene or camera clipping.

Record these pass conditions:

- ship reads as a container vessel at a glance;
- bow, waterline, deck, bridge, funnel, and cargo have distinct layers;
- the name is readable and exactly `MSC KALINA`;
- no false vessel facts appear;
- no new console errors.

- [ ] **Step 4: Verify mobile/lite and reduced motion**

Check:

- 390×844 viewport: no horizontal scroll, no crash, vessel still visible;
- `prefers-reduced-motion: reduce`: static scene renders and no camera loop is required;
- low-detail path remains materially cheaper than desktop.

- [ ] **Step 5: Review the final diff**

```bash
git diff --check HEAD~5..HEAD
git status --short
git log --oneline -6
```

Expected: only the planned vessel/hero files changed; no temporary image, debug output, or unrelated content changes remain.

- [ ] **Step 6: Final commit if verification-only fixes remain**

```bash
git add src/scripts/port-scene.ts src/views/Home.astro src/scripts/home-hero.ts
 git commit -m "test: verify cinematic MSC Kalina hero vessel"
```

---

## Self-review

- **Spec coverage:** Hull silhouette is covered by Task 2; superstructure and deck realism by Task 3; cargo rhythm and exact `MSC KALINA` identity by Task 4; context and performance by Task 5; responsive/reduced-motion/build checks by Task 6.
- **No placeholder scan:** No `TBD`, `TODO`, or unspecified implementation step is used; every implementation step names a file, location, concrete behavior, and verification command.
- **Type consistency:** `VesselOptions` is introduced in Task 1 and consumed consistently in Tasks 4–5; `VESSEL.name`, `Parts`, `textTexture`, and `stackMesh` refer to existing or explicitly defined helpers.
- **Intentional simplification:** No per-container twist locks, no external GLB model, and no unverified MSC operational claims; this preserves performance and factual accuracy while improving the visible silhouette.
