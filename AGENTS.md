# AGENTS.md

Instructions for any coding agent working in this repository. **CLAUDE.md is the canonical, more detailed version. Follow it.** The essentials:

1. Start by reading `DEVELOPMENT_LOG.md` (newest entry), `DEVELOPMENT_PLAN.md` and `CONTENT_PENDING.md`.
2. Never commit or publish: the original résumé, the phone number, grades of any kind, raw research data, credentials, or `.env` files.
3. Only verified content renders (`status: verified | approved`). Never invent results, publications, photos or affiliations. Label simulations.
4. The reference repository is unlicensed: study only, copy nothing, and keep the visual identity distinct.
5. Rendering: one persistent WebGL context per canvas; no `forceContextLoss()`; lazy-load heavy renderers (Spark) per scene; respect `prefers-reduced-motion`.
6. Work on branches (`setup/*`, `feature/*`, `content/*`, `fix/*`); no force-pushes; deployments are manual until the owner approves.
7. Update `DEVELOPMENT_LOG.md` at the end of each milestone: work done, files, validation actually run, open issues, next step.
