# CLAUDE.md: working on Chirayu Sakarkar's portfolio

Read before doing anything: **DEVELOPMENT_LOG.md** (newest entry first), then DEVELOPMENT_PLAN.md and CONTENT_PENDING.md. ARCHITECTURE.md and DESIGN_SYSTEM.md define how to build; CONTENT_GUIDE.md and ASSET_PIPELINE.md define content and data.

## Non-negotiables

- **Privacy:** never publish or commit the original résumé (`/Resume*.pdf` is git-ignored), the phone number, or any grades (CPI/CGPA, percentages, marks). Never add analytics or third-party runtime requests without the owner's approval.
- **Truthfulness:** no invented facts, results, publications, photos or stock imagery. Unverified metrics and assets carry `status: pending` and must not render. Simulations and generated scenes are labelled "procedural" or "illustrative".
- **Originality:** the reference site (Shailesh22290/mywebsite) has **no licence**. Study only; copy nothing; do not resemble it (Inter, Tailwind blues, dark-default slate theme, rounded shadowed cards, centred hero, coastal city skyline).
- **Data:** originals never enter git. Only pipeline outputs in `public/data/` (after the sensitivity check) are committed. Credit "GeoAI4Cities Lab, IISER Bhopal".
- **Deployment:** GitHub Pages deploys stay manual-only until the owner approves the public content.
- **Do not re-ask** decisions recorded in DEVELOPMENT_LOG.md / CONTENT_PENDING.md §D.

## Environment (Windows 11)

- Node 24.22.3 at `C:\Program Files\nodejs` (if a tool shell does not see it, prefix `PATH`), npm 11, git 2.55, GitHub CLI 2.106 (authenticated as Prowler0204), Python 3.14, Chrome and Edge installed.
- Repo-local git identity: `Chirayu Sakarkar <158067103+Prowler0204@users.noreply.github.com>` (keeps the personal email out of public history).
- Remote: `origin` = `https://github.com/Prowler0204/Prowler0204.github.io` (public, created 2026-12-10). **Pages is set to the "GitHub Actions" source with no deploy workflow, so nothing is published** (https://prowler0204.github.io/ returns 404). Do not add a deploy workflow that runs on push until the owner approves the public content.

## Validation spike (`spike/`, branch `setup/validation-spike`)

- Not the production site; it proves the stack (ARCHITECTURE §9). `cd spike && npm ci --ignore-scripts` (no dependency needs an install script), then `npm run check`, `npm test`, `npm run build`, `npm run preview`, and `node tests/e2e/smoke.mjs [--headless] [--idle=<s>]` against the preview server.
- Code in `spike/src/lib/spatial/` (scheduler, loss guard, viewer, adapters) is the starting point for P4 and moves to `src/lib/spatial/` with the scaffold.

## Working on the prototypes (`explorations/`)

- Serve with `python -m http.server 8765` in `explorations/` (pages also open from disk).
- Test hooks in `d-depth-of-field.html`: `?theme=dark|light`, `?scene=lidar|splat|terrain|scan`, `?only=<section ids, comma-separated>`, `?qa=1` (exposes `window.__qa.report()`: frames, losses, GPU memory per viewer). GPU harnesses: `tools/qa/` (see its README).
- Visual QA: headless Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=…`. The window cannot go below ~500 px wide (use a ≥ 600 px window for mobile layouts), and screenshots taller than ~10,000 px tile/repeat (capture sections with `?only=`). Spark needs a real GPU or long real-time waits. For GPU behaviour use the headed real-GPU harnesses (stress, recovery, jank bisection; see DEVELOPMENT_LOG 2026-11-28 evening).

## Engineering rules learned the hard way

- **One pending `requestAnimationFrame` per viewer, ever.** Check the pending id on every scheduling path. A second rAF doubles renders each frame and ends in a GPU watchdog reset that kills every context on the page (2026-11-28).
- Never call `renderer.forceContextLoss()` on scene switches: Chrome blocks WebGL for the page after repeated losses. Reuse one context; dispose geometries and materials.
- `flat` is a reserved word in GLSL ES 3.00; don't name attributes `flat`.
- Spark colours are passed raw (no sRGB→linear conversion); add `SparkRenderer` to the scene; await `mesh.initialized`.
- Shuffle point arrays once, so density control is `setDrawRange`.
- Render on demand; pause off-screen; reduced motion means final states with no glides.
- GPU tests on Windows: a covered or sleeping headed window gets 1 Hz rAF while `document.hidden` stays false. Headed runs use `--disable-features=CalculateNativeWinOcclusion` and stay short. Long soaks run headless on the real GPU (`stress.mjs headless-gpu`). Always record the raw rAF rate next to render counts.
- Run Astro through `scripts/astro.mjs` (the npm scripts do): it disables Astro's CLI telemetry without touching global settings.
- Keep the CSP strict. Spark needs only `'wasm-unsafe-eval'` and `worker-src blob:`. Use Prism, not Shiki, for code blocks.

## Commit style

Imperative subject ≤ 72 chars, a body explaining why, on a feature branch; end with the attribution trailer the session specifies.
