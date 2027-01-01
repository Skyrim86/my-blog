# ITERLIGHT tooling / provenance

This folder contains the reproducible sources for ITERLIGHT brand assets.
They are build-time helpers, not part of the generated site.

## C1+B2 wordmark (current public shell)

On 2026-12-26 the owner-confirmed **C1 English star orbit + B2 abstract Chinese
geometry** replaced Double Lens in the public shell (header, home H1, footer,
about and 404). The five shipped vectors are byte-identical copies from
`ITERLIGHT-C1-B2-brand-kit.zip`; no outline or colour was edited:

| Kit file | Site file (`static/iterlight/brand/`) | Use |
| --- | --- | --- |
| `iterlight-day.svg` | `brand-wordmark-day.svg` | full day wordmark (home H1 / about / 404) |
| `iterlight-night.svg` | `brand-wordmark-night.svg` | full night wordmark (same places + dark footer) |
| `iterlight-monochrome.svg` | `brand-wordmark-mono.svg` | currentColor source, retained for future inline use |
| `iterlight-symbol-day.svg` | `brand-symbol-day.svg` | standalone B2 header symbol, day |
| `iterlight-symbol-night.svg` | `brand-symbol-night.svg` | standalone B2 header symbol, night |

The SVGs are static masters; there is no generator to rerun during normal site
maintenance. The old `brand-mark*.svg`, the Double Lens favicon masters, root
raster icons and the OG card remain for rollback/unchanged sharing; they are
not the current navigation/hero/footer wordmark. See
`docs/ITERLIGHT-3.0-C1-B2-Brand-Integration.md` for wiring, widths and checks.

## Fonts

Two generated stylesheets serve different page families. Both live under
`static/fonts/iterlight/` and are committed; CI does not regenerate them and does not
need a browser.

- **`fonts.css` (global, non-reader pages)** — `subset-fonts.py` scans the built site plus
  `content/`, `course-chapters/`, `i18n/`, `layouts/`, `data/`, subsetting the OFL
  Noto Sans SC / Noto Serif SC variable TTFs into `used` and `extra` faces (printable
  ASCII incl. U+0020, Greek/maths/punctuation, GB 2312 level-1 Han, current site text).
  `slice-fonts.py` then splits `used` by first-use group (`cover` / `rooms` / `controls` /
  `text` / `reserve`) and writes the global `fonts.css` (CJK unicode-ranges + Latin
  faces). The old `.woff2` slices remain for home, course/room, project, posts, about,
  search and legacy pages.
- **`fonts-reader.css` (reader pages only)** — linked by `layouts/baseof.html` for
  `Layout == "book-chapter"`; `layouts/_partials/iterlight-head.html` no longer preloads
  the old reader font files. `reader-fonts.py` reads all built reader pages, collects the
  text outside KaTeX/code/script/vector subtrees, and subsets the **production**
  `NotoSerifSC-VF-used.woff2` / `-extra.woff2` faces (not the full TTFs) into:
  - one shared `reader-core-u.woff2` (characters on ≥2 reader pages; ~498 KB),
  - one shared `reader-extra.woff2` (characters only in the `extra` reserve; ~52 KB,
    requested only when a page uses one),
  - non-empty per-page deltas `reader-delta-<course>--<unit>-u.woff2` (~2–17 KB;
    currently 28 files for 31 reader pages — appendix-notation and TS lessons 02/09 need
    only core/extra),
  - `fonts-reader.css` with disjoint `unicode-range`s and the shared Latin block. It
    deliberately contains **no `ITERLIGHT Sans` face**: reader UI (nav, TOC, controls,
    tables, captions) falls through `--il-sans` / `--f-ui` / `--ix-sans` to the system
    sans stack; body/headings stay on the bundled Serif. All reader pages share one CSS
    file and the core/extra faces, so a later chapter usually adds only its delta.

### Regeneration order

Run from the repository root after adding visitor-facing copy or a new reader page.
The reader charset is read from the built HTML, so a clean build is required before the
generators:

```powershell
hugo --minify --gc --cleanDestinationDir
python tools/iterlight/subset-fonts.py `
  --sans  C:\Windows\Fonts\NotoSansSC-VF.ttf `
  --serif C:\Windows\Fonts\NotoSerifSC-VF.ttf
# subset-fonts.py invokes slice-fonts.py and then reader-fonts.py when public/index.html exists
hugo --minify --gc --cleanDestinationDir
```

`subset-fonts.py` regenerates the production `used`/`extra` faces from the source TTFs
(above), then `slice-fonts.py` rebuilds the global `fonts.css`, then `reader-fonts.py`
rebuilds the reader subsets and `fonts-reader.css`. The second build copies the refreshed
static assets into `public/`. To rebuild only the reader assets (copy change in reader
text), run `python tools/iterlight/reader-fonts.py` after the first build and rebuild.
The reader generator uses only Python/fontTools and HTML parsing; it does not use a
browser.

**Reader budget** (cold first load, 2027-01-01, `work/review-20270101/fonts/scripts/measure_prod.py`
on a temp build; all `.woff2` incl. KaTeX/DM Mono): lesson-01 **639.8 KB / 10 files**,
lesson-06 **676.2 KB / 11 files**, TS lesson-08 **574.3 KB / 6 files**; target ≤700 KB,
≤12 requests and **0 `NotoSans*` requests**. `fonts-reader.css` is 21,173 B (was a
64.7 KB global `fonts.css` on readers). New reader font files total 688.9 KB in the repo
(30 woff2, plus the 21 KB CSS); the old reader-facing global slices stay in `fonts.css` for other page
families. If a reader page introduces a character missing from the generated subsets,
the browser falls back through the Serif stack (`Noto Serif SC` → Songti/STSong/SimSun);
rerun the generators to restore full coverage.

