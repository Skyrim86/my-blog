# ITERLIGHT tooling / provenance

This folder contains the reproducible sources for ITERLIGHT brand assets.
They are build-time helpers, not part of the generated site.

## Fonts

`subset-fonts.py` scans the built site + `content/`, `i18n/`, `layouts/`, `data/` for
characters actually used and regenerates the two variable Noto SC subsets. Run from the
repository root after adding new visitor-facing copy:

```powershell
python tools/iterlight/subset-fonts.py `
  --sans  ..\work\iterlight\fonts-src\NotoSansSC-VF.ttf `
  --serif ..\work\iterlight\fonts-src\NotoSerifSC-VF.ttf
```

Source families: Noto Sans SC / Noto Serif SC (google/fonts, SIL OFL 1.1). The static
Latin faces and all licence texts live under `static/fonts/iterlight/`. The current
display Latin role is **Archivo** (`files/archivo-latin-wght-normal.woff2`, OFL); the
Instrument Serif files remain only for old legacy pages that still request them, and
DM Mono stays the technical-notes face. If a character is missing after a copy change,
rerun the subset tool; the browser falls back to system fonts before then.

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

`og-source.html` is the 1200×630 source layout (Archivo + Noto SC, day hero art,
Double Lens mark). From the repository root:

```powershell
node tools/iterlight/render-og.cjs
```

writes `static/iterlight/og-1200x630.jpg` (JPEG quality 90). The renderer uses the
workspace's `prototype/node_modules/playwright-core` and Edge; set `EDGE_PATH` if Edge
is elsewhere. The image is double-checked with the social/SEO gate.

## Icons

`static/iterlight/brand/favicon.svg` and `brand-mark*.svg` are the vector masters for
the **Double Lens** mark (two overlapping spectrum discs, dark lens overlap, acid
centre). Regenerate the root raster icons and Safari mask with:

```powershell
python tools/iterlight/make-brand-icons.py
```

It writes `static/favicon.ico` (16/32/48), `favicon-16x16.png`, `favicon-32x32.png`,
`apple-touch-icon.png` and `safari-pinned-tab.svg` directly from the same geometry.
The old `tools/icons/make-icons.py` belongs to the retired portrait mascot and must not
be used for this mark.

## Character art

The day/night portraits were **not** regenerated for the second round either. They are
responsive derivatives (560 / 840 / 1122 WebP) of the already-reviewed
`prototype/site/assets/art/iterlight-v2/{mio-day,celeste-night}.webp` sources. The
first-round generation record (gpt-image-2 request, server delivered
gpt-image-2-codex, 1122×1402, opaque, quality medium, one accepted generation each) is in
`prototype/art-source/iterlight-v2/GENERATION_LOG.md`. The 1122 derivative is a
re-encode of the reviewed WebP, not a claim of a new higher-resolution original.
