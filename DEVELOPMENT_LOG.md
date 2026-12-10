# Development log

Newest first. Each milestone records completed work, files changed, validation, open issues, next milestone and key decisions.

---

## 2026-12-10 (afternoon) · Architecture validation spike (ARCHITECTURE §9)

### Completed
- **Spike** in `spike/` on branch `setup/validation-spike`. It is not the production site and does not pre-empt the visual approval: it proves the stack, and its code is the starting point for P1/P4.
  - Astro 7.4.14 static, TypeScript 6.0.3, three 0.187.0, Spark 2.4.0, Vitest 5.1.2, Playwright 1.65.2, all pinned exactly.
- **Install scripts inspected before anything ran.**
  - The only dependency that declares one is `fsevents`, macOS-only and not installed here.
  - sharp 0.35 ships prebuilt `@img/*` binaries; Vite 8 uses rolldown/oxc native packages; Spark's scripts are build-time only.
  - So `npm ci --ignore-scripts` is the documented install.
- **Astro CLI telemetry is off.** Astro sends anonymous usage data by default. The npm scripts run Astro through `scripts/astro.mjs`, which sets `ASTRO_TELEMETRY_DISABLED=1`; no global setting is changed. Checked that `astro --version` (the only command run before the wrapper existed) returns before the telemetry hook.
- **Rendering core ported to TypeScript** (`spike/src/lib/spatial/`):
  - `scheduler.ts` (single pending rAF, 60 fps cap, visibility, halt and resume);
  - `loss-guard.ts` (preventDefault, restore, give up on a 4 s timeout or on a third loss);
  - `viewer.ts` (one persistent renderer, DPR cap, resize, IntersectionObserver and `visibilitychange` pause, `?qa=1` report);
  - points and splat adapters; `stage.ts` (scene switching in one context, re-mount on restore).
- **Smoke page:** poster first; the 3D chunk loads after first paint when the figure is visible; Spark is a second dynamic import; Save-Data keeps the poster.
- **CSP** via Astro's `security.csp`, with Prism instead of Shiki (see ARCHITECTURE §8).

### Results
| Question (§9) | Result |
|---|---|
| `astro check` with TS 7 | **Not supported yet.** `@astrojs/check` 0.9.12 declares `typescript ^5 \|\| ^6`. TS 6.0.3 pinned: 0 errors, 0 warnings, 0 hints |
| three + Spark in one context, bundled | Yes. Spark's chunk imports three from the hero chunk (**one three instance**); points and splats render in one canvas, with pixel coverage measured at 19.8 % and 37.2 % |
| Budgets (§6, gzip) | Initial JS **1.5 KB** (≤ 30). Hero chunk, three + viewer + points, **134 KB** (≤ 180). Spark **948 KB** (2.7 MB raw), its own chunk, fetched only when the splat scene opens. HTML 1.7 KB |
| Strict CSP | No violations. Spark needs exactly `'wasm-unsafe-eval'` and `worker-src blob:` |
| Third-party requests | None |
| Unit: scheduler invariant | 6/6 Vitest tests. A mutation test (removing the pending check) makes the invariant test fail, so it guards the 2026-11-28 bug |
| End-to-end (headed, Intel UHD, `tests/e2e/smoke.mjs`) | **24/24.** 48 scene switches and 20 resizes: 0 losses, GPU memory flat (2 geometries, 3 textures, 2 programs). **6 min soak:** 47–48 renders/s every 10 s, with the browser at 142–143 rAF/s (144 Hz ÷ 3 under the 60 fps cap). Off-screen: 0 frames. Reduced motion: 0 idle frames. Forced loss on the splat scene: restored and re-mounted, pixels back, no leak. Third loss and an unrestored loss both fall back to the poster. Save-Data: no 3D fetched. No console errors |

