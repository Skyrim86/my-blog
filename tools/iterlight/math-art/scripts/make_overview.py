#!/usr/bin/env python3
"""Assemble overview.png (gallery contact sheet of the final out/ plates)."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from PIL import Image
from artkit import ART_ROOT, Canvas

OUT = ART_ROOT / "out"
W, H = 2400, 1730


def placed(im: Image.Image, x: int, y: int, w: int, h: int | None = None) -> tuple[Image.Image, tuple[int, int]]:
    h = h or round(w * im.height / im.width)
    return im.resize((w, h), Image.Resampling.LANCZOS), (x, y)


def main() -> None:
    cv = Canvas(W, H, ss=1, bg="night")
    paper, muted, acid, cyan = "night_text", "night_muted", "acid", "cyan"
    # header rail
    cv.rich(72, 66, [("ITERLIGHT", "mono", 16.5, 500, 0, 2.8), (" · 迭光", "sans_sc", 16.5, 650, 0, 2.2),
                     ("   ROUND 2 — MATHEMATICAL ART STUDIES", "mono", 15.5, 400, 0, 2.6)], color=paper)
    cv.text(2328, 66, "CONCEPT PLATES — NOT MEASURED DATA", role="mono", size=14.5, color=muted, tracking=2.5, anchor="rs")
    cv.line([(72, 92), (2328, 92)], "paper", width=1.0, alpha=0.24)

    # row 1: two cover editions
    cv.text(72, 1012, "01 — CMC 2026 / PHASE PLATE", role="mono", size=15, color=acid, tracking=2.0)
    cv.text(72 + cv.text_width("01 — CMC 2026 / PHASE PLATE", role="mono", size=15, tracking=2.0) + 20, 1012,
            "warm-paper edition · primary cover · 1640×1280 (@2x of 820×640)", role="mono", size=13.5, color=muted, tracking=0.9)
    cv.text(1228, 1012, "01 — CMC 2026 / PHASE PLATE", role="mono", size=15, color=cyan, tracking=2.0)
    cv.text(1228 + cv.text_width("01 — CMC 2026 / PHASE PLATE", role="mono", size=15, tracking=2.0) + 20, 1012,
            "midnight edition · sibling cover · 1640×1280 (@2x of 820×640)", role="mono", size=13.5, color=muted, tracking=0.9)

    # row 2 labels
    y2 = 1684
    cv.text(110, y2, "02 — BIPOLAR WEAVE", role="mono", size=15, color="pink", tracking=2.0)
    cv.text(110 + cv.text_width("02 — BIPOLAR WEAVE", role="mono", size=15, tracking=2.0) + 20, y2,
            "paper backdrop · 1440×900 · clear zone x >= 860", role="mono", size=13.5, color=muted, tracking=0.9)
    cv.text(920, y2, "02 — BIPOLAR WEAVE", role="mono", size=15, color="pink", tracking=2.0)
    cv.text(920 + cv.text_width("02 — BIPOLAR WEAVE", role="mono", size=15, tracking=2.0) + 20, y2,
            "midnight backdrop · 1440×900 · clear zone x >= 860", role="mono", size=13.5, color=muted, tracking=0.9)
    cv.text(1730, y2, "03 — SPECTRUM BLOOM", role="mono", size=15, color="acid", tracking=2.0)
    cv.text(1730 + cv.text_width("03 — SPECTRUM BLOOM", role="mono", size=15, tracking=2.0) + 20, y2,
            "night identity tile · optional", role="mono", size=13.5, color=muted, tracking=0.9)

    sheet = cv.image(W, H).convert("RGB")

    def paste(name: str, x: int, y: int, w: int, max_h: int | None = None) -> None:
        im = Image.open(OUT / name).convert("RGB")
        h = round(w * im.height / im.width)
        if max_h is not None:
            h = min(h, max_h)
        im = im.resize((w, h), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))

    paste("cmc2026-phase-plate-paper.png", 72, 120, 1100)
    paste("cmc2026-phase-plate-midnight.png", 1228, 120, 1100)
    # row 2: 750x469 motif plates bottom-aligned with a 560px tile
    paste("bipolar-weave-paper.png", 110, 1171, 750)
    paste("bipolar-weave-midnight.png", 920, 1171, 750)
    paste("spectrum-bloom-tile-night.png", 1730, 1080, 560, max_h=560)
    sheet.save(ART_ROOT / "overview.png", optimize=True)
    print("wrote", ART_ROOT / "overview.png", sheet.size)


if __name__ == "__main__":
    main()
