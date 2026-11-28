# Architecture (Phase 2)

Status: **proposed and partly validated** (2026-11-28). The production code has not been written yet; the Direction D prototype (`explorations/`) exercises the rendering design.

## 1. Stack

| Layer | Choice | Version checked (npm, 2026-11-28) | Why |
|---|---|---|---|
| Runtime | Node.js **24 LTS** | 24.22.3 installed | Owner-approved; satisfies Astro's `node >= 22.23.4` |
| Site | **Astro**, static output | 7.4.13 | Ships HTML first; islands only where interactive; content collections with schemas; Markdown/MDX for the future blog |
| Language | **TypeScript** | 7.0.2 latest. **Validate** Astro's type checking against TS 7 (the new native compiler); fall back to TS 5.x if `astro check` is not yet compatible | Typed content schemas, scene registry and renderer API |
| 3D | **three.js** | 0.187.0 latest; prototypes use 0.180.0 | One renderer for points and procedural scenes; Spark plugs into it |
| Splats | **Spark** `@sparkjsdev/spark` | 2.4.0, MIT, peer `three >= 0.180.0` | Real Gaussian splat renderer (PLY/SPZ/SPLAT/KSPLAT/SOG), sorting, LoD. **Verified rendering on a real GPU** in the prototype |
| UI interactivity | Plain TypeScript modules (no React) | — | Imperative lifecycle control over WebGL; a smaller bundle; no framework needed for the controls |
| Tests | Vitest (unit), Playwright (e2e and screenshots), axe-core (a11y) | 5.1.2 / 1.65.1 / 4.14.1 | |
| Lint / format | ESLint, Prettier, `astro check` | 10.16 / 3.10 | |
| Asset pipeline | Python 3.11+ (offline): laspy[lazrs], plyfile, numpy; PlayCanvas `splat-transform` for splats | — | Runs on the owner's machine; outputs only web-ready derivatives |

Exact versions are pinned in `package.json` and the lockfile once the Phase 3 scaffold passes the compatibility spike (section 9).

## 2. Repository layout (planned)

```
/                       docs, config, CI
├─ explorations/        design prototypes (A–D). Not part of the build
├─ src/
│  ├─ content/          Astro content collections (Markdown/JSON + Zod schemas)
│  │  ├─ assets.json    THE asset manifest: every photo, figure, dataset, poster, résumé (§5a)
│  │  ├─ profile.json   name, roles, links, portrait asset ids
│  │  ├─ projects/      one file per project (metrics with status)
│  │  ├─ research/      notebook entries
│  │  ├─ skills.json    evidence matrix (skill → project marks + source)
│  │  ├─ education.json, activities.json, certificates.json
│  │  └─ scenes/        spatial-scene registry entries (JSON)
│  ├─ components/       Astro components (static HTML + small scripts)
│  ├─ lib/spatial/      rendering core (TypeScript)
│  │  ├─ viewer.ts      renderer lifecycle: DPR cap, resize, visibility, reduced motion, context loss
│  │  ├─ controls.ts    orbit (inert until activated), keyboard, drag that keeps page scroll
│  │  ├─ quality.ts     adaptive quality (DPR, density, splat extent) from device and frame time
│  │  ├─ adapters/      points.ts · splats.ts (Spark, dynamic import) · procedural/*.ts
│  │  ├─ loaders/       pointcloud-binary.ts (manifest + LoD chunks)
│  │  └─ hero/          the Fig. 1 pipeline (image → depth → points)
│  ├─ styles/           tokens.css (DESIGN_SYSTEM.md), base, components
│  └─ pages/            index.astro (single page); blog/ later
├─ public/
│  ├─ data/<dataset>/   web-ready datasets: manifest.json + binary chunks (committed deliberately)
│  ├─ media/            optimised images (AVIF/WebP), posters/fallback stills
│  └─ resume/           sanitised public résumé, only after owner approval
├─ pipeline/            Python asset-preparation scripts + tests
└─ tests/               unit/, e2e/
```

## 3. Page composition and loading order

