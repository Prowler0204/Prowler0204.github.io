# Development plan

Phases follow the master prompt. ✅ done · ▶ in progress · ⏸ waiting on the owner · ○ not started.

| Phase | Status | Exit criteria |
|---|---|---|
| 0 Audit & research | ✅ 2026-11-28 | Résumé, reference repo (unlicensed, study-only), owner repos, libraries and limits recorded in REFERENCES.md |
| 1 Creative exploration | ✅ A–C · ✅ D accepted in principle · ⏸ final visual approval | Owner inspects the prototype and approves explicitly |
| 2 Technical architecture | ✅ accepted · ▶ validation | Rendering reliability fixed and stress-tested on the real GPU (2026-11-28); the spike (§9) runs with the scaffold |
| 3 GitHub setup | ▶ local repo ready · ⏸ GitHub auth | Public `Prowler0204/Prowler0204.github.io` created, first push, CI green |
| 4 Core website | ○ | All sections built from content collections; both themes; responsive; a11y pass |
| 5 Hero experience | ○ | Fig. 1 with poster fallback, ≤ budgets, real portrait + real tree when supplied |
| 6 Spatial playground | ○ | Registry, points + Spark adapters, procedural scenes, Python pipeline, first lab dataset |
| 7 Scientific content | ⏸ assets | Approved figures, datasets, recordings integrated; CONTENT_PENDING cleared |
| 8 Testing & refinement | ○ | Playwright matrix, axe, Lighthouse, real-device checks, originality review vs reference |
| 9 Deployment | ⏸ approval | Owner approves public content → Pages deploy enabled |
| 10 Documentation & handover | ▶ continuous | Docs match implementation |

## Next steps (in order)

1. **Owner:** run `gh auth login`, then confirm it is done. After that (already approved): verify the account, confirm the repository does not exist, create it, audit the history, push, and verify. Deployment stays off.
2. **Owner:** inspect Direction D in a normal browser and give final visual approval. Answer CONTENT_PENDING when convenient (not blocking).
3. Phase 3 scaffold on branch `setup/astro-scaffold`: Astro 7 + TS, ESLint/Prettier, Vitest, Playwright, CI workflow (`ci.yml`), manual-only deploy workflow; the validation spike.
4. Phase 4 on `feature/core-sections`: tokens → layout → sections from content collections (exact D compositions).
5. Phase 5 on `feature/hero-fig1`: port the hero pipeline to `src/lib/spatial/hero/`, with a poster fallback and data budgets.
6. Phase 6 on `feature/playground`: viewer + adapters + registry; `pipeline/` Python scripts; run them on the first lab files.

## Production implementation plan (starts on explicit visual approval)

| Step | Branch | Deliverable | Done when |
|---|---|---|---|
| P1 Scaffold + spike | `setup/astro-scaffold` | Astro 7 + TS, ESLint, Vitest, Playwright, `ci.yml`, manual-only `deploy.yml`, self-hosted fonts, `tokens.css` | CI green; the spike (ARCHITECTURE §9) passes, including the TS 7 check |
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
| Spark bundle size (≈ 2.9 MB raw) | Load only when the splat scene opens; consider the PlayCanvas engine only if Spark fails a requirement |
| TypeScript 7 / Astro tooling compatibility | Validation spike; pin TS 5.x if needed |
| Unverified research numbers | Status flags; CONTENT_PENDING; nothing pending renders |
| Dataset size vs GitHub Pages | LoD prefixes, quantisation, SOG; per-file ≤ 25 MB; external hosting only with approval |
