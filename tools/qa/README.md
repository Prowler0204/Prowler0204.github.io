# GPU QA harnesses (prototype stage)

Headed Chrome on the machine's real GPU, driven by Playwright. They reproduce and guard the 2026-11-28 WebGL failure (see DEVELOPMENT_LOG.md). They move into `tests/` with the production scaffold.

Setup (once, outside the repo or after P1 adds Playwright to devDependencies): `npm i playwright`. Serve `explorations/` on port 8765. A Chrome window opens while each script runs.

| Script | What it checks |
|---|---|
| `stress.mjs [headed] [idleMinutes]` | Scrolling, stage clicks, drags, 48 scene switches (with Spark), theme and resize storms, prolonged idle. Exits 2 if any context was lost |
| `recovery.mjs` | Forced `WEBGL_lose_context` loss and restore for the hero and the playground; a third loss must show the static fallback |
| `bisect.mjs bisect-variants.json` | Scroll jank per page variant (frame p50/p95, long tasks, losses) |
| `glprof.mjs <url> [scroll]` | Times every WebGL call; a render count far above the frame count means the scheduler invariant is broken |
| `overflow.mjs <url> [width]` | Elements wider than the viewport (headed, with a real scrollbar) |
| `sections.mjs <url> <outDir> [width] [theme] [height]` | One screenshot per visible section (works with `?only=`), revealing scroll-in content first |
| `element.mjs <url> <selector> <outPrefix> <widths> [theme] [actions]` | One element at several widths, optionally after `click:<selector>` or `hover-center` |

Pass criteria: 0 losses in `stress.mjs`; scroll p95 ≤ 1 display frame + 1 ms with 0 long tasks; renders ≤ display refresh rate.
