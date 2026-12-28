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

`subset-fonts.py` scans the built site + `content/`, `course-chapters/`, `i18n/`,
`layouts/`, `data/` for characters actually used and regenerates the two variable Noto SC
subsets. It writes the complete `static/fonts/iterlight/fonts.css` (CJK `unicode-range`
faces plus the Latin `@font-face` block) as one stylesheet, so pages don't serialize font
discovery behind an `@import`. It keeps printable ASCII (including U+0020), Greek/maths/punctuation, GB 2312
level-1 Han characters, and the site's actual text. Run from the repository root after
adding new visitor-facing copy:

```powershell
python tools/iterlight/subset-fonts.py `
  --sans  C:\Windows\Fonts\NotoSansSC-VF.ttf `
  --serif C:\Windows\Fonts\NotoSerifSC-VF.ttf
```

Source families: Noto Sans SC / Noto Serif SC (google/fonts, SIL OFL 1.1). The static
Latin faces and all licence texts live under `static/fonts/iterlight/`. The current
display Latin role is **Archivo** (`files/archivo-latin-wght-normal.woff2`, OFL); the
Instrument Serif files remain only for old legacy pages that still request them (and as
the Latin italic face in the course reader), and DM Mono stays the technical-notes face.
The 2026-12-21 rebuild includes whitespace, fixing mixed-title run splitting and
eliminating the system-font fallback for spaces. If a character is missing after a copy
change, rerun the subset tool; the browser falls back to system fonts before then.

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
Double Lens mark). The share card was **not redrawn** for the C1+B2 integration.
From the repository root:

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
