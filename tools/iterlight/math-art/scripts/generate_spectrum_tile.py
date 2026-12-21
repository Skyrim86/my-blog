#!/usr/bin/env python3
"""Spectrum (Bloom) — optional ITERLIGHT identity tile, gradient-free.

A real radio-engineering object: the power radiation pattern of a uniform
linear array (ULA) of N = 4 isotropic elements with element spacing d = λ
and zero progressive phase (β = 0):

    AF(θ) = (1/N) Σ_{n=0}^{N-1} exp(i n (2π d/λ) cos θ + i n β)
          = e^{i (N-1) ψ/2} · sin(N ψ/2) / (N sin(ψ/2)),     ψ = 2π (d/λ) cos θ + β
    pattern  B(θ) = |AF(θ)|² .

With d = λ the four grating lobes at cos θ = 0 (a pair pointing broadside)
and cos θ = ±1 (two end-fire lobes) are equally strong — the four flat
petals.  There is no colour-gradient paint anywhere: the radius is driven
by a monotone tone curve a(θ) = [|AF(θ)|²] ^ 2.4 (gamma only rescales radius,
preserving the pattern's angles), then posterised into five flat ink regions
at fixed levels of a:

    cobalt #273AFF   a < 0.70
    cyan   #18D5DF   0.70 <= a < 0.84
    pink   #FF4D9A   0.84 <= a < 0.92
    coral  #FF7D33   0.92 <= a < 0.97
    acid   #DDF43A   a >= 0.97  (core)
    (equivalently |AF|² levels 0.862 / 0.930 / 0.966 / 0.987)

This third piece is deliberately the extrovert of the set: a pop-spectrum
identity tile.  Its concentric colour rims come from the real array-factor
pattern, not from a gradient paint.

Outputs (out/):
  spectrum-bloom-tile-night.png        2000x2000 high-resolution tile
  spectrum-bloom-tile-night-1000.png   1000x1000
  spectrum-bloom-tile-paper.png        2000x2000
  spectrum-bloom-tile-paper-1000.png   1000x1000
Run:  python scripts/generate_spectrum_tile.py
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from artkit import ART_ROOT, Canvas

OUT = ART_ROOT / "out"
S = 1000.0
N_ELEM = 4
D_OVER_LAMBDA = 1.0
BETA = 0.0
GAMMA = 2.4
THRESHOLDS = (0.70, 0.84, 0.92, 0.97)
# rim (lowest power band) -> core (highest power band)
BAND_COLORS = ("blue", "cyan", "pink", "coral", "acid")
BLOOM_C = (500.0, 428.0)
BLOOM_R = 258.0


def array_factor(theta: np.ndarray, n: int = N_ELEM, d_lambda: float = D_OVER_LAMBDA,
                 beta: float = BETA) -> np.ndarray:
    """|AF(theta)| for a uniform linear array (closed form, removes the 0/0 limit)."""
    psi = 2.0 * math.pi * d_lambda * np.cos(theta) + beta
    half = psi / 2.0
    den = np.sin(half)
    small = np.abs(den) < 1e-9
    af = np.sin(n * half) / (n * np.where(small, 1.0, den))
    # at psi = 2πk both numerator and denominator vanish; limit magnitude is 1
    return np.abs(np.where(small, 1.0, af))


def polar(theta: np.ndarray, radius_norm: np.ndarray) -> list[tuple[float, float]]:
    cx, cy = BLOOM_C
    return [(cx + BLOOM_R * float(rr) * math.cos(float(t)), cy - BLOOM_R * float(rr) * math.sin(float(t)))
            for t, rr in zip(theta, radius_norm)]


def draw_bloom(cv: Canvas) -> None:
    n = 3601
    th = np.linspace(0.0, 2.0 * math.pi, n)
    power = array_factor(th) ** 2
    power = power / power.max()
    a = power ** GAMMA                       # monotone tone curve for posterisation only
    cv.polygon(polar(th, a), BAND_COLORS[0])
    for k, t in enumerate(THRESHOLDS):
        mask = a >= t
        idx = np.flatnonzero(mask)
        if idx.size == 0:
            continue
        shift = int(idx[0])
        m2 = np.r_[mask[shift:], mask[:shift]]
        a2 = np.r_[a[shift:], a[:shift]]
        th2 = np.r_[th[shift:], th[:shift] + 2.0 * math.pi]
        runs = np.flatnonzero(np.diff(np.r_[0, m2.astype(np.int8), 0]))
        for s, e in zip(runs[::2], runs[1::2]):
            if e - s < 2:
                continue
            pts = polar(th2[s:e], a2[s:e])
            pts.append(BLOOM_C)
            cv.polygon(pts, BAND_COLORS[k + 1])


def render(theme: str, ss: int = 3) -> None:
    paper = theme == "paper"
    bg = "paper" if paper else "night"
    ink = "ink" if paper else "night_text"
    muted = "muted" if paper else "night_muted"
    cv = Canvas(S, S, ss=ss, bg=bg)
    draw_bloom(cv)

    # Top rail
    cv.text(54, 78, "ITERLIGHT · 迭光", role="sans_sc", size=15.0, weight=650, color=ink, tracking=2.0)
    cv.text(946, 78, "SPECTRUM STUDY 01", role="mono", size=11.2, color=muted, tracking=2.1, anchor="rs")
    # Oversized italic word + bilingual caption
    cv.text(46, 872, "Spectrum", role="display_italic", size=202, color=ink, tracking=-1.6)
    cv.text(54, 952, "四瓣波束 · 五色分级", role="serif_sc", size=31, weight=650, color=ink, tracking=1.4)
    # Technical colophon, set in Noto Serif SC (Greek + superscript two available)
    runs1 = [("|AF(θ)|² = |sin(Nψ/2) / (N sin(ψ/2))|²", "serif_sc", 13.8, 500, 0, 0.12)]
    runs2 = [("ψ = 2π(d/λ) cos θ     N = 4,  d = λ,  β = 0", "serif_sc", 13.8, 500, 0, 0.12)]
    cv.rich(946, 934, runs1, color=muted, anchor="rs")
    cv.rich(946, 954, runs2, color=muted, anchor="rs")

    hi = OUT / f"spectrum-bloom-tile-{theme}.png"
    cv.save(hi, out_w=2000)
    cv.image(1000, 1000).save(OUT / f"spectrum-bloom-tile-{theme}-1000.png", optimize=True)
    print("wrote", OUT / f"spectrum-bloom-tile-{theme}-1000.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for theme in ("night", "paper"):
        render(theme)


if __name__ == "__main__":
    main()