### Problems found and fixed
- **An unhandled rejection with no reason on context loss.** three's `probeAsync` calls `reject()` with no argument when `clientWaitSync` reports `WAIT_FAILED`, and Spark leaves its sort-readback promise unhandled. A loss during a splat sort therefore logged `Uncaught (in promise) undefined`. The viewer now swallows exactly that case, so CI keeps seeing real errors (ARCHITECTURE §4).
- **Headed soak tests were partly measuring a throttled browser.** On Windows, when the Chrome window is covered by another window, Chrome throttles `requestAnimationFrame` to **1 Hz** within seconds, while `document.hidden` stays false.
  - Shown with an independent raw rAF counter: 1.0 rAF/s, and the viewer's renders tracked it exactly. So the scheduler was correct.
  - With `--disable-features=CalculateNativeWinOcclusion`: 144 rAF/s and 48 renders/s for the whole run.
  - The spike test, `stress.mjs`, `recovery.mjs`, `glprof.mjs` and `bisect.mjs` now launch with that flag. The soak checks compare renders with the raw rAF rate, so a throttled browser can no longer pass as healthy.
  - The flag is not enough for long unattended runs. A 19-minute headed `stress.mjs` run with the flag still fell to 1 rAF/s for most phases (probably display sleep), so its 0 losses proved little.
  - **Re-run of the 2026-11-28 prototype stress test** in a new `headless-gpu` mode (headless Chrome on the real Intel UHD, D3D11, no window): browser 118–142 rAF/s through every phase (50–86 during the theme and resize storms). Scrolling, interactions, 48 switches with Spark, 20 theme toggles, resize storm: **0 losses**. 6 min hero idle: 0 frames (correct, demand-driven). 6 min splat idle: 17,187 frames = **47.7 fps** under the cap, 0 losses. GPU memory flat (2 geometries, 3 textures, 2 programs before Spark; 9 textures with Spark mounted); heap 21–33 MB. The November conclusion holds, now with proof that the GPU was actually working.
- `/favicon.ico` 404: the spike has a favicon (the production site will too).

### Next
Owner: final visual approval of D. Then P1 starts from the spike (config, CSP, `lib/spatial`, tests). The spike branch is not merged into `main` until then.

---

## 2026-12-10 · GitHub repository live (not deployed), Direction D visual refinement

### Completed
- **GitHub (approved; authentication done by the owner).**
  - Checks before creating: the account is `Prowler0204`; `Prowler0204/Prowler0204.github.io` did not exist; history re-audited (3 commits, no-reply author only, no phone number, grades, personal email, keys or tokens, PDFs or raw data).
  - Created the repository **empty and public**. **Before the first push**, set Pages to `build_type: workflow` (GitHub Actions source). A user-site repository would otherwise publish its default branch.
  - Pushed `main`. Verified: remote head = local head; 0 Actions runs; no Pages builds; https://prowler0204.github.io/ returns **404**.
  - Deployment stays off until the owner approves; there is no deploy workflow.
- **Visual review** of D (headed Chrome, 1440 light and dark, 390 mobile; new `tools/qa/sections.mjs`) against the brief ("premium creative portfolio, not a journal; not text-heavy or dashboard-like"). Found:
  - an empty spectrogram grid that read as broken;
  - a full-width empty before/after slider;
  - the Exhibit I chart unreadable on phones, with colliding labels;
  - on mobile, the C.H.I.R.P. grid placed above its heading, a caption overlap and a metric overflowing;
  - the skills matrix showing one of five project columns on mobile;
  - the same section-head composition repeated seven times.
- **Exhibit II (C.H.I.R.P.)** is now a **spectrogram vitrine** on the dark plate.
  - It shows a *synthetic* bird call generated in the page: three falling whistles, a trill and a rising note, on a mel scale. It is labelled "synthetic call made in the page · not a campus recording".
  - A toggle switches between a finer view (128 × 344, labelled illustrative) and the **64 × 86 model input**, with a crossfade. This shows the project's downsampling idea without inventing data.
  - Hover or arrow keys give a per-cell readout in dB.
  - **▶ Play the synthetic call** synthesises the same notes with WebAudio, only on a click, while a playhead follows.
