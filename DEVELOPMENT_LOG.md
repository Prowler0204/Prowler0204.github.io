# Development log

Newest first. Each milestone records completed work, files changed, validation, open issues, next milestone and key decisions.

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
