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

- **Two canvases at most**: the hero and the playground. Each owns **one persistent** `WebGLRenderer`. The playground swaps scenes inside its one context (`clearScene()` disposes geometries, materials and textures; Spark meshes are disposed by their adapter). **Never call `forceContextLoss()`**: QA showed that repeated forced losses make Chrome block WebGL for the page.
- **Demand-driven rendering**: draw only while something animates (intro, sweep, auto-rotate, damping, Spark sorting). Pause when off-screen (`IntersectionObserver`) or the tab is hidden.
- **Reduced motion**: final states, no camera glides, no auto-rotate; interaction still works.
- **Context loss**: show the static poster with a message, and resume on `webglcontextrestored`.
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
4. Re-test the hero on a **real browser with a GPU** (headless Chrome on this machine's Intel GPU lost contexts; see DEVELOPMENT_LOG.md).
