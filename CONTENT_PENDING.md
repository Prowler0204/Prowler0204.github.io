# Content pending

Facts and decisions that need the owner's confirmation. **None of these blocks development.** Each item's current handling is stated, and anything unverified is either hidden or visibly marked "to confirm" in drafts.

Last updated: 2026-11-28 (A2 investigated; A9, A10 added).

## A. Awaiting verification (hidden or marked until confirmed)

| # | Item | Source | Current handling | Needed from owner |
|---|---|---|---|---|
| A1 | YOLOv8 **recall +10.9 %** | Résumé | Stored with `status: pending`; **not rendered** | Re-verify the original experiment; say whether it is absolute (percentage points) or relative |
| A2 | Flagship README **"Overall" row** (MAE 0.0629 → 0.0540; RMSE 0.0726 → 0.0696; relative error 27.77 % → 15.03 %) | `nir_feature-to-3dgs` README and `LAI/Report/updated_paper.tex` | **Not shown; no overall figure appears anywhere on the site.** Investigated 2026-11-28 (see "A2 investigation" below): all six overall numbers are the exact unweighted means of a *different* set of per-specimen errors hard-coded in `LAI/Report/plot_error_reduction.py`, not of the per-specimen table. Not weighting, not rounding. | Say which run is final. If the table run is final, its unweighted means are MAE 0.0776 → 0.0612, RMSE 0.0808 → 0.0710, mean relative error 31.82 % → 22.53 % |
| A3 | Per-specimen LAI, error and F-score values | README tables; LAI and errors reproduce exactly from `LAI/Report/LAI_results.txt` | Shown in the prototype's Exhibit I with the source cited; **production renders them only once confirmed** | Confirm these are final and may be published. Note: the F-scores in `LAI/Report/post_metrics.txt` (Bushes 61.71 %, Outdoor small plant 77.27 %, Tree 1 94.93 %, Tree 5 99.94 %) differ from the README's (94.37, 99.08, 78.49, 99.75 %); the files point to differently named aligned clouds (`…_aligned_postprocessed` / `…_bbox_aligned_postprocessed` vs `…_auto_align…`), so they are probably different runs. Which F-scores are final? |
| A4 | Collaborator **Raj Namdev** | README citation block | Shown as "with Raj Namdev · to confirm" | Confirm the role and how to credit (co-author? lab-mate?) and whether to link |
| A5 | Paper / manuscript status ("WACV LaTeX source" in the repo) | README | **No publication claimed** | Is it submitted, in preparation, or an internal report only? |
| A6 | Relationship between the LAI internship (May – Jul 2026) and the RGB + NIR work (repo dated Oct 2026) | Résumé vs repo | Exhibit I is labelled "GeoAI4Cities Lab · 2026" | Was the NIR work part of the internship or a continuation? Same advisor? |
| A7 | Reuse of repository figures (`metric_scale_recovery_pipeline.png`, `auto_alignment.png`, `lai_error_reduction.png`, `3dgs_bushes.png`, held-out NIR views) | Public repo `assets/` | Figure slots only; images not copied | Confirm figures may appear on the site (lab permission covers data; confirm it covers these figures) |
| A8 | "Statistical and learning-based SOTA vegetation models" | Résumé | Paraphrased, no model names | Optional: which models, so they can be named |
| A9 | Figure `lai_error_reduction.png` and its paper caption ("aggressive filtering can sometimes remove legitimate canopy structures (as seen in the Outdoor Small Plant)") | `plot_error_reduction.py` data set | **Not used.** The figure and caption describe the other run (small plant 3.89 % → 28.23 %, worse), while the table shows it improving (27.35 % → 13.91 %) | Resolved together with A2 |
| A10 | Publication permission for **specific results, figures and manuscripts** | Owner, 2026-11-28 | The lab's *data* permission is **not** read as covering unpublished results, figures or the manuscript. Each result/figure is tagged `status: pending` until approved individually | Approve per item (A3, A7, A9) |

### A2 investigation (2026-11-28, read-only, owner's repository unchanged)

