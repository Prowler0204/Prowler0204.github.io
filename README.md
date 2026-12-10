# Chirayu Sakarkar: research portfolio

Source for **https://prowler0204.github.io/** (not yet deployed): a single-page research portfolio combining editorial design with interactive spatial visualisation (point clouds, Gaussian splats, procedural scenes).

**Status (2026-12-10):** design phase. Direction D "Depth of Field" is accepted in principle and being refined, and is awaiting the owner's final visual approval. The production Astro site is not built yet; the architecture validation spike passed (branch `setup/validation-spike`, `spike/`). GitHub Pages is configured but **nothing is deployed**. See `DEVELOPMENT_PLAN.md`.

## View the design prototypes

```bash
cd explorations
python -m http.server 8765
# open http://127.0.0.1:8765/  (the board compares directions A–D)
```

The prototypes also open directly from disk. They load three.js, Spark and fonts from public CDNs for convenience only; production self-hosts everything.

## Documentation

| File | Purpose |
|---|---|
| `DEVELOPMENT_LOG.md` | What happened, milestone by milestone (start here) |
| `DEVELOPMENT_PLAN.md` | Phases, next steps, risks |
| `ARCHITECTURE.md` | Stack, rendering design, CI/CD, performance budgets |
| `DESIGN_SYSTEM.md` | Tokens, type, layout, motion, accessibility |
| `CONTENT_GUIDE.md` | How to update content and add datasets |
| `CONTENT_PENDING.md` | Facts and decisions awaiting the owner |
| `ASSET_PIPELINE.md` | Research data → web-ready files |
| `REFERENCES.md` | Research, libraries, licences, limits |
| `THIRD_PARTY_NOTICES.md` | Third-party code and assets in use |
| `CLAUDE.md`, `AGENTS.md` | Instructions for coding agents |

## Privacy

The repository is public. The original résumé, grades, phone number, raw research data and credentials are excluded by `.gitignore` and project rules. Research data appears only as approved, optimised derivatives credited to the GeoAI4Cities Lab, IISER Bhopal.

## Licence

Not yet chosen (see CONTENT_PENDING.md B3); all rights reserved until then.
