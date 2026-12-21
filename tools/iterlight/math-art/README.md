> **归档说明（2026-12-21，ITERLIGHT 第二轮）：** 这里保留第二轮数学图形研究的生成脚本与原始 README。站点只上线了 **CMC Phase Plate** 的纸面版（ield-phase-day*.webp 与夜间版 ield-phase-night*.webp 由它转码），用于首页工坊段、工坊页与 CMC 项目页。Bipolar Weave 与 Spectrum Bloom 未上线。生成脚本里的字体路径按过程区（work/）书写，重跑前需准备 Noto Serif/Sans SC 与项目字体；产物与测量记录见 work/iterlight/round2/math-art/。与 my-blog/ 的接线只改 static/iterlight/art/ 的转码图，不改正文。

# ITERLIGHT · 迭光 — Round 2 mathematical art studies

Four finished plates + two optional identity tiles, all generated deterministically from real
mathematical constructions. Warm paper, deep midnight, and five high-purity inks from
`my-blog/assets/css/iterlight/00-tokens.css`; flat fills only, no colour gradients, glows,
shadows or dashboard chrome. Everything lives under `work/iterlight/round2/math-art/`;
**no file in `my-blog/` was modified.**

![Overview of the six final studies](overview.png)

> The overview above is a contact sheet (`overview.png`, 2400×1730). Each plate is also saved
> separately in `out/` at the sizes listed below. `progress/` keeps the viewed drafts and mocks.

---

## 1. What to pick (best candidates first)

