# Design system: Direction D "Depth of Field"

Status: **proposed, pending owner approval** (prototype: `explorations/d-depth-of-field.html`).

**Idea:** every section is a different way of sampling the world (sequence, spectrogram, image, range image, point cloud, Gaussians). Editorial composition carries the authority (from A); measurement and interaction carry the engineering (from B); portrait and exhibition compositions carry the personality (from C).

## Colour

Light theme "Daylight" is the default; the dark theme "Darkroom" is designed separately, not inverted. Contrast is measured against the page background.

| Token | Daylight | Darkroom | Use | Contrast (L / D) |
|---|---|---|---|---|
| `--bg` | `#F3F1EC` | `#141312` | page | — |
| `--surface` | `#FBFAF7` | `#1C1A18` | raised areas | — |
| `--sunk` | `#ECE9E2` | `#191715` | vitrines, hover rows | — |
| `--ink` | `#17181A` | `#ECE6DB` | text | 15.7 / 14.9 |
| `--muted` | `#5C5D5E` | `#A39C90` | secondary text | 5.9 / 6.8 |
| `--rule` | `#D8D4CB` | `#2E2A26` | hairlines (decorative) | — |
| `--rule-strong` | `#86837C` | `#6F685F` | control borders (≥ 3:1) | 3.35 / 3.38 |
| `--accent` | `#B5321C` false-colour red | `#FF7A5C` safelight | links, active states, key emphasis | 5.4 / 7.2 |
| `--true` | `#1F5C4A` | `#6FBFA0` | secondary accent (vegetation context only) | 6.9 / 8.5 |
| `--plate` | `#121110` | `#0D0C0B` | always-dark hero plate and playground | — |
| `--plate-ink` / `--plate-muted` | `#ECE6DB` / `#A39C90` | same | text on the plate | 15.2 / 6.9 |
| `--safelight` | `#FF7A5C` | same | accent on the plate | 7.4 |

**Rationale.** In near-infrared false-colour imagery vegetation renders red; the owner's research fuses RGB and NIR. The accent pair is therefore false-colour red with true-colour green: complementary hues with a research meaning. Dark mode is a photographic darkroom, so its accent is a safelight red.

**Rules**
- **Never encode a distinction with red vs green alone.** The two accents have near-equal luminance and fail colour-vision-deficiency separation (validator ΔE 6.0, protan). Use them for emphasis, never as data categories.
- Data colours stay off the brand palette:
  - *Sequential* (elevation, depth, range): **magma** stops 0.1–0.9 on the dark plate; **cividis** (lifted low end) for range in the scanner.
  - *Categorical* (semantic classes): Okabe–Ito-derived `#9C9182` ground · `#4E8F6A` vegetation · `#8FB3D9` structure · `#E07A52` rock, always with a legend and labels.
  - *Ordered stages* (e.g. pipeline stages in a chart): one hue light → dark (`--stage-1/2/3`) **plus** distinct marker shapes and direct labels.
- The hero and playground plates are dark in both themes, so data colours keep one meaning.

## Typography

| Role | Family | Notes |
|---|---|---|
| Display, headings, figure titles | **Newsreader** (OFL), optical size 72 for display | Light weights (300–400); italics carry emphasis |
| Body, UI | **Atkinson Hyperlegible Next** (OFL) | Chosen for legibility; 17 px base |
| Metadata, labels, figure tags | **IBM Plex Mono** (OFL) | Small caps-style uppercase labels only; never body text |

Scale (fluid `clamp`): xs 13 · sm 15 · md 17 px · lg 20–26 · xl 27–43 · 2xl 37–70 · name 54–166 px. Production self-hosts subsets (no Google Fonts requests).

## Layout

- 12-column grid, max width 1440 px, gutter `clamp(1rem, 3.2vw, 2.75rem)`.
- Section head pattern: label (3 cols) · title (6) · dek (3) over a 1 px ink rule.
- Breakpoints: ≤ 1100 px (tablet: single-column hero, two-column details) and ≤ 760 px (mobile: Index dialog navigation, stacked hero subjects, 2 × 2 scene cards).
- Corners are square; elevation comes from rules and the dark plate, never shadows; no glassmorphism except the 8 px masthead blur.

## Motion

| Token | Value | Use |
|---|---|---|
| `--d1` | 180 ms | hover, focus |
| `--d2` | 420 ms | toggles, disclosure |
| `--d3` | 900 ms | section settle (once) |
| `--ease` | `cubic-bezier(.2, .7, .2, 1)` | everything |

Signature motion: the Fig. 1 pipeline (once, ~6 s), the scroll-gauge needle and the scanner sweep. Reduced motion shows final states only: no glides and no auto-rotate. No scroll hijacking and no cursor effects.

## Components (prototype names)

Masthead + scale-bar gauge · Index dialog (mobile) · Fig. 1 plate (subject labels, representation stops) · section head · statement · dimension axis · exhibit (kicker, chips, title, sub, wall label, numbers, case-study disclosure, figure slots) · dot-plot chart (legend, view toggle, tooltip, data table) · pipeline strip · vitrine (tensor grid, comparison slider) · notebook entry · evidence matrix · certificate list · poster · darkroom (scene cards, projection, desk with wall label and controls) · colophon.

## Accessibility commitments

WCAG 2.2 AA contrast (verified for every token above); visible 2 px focus rings; every 3D view keyboard-operable (arrow keys) and described by text; 3D views never trap scroll (orbit is inert until "Explore", and Esc releases it); charts ship with data tables; `prefers-reduced-motion` and `forced-colors` respected; the native `<dialog>` provides the focus trap.
