#!/usr/bin/env python3
"""CMC 2026 / Phase Plate — ITERLIGHT round-2 mathematical cover study.

Original artwork computed from the time-difference-of-arrival (TDOA) model
of a point radio source and three receivers.  Every ribbon is a real level
band of

    tau_ij(x) = (||x - S_i|| - ||x - S_j||) / c ,     {i,j} in {{1,2},{2,3},{1,3}},

the three *families* of background hairlines are the full foliations
tau_ij(x) = const, and the source marker P is the common point of the three
level curves with tau_ij(x) = tau_ij(P).

It is a labelled CONCEPT PLATE: the stations are chosen by the artist and
nothing here is fitted to or drawn from measured data.

Outputs (out/):
  cmc2026-phase-plate-paper.png      1640x1280  warm-paper print edition (primary)
  cmc2026-phase-plate-paper-820.png   820x640
  cmc2026-phase-plate-midnight.png   1640x1280  midnight gallery edition
  cmc2026-phase-plate-midnight-820.png 820x640

Run:  python scripts/generate_cover.py
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from artkit import ART_ROOT, Canvas, C, PALETTE, font

OUT = ART_ROOT / "out"
W, H = 820.0, 640.0

# ---------------------------------------------------------------------------
# The drawing's chosen configuration (logical px on the 820 x 640 poster).
# These are artistic coordinates in a schematic plane, not survey stations.
# ---------------------------------------------------------------------------
STATIONS = [(455.0, 140.0), (760.0, 190.0), (602.0, 548.0)]   # S1, S2, S3
SOURCE = (620.0, 288.0)                                       # P
PLATE_X = 438.0            # art plate starts here; ribbons clip cleanly on this fold
PAIRS = [(0, 1), (1, 2), (0, 2)]                              # S1S2, S2S3, S1S3
RIBBON_HALF_WIDTH = 4.3    # logical px; perpendicular width of each TDOA band
FOLIATION_STEP = 0.115     # spacing of tau contours in normalised delay (r_i-r_j)/D_ij


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def label_atoms(cv: Canvas, x: float, y: float, base: str, sub: str, *, size: float = 9.8,
                sub_size: float = 6.8, sub_dy: float = 2.4, color: str = "ink", anchor: str = "ls") -> None:
    """Tiny station label with a true subscript (DM Mono has no U+2081.. glyphs)."""
    wb = cv.text_width(base, role="mono", size=size)
    ws = cv.text_width(sub, role="mono", size=sub_size)
    if anchor.startswith("rs"):
        x0 = x - wb - ws - 0.4
    else:
        x0 = x
    cv.text(x0, y, base, role="mono", size=size, color=color)
    cv.text(x0 + wb + 0.45, y + sub_dy, sub, role="mono", size=sub_size, color=color)


def formula_runs() -> list[tuple]:
    """Δτ_ij(x) = (‖x − S_i‖ − ‖x − S_j‖) / c, subscripts set by hand."""
    base, sub, w = 13.6, 9.0, 520
    S = "serif_sc"
    return [
        ("Δτ", S, base, w, 0), ("ij", S, sub, 640, 3.1),
        ("(x) = (‖x − S", S, base, w, 0), ("i", S, sub, 640, 3.1),
        ("‖ − ‖x − S", S, base, w, 0), ("j", S, sub, 640, 3.1),
        ("‖) / c", S, base, w, 0),
    ]


def render_cover(theme: str = "paper", ss: int = 4) -> Canvas:
    paper = theme == "paper"
    cv = Canvas(W, H, ss=ss, bg="paper" if paper else "night")
    X, Y = np.meshgrid(cv.xs, cv.ys)
    rs = [np.hypot(X - sx, Y - sy) for sx, sy in STATIONS]
    rsrc = [math.hypot(SOURCE[0] - sx, SOURCE[1] - sy) for sx, sy in STATIONS]

    ink = "ink" if paper else "night_text"
    muted = "muted" if paper else "night_muted"
    accent_italic = "blue" if paper else "acid"
    ribbon_cols = ["blue", "pink", "acid"] if paper else ["cyan", "pink", "acid"]
    # Chromatic pencil weave on paper; a single warm-neutral thread on midnight.
    if paper:
        fol_cols, fol_alpha = ["blue", "pink", "coral"], [0.105, 0.105, 0.150]
    else:
        fol_cols, fol_alpha = ["paper", "paper", "paper"], [0.155, 0.155, 0.155]

    # crisp art-plate edge (sub-pixel antialiased), typographic column stays clean
    zone = smoothstep(PLATE_X - 0.42, PLATE_X + 0.42, X)

    # 1. Foliation: for each baseline, contours of normalised TDOA q_ij = (r_i-r_j)/D_ij
    for k, (i, j) in enumerate(PAIRS):
        dij = math.hypot(STATIONS[i][0] - STATIONS[j][0], STATIONS[i][1] - STATIONS[j][1])
        q = (rs[i] - rs[j]) / dij
        fo = np.zeros_like(X)
        for lev in np.arange(-0.92, 0.9201, FOLIATION_STEP):
            # hairlines ~0.46 logical px wide, antialiased over ~0.85 px
            fo = np.maximum(fo, np.clip((0.46 - np.abs(q - lev) * dij) / 0.85 + 0.5, 0.0, 1.0))
        if paper:
            cv.multiply(fol_cols[k], fol_alpha[k] * fo * zone)
        else:
            cv.over(fol_cols[k], fol_alpha[k] * fo * zone)
        del q, fo

    # 2. Ribbons: tolerance bands |tau_ij(x) - tau_ij(P)| <= eps, drawn with
    #    constant perpendicular width w: |r_i-r_j - ((r_i-r_j) at P)| / |grad(r_i-r_j)| <= w/2.
    for n, (i, j) in enumerate(PAIRS):
        delta = (rs[i] - rs[j]) - (rsrc[i] - rsrc[j])          # c * (tau_ij(x) - tau_ij(P))
        gx = (X - STATIONS[i][0]) / rs[i] - (X - STATIONS[j][0]) / rs[j]
        gy = (Y - STATIONS[i][1]) / rs[i] - (Y - STATIONS[j][1]) / rs[j]
        gmag = np.hypot(gx, gy) + 1e-6                          # |grad(delta)|
        dist = np.abs(delta) / gmag                             # approx. perpendicular distance to level curve
        a = np.clip((RIBBON_HALF_WIDTH - dist) / 0.5 + 0.5, 0.0, 1.0) * zone
        if paper:
            cv.multiply(ribbon_cols[n], 0.97 * a)
        else:
            cv.over(ribbon_cols[n], 0.97 * a)
        del delta, gx, gy, gmag, dist, a

    # 3. Receiver glyphs and the located point P
    ring_col = "ink" if paper else "paper"
    disc_bg = "paper" if paper else "night"
    for sx, sy in STATIONS:
        cv.ellipse(sx, sy, 11.0, fill=disc_bg)
        cv.ellipse(sx, sy, 11.0, outline=ring_col, width=1.2)
        cv.ellipse(sx, sy, 10.1, outline=ring_col, width=0.45, alpha=0.55)
        cv.ellipse(sx, sy, 3.25, fill=ring_col)
    sx, sy = SOURCE
    cv.ellipse(sx, sy, 13.4, fill=disc_bg)
    cv.ellipse(sx, sy, 8.9, fill="acid")
    cv.ellipse(sx, sy, 8.9, outline=ring_col, width=1.25)
    cv.ellipse(sx, sy, 2.2, fill="ink")

    # 4. Typography ---------------------------------------------------------
    # top rail (left only: the plate's upper right stays open so ribbons can enter cleanly)
    w = cv.text(46, 57, "FIELD PLATE 01", role="mono", size=10.8, color=ink, tracking=1.9)
    cv.text(46 + w + 13, 57, "/", role="mono", size=10.8, color=muted)
    cv.text(46 + w + 25, 57, "ITERLIGHT · 迭光", role="sans_sc", size=11.4, weight=500, color=ink, tracking=1.1)

    # oversized display wordmark + italic subtitle + Chinese title
    cv.text(39, 239, "CMC", role="display", size=184, color=ink, tracking=-2.2)
    cv.text(39, 392, "2026", role="display", size=184, color=ink, tracking=-1.2)
    cv.text(46, 447, "The difference that locates", role="display_italic", size=39.5, color=accent_italic)
    cv.text(46, 490, "无线电干扰源时差定位", role="serif_sc", size=25.5, weight=650, color=ink, tracking=1.2)
    cv.line([(46, 512), (376, 512)], ink, width=0.9, alpha=0.5)

    # equation + explicit concept disclaimer
    cv.rich(46, 538, formula_runs(), color=ink)
    cv.text(46, 576, "概念图版　·　非实测数据", role="sans_sc", size=15.0, weight=700, color=ink, tracking=0.9)
    cv.text(46, 596, "CONCEPT PLATE — NOT MEASURED DATA", role="mono", size=9.6, color=ink if paper else muted,
            tracking=1.2, alpha=0.78 if paper else 1.0)
    cv.text(46, 621, "三条时差等值带交于一点 P；色带仅为示意容差，不来自观测。", role="sans_sc", size=10.8,
            weight=450, color=muted, tracking=0.25)
    # (No colophon in the lower-right plate corner: the cobalt/cyan ribbon runs there.)

    # 5. Diagram labels
    label_atoms(cv, STATIONS[0][0] - 17, STATIONS[0][1] - 15, "S", "1", color=ink, anchor="rs")
    label_atoms(cv, STATIONS[1][0] + 16, STATIONS[1][1] - 11, "S", "2", color=ink, anchor="ls")
    label_atoms(cv, STATIONS[2][0] - 17, STATIONS[2][1] + 4, "S", "3", color=ink, anchor="rs")
    cv.text(SOURCE[0] + 17, SOURCE[1] - 9, "P", role="mono_bold", size=11.0, color=ink, anchor="ls", tracking=0.4)
    return cv


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for theme in ("paper", "midnight"):
        cv = render_cover("paper" if theme == "paper" else "night", ss=4)
        hi = OUT / f"cmc2026-phase-plate-{theme}.png"
        cv.save(hi, out_w=1640)
        cv.image(820, 640).save(OUT / f"cmc2026-phase-plate-{theme}-820.png", optimize=True)
        print("wrote", OUT / f"cmc2026-phase-plate-{theme}-820.png")


if __name__ == "__main__":
    main()
