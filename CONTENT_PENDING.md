# Content pending

Facts and decisions that need the owner's confirmation. **None of these blocks development.** Each item's current handling is stated, and anything unverified is either hidden or visibly marked "to confirm" in drafts.

Last updated: 2026-11-28.

## A. Awaiting verification (hidden or marked until confirmed)

| # | Item | Source | Current handling | Needed from owner |
|---|---|---|---|---|
| A1 | YOLOv8 **recall +10.9 %** | Résumé | Stored with `status: pending`; **not rendered** | Re-verify the original experiment; say whether it is absolute (percentage points) or relative |
| A2 | Flagship README **"Overall" row** (MAE 0.0629 → 0.0540; relative error 27.77 % → 15.03 %) | `nir_feature-to-3dgs` README | **Not shown.** It does not equal the mean of the four specimen rows (MAE 0.0776 → 0.0612; relative 31.8 % → 22.5 %) | Explain how "overall" was computed (other specimens? weighting?) or correct it |
| A3 | Per-specimen LAI, error and F-score values | README tables + `LAI/Report/LAI_results.txt` (consistent with each other) | Shown in Exhibit I with the source cited | Confirm these are final and may be published |
| A4 | Collaborator **Raj Namdev** | README citation block | Shown as "with Raj Namdev · to confirm" | Confirm the role and how to credit (co-author? lab-mate?) and whether to link |
| A5 | Paper / manuscript status ("WACV LaTeX source" in the repo) | README | **No publication claimed** | Is it submitted, in preparation, or an internal report only? |
| A6 | Relationship between the LAI internship (May – Jul 2026) and the RGB + NIR work (repo dated Oct 2026) | Résumé vs repo | Exhibit I is labelled "GeoAI4Cities Lab · 2026" | Was the NIR work part of the internship or a continuation? Same advisor? |
| A7 | Reuse of repository figures (`metric_scale_recovery_pipeline.png`, `auto_alignment.png`, `lai_error_reduction.png`, `3dgs_bushes.png`, held-out NIR views) | Public repo `assets/` | Figure slots only; images not copied | Confirm figures may appear on the site (lab permission covers data; confirm it covers these figures) |
| A8 | "Statistical and learning-based SOTA vegetation models" | Résumé | Paraphrased, no model names | Optional: which models, so they can be named |

## B. Owner decisions pending

| # | Decision | Default until decided |
|---|---|---|
| B1 | Public use of the term **"Spatial Memory Choking"** | Use standard wording: "memory-efficient spectrogram downsampling and resource-constrained inference optimisation". The original term is recorded here only. |
| B2 | Approval of **Direction D** as the production design | No production design work beyond architecture until approved |
| B3 | Licence for the site's **source code** (suggestion: MIT for code; all rights reserved for text, photos and research data) | No LICENSE file, so all rights reserved by default |
| B4 | Whether to feature **glove_reading_project** (study of Stanford GloVe: annotated C sources, PyTorch re-implementation, probe script) | Not featured; candidate for a future blog post |
| B5 | Whether to mention **Bash-Script** (lab record for the Bash scripting course) | Covered only by the July 2025 certificate entry |
| B6 | Analytics | None (no tracking) |

## C. Assets not yet supplied

Hidden in production until supplied; labelled placeholders in prototypes. Configuration slots exist for each (see CONTENT_GUIDE.md).

- Portrait photograph(s), ideally a well-lit photo on a plain background for the depth relief, plus casual photos.
- Sanitised public résumé PDF (no phone number, no grades) for owner review.
- GeoAI4Cities Lab LiDAR files (TLS) and Gaussian Splatting reconstructions (.ply / .spz / .sog).
- C.H.I.R.P. recordings (owned or appropriately licensed), architecture diagram, memory profile.
- Street-detection before/after images and per-class results.
- Annotated point-cloud sample (approved for publication).
- Sports and debate photographs (own photos only); certificates if wanted.

## D. Confirmed (recorded 2026-11-28) and applied

- **C.H.I.R.P.** is a university course project: labelled "Course project"; dates omitted; prominence unchanged.
- **Winter internship certificate** is dated **December 2024** (the résumé's "December 2025" is wrong). The internship period stays Dec 2024 – Jan 2025.
- **Point-cloud annotation** fed **self-supervised** learning (not "unsupervised"). No further pipeline details are claimed.
- **Education** shows IISER Bhopal only; no CPI/CGPA, percentages, marks or phone number anywhere.
- GeoAI4Cities Lab **research-data publication permission obtained**; publish optimised derivatives only, with lab attribution, after a sensitivity check (see ASSET_PIPELINE.md).
