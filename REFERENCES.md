# References and research log

Research for Chirayu Sakarkar's portfolio. Status checked **2026-11-28** unless noted. "Verify" means confirm the licence file at integration time, before adding the dependency.

## Supplied reference: Shailesh22290/mywebsite

| | |
|---|---|
| URL | https://github.com/Shailesh22290/mywebsite (live: https://shailesh22290.github.io/) |
| Licence | **None.** No LICENSE file and no `license` field in `package.json`, so all rights are reserved by default. |
| Use | Studied for techniques only. **No code is copied or adapted.** |

Techniques studied in `src/components/common/Footer/*` and `src/context/ThemeContext.jsx`: points built by sampling surfaces into a `BufferGeometry`, a reveal uniform injected with `onBeforeCompile`, `IntersectionObserver` lazy `import()`, `MutationObserver` repaint when the theme changes, a reduced-motion still frame, and disposal on unmount.

Our versions are written independently. They use a `ShaderMaterial` with an azimuth sweep around a scanner origin, an angular depth buffer for occlusion, a range-image ↔ point-cloud morph, and a click-to-activate orbit.

The reference's visual identity is to be avoided: Inter, Tailwind blues (`#3b82f6`/`#2563eb`), a cool slate dark theme as default, rounded shadowed cards, a centred hero with a gradient name and floating particles, a "Let's connect" centred footer, and a blue coastal-city skyline point cloud scanned by a car.

## Rendering and data libraries