1. **HTML and CSS first.** All text, the hero copy and a static poster image of Fig. 1 render without JavaScript.
2. **Theme script** inline in `<head>`: light by default, an explicit choice persisted under `cs-theme`, no flash.
3. **Hero 3D**: loaded after first paint and only when the hero is visible, with a downloaded data size of about 1 MB or less. It replaces the poster when ready, and the poster stays on WebGL failure, context loss or Save-Data.
4. **Playground**: nothing loads until it is within about 400 px of the viewport. Each scene's data and renderer (Spark ≈ 2.9 MB raw) load only when that scene is chosen.
5. 2D demonstrations (tensor grid, comparison slider, charts) are light scripts with no WebGL.

## 4. Rendering design

- **Render scheduler invariant** (the root cause of the 2026-11-28 context losses): each viewer has **at most one** pending `requestAnimationFrame`. Every scheduling path (`invalidate`, `start`, the end of `tick`) checks for a pending frame first.
  - A duplicate rAF that is never cancelled doubles the tick count every frame (2ⁿ renders per frame). We measured 131,071 renders in 7 s.
  - The GPU then stalls for tens of seconds, the driver watchdog (Windows TDR) resets the device, and **every** context on the page is lost.
  - Guards: a unit test asserts at most one render per frame using a fake rAF, and the Playwright suite asserts that renders per second never exceed the display refresh rate.
  - Continuous animation is capped at 60 fps (`maxFps`). Without the cap, the idle auto-rotate preview ran at about 150 fps on a 144 Hz display.
- **Two canvases at most**: the hero and the playground. Each owns **one persistent** `WebGLRenderer`. The playground swaps scenes inside its one context (`clearScene()` disposes geometries, materials and textures; Spark meshes are disposed by their adapter). **Never call `forceContextLoss()`**: QA showed that repeated forced losses make Chrome block WebGL for the page.
- **Demand-driven rendering**: draw only while something animates (intro, sweep, auto-rotate, damping, Spark sorting). Pause when off-screen (`IntersectionObserver`) or the tab is hidden.
- **Reduced motion**: final states, no camera glides, no auto-rotate; interaction still works.
- **Context loss** (implemented and tested in the prototype viewer):
  1. On `webglcontextlost`: call `preventDefault()` (which asks the browser to restore the context), stop scheduling frames, and show the poster or a message.
  2. On `webglcontextrestored`: three.js re-creates its GL state and re-uploads buffers. The viewer calls `onRestore`, and the playground **re-mounts the current scene**, because Spark holds GPU state that three.js does not re-upload.
  3. If there is no restore within 4 s, or a canvas loses its context more than twice, **give up** for that page. The hero keeps its static fallback, the playground shows a message, and nothing retries automatically, so Chrome does not escalate to blocking WebGL for the origin.
- **GPU sharing**:
  - The hero and the playground each pause when off-screen, so in practice at most one of them draws in any frame.
  - Both use `powerPreference: 'default'`, so dual-GPU laptops do not switch GPUs, and the device pixel ratio is capped.
  - Measured on the Intel UHD GPU (D3D11): the idle hero draws 0 frames; renderer memory stays flat across 48 scene switches (2 geometries, 3 textures, 2 programs); the JS heap returns to about 21 MB.
- **Adapters** share one interface: `mount(viewer, entry, signal) → { controls, dispose }`.
  - *points*: a quantised binary (int16 positions + optional uint8 RGB / uint8 class / uint16 intensity) in a custom `ShaderMaterial`. Points are pre-shuffled, so density is just `setDrawRange`.
  - *splats*: Spark `SparkRenderer` + `SplatMesh({ url })`. Quality comes from `maxStdDev` and LoD settings; a "centres" view comes from `forEachSplat`.
  - *procedural*: the terrain and scanner generators (deterministic, seeded).
- **Scene registry** (`src/content/scenes/*.json`): `id, name, kind (measured | procedural | illustrative), status (ready | awaiting-data | test), description, attribution, source, camera {target, distance}, render {adapter, pointSize, …}, data {manifest} | generator, attributes[] (rgb | height | intensity | class) and colourModes[]` derived from the actual attributes, `controls[]`. Entries with `status: awaiting-data` are **excluded from production builds**.
- **Controls appear only for real attributes.** The ingestion pipeline writes the attribute list into the manifest, and the UI reads it from there, so an intensity mode cannot appear without intensity data.

