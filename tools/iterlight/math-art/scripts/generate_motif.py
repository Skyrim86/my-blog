#!/usr/bin/env python3
"""双极经纬 / Bipolar Weave — ITERLIGHT round-2 signature backdrop motif.

Two hidden receiver stations F1, F2 focus an orthogonal net of confocal
conics — the classical elliptic (bipolar) coordinates:

    ellipse   (constant path SUM)        x = cx + a cos t,      y = cy + b sin t
              r1 + r2 = 2a,              b = sqrt(a^2 - c^2),   a > c
    hyperbola (constant path DIFFERENCE) x = cx +/- h cosh u,   y = cy + bh sinh u
              r1 - r2 = +/- 2h,          bh = sqrt(c^2 - h^2),  h < c

where c = |F2 - F1| / 2.  The ellipses are equal-total-arrival loci; the
hyperbolas are TDOA (equal-time-difference) loci — the same mathematics as
the CMC 2026 plate, here drawn as a quiet engraving instead of ribbons.
One ellipse and one hyperbola are picked out in full ink; their upper-left
intersection is marked with the ITERLIGHT acid point.

Canvas 1440 x 900 (desktop hero logical size).
  focus F1 = (480, 450), focus F2 = (820, 450)  ->  centre (650, 450), c = 170
  ellipses   a = c + {24, 58, 102, 160, 235, 320}       highlighted: a = c + 160 = 330
  hyperbolas h = c * {0.10, 0.26, 0.42, 0.57, 0.71, .83, .92}  highlighted: h = 0.42 c = 71.4
  acid point P = (cx - a h / c, cy - b bh / c) = (511.4, 193.31)   (upper-left crossing)
  right-hand clear zone: every stroke fades smoothly to zero by x = 855;
  x >= 860 (the whole right ~40%) is left completely clean for character art.

Outputs (out/):
  bipolar-weave-paper.png / -midnight.png             opaque 1440x900 previews
  bipolar-weave-paper.svg / -midnight.svg             self-contained vector plates
Run:  python scripts/generate_motif.py
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image, ImageDraw
from artkit import ART_ROOT, Canvas, PALETTE

OUT = ART_ROOT / "out"
W, H = 1440, 900
F1 = np.array([480.0, 450.0])
F2 = np.array([820.0, 450.0])
M = (F1 + F2) / 2.0
C_HALF = float(np.linalg.norm(F2 - F1) / 2.0)          # 170
E_DIR = np.array([1.0, 0.0])
N_DIR = np.array([0.0, 1.0])
D_VALUES = [24, 58, 102, 160, 235, 320]
A_VALUES = [C_HALF + d for d in D_VALUES]
H_FRACTIONS = [0.10, 0.26, 0.42, 0.57, 0.71, 0.83, 0.92]
H_VALUES = [C_HALF * f for f in H_FRACTIONS]
ACC_ELL = 3        # a = c + 160 = 330
ACC_HYP = 2        # h = 0.42 c = 71.4
FADE_FULL = 655.0  # fade starts here
FADE_ZERO = 855.0  # and reaches zero here -> clear zone from x = 855 on
CLEAR_ZONE_X = 860


def fade_mask(cv: Canvas) -> np.ndarray:
    X = cv.xs[None, :]
    f = np.clip((FADE_ZERO - X) / (FADE_ZERO - FADE_FULL), 0.0, 1.0)
    return (f * f * (3.0 - 2.0 * f)).astype(np.float32)


def ell_pts(a: float, n: int = 520) -> list[tuple[float, float]]:
    b = math.sqrt(a * a - C_HALF * C_HALF)
    t = np.linspace(0.0, 2.0 * math.pi, n + 1)
    return [(float(M[0] + a * math.cos(v)), float(M[1] + b * math.sin(v))) for v in t]


def hyp_pts(sign: int, h: float, u_max: float = 3.4, n: int = 420) -> list[tuple[float, float]]:
    bh = math.sqrt(C_HALF * C_HALF - h * h)
    u = np.linspace(-u_max, u_max, n + 1)
    return [(float(M[0] + sign * h * math.cosh(v)), float(M[1] + bh * math.sinh(v))) for v in u]


def acid_point() -> tuple[float, float]:
    """Upper-left crossing of highlighted ellipse a=330 and hyperbola h=0.42c."""
    a = C_HALF + D_VALUES[ACC_ELL]
    h = H_VALUES[ACC_HYP]
    b = math.sqrt(a * a - C_HALF * C_HALF)
    bh = math.sqrt(C_HALF * C_HALF - h * h)
    return float(M[0] - a * h / C_HALF), float(M[1] - b * bh / C_HALF)


def stroke(cv: Canvas, curves, color: str, width: float, alpha: float, mode: str, mask: np.ndarray) -> None:
    ss = cv.ss
    m = Image.new("L", (cv.W, cv.H), 0)
    d = ImageDraw.Draw(m)
    for pts in curves:
        xy = [(px * ss, py * ss) for px, py in pts]
        d.line(xy, fill=255, width=max(1, int(round(width * ss))), joint="curve")
    a = np.asarray(m, np.float32) / 255.0 * mask
    if mode == "multiply":
        cv.multiply(color, alpha * a)
    else:
        cv.over(color, alpha * a)


def styles(theme: str) -> dict:
    """Single source for both raster and vector editions."""
    paper = theme == "paper"
    ells = [ell_pts(a) for a in A_VALUES]
    hyps = []
    for h in H_VALUES:
        hyps.append(hyp_pts(+1, h))
        hyps.append(hyp_pts(-1, h))
    if paper:
        return dict(
            ground="paper", mode="multiply",
            minor_ell=("blue", 1.0, 0.48), minor_hyp=("coral", 1.0, 0.62),
            bold_ell=("blue", 1.75, 0.96), bold_hyp=("pink", 1.75, 0.97),
            focus1="blue", focus2="pink",
            ells=ells, hyps=hyps,
            bold_ell_pts=[ells[ACC_ELL]],
            bold_hyp_pts=hyps[2 * ACC_HYP: 2 * ACC_HYP + 2],
        )
    return dict(
        ground="night", mode="over",
        minor_ell=("cyan", 1.0, 0.46), minor_hyp=("pink", 1.0, 0.46),
        bold_ell=("acid", 1.75, 0.97), bold_hyp=("coral", 1.75, 0.97),
        focus1="cyan", focus2="pink",
        ells=ells, hyps=hyps,
        bold_ell_pts=[ells[ACC_ELL]],
        bold_hyp_pts=hyps[2 * ACC_HYP: 2 * ACC_HYP + 2],
    )


def render_png(theme: str, ss: int = 3) -> Path:
    paper = theme == "paper"
    st = styles(theme)
    cv = Canvas(W, H, ss=ss, bg=st["ground"])
    fm = fade_mask(cv)
    for key in ("minor_ell", "minor_hyp", "bold_ell", "bold_hyp"):
        col, width, alpha = st[key]
        curves = st[key + "_pts"] if key in ("bold_ell", "bold_hyp") else (st["ells"] if key == "minor_ell" else st["hyps"])
        stroke(cv, curves, col, width, alpha, st["mode"], fm)
    # foci
    cv.ellipse(float(F1[0]), float(F1[1]), 4.8, fill=st["focus1"])
    cv.ellipse(float(F2[0]), float(F2[1]), 4.8, fill=st["focus2"])
    px, py = acid_point()
    if paper:
        cv.ellipse(px, py, 8.4, fill="paper")
        cv.ellipse(px, py, 5.0, fill="acid")
        cv.ellipse(px, py, 5.6, outline="ink", width=0.9)
    else:
        cv.ellipse(px, py, 8.4, fill="night")
        cv.ellipse(px, py, 5.0, fill="acid")
        cv.ellipse(px, py, 8.4, outline="acid", width=1.2)
    path = OUT / f"bipolar-weave-{theme}.png"
    cv.image(W, H).save(path, optimize=True)
    print("wrote", path, path.stat().st_size // 1024, "KB")
    return path


def blend(bg_hex: str, ink_hex: str, alpha: float, mode: str) -> str:
    """Flatten the raster's blend into a solid hex colour for the vector plate."""
    def arr(h):
        h = h.lstrip("#")
        return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64)
    bg, ink = arr(bg_hex), arr(ink_hex)
    if mode == "multiply":
        out = bg * (1 - alpha + alpha * ink / 255.0)
    else:
        out = bg * (1 - alpha) + ink * alpha
    return "#" + "".join(f"{int(round(v)):02X}" for v in out)