| Role | Best candidate | Also delivered | Why |
| --- | --- | --- | --- |
| **CMC 2026 cover — primary** | `out/cmc2026-phase-plate-paper.png` (1640×1280) / `out/cmc2026-phase-plate-paper-820.png` (820×640) | `…-midnight.png` + `…-midnight-820.png` | Warm-paper "print edition": an art-institution poster with a strict two-column fold, oversized Instrument Serif, a true TDOA construction and explicit concept labels. It reads as a printed object against a midnight hero band. |
| **CMC 2026 cover — dark sibling** | `out/cmc2026-phase-plate-midnight.png` (1640×1280) / `…-midnight-820.png` | — | Same layout on midnight with cyan/rose/acid ribbons and acid italic; blends seamlessly into dark bands and is the more dramatic of the pair. If the cover sits on a midnight surface and should float without a visible edge, use this one. The two editions can also be shipped as a theme-dependent pair. |
| **Signature backdrop motif** | `out/bipolar-weave-paper.png` + `.svg` (1440×900) | `out/bipolar-weave-midnight.png` + `.svg` | "双极经纬 / Bipolar Weave": confocal ellipses (equal path **sum**) and hyperbolas (equal path **difference**, the cover's TDOA curves) drawn as a quiet engraving. One ellipse + one hyperbola are picked out in full ink and cross at an acid point. Right 40 % is a verified clean zone for character art. |
| **Optional identity tile** | `out/spectrum-bloom-tile-night.png` (2000×2000) / `…-night-1000.png` | `out/spectrum-bloom-tile-paper.png` + `…-paper-1000.png` | "Spectrum": the radiation pattern of a 4-element uniform linear array, posterised into five flat ink bands. The loudest, most pop piece — best as a small identity tile / social or section badge, not as a cover replacement. |

**My recommendation:** adopt the **paper cover as the CMC 2026 / workshop cover** and keep the
**midnight edition** as its dark-theme or hover/reveal sibling; replace the old orbital ellipses
on the home hero with the **paper or midnight Bipolar Weave** (replace, do not stack); use the
**Spectrum Bloom** sparingly as an optional square tile.

In-context evidence (mock composites into copies of the round-2 before screenshots; **not**
site edits, and the old ellipses visible in the motif mocks are from the before screenshot, not
part of the motif):

- `progress/mock_cover_paper_contrast_in_cmc_dark.png` — paper cover on the existing dark CMC page
- `progress/mock_cover_midnight_in_cmc_dark.png` — midnight cover on the existing dark CMC page
- `progress/mock_motif_on_home_light.png`, `progress/mock_motif_on_home_dark.png` — weave at 55 %
  strength behind the existing home text (old orbit ellipses still present underneath)

Suggested alt text (adapt when wiring):

- Cover: `CMC 2026 概念图版：三座接收站 S₁ S₂ S₃、源点 P 与三条交于 P 的时差等值带（钴蓝、玫红、酸绿），背景是细线绘制的时差双曲线族；非实测数据。`
- Weave: `双极经纬：以两点为焦点的同心椭圆与双曲线织成的细线图案，右上偏左处有一颗酸绿交点；右侧留白。`
- Tile: `五色频谱：四瓣天线阵列波束以钴蓝、青、玫红、珊瑚、酸绿五级平涂，下写 Spectrum。`

---

## 2. Final deliverables in `out/`

All raster files are 8-bit RGB PNG. `manifest.json` (repo-root of this folder) records byte
sizes, dimensions and SHA-256 for all twelve files.

| File | Size | Bytes (approx.) | Content |
| --- | --- | --- | --- |
| `cmc2026-phase-plate-paper.png` | 1640×1280 | 577 KB | Primary cover, warm paper @2x |
| `cmc2026-phase-plate-paper-820.png` | 820×640 | 252 KB | Primary cover, native @1x |
| `cmc2026-phase-plate-midnight.png` | 1640×1280 | 692 KB | Midnight edition @2x |
| `cmc2026-phase-plate-midnight-820.png` | 820×640 | 294 KB | Midnight edition @1x |
| `bipolar-weave-paper.png` | 1440×900 | 191 KB | Motif preview, warm-paper ground |
| `bipolar-weave-paper.svg` | 1440×900 viewBox | 85 KB | Vector motif plate, warm-paper ground |
| `bipolar-weave-midnight.png` | 1440×900 | 212 KB | Motif preview, midnight ground |
| `bipolar-weave-midnight.svg` | 1440×900 viewBox | 85 KB | Vector motif plate, midnight ground |
| `spectrum-bloom-tile-night.png` | 2000×2000 | 324 KB | Optional identity tile, midnight |
| `spectrum-bloom-tile-night-1000.png` | 1000×1000 | 143 KB | Same, native preview |
| `spectrum-bloom-tile-paper.png` | 2000×2000 | 319 KB | Optional identity tile, warm paper |
| `spectrum-bloom-tile-paper-1000.png` | 1000×1000 | 140 KB | Same, native preview |

---

## 3. CMC 2026 / Phase Plate — cover

> 无线电干扰源时差定位 · *The difference that locates* ·
> 概念图版 · 非实测数据 / CONCEPT PLATE — NOT MEASURED DATA

### 3.1 Construction

Three receiver stations `S₁ S₂ S₃` and a source point `P` are placed in an abstract Euclidean
plane (logical px in the 820×640 layout):

```
S1 = (455, 140)    S2 = (760, 190)    S3 = (602, 548)    P = (620, 288)
```

For station `i`, `rᵢ(x) = ‖x − Sᵢ‖₂`. The time-difference-of-arrival (TDOA) observable of a
baseline pair `{i, j}` is

```
τᵢⱼ(x) = ( rᵢ(x) − rⱼ(x) ) / c        {i,j} ∈ { {1,2}, {2,3}, {1,3} }
qᵢⱼ(x) = ( rᵢ(x) − rⱼ(x) ) / Dᵢⱼ       Dᵢⱼ = ‖Sᵢ − Sⱼ‖₂ ,   qᵢⱼ ∈ (−1, 1)
```

- **Background hairlines (the foliation).** Each level set `qᵢⱼ(x) = const` is a hyperbola with
  foci `Sᵢ, Sⱼ` (the `q = 0` member is the perpendicular bisector). For every pair the plate
  draws **17 contours** `q ∈ {−0.92, −0.805, …, +0.92}` (step `0.115`), i.e. 51 hyperbolas in
  three superposed families. They are the real level sets, not a generic grid.
- **Three ribbons.** The centreline of ribbon `{i, j}` is the level curve through `P`,
  `τᵢⱼ(x) = τᵢⱼ(P)`. Each ribbon is a constant-perpendicular-width tolerance band:

  ```
  | (rᵢ(x) − rⱼ(x)) − (rᵢ(P) − rⱼ(P)) | / ‖∇(rᵢ − rⱼ)(x)‖  ≤  w/2 ,
  ∇(rᵢ − rⱼ)(x) = (x − Sᵢ)/rᵢ − (x − Sⱼ)/rⱼ ,        w = 8.6 logical px
  ```

  equivalently a local delay tolerance `|τᵢⱼ(x) − τᵢⱼ(P)| ≤ εᵢⱼ(x)`. The Gauss–Newton
  linearisation (residual divided by gradient magnitude) is what keeps the ribbon width
  uniform even where gradient magnitude varies; the analytic gradient is used directly.
- **The point.** At `P` all three residuals are zero and all three gradients are nonzero, so the
  three ribbons meet at the single source marker: an acid `--il-acid` disk inside an ink ring
  with an ink centre.
- **Why three pairs are consistent.** `(r₁−r₂) + (r₂−r₃) − (r₁−r₃) ≡ 0` everywhere; the third
  baseline is a consistency check, not a third independent measurement. Three receivers give
  two independent TDOAs, which is exactly determined by two hyperbola branches in the plane
  (real TDOA systems can also have spurious/ambiguous intersections; only the schematic point
  `P` is depicted here, not a solver or ambiguity analysis).
- **Scale / honesty.** Distances are logical artwork units, not metres; the tolerance `w = 8.6 px`
  is a chosen visual tolerance; there are no times, gains, noise, multipath or fitted values.
  The station coordinates were picked by eye to give three pleasing, differently curved arms
  from a single point. The plate states its status explicitly in three places: the bold Chinese
  label `概念图版 · 非实测数据`, the English line `CONCEPT PLATE — NOT MEASURED DATA`, and the
  caption `…色带仅为示意容差，不来自观测。`

```
Example values at P (logical px, c factored out):
τ₁₂(P) =  r₁−r₂ = 50.759      |∇τ₁₂(P)| = 1.566
τ₂₃(P) =  r₂−r₃ = −89.731     |∇τ₂₃(P)| = 1.805
τ₁₃(P) =  r₁−r₃ = −38.972     |∇τ₁₃(P)| = 1.797
```

### 3.2 Composition and typography

- **Fold at x = 438.** Left 438 px is a clean typographic column on warm paper; the right
  382 px is the art plate, full-bleed to top/right/bottom. Ribbons are clipped flat at the fold
  (no fade, no glow): the alpha mask is a sub-pixel edge `smoothstep(438 − 0.42, 438 + 0.42)`.
- **Type:** Instrument Serif Regular `CMC / 2026` at 184 px with tight negative tracking;
  Instrument Serif Italic tagline at 39.5 px; Noto Serif SC 650 for the Chinese title and
  formula; Noto Sans SC 500–700 for kickers and the bold concept disclaimer; DM Mono 400/500
  for the technical labels and station/S/P subscripts (subscripts are drawn as lowered smaller
  glyphs because DM Mono lacks Unicode subscript digits).
- **Concept label hierarchy:** `概念图版　·　非实测数据` is deliberately bold at 15 px logical
  in full ink; the English line, equation and small caption sit beneath a hairline rule.
- **What each edition changes:**

  | Element | Warm-paper edition | Midnight edition |
  | --- | --- | --- |
  | Ground | `#FBF5E8` `--il-paper` | `#0B1024` `--il-night` |
  | Main text | `#17132C` `--il-ink` (16.6:1) | `#FFF8ED` `--il-night-text` (17.9:1) |
  | Muted microtext | `#625A77` `--il-muted` (5.95:1) | `#BBC2E3` `--il-night-muted` (10.7:1) |
  | Italic tagline | `#273AFF` `--il-blue` (6.16:1) | `#DDF43A` `--il-acid` (15.3:1) |
  | Ribbons (S₁S₂ / S₂S₃ / S₁S₃) | cobalt / rose / acid, multiply ink at 0.97 | cyan / rose / acid, normal over at 0.97 |
  | Hairline weave | cobalt / rose / coral at 0.105 / 0.105 / 0.150 | paper-white at 0.155 (monochrome) |
  | Highlight | acid target dot with ink ring | acid target dot with paper ring on night |

### 3.3 Honest critique after inspection

**Works.**

- The giant Didone-style `CMC / 2026` + cobalt italic + Chinese serif title is a confident,
  editorial museum-poster hierarchy; the exact TDOA equation and diagram labels reward a close
  look without turning the cover into a dashboard.
- At 820 px the cover reads as a complete print object: title, coloured arms, source target,
  concept label. The hard clip at the fold is crisp and intentional; there is no visible white
  haze where ribbons meet the type column. `progress/mock_cover_paper_contrast_in_cmc_dark.png`
  shows it popping as a warm print on the existing dark CMC hero.
- The faint chromatic weave is a distinctive quiet texture on paper, and the midnight version
  with warm-neutral hairlines looks like a gallery lithograph rather than sci-fi UI.

**Limits / things I rejected or would still push.**

- A first study rendered three dense sinusoidal fringe families (`progress/v1_field_grid.png`):
  additive colour moiré swallowed the source point and felt psychedelic and "visualisation
  dashboard". Rejected; only single level-set tolerance ribbons survived (`v2_ribbons_grid.png`).
- Six station/source geometries were viewed (`v3_geometry_candidates.png`); the chosen one had
  three clearly separated, differently curved arms. The cobalt arm is still only gently curved
  (nearly vertical) — if a stronger literal "hyperbola" read is wanted, move P closer to S₁;
  I preferred the calmer balance. The pink arm carries the most obvious bend.
- Fading ribbons into the left column produced a pale glow at the ribbon ends
  (`progress/v4_cover_paper_draft.png`); replaced it with the hard fold. A vertical hairline at
  the fold (`v5b_paper_rule.png`) added clutter and was dropped. A literal paper/midnight split
  screen (`v5c_split.png`) was striking but the tight column felt squeezed; shipping two whole
  editions preserves the print quality.
- A tiny "BASELINE / 基线" colour-key legend (`progress/v7a_paper_legend.png`) looked like a
  chart legend and collided at small size; removed. A lower-right colophon collided with the
  cobalt/cyan ribbon; removed. The upper-right label also collided with the ribbon; removed.
  The final top rail is left-only and the lower-right stays open.
- Paper edition uses only three ribbon inks (cobalt/rose/acid); cyan and coral appear only as
  faint weave threads. If all five vivid colours must be equally loud on the cover itself, the
  optional Spectrum Bloom tile is the piece that does that.
- Small type is genuinely small: at a 600 px-wide render the caption is ~8 px. The main title,
  Chinese subtitle, bold concept disclaimer and art remain readable; the caption formula and
  micro-colophon are supporting texture, not load-bearing copy. Colours were chosen against the
  paper/night tokens so text contrast stays ≥ 5.9:1 at full alpha.
- The tiny diagram labels `S₁ S₂ S₃ P` are DM Mono 9.8–11 px with the S₂ label close to the
  hairline mesh; still legible in the 1640 px render, slightly delicate at 820 px.

### 3.4 Relation to the actual repo CMC 2026 content (important honesty)

The repository's current CMC 2026 page is about two tasks: A (cylindrical herb drying) and B
(radio-interference source localisation). This cover illustrates **only the radio-localisation
thread**, using **TDOA hyperbolic location** as requested in the brief. The repo's existing
B-problem solution pages I inspected (e.g. `approach/problem-b/solution.md`) describe a
bearing-only / wedge-intersection model (±1° bearing wedges, half-planes, optimal second
detection point, sequential search). This plate is therefore an **independent mathematical
concept study**, not a reproduction of the repo's B-problem method or any computed result. If
the cover should depict the repo's wedge geometry literally, that is a separate study to
commission. Keep the existing page's figure caption honest when swapping assets, e.g.
`概念图版 · 三站时差双曲线示意，由公开选题方向抽象而来，不是实验数据或计算结果。`

---

## 4. 双极经纬 / Bipolar Weave — signature backdrop motif

### 4.1 Equations and geometry (1440×900 logical canvas)

Two foci `F₁ = (480, 450)` and `F₂ = (820, 450)` define centre `M = (650, 450)` and focal
half-distance `c = 170`. With `r₁, r₂` the distances to `F₁, F₂`, the plate draws the classical
**elliptic (bipolar) coordinate net**:

```
Ellipses  (constant path SUM)          r₁ + r₂ = 2a ,      a > c
           x(t) = (650 + a cos t, 450 + √(a² − c²) sin t)
           a ∈ { c + 24, c + 58, c + 102, c + 160, c + 235, c + 320 }
             = {194, 228, 272, 330, 405, 490}

Hyperbolas (constant path DIFFERENCE)  r₁ − r₂ = ±2h ,    0 < h < c
           x(u) = (650 ± h cosh u, 450 + √(c² − h²) sinh u) ,  u ∈ [−3.4, 3.4]
           h = c · {0.10, 0.26, 0.42, 0.57, 0.71, 0.83, 0.92}
             = {17.0, 44.2, 71.4, 96.9, 120.7, 141.1, 156.4}
```

The families are orthogonal at every crossing (classical elliptic coordinates). The ellipses
are equal-total-arrival loci; the hyperbolas are equal-time-difference (TDOA) loci — the same
mathematics as the cover, here drawn as a quiet engraving instead of ribbons.

**Highlight.** One member of each family is set in full ink and heavier weight:

```
ellipse  a* = 330   (b* = √(330² − 170²) = 282.843)
hyperbola h* = 71.4 (b_h* = √(170² − 71.4²) = 154.276)
```

Their four mutual intersections are `(650 ± a*h*/c, 450 ± b*b_h*/c) = (650 ± 138.6, 450 ± 256.5)`
= `(511.4, 193.3)`, `(788.6, 193.3)`, `(511.4, 706.7)`, `(788.6, 706.7)`. The **upper-left
intersection `P* = (511.4, 193.31)`** is marked by the acid point (paper halo + acid disk +
ink ring on paper; night halo + acid disk + acid ring on midnight). Residuals of the conic
equations at this point are `< 1e-15` (`scripts/verify_art.py`).

**Clear zone and fade.** Every stroke's opacity is multiplied by
`f(x) = smoothstep((855 − x) / 200)` clipped to `[0,1]`: full ink for `x ≤ 655`, zero for
`x ≥ 855`. This is an alpha fade only — no colour gradient. **The region `x ≥ 860` (the entire
right ~40 % of the 1440×900 canvas) contains zero inked pixels**; in the final rasters the last
inked columns are x = 849 (paper) and x = 850 (midnight), and `x ≥ 860` equals the ground token
exactly. That is the clear zone for character art; the acid focus/point and the weaving live
left of it.

### 4.2 Palette and rendering

Both editions are rendered at supersample 3 and saved at native 1440×900. The SVGs bake each
stroke to the flattened solid colour (so they are self-contained, no blend modes needed):

| Element | Warm paper (`#FBF5E8`) | Midnight (`#0B1024`) |
| --- | --- | --- |
| Minor ellipses (6) | `--il-blue` × 0.48 multiply → SVG `#959AE8`, 1 px | `--il-cyan` × 0.46 over → `#116B7A`, 1 px |
| Minor hyperbolas (14 branches) | `--il-coral` × 0.62 multiply → `#FBA875`, 1 px | `--il-pink` × 0.46 over → `#7B2C5A`, 1 px |
| Highlight ellipse `a*=330` | `--il-blue` × 0.96 → `#2F3FE8`, 1.75 px (SVG 1.8) | `--il-acid` × 0.97 → `#D7ED39`, 1.75 px |
| Highlight hyperbola `h*=71.4` | `--il-pink` × 0.97 → `#FB4F8F`, 1.75 px | `--il-coral` × 0.97 → `#F87A33`, 1.75 px |
| Focus F₁ / F₂ | `--il-blue` / `--il-pink` dots, r 4.8 | `--il-cyan` / `--il-pink` dots, r 4.8 |
| Acid point | `--il-acid` r 5.0 + `--il-ink` ring | `--il-acid` r 5.0 + `--il-acid` ring r 8.4 |

The SVG uses a `<mask>` containing a 11-stop opacity gradient only to reproduce the same
right-edge fade; stroke colours are flat. Confirmed visually by rasterising both SVGs in
headless Edge (`progress/svg_check_paper.png`, `progress/svg_check_midnight.png`).

### 4.3 Integration notes

- The SVGs and PNGs are **self-contained with an opaque `--il-paper` / `--il-night` ground**.
  Use them as a background layer behind hero content/character art, or strip the first
  `<rect>` in the SVG for a transparent overlay (strokes are pre-blended for that ground).
- **Replace the current orbit-ellipse layer rather than stacking on top of it.** The mock
  images contain the old ellipses from the before screenshot; both sets together were noticeably
  busier than the motif alone.
- The motif is deliberately non-symmetrical about the poster centre: foci at x=480 and x=820
  put the dense weave just right of the typographic title, with long quiet arcs sweeping left
  behind the title at low alpha. If the new hero copy is wider, the weave can be shifted or
  scaled; keep the clear zone at the right. The acid point `(511,193)` lies above the title
  block in the current hero layout; if typography moves there, hide/move the accent group.
- It is a decorative/background asset (`aria-hidden="true"` on a decorative img, or use the
  SVG `role="img"` with its `<title>/<desc>` when presented as a standalone graphic).

### 4.4 Iteration and honest critique

- Early prototype `progress/motif_a_paper_h.png` (horizontal, all hairlines equal) was calm
  but too pale and generic — it read like a contour/topographic wallpaper. `motif_b_paper_diag`
  was more dynamic but the dense diagonal centre sat right behind the hero title; `motif_c_paper_v`
  was a vertical target that left large unused areas. Horizontal won for flow toward the
  character side.
- `progress/motif2_*.png` introduced hierarchy: highlighted ellipse + highlighted hyperbola in
  full ink with an acid intersection point; the paper version tried cobalt/rose vs cobalt/coral
  weaves (`motif2_paper_A.png`, `motif2_paper_B.png`). The warmer coral-weave / pink-highlight
  version (`B`) was chosen for paper; midnight got cyan/rose hairlines with acid/coral highlights.
- The first acid point was computed at the wrong parameter and sat off the highlighted hyperbola
  (`progress/motif2_paper_A.png`, near `(834,685)`); I caught this when checking the crossing and
  moved it to the true intersection `(511.4, 193.3)` in `motif3_paper_B.png` / final. This is now
  machine-verified.
- **Honest weaknesses.** In the full-bleed preview the paper edition's minor lines are quite
  light and nearly vanish at thumbnail scale — it is meant as a whisper behind text, not a
  standalone focal artwork. On midnight the cyan/rose hairlines are more visible and could
  compete with small UI labels if placed on a dense page; use it on the hero/home surfaces, not
  in tables or readers. The motif is a coordinate net, not a unique new curve; its originality
  is in the bipolar/TDOA pairing, hierarchy and the acid crossing point.

---

## 5. Spectrum Bloom — optional identity tile / poster

### 5.1 Equations

A uniform linear array of `N = 4` isotropic elements, spacing `d = λ`, progressive phase
`β = 0`, observed at angle `θ` from the array axis:

```
AF(θ) = (1/N) Σₙ₌₀^{N−1} exp( i n (2π d/λ cos θ + β) )
      = e^{i (N−1) ψ / 2} · sin(N ψ / 2) / ( N sin(ψ / 2) ),       ψ = 2π (d/λ) cos θ + β
B(θ)  = |AF(θ)|²
```

With `d = λ`, `N = 4`, `β = 0` the pattern has four equal maxima at `cos θ = 0` (a broadside pair
→ left/right petals) and `cos θ = ±1` (two end-fire lobes → top/bottom petals). The limit at
`ψ = 2πk` is 1; numerically `|AF|² ≤ 1` and all three sampled peak locations equal `1.000000`
(`verify_art.py`).

**Posterisation, no gradient paint.** The polar radius is
`r(θ) = R · [B(θ)]^γ` with `R = 258`, centre `(500, 428)`, `γ = 2.4` (monotone, angle-preserving).
Writing `a(θ) = [B(θ)]^γ`, the plane is filled by nested flat regions:

| Region of `a` | Ink | Token |
| --- | --- | --- |
| `a < 0.70` | cobalt | `#273AFF` `--il-blue` |
| `0.70 ≤ a < 0.84` | cyan | `#18D5DF` `--il-cyan` |
| `0.84 ≤ a < 0.92` | rose | `#FF4D9A` `--il-pink` |
| `0.92 ≤ a < 0.97` | coral | `#FF7D33` `--il-coral` |
| `a ≥ 0.97` | acid | `#DDF43A` `--il-acid` |

Equivalently in power `B`: thresholds `0.862 / 0.930 / 0.966 / 0.987`. These five bands occupy
about 12.2 % / 11.0 % / 11.9 % / 14.5 % / 50.4 % of the four-petal area (numerical quadrature);
exact flat-token pixels in the 1000 px midnight raster: cobalt 1,628, cyan 1,165, rose 1,284,
coral 2,404, acid 21,035. There is no gradient fill, blur or glow — the stripes are real nested
level regions of the antenna pattern.

### 5.2 Typography and layout (1000×1000 logical; exported 2000×2000 and 1000×1000)

- Top rail: `ITERLIGHT · 迭光` (Noto Sans SC 650, 15 px, 2.0 tracking) + `SPECTRUM STUDY 01`
  (DM Mono, right).
- Bottom: Instrument Serif Italic `Spectrum` at 202 px, ink on paper / warm paper-white on
  midnight; Chinese line `四瓣波束 · 五色分级` in Noto Serif SC 650 at 31 px.
- Technical colophon in Noto Serif SC 500 at 13.8 px: `|AF(θ)|² = |sin(Nψ/2) / (N sin(ψ/2))|²`
  and `ψ = 2π(d/λ) cos θ    N = 4, d = λ, β = 0`.
- Four-petal shape centred at `(500, 428)` with `R = 258`: its top tip is y≈170 and bottom
  y≈686, clear of the title's cap-height (top ≈ 720) at 1000 px.

### 5.3 Iteration and honest critique

- Initial explorations (`progress/tile_af1_night.png` N=5/d=0.7 and `tile_af4_night.png`
  N=6/d=0.75, β=0.6) made a spindly lily/moth rather than a confident graphic. N=4, d=λ, β=0
  gave four broad flat-topped petals: bold, symmetrical, memorable — chosen.
- A 1000 px composition with giant `迭光` over a cropped bloom (`progress/bloom_tile2_night.png`)
  was powerful but text collided with petals and felt like a loud art-school poster; settled on
  the calmer square tile with the italic wordmark below.
- Gamma/threshold sheet: `progress/tilev2_gammas.png` (γ = 1.0, 1.7, 2.4, 3.2). With the first
  thresholds the pattern was ~73 % acid with razor-thin pink/coral rims and essentially no
  visible cobalt/cyan flat area — the claim "five-colour spectrum" was not true. I changed the
  levels to `0.70/0.84/0.92/0.97`, which brought broad cobalt, cyan, rose and coral rims
  (`progress/tile_alt_night.png`, `tile_alt_paper.png`) and is what ships now.
- **Honest weaknesses.** This is the most extrovert and least "quiet" piece. The four-fold
  petal silhouette can read as a stylised flower/propeller or 1970s pop textile; it is not as
  institutionally restrained as the cover and weave. The technical math is real but at 1000 px
  the 13.8 px formula is a decorative colophon, illegible when the tile is scaled to badge
  size. Use it as a square social tile, section badge, favicon-size flourish or an optional
  fourth asset — not as the main CMC cover or as body-page decoration. The paper edition is
  brighter and more candy-coloured; midnight is the stronger edition. If a stricter, more
  mature system is preferred, drop this tile; the scheme does not depend on it.

---

## 6. Palette (from `my-blog/assets/css/iterlight/00-tokens.css`)

Only existing vivid/ground/text tokens are used in the final art; no new hues were invented.
`artkit.py` also carries a few helper tints and night-bright accent aliases (not used by the
final generators). Temporary `.fontcache` files are only binary copies of the project's OFL
webfonts.

| Token | Hex | Used for in the final work | Contrast note |
| --- | --- | --- | --- |
| `--il-paper` | `#FBF5E8` | paper cover/motif/tile grounds, title halo | ink on paper 16.58:1, muted on paper 5.95:1 |
| `--il-ink` | `#17132C` | paper typography, rules, station rings, outlines | on paper 16.58:1; on acid 14.65:1 |
| `--il-muted` | `#625A77` | paper captions and mono colophons | 5.95:1 on paper |
| `--il-blue` | `#273AFF` | S₁S₂ ribbon + highlighted ellipse + tagline (paper) | on paper 6.16:1; fill only on midnight |
| `--il-cyan` | `#18D5DF` | midnight main ribbon; tile band | on paper 1.66:1 → never text on paper; on midnight 10.43:1; ink on cyan 9.97:1 |
| `--il-acid` | `#DDF43A` | S₁S₃ ribbon, source marker, weave intersection, tile core | ink on acid 14.65:1; on midnight 15.33:1; as text on paper only 1.13:1 → never |
| `--il-pink` | `#FF4D9A` | S₂S₃ ribbon, highlighted hyperbola + focus (paper), secondary midnight ribbon/hairlines | on paper 2.85:1 → fill only; ink on pink 5.82:1 |
| `--il-coral` | `#FF7D33` | paper weave hairline, midnight highlighted hyperbola, tile band | on paper 2.35:1 → fill only; ink on coral 7.06:1 |
| `--il-night` | `#0B1024` | midnight cover/motif/tile ground | night-text 17.87:1, night-muted 10.72:1 |
| `--il-night-text` | `#FFF8ED` | midnight typography and paper-white accents | 17.87:1 on midnight |
| `--il-night-muted` | `#BBC2E3` | midnight captions / colophon | 10.72:1 on midnight |

Rules followed: vivid feathers are only used as fills, ribbons, hairlines or markers on
appropriate grounds, never as small text on paper; rich text stays ink/night-text or the
specified accessible blue/acid accents; there are no gradients, neon outer glows, glassmorphism,
shadows, noise textures or raster effects. `out/bipolar-weave-*.svg` bakes the flattened stroke
colours listed in §4.2; they derive from the same tokens by multiply/alpha compositing.

---

## 7. Reproduce / verify

From anywhere (paths are derived from the script location, repo root is the parent of
`work/`):

```powershell
python work/iterlight/round2/math-art/scripts/generate_cover.py          # ~38 s, 4 PNGs
python work/iterlight/round2/math-art/scripts/generate_motif.py          # ~6 s, 2 PNGs + 2 SVGs
python work/iterlight/round2/math-art/scripts/generate_spectrum_tile.py  # ~6 s, 4 PNGs
python work/iterlight/round2/math-art/scripts/make_overview.py           # overview.png
$env:PYTHONIOENCODING='utf-8'; python -X utf8 work/iterlight/round2/math-art/scripts/verify_art.py
```

- Requirements: Python 3.14, numpy 2.x, Pillow 13.x, fontTools 4.x with brotli (only to unpack
  the project WOFF2 brand fonts on a cold cache). No network access, no randomness, no seeds
  needed — every pixel is deterministic. Re-running the generators during development
  reproduced identical SHA-256 hashes for the unchanged outputs.
- Fonts: Instrument Serif (regular + italic) and DM Mono (400 + 500) are unpacked lazily from
  `my-blog/static/fonts/iterlight/files/*.woff2` into `.fontcache/` by `scripts/artkit.py`;
  Noto Serif SC VF and Noto Sans SC VF come from `work/iterlight/fonts-src/`. All four families
  are OFL 1.1 and already ship with the site; fallbacks are system Georgia/Consolas if the
  unpack cache cannot be created.
- `scripts/verify_art.py` runs **40 checks** covering TDOA identity, non-degenerate gradients at
  P, ribbon width, exported dimensions, exact ground/acid token pixels, clean fold gutter,
  conic residuals at the motif's acid point, exact distance sum/difference, the motif clear zone
  (zero deviation for `x ≥ 860`, last inked column 849/850), SVG well-formedness and
  distinctness, array-factor bound `≤ 1`, all four lobe maxima `= 1`, symmetry, presence of all
  five exact flat ink pixels in the tile, and writes `manifest.json`. Current result:
  **40/40 checks passed**.
- SVG rasterisation was additionally spot-checked in headless Edge; those check images are in
  `progress/svg_check_paper.png` and `progress/svg_check_midnight.png`.

---

## 8. Iteration record (what I looked at, in order)

Every image below was opened with `read_image` and judged visually; the drafts are retained in
`progress/` (the scratch scripts there are historical, final code is in `scripts/`).

| Step | File(s) viewed | Finding → action |
| --- | --- | --- |
| Cover v1 | `progress/v1_field_grid.png` | Three overlaid sinusoidal phase-fringe fields on night/paper were too dense, psychedelic, dashboard-like, no clear source focus → rejected; switched from periodic fringes to tolerance ribbons. |
| Cover v2 | `progress/v2_ribbons_grid.png`, `explore_ribbons.py` | Single level-set bands in flat ink read instantly as three arrivals meeting at a point; both paper (multiply) and midnight (over) looked viable; foliation as quiet math scaffold worked. |
| Cover geometry | `progress/v3_geometry_candidates.png` | Compared 6 station/source candidates; #1 gave a balanced three-arm star inside the plate; other candidates had wide upstream swashes or lopsided arms. Chosen #1 adapted to the right plate (S₁ 455,140; S₂ 760,190; S₃ 602,548; P 620,288). |
| Cover layout v4 | `progress/v4_cover_paper_draft.png`, `v4_cover_paper_artcrop.png` | First full poster. Typography hierarchy worked immediately. Found faded ribbon ends leaving pale haze at left → rejected fade; replaced with hard fold. |
| Cover v5 | `progress/v5a_paper_clip.png`, `v5b_paper_rule.png`, `v5c_split.png`, `v5d_midnight.png` | Hard clip clean; hairline rule unnecessary; paper/midnight split interesting but cramped; midnight edition strong. Decided to ship paper as primary + midnight sibling. |
| Cover v6 | `progress/v6a_paper_colorfol.png`, `v6b_paper_inkfol.png`, `v6c_midnight_colorfol.png` | Increased ribbon weight 7.4→8.6 px. Chromatic weave added warmth/subtle coral-cyan on paper; neon-coloured weave on midnight was busier/sci-fi → kept midnight monochrome. |
| Cover v7 | `progress/v7a_paper_legend.png`, `v7b_paper_nolegend.png`, `v7c_midnight_nolegend.png`, `v7d_midnight_legend.png` | Bold concept line improved readability. Legend looked like a chart key and was removed. Top-right/lower-right labels collided with ribbons and were removed. Final `scripts/generate_cover.py` renders both editions at supersample 4. Context checks: `progress/mock_cover_paper_contrast_in_cmc_dark.png`, `mock_cover_midnight_in_cmc_dark.png`. |
| Motif v1 | `progress/motif_a_paper_h.png`, `motif_a_night_h.png`, `motif_b_paper_diag.png`, `motif_c_paper_v.png` | Horizontal layout chosen for flow to the clear zone; too uniform/pale as first drawn → added hierarchy and accents. |
| Motif v2 | `progress/motif2_paper_A.png`, `motif2_paper_B.png`, `motif2_night_A.png` | Highlight ellipse + hyperbola + acid dot transformed a generic contour net into a branded composition; coral hairlines (B) chosen for paper warmth; midnight acid/coral highlights kept. Caught misplaced acid dot (off highlighted hyperbola) → fixed to true intersection in `motif3_*`. |
| Motif v3/final | `progress/motif3_paper_B.png`, `motif3_night_A.png`, `progress/mock_motif_on_home_light.png`, `mock_motif_on_home_dark.png`, `svg_check_*.png` | Verified clear zone and visually checked SVGs via Edge. Mocks show existing old ellipses underneath; our motif alone is much calmer. |
| Tile v1 | `progress/tile_af1_night.png`, `tile_af2_night.png`, `tile_af3_paper.png`, `tile_af4_night.png`, `bloom_tile1_night.png`, `bloom_tile1_paper.png`, `bloom_tile2_night.png` | Chose N=4,d=λ,β=0 four-petal shape as boldest; rejected giant-字/bleed variant as too combative; settled on square white-space layout. |
| Tile v2/final | `progress/tilev2_gammas.png`, `tilev2_g2.4.png`, `tile_alt_night.png`, `tile_alt_paper.png` | First thresholds failed the five-ink check (zero flat cobalt pixels, tiny cyan); raised levels to 0.70/0.84/0.92/0.97, gamma 2.4, confirmed all five bands solid in final night/paper previews. |

---

## 9. File map

```
work/iterlight/round2/math-art/
├─ README.md                     this file
├─ overview.png                  gallery contact sheet (2400×1730)
├─ manifest.json                 sizes, dimensions, sha256 of every out/ file
├─ out/                          final deliverables (12 files; see §2)
├─ scripts/
│  ├─ artkit.py                  shared supersampled float canvas, palette tokens, fonts
│  ├─ generate_cover.py          CMC 2026 Phase Plate, both editions
│  ├─ generate_motif.py          Bipolar Weave, PNG + baked SVG plates
│  ├─ generate_spectrum_tile.py  Spectrum Bloom identity tile
│  ├─ make_overview.py           overview.png
│  └─ verify_art.py              40 checks + manifest.json
├─ progress/                     viewed drafts + iteration notes/images (not production)
└─ .fontcache/                   auto-derived TTF copies of repo OFL webfonts (regenerable)
```

