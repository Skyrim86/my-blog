#!/usr/bin/env python3
"""ITERLIGHT Double Lens — draw the root favicons, Apple icon, Safari mask.

The master mark is static/iterlight/brand/favicon.svg (viewBox 64):
two 18.5r discs (blue at x=25, pink at x=40) on paper, their overlap
re-drawn as ink, and an acid 5.6r lens at (32.5, 32).  This script draws
the same geometry directly with Pillow at 8x, then Lanczos-downsamples.

Run from the repo root:
    python tools/iterlight/make-brand-icons.py
Outputs:
    static/favicon.ico (16/32/48)
    static/favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png
    static/safari-pinned-tab.svg
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
STATIC = ROOT / "static"
PAPER = (244, 240, 231, 255)
BLUE = (31, 59, 255, 255)
PINK = (255, 63, 131, 255)
INK = (16, 17, 24, 255)
ACID = (223, 255, 63, 255)
SS = 8


def render(size: int, *, paper: bool = True, rounded: bool = True, pad: float = 0.0) -> Image.Image:
    n = size * SS
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if paper:
        if rounded:
            d.rounded_rectangle((0, 0, n - 1, n - 1), radius=round(n * 14 / 64), fill=PAPER)
        else:
            d.rectangle((0, 0, n, n), fill=PAPER)

    scale = 1.0 - pad
    # draw at the original geometry with a small inset when pad > 0
    def tx(cx): return (cx - 32.0) * scale + 32.0
    def tr(r): return r * scale

    def disc2(cx, cy, r, fill, clip=None):
        x, y, rr = tx(cx), cy, tr(r)
        if clip is None:
            d.ellipse(((x - rr) * n / 64, (y - rr) * n / 64, (x + rr) * n / 64, (y + rr) * n / 64), fill=fill)
            return
        c2 = (tx(clip[0]), clip[1], tr(clip[2]))
        bx = (round(max(x - rr, c2[0] - c2[2]) * n / 64), round(max(y - rr, c2[1] - c2[2]) * n / 64),
              round(min(x + rr, c2[0] + c2[2]) * n / 64), round(min(y + rr, c2[1] + c2[2]) * n / 64))
        mask = Image.new("L", (bx[2] - bx[0], bx[3] - bx[1]), 0)
        md = ImageDraw.Draw(mask)
        sx, sy = n / 64, n / 64
        md.ellipse(((x - rr) * sx - bx[0], (y - rr) * sy - bx[1], (x + rr) * sx - bx[0], (y + rr) * sy - bx[1]), fill=255)
        md.ellipse(((c2[0] - c2[2]) * sx - bx[0], (c2[1] - c2[2]) * sy - bx[1],
                    (c2[0] + c2[2]) * sx - bx[0], (c2[1] + c2[2]) * sy - bx[1]), fill=0)
        layer = Image.new("RGBA", (bx[2] - bx[0], bx[3] - bx[1]), fill)
        im.paste(layer, bx[:2], mask)

    disc2(25, 32, 18.5, BLUE)
    disc2(40, 32, 18.5, PINK)
    disc2(25, 32, 18.5, INK, clip=(40, 32, 18.5))
    disc2(32.5, 32, 5.6, ACID)
    return im.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    STATIC.mkdir(exist_ok=True)
    icon16 = render(16)
    icon32 = render(32)
    icon16.save(STATIC / "favicon-16x16.png")
    icon32.save(STATIC / "favicon-32x32.png")
    render(48).save(STATIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    render(180, paper=True, rounded=False, pad=0.10).save(STATIC / "apple-touch-icon.png")
    (STATIC / "safari-pinned-tab.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<mask id="p"><rect width="64" height="64" fill="#fff"/>'
        '<circle cx="32.5" cy="32" r="5.6" fill="#000"/></mask>'
        '<g fill="#101118" mask="url(#p)">'
        '<circle cx="25" cy="32" r="18.5"/><circle cx="40" cy="32" r="18.5"/></g></svg>\n',
        encoding="utf-8",
    )
    print("wrote root favicons, apple-touch-icon.png, safari-pinned-tab.svg from Double Lens")


if __name__ == "__main__":
    main()