Source families: Noto Sans SC / Noto Serif SC (google/fonts, SIL OFL 1.1). The static
Latin faces and all licence texts live under `static/fonts/iterlight/`. The current
display Latin role is **Archivo** (`files/archivo-latin-wght-normal.woff2`, OFL); the
Instrument Serif files remain for old legacy pages and as the Latin italic face in the
course reader, and DM Mono stays the technical-notes face. Reader subsets are built from
the production `used`/`extra` woff2, not the full system TTFs, so their outlines and
OpenType metric behavior match the shipped faces. The 2026-12-21 rebuild includes
whitespace, fixing mixed-title run splitting and eliminating the system-font fallback for
spaces. If a character is missing after a copy change, rerun the subset tools; the browser
falls back to system fonts before then.

## Mathematical cover art (Phase Plate)

The CMC cover now comes from the second-round mathematical studies in
`tools/iterlight/math-art/` (archived from `work/iterlight/round2/math-art/`).
Only the **CMC Phase Plate** is on the site:

| Source | Site output |
| --- | --- |
| `cmc2026-phase-plate-paper.png` | `static/iterlight/art/field-phase-day.webp` + `-820.webp` |
| `cmc2026-phase-plate-midnight.png` | `static/iterlight/art/field-phase-night.webp` + `-820.webp` |

The plate is a TDOA concept study: three receiver stations, a source point and the
three time-difference level bands that meet there, drawn over the full family of
hyperbolic level curves. It is **not** measured data or a computed competition
result; every caption on the site says so. See `math-art/README.md` and
`math-art/manifest.json` for the generators, the measurement record and the
other studies that were *not* used (Bipolar Weave, Spectrum Bloom).

To rebuild the site WebPs from generated plates:

```powershell
python tools/iterlight/math-art/convert-site-webp.py
```

The first-round `field-cmc.svg` and `make-field-art.py` are superseded and were removed; history remains in git.

## Share card

`og-source.html` is the 1200×630 source layout (current day hero art + C1+B2
night-symbol + the 行间学社 / ITERLIGHT · 迭光 naming). It was redrawn for the
2027-01 outgoing card so the share preview matches the current site rather than
the retired Double Lens / “迭光” only treatment. From the repository root:

```powershell
node tools/iterlight/render-og.cjs
```

writes `static/iterlight/og-1200x630.jpg` (JPEG quality 90). The renderer uses the
workspace's `prototype/node_modules/playwright-core` and Edge; set `EDGE_PATH` if Edge
is elsewhere. The image is double-checked with the social/SEO gate.

## Icons

`static/iterlight/brand/favicon.svg` and `brand-mark*.svg` are the legacy vector
masters for the **Double Lens** mark (two overlapping spectrum discs, dark lens
overlap, acid centre). They are kept for rollback; the current C1+B2 wordmark is
in the section above. If the legacy root rasters must be rebuilt, run:

```powershell
python tools/iterlight/make-brand-icons.py
```

It writes `static/favicon.ico` (16/32/48), `favicon-16x16.png`, `favicon-32x32.png`,
`apple-touch-icon.png` and `safari-pinned-tab.svg` directly from the same geometry.
The old `tools/icons/make-icons.py` belongs to the retired portrait mascot and must not
be used for this mark.

## Character art

**Second round: only the day hero has a new artwork.** After the user's explicit chat
permission, Image Studio generated `《向日面》` on plan
`ITERLIGHT 2.0 · 司昼 · 向日面`: history key
`72d1ff92c1b8e23ef2d509498a3dc3d69a5f568e892c0236714d7d7406b55653`, asset
`iterlight2-mio-day`, 1536×1024. Requested quality `high`, actual receipt quality `low`
(size correct, opaque, reportedModel gpt-image-2-codex, sha256
`75b8f15b580ebcd5cd36668c8e6cabcb3207b8795cea07afd17e2d700bce7c3d`); its original PNG is
in the Image Studio images store and copied to
`work/iterlight/round2/art-review/mio-day-r2-candidate.png`. The site derivatives are
`static/iterlight/art/mio-day-r2-{560,840,1536}.webp` (560×373 / 840×560 / 1536×1024).
The first-round portrait `mio-day-{560,840,1122}.webp` remains on the About diptych.

**Night is still the first-round `celeste-night-{560,840,1122}.webp`.** A 1536×1024
Céleste plan (`celeste-brise` identity, asset `iterlight2-celeste-night`) was armed but the
generator returned `Codex image generation quota is unavailable`. Image Studio records
the attempt as `state:quota`, `used:2/5`, `remaining:3`, `needsRetryConsent:true`; the
next retry needs an explicit new chat message (“继续生成司夜”). No new night file exists,
and no automatic retry or provider switch was done.

The first-round originals remain the reviewed identity references:
`prototype/site/assets/art/iterlight-v2/{mio-day,celeste-night}.webp`; the
first-round generation record (gpt-image-2 request, server delivered
gpt-image-2-codex, 1122×1402, opaque, quality medium, one accepted generation each) is in
`prototype/art-source/iterlight-v2/GENERATION_LOG.md`. The 1122 derivative is a re-encode
of the reviewed WebP, not a claim of a new higher-resolution original.