## 5. Content model highlights

- `projects/*.md` front-matter: `title, kind (research | course-project | project), dates? , tags, summary, metrics[] {value, label, status: verified | pending}, links[], assets[] {id, status: approved | pending}, demo?`. **Only `verified` metrics and `approved` assets render.**
- `skills.json` marks carry a `source` (`resume | repository`) so the matrix shows its evidence.
- Missing optional content hides its section; no empty "blog" or "publications" headings.

## 5a. Asset manifest (single place to replace assets)

`src/content/assets.json` (validated with Zod) maps a stable **asset id** to a file and its publication state. Components never reference file paths, only ids (`portrait.primary`, `fig1.portrait-depth`, `lai.figure.pipeline`, `scene.lidar.lab-01`, `sport.roller-hockey.01`, `resume.public`, …).

```jsonc
"portrait.primary": {
  "kind": "photo",                    // photo | figure | dataset | splat | poster | document | audio
  "file": "/media/portrait.avif",     // web-ready derivative written by pipeline/ (never the original)
  "status": "approved",               // approved renders; pending | missing render the labelled placeholder
  "alt": "Chirayu Sakarkar, outdoors", "credit": "Own photo",
  "source": "research-raw/photos/IMG_0412.jpg (not committed)",
  "permission": "owner"               // owner | lab-data | lab-figure-approved | licence:<spdx>
}
```

A build-time check fails the build if:
- an `approved` asset's file is missing;
- a `pending` asset is referenced without a placeholder;
- a file in `public/media` or `public/data` is not in the manifest.

To replace an asset, run the pipeline and change its `status`. No component needs editing.

## 6. Performance budgets (targets, to be measured in Phase 8)

| Budget | Target |
|---|---|
| Initial HTML+CSS+fonts | ≤ 150 KB (fonts self-hosted, subset, `font-display: swap`) |
| Initial JS before the hero 3D | ≤ 30 KB gzip |
| Hero 3D chunk (three subset + hero code) | ≤ 180 KB gzip, after first paint |
| Hero data | ≤ 1 MB |
| Playground scene data | ≤ 15 MB each (LoD: first level ≤ 2 MB) |
| LCP on mid-range mobile (4G) | ≤ 2.5 s |
| DPR cap | 2 desktop, 1.5 mobile |

## 7. CI/CD (GitHub Actions)

- `ci.yml` on every push and PR: `npm ci` → lint → `astro check` → Vitest → `astro build` → Playwright smoke (SwiftShader, desktop and mobile, light and dark, reduced motion) → a size-budget check and a link check on `dist/`.
- `deploy.yml`: build, then `actions/upload-pages-artifact` → `actions/deploy-pages`. **Manual trigger only (`workflow_dispatch`) until the owner approves public content**; afterwards on push to `main`.
- The site is a user site (`Prowler0204.github.io`), so `base = "/"`; custom domains are supported later via `public/CNAME`.

## 8. Privacy and security

No analytics or third-party requests at runtime (fonts, three.js and Spark are self-hosted from the build). The CSP is set via a meta tag. Image EXIF and GPS are stripped in the pipeline. Point-cloud georeferencing is removed (local coordinates only) unless the lab wants it published.

## 9. Validation spike (first task of Phase 3)

1. Scaffold Astro 7 + TS and confirm whether `astro check` works with TS 7, else pin TS 5.x.
2. Install three 0.187 + Spark 2.4; a smoke page renders a `SplatMesh` and a `Points` adapter in one context; Playwright asserts no console errors.
3. Bundle-size check against section 6.
4. Port the render-scheduler invariant and the context-loss recovery, with tests:
   - unit: at most one render per frame;
   - end-to-end: a forced `WEBGL_lose_context` loss, then restore, leaves the scene re-mounted;
   - end-to-end: a third loss shows the fallback.
5. Re-run the headed real-GPU stress harness against the production build: scrolling, 48 scene switches, theme and resize storms, then 6 minutes idle on the hero and 6 minutes idle on the playground.