- **Exhibit III (street detection).** The empty slider is replaced by a **loss lab**:
  - cross-entropy, focal and Poly-1 curves with a γ slider;
  - a plain-language readout ("at 90 % confidence focal keeps 1 % of the loss…");
  - a hover crosshair.
  - It uses standard formulas (Lin 2017; Leng 2022) with illustrative parameters, stated as "not the tuned values of v9".
  - The image slot is now a compact hatched placeholder; numbers moved beside the title.
- **Exhibit I chart:** drawn at the container's real width (legible on phones; row labels above rows; fewer ticks); trailing value labels removed (values are in tooltips and the data table); the data table scrolls inside its box.
- **Compositions:**
  - Notebook entries carry large light serif year numerals (the current year in the accent colour).
  - Capabilities has a sticky side header beside the matrix.
  - On phones the matrix becomes one block per skill, listing every project that used it with its evidence mark.
- **Small fixes:** C.H.I.R.P. order and overlap on tablet and phone; metric sizes; legend wrapping; "write to me" no longer orphans.
- **Docs:** DESIGN_SYSTEM (composition variety, chart and slot rules, new components), REFERENCES (loss formulas, mel scale), CONTENT_PENDING (synthetic stand-ins), CLAUDE (remote and Pages guard), README status, tools/qa README (`sections.mjs`, `element.mjs`).

### Validation performed (headed Chrome, Intel UHD)
- Screenshots of the work, research and capabilities sections at 1440 light and dark and at 390 light and dark; the spectrogram at 1440, 700 and 390, in both resolutions, with hover; the loss lab at 1440 and 390 in dark. No page errors.
- Hover readout verified at 1440 (frame 35/86 · band 40/64 · −6 dB).
- Regressions all pass:
  - `recovery.mjs`: restore, re-mount and give-up all work.
  - Scroll jank: p50 6.9 ms, p95 7.1 ms, 0 context losses.
  - `stress.mjs`: exit 0, 0 losses.
  - `overflow.mjs` at 1440, 1024, 700 and 390: no page overflow (the clipped ruler tick is expected).
- Not checked: listening to the synthetic call on speakers (the WebAudio graph runs without errors); Firefox and Safari; screen readers.

### Next
The owner's final visual approval of D (now with the refinements). Then P1: scaffold and validation spike.

---

## 2026-11-28 (evening) · WebGL reliability root cause, results discrepancy, asset workflow, production plan

### Owner direction recorded (do not re-ask)
- Direction D **accepted in principle**; final visual approval follows the owner's inspection of the prototype. It should feel like a premium creative research portfolio, not a journal. Production starts only after explicit approval.
- GitHub: create, audit and push once the owner confirms `gh auth login`; Pages deployment stays disabled.
- Lab **data** permission ≠ permission for unpublished results, figures or manuscripts (CONTENT_PENDING A10).

