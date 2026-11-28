# Third-party notices

Third-party code, data and assets included in, or loaded by, this project. Update this file whenever a dependency is added or removed.

## Design explorations (`explorations/`, not part of the production site)

| Component | Licence | How it is used | Attribution required |
|---|---|---|---|
| three.js r180 | MIT | Loaded from jsDelivr by the prototypes | Keep the MIT notice when bundled |
| Spark `@sparkjsdev/spark` 2.4.0 | MIT, © 2025 World Labs Technologies, Inc. | Loaded on demand from jsDelivr by `d-depth-of-field.html` (splat scene) | Keep the MIT notice when bundled |
| Google Fonts: Newsreader, Atkinson Hyperlegible Next, IBM Plex Mono, Archivo, JetBrains Mono, Host Grotesk, Instrument Serif, DM Mono | SIL OFL 1.1 | Loaded from Google Fonts by the prototypes | OFL: keep the licence with any redistributed font files |
| cividis colour stops | From matplotlib (Matplotlib licence) | Nine sampled stops in `explorations/shared/scenes.js` | Cite Nuñez et al. (2018) |
| magma colour stops | matplotlib viridis-family maps, CC0 | Nine sampled stops in `explorations/shared/scenes.js` | None (credit appreciated) |

All prototype code in `explorations/` (generators, viewer and pages) is original to this project. No code from the reference repository (Shailesh22290/mywebsite, unlicensed) is used.

Research numbers shown in the Direction D prototype come from the owner's own public repository `Prowler0204/nir_feature-to-3dgs` (see CONTENT_PENDING.md for items awaiting confirmation).

## Development tooling (not shipped)

| Tool | Licence | Use |
|---|---|---|
| Playwright 1.65.1 | Apache-2.0 | Visual QA against the installed Chrome (scratch harness; will join `devDependencies` in Phase 3) |

## Production site

Not scaffolded yet. Planned runtime dependencies: three.js (MIT), Spark (MIT), self-hosted OFL fonts.
