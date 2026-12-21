#!/usr/bin/env python3
"""Turn the selected CMC Phase Plate PNGs into the site WebP files.

Requires the generated plates under this folder's `out/` (run
`python scripts/generate_cover.py` with the fonts described in README.md).
Only `cmc2026-phase-plate-paper.png` is public: it becomes
`static/iterlight/art/field-phase-day*.webp`; its midnight sibling becomes
`field-phase-night*.webp` (kept for possible dark use, not currently wired).
"""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "out"
ART = ROOT / "static" / "iterlight" / "art"
PAIRS = {
    "cmc2026-phase-plate-paper.png": ("field-phase-day", 1640),
    "cmc2026-phase-plate-midnight.png": ("field-phase-night", 1640),
}
for source, (target, width) in PAIRS.items():
    image = Image.open(OUT / source).convert("RGB")
    for suffix, size in (("", width), ("-820", 820)):
        kind = image if size == width else image.resize((820, 640), Image.Resampling.LANCZOS)
        dest = ART / f"{target}{suffix}.webp"
        kind.save(dest, "WEBP", quality=87, method=6)
        print(dest, dest.stat().st_size)
