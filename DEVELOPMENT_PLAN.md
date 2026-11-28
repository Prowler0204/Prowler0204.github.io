# Development plan

Phases follow the master prompt. ✅ done · ▶ in progress · ⏸ waiting on the owner · ○ not started.

| Phase | Status | Exit criteria |
|---|---|---|
| 0 Audit & research | ✅ 2026-11-28 | Résumé, reference repo (unlicensed, study-only), owner repos, libraries and limits recorded in REFERENCES.md |
| 1 Creative exploration | ✅ A–C · ▶ D awaiting approval | Owner approves Direction D (or requests changes) |
| 2 Technical architecture | ▶ proposed | ARCHITECTURE.md accepted; validation spike passes (§9 there) |
| 3 GitHub setup | ▶ local repo ready · ⏸ GitHub auth | Public `Prowler0204/Prowler0204.github.io` created, first push, CI green |
| 4 Core website | ○ | All sections built from content collections; both themes; responsive; a11y pass |
| 5 Hero experience | ○ | Fig. 1 with poster fallback, ≤ budgets, real portrait + real tree when supplied |
| 6 Spatial playground | ○ | Registry, points + Spark adapters, procedural scenes, Python pipeline, first lab dataset |
| 7 Scientific content | ⏸ assets | Approved figures, datasets, recordings integrated; CONTENT_PENDING cleared |
| 8 Testing & refinement | ○ | Playwright matrix, axe, Lighthouse, real-device checks, originality review vs reference |
| 9 Deployment | ⏸ approval | Owner approves public content → Pages deploy enabled |
| 10 Documentation & handover | ▶ continuous | Docs match implementation |

## Next steps (in order)

1. **Owner:** authenticate GitHub CLI (`gh auth login`), then the repository is created and pushed (approved).
2. **Owner:** review Direction D; answer CONTENT_PENDING A1–A7 when convenient (not blocking).
3. Phase 3 scaffold on branch `setup/astro-scaffold`: Astro 7 + TS, ESLint/Prettier, Vitest, Playwright, CI workflow (`ci.yml`), manual-only deploy workflow; the validation spike.
4. Phase 4 on `feature/core-sections`: tokens → layout → sections from content collections (exact D compositions).
5. Phase 5 on `feature/hero-fig1`: port the hero pipeline to `src/lib/spatial/hero/`, with a poster fallback and data budgets.
6. Phase 6 on `feature/playground`: viewer + adapters + registry; `pipeline/` Python scripts; run them on the first lab files.

## Branching

`main` stays deployable (once deploys are enabled). Work happens on `setup/*`, `feature/*`, `content/*` and `fix/*` branches with descriptive commits, merged by PR after CI passes. No force-pushes. Large raw data is never committed.

## Risks being tracked

| Risk | Mitigation |
|---|---|
| WebGL context loss on some GPUs (seen in headless Chrome on an Intel UHD) | One persistent context per canvas; never force loss; poster fallback; real-device testing |
| Spark bundle size (≈ 2.9 MB raw) | Load only when the splat scene opens; consider the PlayCanvas engine only if Spark fails a requirement |
| TypeScript 7 / Astro tooling compatibility | Validation spike; pin TS 5.x if needed |
| Unverified research numbers | Status flags; CONTENT_PENDING; nothing pending renders |
| Dataset size vs GitHub Pages | LoD prefixes, quantisation, SOG; per-file ≤ 25 MB; external hosting only with approval |
