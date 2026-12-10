# GPU QA harnesses (prototype stage)

Headed Chrome on the machine's real GPU, driven by Playwright. They reproduce and guard the 2026-11-28 WebGL failure (see DEVELOPMENT_LOG.md). They move into `tests/` with the production scaffold.

Setup (once, outside the repo or after P1 adds Playwright to devDependencies): `npm i playwright`. Serve `explorations/` on port 8765. A Chrome window opens while each script runs.

| Script | What it checks |
|---|---|
| `stress.mjs [headed\|headless-gpu\|headless-sw] [idleMinutes]` | Scrolling, stage clicks, drags, 48 scene switches (with Spark), theme and resize storms, prolonged idle. Exits 2 if any context was lost |
| `recovery.mjs` | Forced `WEBGL_lose_context` loss and restore for the hero and the playground; a third loss must show the static fallback |
| `bisect.mjs bisect-variants.json` | Scroll jank per page variant (frame p50/p95, long tasks, losses) |
| `glprof.mjs <url> [scroll]` | Times every WebGL call; a render count far above the frame count means the scheduler invariant is broken |
| `overflow.mjs <url> [width]` | Elements wider than the viewport (headed, with a real scrollbar) |
| `sections.mjs <url> <outDir> [width] [theme] [height]` | One screenshot per visible section (works with `?only=`), revealing scroll-in content first |
| `element.mjs <url> <selector> <outPrefix> <widths> [theme] [actions]` | One element at several widths, optionally after `click:<selector>` or `hover-center` |

Pass criteria: 0 losses in `stress.mjs`; scroll p95 ≤ 1 display frame + 1 ms with 0 long tasks; renders ≤ display refresh rate.

**Occluded windows (Windows, found 2026-12-10).** When the test window is covered by another window (an editor, a terminal), Chrome's native occlusion tracking throttles `requestAnimationFrame` to **1 Hz**, while `document.hidden` stays `false`. A soak test then measures an almost idle page. The timing-sensitive scripts (stress, recovery, glprof, bisect) therefore launch Chrome with `--disable-features=CalculateNativeWinOcclusion`, and `stress.mjs` logs the browser's raw rAF rate (`rafPerSec`) in every snapshot. With the flag: 144 rAF/s and 48 renders/s for a whole soak. Without it: 1/s within seconds of going idle. Any harness that measures frames must record the raw rAF rate next to its own counts.

The flag is **necessary but not sufficient** for long unattended runs. In a 19-minute headed `stress.mjs` run with the flag, the browser still fell to 1 rAF/s for most phases (probably display sleep). **Long soaks therefore run `node stress.mjs headless-gpu 12`**: headless Chrome on the real Intel GPU (`--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`), with no window to occlude or sleep. That run held 118–142 rAF/s throughout. Use headed mode only for short, attended checks.

The validation spike's end-to-end test (`spike/tests/e2e/smoke.mjs`) follows the same rule.
