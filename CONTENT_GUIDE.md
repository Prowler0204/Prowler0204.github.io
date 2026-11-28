# Content guide

How to update the site without touching layout or rendering code. Paths refer to the production structure (Phase 4 onwards); the prototypes in `explorations/` hold the same content inline.

## Ground rules

- **The résumé is the primary source.** Never publish grades (CPI/CGPA, percentages, marks) or the phone number. Never publish the original résumé PDF.
- **Nothing unverified renders.** Metrics carry `status: verified | pending`; assets carry `status: approved | pending`. Pending items stay in `CONTENT_PENDING.md`.
- **No invented content.** No fabricated results, publications, photographs or stock images presented as the owner's work. Generated or simulated visuals must say so.

## Where things go

| Change | Edit |
|---|---|
| Name, roles, short bio, links, email | `src/content/profile.json` |
| **Any asset** (photo, figure, dataset, splat, poster, sport photo, résumé) | Run the intake step (ASSET_PIPELINE.md, "Intake"), then set the asset's entry in `src/content/assets.json` to `status: "approved"`. Components refer to asset ids only, so nothing else changes |
| Portrait (Fig. 1) | Asset ids `portrait.primary` and `fig1.portrait-depth` (see ASSET_PIPELINE.md §5) |
| A project | `src/content/projects/<slug>.md` |
| A research position, publication, poster or talk | `src/content/research/<slug>.md` (`type: position | publication | poster | talk`) |
| Skills matrix | `src/content/skills.json`: `{ skill, group, marks: { <projectSlug>: "resume" | "repository" } }` |
| Education, certificates | `src/content/education.json`, `certificates.json` |
| Extracurriculars | `src/content/activities.json` (photos only if they are the owner's) |
| Public résumé | `public/resume/Chirayu-Sakarkar-CV.pdf`, after owner approval; set `profile.json → resume.status: "approved"` |
| A playground scene | `src/content/scenes/<id>.json` + its data in `public/data/<id>/` |
| Blog post (future) | `src/content/blog/<slug>.mdx`; the blog index stays hidden until the first post exists |

## Project file example

```md
---
title: Robust object detection in Indian street scenes
kind: project            # research | course-project | project
dates: Sept – Dec 2025    # optional (C.H.I.R.P. has none by request)
tags: [computer vision, YOLOv8]
summary: Severe class imbalance across 740+ custom-annotated images…
metrics:
  - { value: "0.39 → 0.44", label: "mAP50", status: verified }
  - { value: "+10.9 %", label: "recall", status: pending }   # hidden until verified
assets:
  - { id: before-after, file: detections.webp, status: pending }
links: []
---
Case-study body: problem, method, results, limitations, lessons.
```

Adding the recall result later means changing `status: pending` to `verified`, with no code changes.

## Wording decisions in force

- C.H.I.R.P.: "Course project"; no dates; describe "memory-efficient spectrogram downsampling and resource-constrained inference optimisation" (not "Spatial Memory Choking", pending decision B1).
- Point-cloud annotation: "training sets for **self-supervised** learning models".
- Winter internship certificate: **December 2024**.

## Adding a LiDAR or splat dataset

1. Run the pipeline (ASSET_PIPELINE.md) → `public/data/<id>/manifest.json` + chunks.
2. Add `src/content/scenes/<id>.json` with `kind: measured`, `status: ready`, attribution, camera, and the adapter (`points` or `splats`).
3. The controls come from the manifest's `attributes`; nothing to hand-code.
4. `npm run test:e2e` renders every ready scene once and fails on console errors.
