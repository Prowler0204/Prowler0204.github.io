# Validation spike

Not the production site and not a design proposal. It answers the open questions in ARCHITECTURE.md §9 before the production scaffold is written:

- Does Astro 7 type-check with TypeScript 7? (No: `@astrojs/check` 0.9.12 supports TS 5 and 6. TS 6.0.3 is pinned.)
- Can three.js 0.187 and Spark 2.4 share **one** WebGL context, bundled (not from a CDN), under a strict CSP?
- Do the bundles meet the budgets in §6?
- Do the scheduler invariant and the context-loss protocol hold in TypeScript, with unit and end-to-end tests?

Results are recorded in ARCHITECTURE.md §9 and DEVELOPMENT_LOG.md (2026-12-10).

## Run

```sh
npm ci --ignore-scripts      # no dependency needs an install script (checked 2026-12-10)
npm run check                # astro check (TS 6)
npm test                     # Vitest: scheduler invariant, loss guard
npm run build && npm run preview
node tests/e2e/smoke.mjs     # headed Chrome on the real GPU; --headless for SwiftShader; --idle=<s> soak length
```

The npm scripts run Astro through `scripts/astro.mjs`, which disables Astro's CLI telemetry.

## What is here

| Path | Purpose |
|---|---|
| `src/lib/spatial/scheduler.ts` | Demand-driven frames, at most one pending rAF, 60 fps cap, pause/halt |
| `src/lib/spatial/loss-guard.ts` | `webglcontextlost`/`restored` protocol with the give-up path |
| `src/lib/spatial/viewer.ts` | One persistent renderer: DPR cap, resize, visibility, loss handling, `?qa=1` report |
| `src/lib/spatial/adapters/` | Procedural points; procedural Gaussian splats via a dynamic Spark import |
| `src/lib/spatial/stage.ts` | Scene switching in one context, re-mount on restore (the playground pattern) |
| `src/pages/index.astro` | Poster first; the 3D chunk loads after first paint when visible; Save-Data keeps the poster |
| `tests/e2e/smoke.mjs` | 24 checks: pixels drawn, one context, lazy Spark, frame cap, soak, off-screen pause, restore, give-up, CSP, no third-party requests |

Everything rendered here is generated, not measured.
