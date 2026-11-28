# Asset pipeline

How research data and media become web-ready files. **Originals are never modified or committed.** Scripts live in `pipeline/` (to be written in Phase 6, once the first real files arrive), run offline, and write only to `public/data/` and `public/media/`.

## Where files live

| Kind | Location | Committed? |
|---|---|---|
| Original LiDAR / splats / photos | outside the repo, or `research-raw/` / `private/` (git-ignored) | **Never** |
| Intermediate files | `data/work/` (git-ignored) | Never |
| Web-ready derivatives | `public/data/<dataset-id>/`, `public/media/` | Yes, after the sensitivity check and owner approval |

`.gitignore` blocks `*.las, *.laz, *.e57, *.fls, *.pcd, *.ply, *.splat, *.ksplat` everywhere except `public/data/`.

## 1. Inspection (always first)

`pipeline/inspect.py <file>` reports format, size, point/Gaussian count, bounds, CRS/georeferencing, available attributes (RGB, intensity, classification, returns, normals, spherical harmonics) and extra headers. Its JSON report goes into `data/work/`.

## 2. Sensitivity check (before anything is public)

- **Location:** drop georeferencing and translate to local coordinates (centre at the origin) unless the lab explicitly approves publishing real coordinates. Strip LAS VLRs and WKT.
- **People and vehicles:** TLS scans and photo-derived splats can capture people, faces or number plates. Inspect previews; crop or mask before publishing.
- **Metadata:** strip EXIF and GPS from photos and any capture metadata from splat headers.
- **Scope:** publish only what the GeoAI4Cities Lab permission covers. Credit "GeoAI4Cities Lab, IISER Bhopal" in the scene registry entry.

## 3. LiDAR / point clouds → web binary with levels of detail

1. Read LAS/LAZ (laspy + lazrs), PLY (plyfile) or PCD.
2. Centre and scale (store the transform in the manifest), with optional crop and voxel down-sampling.
3. **Shuffle** points once, so any prefix is a uniform sample. Write LoD chunks as prefixes (e.g. 250k, 1M, 3M points).
4. Quantise positions to int16 per axis (≈ 0.03 mm–1 cm depending on extent); colour uint8×3; class uint8; intensity uint16 → normalised uint8.
5. Write `manifest.json`: `{ id, count, bounds, transform, attributes: [...present only...], classes: {id: label}, lods: [{ url, count, bytes }], attribution, licence }`.
6. Generate a poster still (PNG/AVIF) for the static fallback.

Size guide: 1M points with RGB ≈ 9 MB raw (int16×3 + uint8×3), ~6 MB gzip-compressed by the server. GitHub Pages limits: site ≤ 1 GB, files < 100 MiB (keep each file ≤ 25 MB). Very large scans would move to COPC + range requests, or to external approved hosting.

## 4. Gaussian Splatting → SOG / SPZ

1. Inspect the `.ply` (count, SH degree, bounds).
2. Crop floaters and the background (SuperSplat or `splat-transform` filters), and drop high SH degrees if size matters.
3. Convert with **`@playcanvas/splat-transform`** (MIT) to **SOG** (~15–20× smaller than PLY) or **SPZ**. Spark 2.4 reads both.
4. Optional: a Spark LoD build (`.rad`) for very large scenes.
5. Manifest: `{ id, format, url, count, bounds, camera: {target, distance}, attribution }` plus a poster still.

## 5. Portrait for the Fig. 1 relief

Inputs: one well-lit photo of the owner on a plain background. Steps:
1. Person mask (background removal) → RGBA.
2. Monocular depth with **Depth Anything V2 Small** (Apache-2.0; do *not* use the CC-BY-NC larger checkpoints) → 16-bit PNG.
3. Downsample to ~400 × 500, and export `portrait.webp` (RGBA) and `portrait-depth.png`.
4. Strip EXIF. Swap via `src/content/profile.json`; no code changes.

The tree subject (b) uses a TLS scan of one isolated specimen from the LAI study, exported with its scanner position so the range image can be built (azimuth, elevation, range).

## 6. Images and media

Photos → AVIF + WebP at 480/960/1600 px with EXIF stripped; figures → SVG where possible; audio (C.H.I.R.P.) → Opus/MP3 at 64–96 kbps, only recordings the owner made or that are licensed for reuse (record the source and licence).

## 7. Verification

`pipeline/verify.py` checks: counts match the manifest, bounds are finite, no georeference left, attributes listed equal the attributes present, files under budget. CI runs a lightweight manifest-schema check on `public/data/**/manifest.json`.
