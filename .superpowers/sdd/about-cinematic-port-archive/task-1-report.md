# Task 1 report: Establish the About motion test contract

## Changed files

- `htitwebsite/scripts/qa-interactions.mjs` — replaced the obsolete About dossier interaction checks with assertions/reporting for `[data-about-archive]`, `[data-about-opening]`, all eight required section IDs, and zero obsolete selector elements.
- `htitwebsite/scripts/qa-about.mjs` — added the Chrome/Playwright QA script for Vietnamese and English About routes, anchor scrolling, hidden-content and overflow checks, and the 390x844 mobile check.

Existing uncommitted UI/source changes in `htitwebsite/src/styles/global.css`, `htitwebsite/src/views/About.astro`, and `htitwebsite/src/assets/` were preserved and not staged.

## Commands and output

- `git diff --check; node --check scripts/qa-about.mjs; node --check scripts/qa-interactions.mjs` — passed; `git diff --check` emitted only Git's normal LF-to-CRLF warning.
- `npm run dev -- --background` — started Astro at `http://localhost:4322` because port 4321 was occupied.
- `BASE=http://localhost:4322 node scripts/qa-about.mjs` — expected failure against the current route; reported only missing `[data-about-archive]` and `[data-about-opening]` on both routes and the mobile opening check. No runtime script errors or missing required section errors.
- `BASE=http://localhost:4322 node scripts/qa-interactions.mjs` — completed with `errors: []`; existing route checks passed. The About report showed all eight section IDs and zero obsolete selector elements, while the new attributes were correctly absent.

## Self-review

- The new About script uses the existing Chrome executable and Playwright style.
- Both locale routes are checked for console/page errors, archive/opening markers, all required section IDs, visible hidden content, obsolete selectors, and horizontal overflow.
- The `tam-nhin` subnav click is followed by a smooth-scroll wait and checks increasing `scrollY` plus a target top between 0 and 180.
- Vietnamese mobile layout is checked at 390x844 for the opening marker and horizontal overflow.
- Failure status is set with `process.exitCode = 1` only when collected errors exist.
- No UI source files were edited.

## Concerns

The QA script is intentionally red against the current implementation because the upcoming `[data-about-archive]` and `[data-about-opening]` attributes are not present yet. The task brief explicitly requires retaining those strict assertions rather than weakening them.

## Fix report: enforce the interaction QA contract

### Changed files

- `htitwebsite/scripts/qa-interactions.mjs` — retained the structured `out.about` report and now appends explicit errors plus sets `process.exitCode = 1` when the archive marker, opening marker, any required section, or obsolete-selector count fails the contract.

### Commands and output

- `node --check scripts/qa-about.mjs` — passed.
- `node --check scripts/qa-interactions.mjs` — passed.
- `BASE=http://localhost:4322 node scripts/qa-about.mjs` — exit 1 as expected. Errors were limited to missing `[data-about-archive]` and `[data-about-opening]` on both routes plus the missing mobile opening marker.
- `BASE=http://localhost:4322 node scripts/qa-interactions.mjs` — exit 1 as required. The meaningful JSON report remained intact, and its `errors` field specifically contained `about: missing [data-about-archive]` and `about: missing [data-about-opening]`; all required section IDs were present and obsolete selector count was zero.

### Self-review and concerns

The enforcement runs immediately after collecting `out.about`, so the report is printed even when the contract fails. Existing unrelated interaction checks continue to run before the final nonzero exit. The current implementation intentionally fails until the upcoming About markers are implemented; no UI source files were changed.