| Project | Licence | Status / notes | Decision |
|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT | r180 used in the prototypes; r186 reported Sept 2026. WebGPURenderer is the focus upstream. | **Core renderer** (WebGLRenderer for widest support). |
| [Spark](https://github.com/sparkjsdev/spark) (`@sparkjsdev/spark`) | MIT, © 2025 World Labs Technologies (LICENSE read) | README pins 2.4.0. Formats: PLY (incl. compressed), SPZ, SPLAT, KSPLAT, SOG. 2.0 (Apr 2026) added streamable LoD; 2.1 added SOG and three ≥ 0.180. Targets WebGL2; mobile-capable. | **Recommended for Scene 02.** It plugs into a three.js scene, so there is one context and no second engine. |
| [GaussianSplats3D](https://github.com/mkkellogg/GaussianSplats3D) | MIT | README: no longer in active development; recommends Spark. | Rejected (unmaintained). |
| [PlayCanvas engine](https://github.com/playcanvas/engine) / [SuperSplat](https://github.com/playcanvas/supersplat) | MIT | SOG supported natively from engine 2.11; excellent splat tooling. | Not used for rendering (it would be a second engine). |
| [splat-transform](https://github.com/playcanvas/splat-transform) (`@playcanvas/splat-transform`) | MIT (verify) | CLI to convert/crop/compress splats → SOG (~15–20× smaller than PLY) or other formats. | **Recommended for splat preprocessing.** |
| [Potree](https://github.com/potree/potree) / [PotreeConverter](https://github.com/potree/PotreeConverter) | BSD-2-Clause (verify) | Mature octree streaming for huge clouds; 2.0 is a WebGPU rewrite in progress. | Fallback only if a dataset needs > ~10M points. |
| [copc.js](https://github.com/connormanning/copc.js) | MIT (verify) | Reads COPC (cloud-optimised LAZ) via HTTP range requests; used by Giro3d and a Potree PR. | Candidate for large LiDAR. Range-request behaviour must be confirmed on GitHub Pages. |
| [loaders.gl](https://github.com/visgl/loaders.gl) | MIT | LAS/LAZ/PLY/PCD loaders. | Not needed if data is preprocessed to a compact binary. |
| [laspy](https://github.com/laspy/laspy) + lazrs | BSD-2-Clause / MIT (verify) | Python LAS/LAZ I/O. | **Preprocessing pipeline** (offline). |
| [deck.gl](https://github.com/visgl/deck.gl) | MIT | Geospatial layers, own context. | Not needed. |
| [Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2) | Small model Apache-2.0; Base/Large CC-BY-NC-4.0 (verify) | Monocular depth estimation. | Only for Direction C's portrait relief, run offline with the Small model. |

### Spark integration notes (verified 2026-11-28 from `dist/types/*.d.ts` of 2.4.0 and in the prototype)

- `new SparkRenderer({ renderer, maxStdDev, … })`, added to the scene; `new SplatMesh({ url | fileBytes | packedSplats | constructSplats })`; `await mesh.initialized`; `mesh.dispose()`; `forEachSplat(...)` for a centres view.
- `PackedSplats.pushSplat(center: Vector3, scales: Vector3, quaternion: Quaternion, opacity: number, color: Color)`.
- The ES module is ~2.9 MB minified, so load it only on demand. It rendered procedural Gaussians correctly on a real GPU (Intel UHD, ANGLE D3D11) in the Direction D prototype.

## Owner's repositories (inspected read-only, 2026-11-28)

| Repository | Content | Use on the site |
|---|---|---|
| [Prowler0204/nir_feature-to-3dgs](https://github.com/Prowler0204/nir_feature-to-3dgs) | RGB + NIR feature distillation in 3DGS; automated 3DGS→TLS metric scale recovery (SOR, DBSCAN, PCA, rotation sweep, point-to-plane ICP; Open3D); LAI results; report sources. Licence: custom research/educational use. Bundles Inria 3DGS (Inria/MPII research licence), DINOv2 (Apache-2.0) and gsgen (MIT) | Flagship research exhibit (per-specimen results only; see CONTENT_PENDING A2–A7) |
| [Prowler0204/glove_reading_project](https://github.com/Prowler0204/glove_reading_project) | Study of Stanford GloVe (Apache-2.0): annotated C sources, PyTorch re-implementation, probe script, study guide | Not featured; possible blog post (B4) |
| [Prowler0204/Bash-Script](https://github.com/Prowler0204/Bash-Script) | Lab record PDF; README empty | Covered by the certificate entry (B5) |

## Site framework and motion

| Project | Licence | Notes | Decision |
|---|---|---|---|
| [Astro](https://github.com/withastro/astro) | MIT | v6 released Mar 2026; **npm latest is 7.4.13** (2026-11-28), `engines.node >= 22.23.4`; static output, islands, content collections, built-in Fonts API. | **Recommended** (accepted by owner). |
| [Playwright](https://github.com/microsoft/playwright) | Apache-2.0 | 1.65.1; drives the installed Chrome for visual QA. | Dev/test only. |
| React Three Fiber / Drei | MIT | Declarative three.js. | Not chosen: imperative adapters give explicit control over a single WebGL context and disposal; Spark works with plain three.js. |
| [Motion](https://github.com/motiondivision/motion) | MIT | Animation library. | Only if CSS and IntersectionObserver prove insufficient. |
| GSAP | GSAP "no-charge" standard licence (not OSI open source) | Free since 2025 but with licence conditions. | Avoid; not needed. |

## Methods illustrated on the site (standard formulas, not the owner's results)

- **Focal loss**: Lin, Goyal, Girshick, He & Dollár (2017), "Focal Loss for Dense Object Detection", *ICCV*. FL(p) = −(1 − p)^γ log p.
- **PolyLoss**: Leng et al. (2022), "PolyLoss: A Polynomial Expansion Perspective of Classification Loss Functions", *ICLR*. Poly-1 = CE + ε(1 − p).
- **Quality Focal Loss**: Li et al. (2020), "Generalized Focal Loss", *NeurIPS*. It extends the focal term to continuous, IoU-aware targets.
- **Mel scale**: m = 2595 log₁₀(1 + f / 700). Used for the synthetic spectrogram; the call itself is generated in the page (sine sweeps with a quiet second harmonic) and is not a recording.

The loss lab uses illustrative parameters (γ adjustable, ε = 1), **not** the tuned values of the owner's PerformanceGuidedHybridLoss v9.

## Colour science and type

- **cividis** colormap: Nuñez, Anderton & Renslow (2018), *PLOS ONE* 13(7): e0199239. Perceptually uniform and optimised for colour-vision deficiency. Stops taken from matplotlib's implementation.
- **magma** colormap (matplotlib; viridis family, CC0): depth and elevation on the dark plate in Direction D.
- **Okabe–Ito palette**: Okabe & Ito (2008), *Color Universal Design*. Colour-blind-safe categorical colours (used for semantic classes in Direction B).
- **Fonts** (all SIL Open Font License 1.1, Google Fonts): Newsreader, Atkinson Hyperlegible Next, IBM Plex Mono, Archivo, JetBrains Mono, Host Grotesk, Instrument Serif, DM Mono. Production will self-host the chosen fonts; no Google Fonts requests.

## Hosting limits (GitHub docs, read 2026-11-28)

- GitHub Pages: published site ≤ **1 GB**; source repository recommended ≤ 1 GB; soft bandwidth **100 GB/month**; deployments time out after **10 min**; the 10-builds-per-hour soft limit does not apply to custom Actions workflows. Sites over quota may get HTTP 429.
  Source: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Git: warning above **50 MiB** per file, hard block above **100 MiB**; browser uploads ≤ 25 MiB. The large-files page does not say whether Pages serves Git LFS objects, so we will not rely on LFS for site assets.
  Source: https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
