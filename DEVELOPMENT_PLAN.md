# Development plan

Phases follow the master prompt. ✅ done · ▶ in progress · ⏸ waiting on the owner · ○ not started.

| Phase | Status | Exit criteria |
|---|---|---|
| 0 Audit & research | ✅ 2026-11-28 | Résumé, reference repo (unlicensed, study-only), owner repos, libraries and limits recorded in REFERENCES.md |
| 1 Creative exploration | ✅ A–C · ✅ D accepted in principle · ⏸ final visual approval | Owner inspects the prototype and approves explicitly |
| 2 Technical architecture | ✅ accepted · ✅ spike passed (2026-12-10) | Rendering reliability fixed and stress-tested on the real GPU (2026-11-28); the validation spike (ARCHITECTURE §9) passes on branch `setup/validation-spike` |
| 3 GitHub setup | ✅ repository live, not deployed (2026-12-10) · CI with P1 | Public `Prowler0204/Prowler0204.github.io` created, first push, CI green |
| 4 Core website | ○ | All sections built from content collections; both themes; responsive; a11y pass |
| 5 Hero experience | ○ | Fig. 1 with poster fallback, ≤ budgets, real portrait + real tree when supplied |
| 6 Spatial playground | ○ | Registry, points + Spark adapters, procedural scenes, Python pipeline, first lab dataset |
| 7 Scientific content | ⏸ assets | Approved figures, datasets, recordings integrated; CONTENT_PENDING cleared |
| 8 Testing & refinement | ○ | Playwright matrix, axe, Lighthouse, real-device checks, originality review vs reference |
| 9 Deployment | ⏸ approval | Owner approves public content → Pages deploy enabled |
| 10 Documentation & handover | ▶ continuous | Docs match implementation |

## Next steps (in order)

1. ~~GitHub setup~~ done 2026-12-10 (repository live, Pages source set to Actions, no deploy workflow).
2. ~~Validation spike~~ done 2026-12-10 on `setup/validation-spike` (ARCHITECTURE §9): all checks pass.
3. **Owner:** inspect Direction D in a normal browser and give final visual approval. Answer CONTENT_PENDING when convenient (not blocking).
4. After approval, P1: the production scaffold on `setup/astro-scaffold`, starting from the spike's config, `src/lib/spatial/` and tests.
5. Phase 4 on `feature/core-sections`: tokens → layout → sections from content collections (exact D compositions).
6. Phase 5 on `feature/hero-fig1`: port the hero pipeline to `src/lib/spatial/hero/`, with a poster fallback and data budgets.
7. Phase 6 on `feature/playground`: viewer + adapters + registry; `pipeline/` Python scripts; run them on the first lab files.

## Production implementation plan (starts on explicit visual approval)

| Step | Branch | Deliverable | Done when |
|---|---|---|---|
| P1 Scaffold | `setup/astro-scaffold` | Astro 7 + TS 6, ESLint, Vitest, Playwright, `ci.yml`, manual-only `deploy.yml`, self-hosted fonts, `tokens.css`; config, CSP and `lib/spatial` carried over from the spike | CI green, including the spike's unit and end-to-end checks (headless SwiftShader in CI) |
| P2 Content layer | `feature/content-model` | Zod collections, the `assets.json` manifest with `check:assets`, all verified copy moved from the prototype | Tests prove that `pending` content never renders |
| P3 Core sections | `feature/core-sections` | Header/index, about, exhibits, notebook, matrix, education, beyond, contact; both themes; 390–1920 px | Visual QA matrix passes; axe reports no issues |
| P4 Spatial core | `feature/spatial-core` | `viewer.ts` (scheduler invariant, loss recovery, pause, DPR, frame cap), controls, quality | Unit and forced-loss end-to-end tests pass; stress harness passes |
| P5 Hero (Fig. 1) | `feature/hero-fig1` | Poster-first hero, lazy 3D chunk, illustrative labels, real portrait when supplied | Within budgets; fallback verified |
| P6 Playground | `feature/playground` | Registry, points and Spark adapters, procedural scenes, `pipeline/` (laspy, splat-transform), first lab dataset | Scene-switching stress test passes; awaiting-data scenes excluded from the build |
| P7 Hardening | `fix/*` | Lighthouse, real devices (Android, iOS Safari, Firefox), originality review | Budgets met; owner review |
| P8 Deploy | `main` | Enable the Pages deploy | Owner approves the public content |

Each step ends with a DEVELOPMENT_LOG entry and a PR merged after CI passes.

## Branching

`main` stays deployable (once deploys are enabled). Work happens on `setup/*`, `feature/*`, `content/*` and `fix/*` branches with descriptive commits, merged by PR after CI passes. No force-pushes. Large raw data is never committed.

## Risks being tracked

| Risk | Mitigation |
|---|---|
| WebGL context loss | **Root cause found and fixed (2026-11-28):** a duplicate-rAF bug in the viewer caused exponential re-rendering and a GPU watchdog reset. The remaining risk is genuine driver resets. Recovery and a give-up fallback are implemented and tested; production adds unit and end-to-end guards |
| Untested browsers (Safari/iOS, Firefox, Android GPUs) and screen readers | Real-device pass in P7. Spark on iOS Safari is the least certain item |
| Spark state after a context restore | The playground re-mounts the scene on restore (tested with a forced loss) |
| Inconsistencies in the reported research results (A2, A3, A9) | No aggregate figure is shown; each result needs its own approval (A10) |
| Spark bundle size (2.7 MB raw, 948 KB gzip, measured in the spike) | Its own chunk, fetched only when the splat scene opens (verified); consider the PlayCanvas engine only if Spark fails a requirement |
| TypeScript 7 / Astro tooling compatibility | **Resolved:** `@astrojs/check` 0.9.12 supports TS ^5 or ^6 only, so TS 6.0.3 is pinned; revisit when the checker supports 7 |
| Browser throttling hides frame problems in headed GPU tests | Found 2026-12-10: a covered Chrome window on Windows gets 1 Hz rAF. QA launches with `--disable-features=CalculateNativeWinOcclusion` and records the raw rAF rate |
| Unverified research numbers | Status flags; CONTENT_PENDING; nothing pending renders |
| Dataset size vs GitHub Pages | LoD prefixes, quantisation, SOG; per-file ≤ 25 MB; external hosting only with approval |
