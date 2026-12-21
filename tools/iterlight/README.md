# ITERLIGHT tooling / provenance

This folder contains the reproducible sources for the ITERLIGHT brand assets.
They are build-time helpers, not part of the generated site.

## Fonts

`subset-fonts.py` scans the built site + `content/`, `i18n/`, `layouts/`, `data/` for the
characters actually used and regenerates two variable Noto SC subsets. Run from the
repository root after adding new visitor-facing copy:

```powershell
python tools/iterlight/subset-fonts.py `
  --sans  ..\work\iterlight\fonts-src\NotoSansSC-VF.ttf `
  --serif ..\work\iterlight\fonts-src\NotoSerifSC-VF.ttf
```

Source families: Noto Sans SC / Noto Serif SC (google/fonts, SIL OFL 1.1). The static
Latin faces (Instrument Serif, DM Mono) and all licence texts live under
`static/fonts/iterlight/`. If a character is missing after a copy change, rerun the
tool; the browser falls back to the system Songti/Hei before then.

## CMC cover art

```powershell
python tools/iterlight/make-field-art.py
```

Writes `static/iterlight/art/field-cmc.svg` (820×640): a deterministic concept
composition — concentric coupled wavefronts, observation arc, three stations, a
spectral band and footer notes. It is **not** experimental data, and the template
caption states this.

## Share card

`og-source.html` is the exact 1200×630 source layout for
`static/iterlight/og-1200x630.jpg`. Serve the site locally, copy it into `public/` as
`_og.html` (so `/my-blog/...` URLs resolve), screenshot it at 1200×630 with Edge,
then encode the PNG to JPEG quality 90. The original screenshot master is kept in
the process area (`work/iterlight/og-1200x630.png`), outside the repository.

## Icons

`static/iterlight/brand/favicon.svg` is the vector master. The root
`static/favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png` and
`apple-touch-icon.png` were rasterised from that SVG at 512px (Edge/Playwright,
transparent-capable page) and resized with Pillow (Lanczos) to the named sizes; the
512px master is in the process area as `work/iterlight/favicon-512.png`.

## Character art

The day/night portraits were **not** regenerated for this redesign. They are
responsive derivatives (560 / 840 / 1122 WebP) of the already-reviewed
`prototype/site/assets/art/iterlight-v2/{mio-day,celeste-night}.webp` sources. The
generation record (gpt-image-2 request, server delivered gpt-image-2-codex,
1122×1402, opaque, quality medium, one accepted generation each) is in
`prototype/art-source/iterlight-v2/GENERATION_LOG.md`. The 1122 derivative is a
re-encode of the reviewed WebP, not a claim of a new higher-resolution original.