### Completed
- **WebGL root cause found and fixed** (`explorations/shared/viewer.js`). Reproduced in **headed** Chrome with default flags on the Intel UHD (D3D11), so it was not a headless artefact.
  - Profiling every GL call showed **131,071 render calls in 7 s** (2¹⁷ − 1).
  - Cause: frame callbacks (the hero's `setS → invalidate`, OrbitControls `change`) scheduled a rAF, and the end of `tick()` scheduled another over it. The orphaned frame doubled the ticks every frame.
  - Effect: main-thread frames of 10–28 s, then a GPU watchdog reset that lost both contexts at once. This is the same failure as prototype B's.
  - Fix: at most one pending rAF per viewer.
- **Recovery and fallback.** The viewer now:
  - stops on loss and lets three.js restore;
  - calls `onRestore`, which makes the playground re-mount the current scene (including Spark);
  - gives up after 4 s without a restore or more than 2 losses, calling `onFail`. The hero then shows its 2D image and depth stand-in, and the playground shows a message.
- **Also in the viewer:** a 60 fps cap (`maxFps`); `powerPreference: 'default'`; and a `?qa=1` hook (`window.__qa.report()`).
- **Scientific labelling** in the hero:
  - "FIG. 1 · ILLUSTRATIVE".
  - The caption states that no reconstruction runs and that the depth and scan are stand-ins.
  - Stage labels changed from "monocular model" / "laser scanner" to "stand-in for a monocular estimate" / "stand-in for a laser measurement".
- **Exhibit I:** the F-score line is marked "to confirm"; the caption says no overall figure is shown.
- **Layout:** fixed a 1 px horizontal overflow (ruler tick) at 1440 px in headed Chrome.
- **Results discrepancy (CONTENT_PENDING A2) investigated.** The owner's repository was read only and is unchanged.
  - All six overall figures (MAE, RMSE and relative error, aligned and post-processed) are the exact unweighted means of a *different* per-specimen data set hard-coded in `LAI/Report/plot_error_reduction.py`.
  - So it is a reporting inconsistency between two runs, not weighting or rounding. Which run is final is unknown.
  - Also found: the F-scores in `post_metrics.txt` differ from the README's (A3), and `lai_error_reduction.png` and its caption belong to the other run (A9).
- **Docs:**
  - ARCHITECTURE: scheduler invariant, recovery protocol, GPU sharing, §5a asset manifest, spike steps.
  - ASSET_PIPELINE: the intake workflow.
  - CONTENT_GUIDE: asset ids.
  - DEVELOPMENT_PLAN: production plan P1–P8 and updated risks.
  - CONTENT_PENDING: A2 investigation, plus A9 and A10.
- **Pre-push audit of the local history:**
  - 32 tracked files, authored only under the no-reply identity;
  - no phone numbers, grades, personal email, keys or tokens;
  - largest file 496 KB.

### Validation performed (headed Chrome 1440×900, Intel UHD, ANGLE D3D11, default flags)
| Test | Before fix | After fix |
|---|---|---|
| Scroll jank (56 wheel steps) | 1–3 steps in 60–88 s; frames 10–28 s | 3.5 s; p50 6.9 ms, p95 7.1 ms; 0 long tasks |
| Stress: 3 scroll passes, 30 stage clicks, 20 drags, 48 scene switches (Spark included), 20 theme toggles, 24-step resize storm, 6 min hero idle + 6 min splat idle | 3 losses; both contexts dead at 24 s | **0 losses**; memory flat (2 geometries, 3 textures, 2 programs); heap back to ~21 MB; idle hero draws 0 frames |
| Forced loss via `WEBGL_lose_context` | not handled | hero restored; playground restored with Spark re-mounted and switching works; 3rd loss gives up to the static fallback |
| Prototypes B and C (jank) | B failed | smooth, 0 losses |
| Idle splat preview frame rate | ~150 fps | ~48 fps (cap) |

The harnesses (`stress.mjs`, `bisect.mjs`, `glprof.mjs`, `recovery.mjs`, `overflow.mjs`) are committed in `tools/qa/` and move to `tests/` in P1 or P4.

### Open
- Not tested: Firefox, Safari/iOS, Android, screen readers, a real touch device.
- A console warning from the D3D shader compiler (X3203, signed/unsigned) is harmless. The 404 is the missing favicon.
- GitHub push is waiting for the owner's authentication.

### Next milestone
The owner confirms `gh auth login`, then repository creation, audit, push and verification. Then the owner's visual approval of D, then P1 (scaffold + spike).

---

## 2026-11-28 (later) · Direction D, tooling, repository setup, Phase 2 architecture

### Owner decisions and permissions recorded (do not re-ask)
- Résumé clarifications: C.H.I.R.P. is a **course project** (no dates); YOLO **recall withheld** pending re-verification; winter-internship certificate is **December 2024**; annotation fed **self-supervised** learning; "Spatial Memory Choking" kept out of public copy pending a decision. All recorded in CONTENT_PENDING.md.
- **Approved:** create the public repo `Prowler0204/Prowler0204.github.io`, commit, branch, push reviewed non-confidential code, and configure Actions/Pages. *Deployment itself still needs design and content approval.*
- **Approved:** install Node 24 LTS, GitHub CLI and project dev dependencies.
- GeoAI4Cities Lab **data publication permission obtained** (optimised derivatives, attribution, sensitivity check).
- Owner repos may be inspected; feature only what is verified.
- Education: IISER only. Accepted stack: Astro + TS + three.js + Spark + Python pipeline + Actions + Pages.

### Completed
- **Tooling:** winget installed **Node 24.22.3** (`OpenJS.NodeJS.24`; the generic "LTS" package is now Node 26), npm 11.19.1, **GitHub CLI 2.106.0**; git 2.55 verified. `gh` is **not yet authenticated** (needs the owner).
- **Repository (local):** `git init` on `main`; `.gitignore` excludes the original résumé, root PDFs, private/raw data, point-cloud and splat formats (outside `public/data/`) and secrets; `.gitattributes`. Repo-local identity set to the owner's GitHub **no-reply** address. The remote does not exist yet (`Prowler0204.github.io` returns "not found" publicly).
- **Owner repos inspected:** `nir_feature-to-3dgs` gives the flagship research exhibit. Found an inconsistency: the README's "Overall" row does not equal the mean of its four rows (CONTENT_PENDING A2), so only per-specimen values are used. `glove_reading_project` and `Bash-Script` are not featured.
- **Direction D prototype** `explorations/d-depth-of-field.html` (shared `scenes.js` / `viewer.js` extended): the Fig. 1 hero pipeline (portrait + simulated TLS tree: image → depth → points), the representation axis, four exhibits (LAI dot plot with data table; tensor grid; comparison slider; RGB/class sample), notebook, evidence matrix, education, beyond-the-lab poster, darkroom playground (registry; points, **Spark splats**, terrain, scanner), contact. The board (`explorations/index.html`) now leads with D.
- **Docs:** README, CLAUDE, AGENTS, DESIGN_SYSTEM, ARCHITECTURE, DEVELOPMENT_PLAN, CONTENT_GUIDE, CONTENT_PENDING and ASSET_PIPELINE created; REFERENCES and THIRD_PARTY_NOTICES updated.

### Validation performed
- Spark API checked against the 2.4.0 type definitions; the procedural splat scene **rendered on the real GPU** (Intel UHD via ANGLE D3D11, Playwright + installed Chrome).
- Headless Chrome (SwiftShader) screenshots: desktop 1440 light/dark (top and bottom halves), tablet 834, mobile layout at 600 px direct and 390 px via iframe, reduced motion, hero stages image/depth/points, playground scenes terrain/scan/lidar/splat. Bugs found and fixed: oversized hero subject and label overlap, mobile plate framing, contact padding, C.H.I.R.P. number wrapping, a GLSL reserved word (`flat`), and the scene-switch design (see below).
- Contrast for all D tokens computed (text ≥ 5.4:1 on the page; controls ≥ 3.35:1). The dataviz palette validator confirmed the brand red/green pair fails CVD separation, so the charts use a single-hue stage ramp plus shapes and labels.

### Issues discovered
- **Fixed, important:** the viewer's `forceContextLoss()` on dispose made Chrome block WebGL for the page after a few scene switches. The playground now keeps **one persistent context** and swaps scenes with `clearScene()`.
- **Open:** in *headless* Chrome on the Intel GPU (D3D11 and GL backends), the hero canvases of B and D lost their WebGL context and Chrome then blocked WebGL for the page. Prototype A and the splat-only playground did not. Bisection showed it is not the shader. Under SwiftShader nothing is lost. **Needs a check in a normal (headed) browser on real hardware.** The page now shows a graceful message on context loss; production adds a poster image.
- **Open:** the 390 px iframe QA harness sometimes fails to run the module script (an artefact; direct 600 px windows work).

### Next milestone
Owner: `gh auth login` and visual approval of Direction D. Then repository creation and first push, and Phase 3 scaffold plus validation spike (ARCHITECTURE.md §9).

---

## 2026-11-28 · Phase 0 (audit and research) + Phase 1 (creative exploration)

### Completed
- Audited `D:\Codes\website`. The only asset is `Resume_updated_skills.pdf`; no photos, LiDAR, splats or project media yet.
- Extracted the résumé's embedded links: GitHub `Prowler0204`, LinkedIn `chirayu-sakarkar-530a33335`, email `chirayus23@iiserb.ac.in`.
- Cloned the reference repository read-only into the session scratchpad (outside the project). Found **no licence**, so it is study-only.
- Researched Spark, GaussianSplats3D, PlayCanvas SOG/splat-transform, Potree, copc.js, Astro 6, three.js and GitHub Pages limits (see `REFERENCES.md`).
- Built three working prototypes plus a comparison board in `explorations/`:
  - `a-field-notes.html` — scientific editorial (Fig. 1 specimen tree, halftone portrait, plates appendix)
  - `b-instrument.html` — research laboratory (range image ↔ point cloud hero, depth ruler, evidence matrix, lab bench)
  - `c-exhibition.html` — digital exhibition (portrait depth relief, wall labels, rooms, projection room)
  - `shared/scenes.js` (procedural tree, terrain, TLS-style scan site with angular occlusion, image relief) and `shared/viewer.js` (point viewer lifecycle)

### Validation performed
- Headless Chrome (SwiftShader WebGL) screenshots of every prototype: desktop 1440 px in light and dark, mobile at a true 390 px via an iframe harness, and reduced motion via `--force-prefers-reduced-motion`. Layout bugs found this way were fixed (portrait overlap, name overflow, masthead overflow, relief framing on narrow screens, unreadable colormap end on the dark screen).
- No uncaught JavaScript errors in console logs. The only warnings were SwiftShader "GPU stall due to ReadPixels" messages, which come from taking the screenshot.
- Prototypes load from `file://` and from `python -m http.server`.
- WCAG contrast computed for every palette token: text ≥ 4.77:1, control borders ≥ 3.21:1.
- **Not yet tested:** real touch devices, screen readers, Safari/Firefox, GPU frame rates (headless FPS is not meaningful).

### Open issues and decisions awaiting the owner
- Choice of creative direction (the board recommends A plus two B components).
- Node.js is not installed (Astro 6 needs ≥ 22). The GitHub CLI is not installed either.
- Repository: `Prowler0204.github.io` does not exist yet. Account and visibility need confirming.
- Résumé ambiguities (dates, recall definition, certificate year, "unsupervised" wording). See the questions in the session summary.
- The résumé PDF contains a phone number and grades (CPI, 12th, 10th). It must not be published as-is, and it must stay out of the public repository.

### Next milestone
Phase 2: technical architecture (Astro + TypeScript, imperative three.js renderer adapters, Spark for splats, a Python asset pipeline), then Phase 3 repository setup once the owner confirms.

### Key decisions
- Light theme by default regardless of OS setting, stored in `localStorage` under `cs-theme`, and applied by an inline head script before first paint.
- Playground viewers are inert until activated ("Explore" / "Arm" / "Step in"), so wheel and touch keep scrolling the page. Esc or an outside click releases them.
- Only one playground renderer is mounted at a time, and switching scenes disposes geometry, materials and the context.
- Simulated scenes are labelled "generated" or "illustrative"; measured-data slots say "awaiting dataset" rather than showing stand-ins.