def fmt(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def write_svg(theme: str) -> Path:
    paper = theme == "paper"
    st = styles(theme)
    ground = PALETTE[st["ground"]]
    lines: list[str] = []
    lines.append('<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900" role="img" aria-labelledby="bw-title bw-desc">')
    lines.append('<title id="bw-title">双极经纬 · Bipolar Weave — ITERLIGHT backdrop motif</title>')
    lines.append('<desc id="bw-desc">Confocal ellipses r1+r2=2a and hyperbolas r1−r2=±2h with foci at (480,450) and (820,450). '
                 'A highlighted ellipse and hyperbola cross at the acid point (511,193). '
                 'The right 40 percent of the canvas is a clear zone for character art. Mathematical artwork, not data.</desc>')
    lines.append("<defs>")
    stops = "".join(
        f'<stop offset="{o / 10:.1f}" stop-color="#fff" stop-opacity="{s:.3f}"/>'
        for o, s in [(i, (lambda t: t * t * (3 - 2 * t))(1 - i / 10)) for i in range(11)]
    )
    lines.append(f'<linearGradient id="fade-r" gradientUnits="userSpaceOnUse" x1="{fmt(FADE_FULL)}" y1="0" x2="{fmt(FADE_ZERO)}" y2="0">{stops}</linearGradient>')
    lines.append('<mask id="right-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="900"><rect width="1440" height="900" fill="url(#fade-r)"/></mask>')
    lines.append("</defs>")
    lines.append(f'<rect width="1440" height="900" fill="{ground}"/>')
    lines.append('<g fill="none" stroke-linecap="round" stroke-linejoin="round" mask="url(#right-mask)">')

    def grp(key: str, curves: list[list[tuple[float, float]]], use_ellipse_tags: bool = False) -> None:
        col, width, alpha = st[key]
        c = blend(ground, PALETTE[col], alpha, st["mode"])
        lines.append(f'<g stroke="{c}" stroke-width="{fmt(width)}">')
        if use_ellipse_tags:
            for a in A_VALUES:
                b = math.sqrt(a * a - C_HALF * C_HALF)
                lines.append(f'<ellipse cx="{fmt(float(M[0]))}" cy="{fmt(float(M[1]))}" rx="{fmt(a)}" ry="{fmt(b)}"/>')
        else:
            for pts in curves:
                d = "M" + " ".join(f"{fmt(x)} {fmt(y)}" for x, y in pts)
                # use L implicitly (repeated coordinate pairs after M are lineto)
                lines.append(f'<path d="{d}"/>')
        lines.append("</g>")

    grp("minor_ell", [], use_ellipse_tags=True)
    grp("minor_hyp", st["hyps"])
    # highlighted conics: emit only the accent members as native paths/ellipse
    col, width, alpha = st["bold_ell"]
    c = blend(ground, PALETTE[col], alpha, st["mode"])
    a = A_VALUES[ACC_ELL]; b = math.sqrt(a * a - C_HALF * C_HALF)
    lines.append(f'<ellipse cx="{fmt(float(M[0]))}" cy="{fmt(float(M[1]))}" rx="{fmt(a)}" ry="{fmt(b)}" stroke="{c}" stroke-width="{fmt(width)}"/>')
    col, width, alpha = st["bold_hyp"]
    c = blend(ground, PALETTE[col], alpha, st["mode"])
    lines.append(f'<g stroke="{c}" stroke-width="{fmt(width)}">')
    for pts in st["bold_hyp_pts"]:
        d = "M" + " ".join(f"{fmt(x)} {fmt(y)}" for x, y in pts)
        lines.append(f'<path d="{d}"/>')
    lines.append("</g>")
    lines.append("</g>")
    # foci + acid point
    px, py = acid_point()
    lines.append(f'<g fill="{PALETTE[st["focus1"]]}"><circle cx="{fmt(float(F1[0]))}" cy="{fmt(float(F1[1]))}" r="4.8"/></g>')
    lines.append(f'<g fill="{PALETTE[st["focus2"]]}"><circle cx="{fmt(float(F2[0]))}" cy="{fmt(float(F2[1]))}" r="4.8"/></g>')
    if paper:
        lines.append(f'<g><circle cx="{fmt(px)}" cy="{fmt(py)}" r="8.4" fill="{ground}"/><circle cx="{fmt(px)}" cy="{fmt(py)}" r="5" fill="{PALETTE["acid"]}"/><circle cx="{fmt(px)}" cy="{fmt(py)}" r="5.6" fill="none" stroke="{PALETTE["ink"]}" stroke-width="0.9"/></g>')
    else:
        lines.append(f'<g><circle cx="{fmt(px)}" cy="{fmt(py)}" r="8.4" fill="{ground}"/><circle cx="{fmt(px)}" cy="{fmt(py)}" r="5" fill="{PALETTE["acid"]}"/><circle cx="{fmt(px)}" cy="{fmt(py)}" r="8.4" fill="none" stroke="{PALETTE["acid"]}" stroke-width="1.2"/></g>')
    lines.append("</svg>")
    path = OUT / f"bipolar-weave-{theme}.svg"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("wrote", path, path.stat().st_size // 1024, "KB")
    return path


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for theme in ("paper", "midnight"):
        render_png(theme)
        write_svg(theme)


if __name__ == "__main__":
    main()