Per-specimen values (TLS 0.5656 / 0.4091 / 0.1422 / 0.1333) reproduce exactly from `LAI_results.txt`. Aggregations tested against the reported overall row:

| Aggregation | Aligned MAE · RMSE · rel. | Post-processed MAE · RMSE · rel. |
|---|---|---|
| **Reported** (README, paper) | 0.0629 · 0.0726 · 27.77 % | 0.0540 · 0.0696 · 15.03 % |
| Unweighted mean of the table's four specimens | 0.0776 · 0.0808 · 31.82 % | 0.0612 · 0.0710 · 22.53 % |
| Pooled (Σ abs error / Σ TLS LAI), table set | – · – · 24.83 % | – · – · 19.57 % |
| Subsets of 2 or 3 table specimens | no combination matches | no combination matches |
| **Unweighted mean of `plot_error_reduction.py` errors** (aligned 20.69, 3.89, 36.29, 50.19 %; post 13.01, 28.23, 17.58, 1.28 %; abs = rel × TLS) | **0.0629 · 0.0726 · 27.77 %** | **0.0540 · 0.0696 · 15.03 %** |

Conclusion: the overall row is the unweighted mean of a different experimental run (probably an earlier alignment run) from the one in the per-specimen table, a reporting inconsistency rather than a different aggregation method. The repository does not show which run is final, so the item stays open and the site shows no overall improvement figure.

## B. Owner decisions pending

| # | Decision | Default until decided |
|---|---|---|
| B1 | Public use of the term **"Spatial Memory Choking"** | Use standard wording: "memory-efficient spectrogram downsampling and resource-constrained inference optimisation". The original term is recorded here only. |
| B2 | Final visual approval of **Direction D** | Accepted **in principle** (2026-11-28); refinement and engineering continue. Production implementation starts after the owner inspects the prototype and approves it explicitly |
| B3 | Licence for the site's **source code** (suggestion: MIT for code; all rights reserved for text, photos and research data) | No LICENSE file, so all rights reserved by default |
| B4 | Whether to feature **glove_reading_project** (study of Stanford GloVe: annotated C sources, PyTorch re-implementation, probe script) | Not featured; candidate for a future blog post |
| B5 | Whether to mention **Bash-Script** (lab record for the Bash scripting course) | Covered only by the July 2025 certificate entry |
| B6 | Analytics | None (no tracking) |

## C. Assets not yet supplied

Hidden in production until supplied; labelled placeholders in prototypes. Configuration slots exist for each (see CONTENT_GUIDE.md).

- Portrait photograph(s), ideally a well-lit photo on a plain background for the depth relief, plus casual photos.
- Sanitised public résumé PDF (no phone number, no grades) for owner review.
- GeoAI4Cities Lab LiDAR files (TLS) and Gaussian Splatting reconstructions (.ply / .spz / .sog).
- C.H.I.R.P. recordings (owned or appropriately licensed), architecture diagram, memory profile. Until then the exhibit shows a **synthetic** call, generated in the page and labelled so. A real recording would replace it through the asset manifest, together with its real spectrogram and the actual pre-downsampling resolution (the "finer" 128 × 344 view is illustrative).
- Street-detection before/after images and per-class results. Until then: a compact hatched slot; the loss explainer shows only standard formulas with illustrative parameters.
- Annotated point-cloud sample (approved for publication).
- Sports and debate photographs (own photos only); certificates if wanted.

## D. Confirmed (recorded 2026-11-28) and applied

- **C.H.I.R.P.** is a university course project: labelled "Course project"; dates omitted; prominence unchanged.
- **Winter internship certificate** is dated **December 2024** (the résumé's "December 2025" is wrong). The internship period stays Dec 2024 – Jan 2025.
- **Point-cloud annotation** fed **self-supervised** learning (not "unsupervised"). No further pipeline details are claimed.
- **Education** shows IISER Bhopal only; no CPI/CGPA, percentages, marks or phone number anywhere.
- GeoAI4Cities Lab **research-data publication permission obtained**; publish optimised derivatives only, with lab attribution, after a sensitivity check (see ASSET_PIPELINE.md).
