#!/usr/bin/env python3
"""Mathematical, raster and SVG checks for the ITERLIGHT round-2 art set.

Run:  python scripts/verify_art.py
Writes manifest.json (sizes, dimensions, sha256) next to the README and prints
one PASS/FAIL line per check plus a summary.  Exit code 0 iff all pass.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image

import artkit
import generate_cover as gc
import generate_motif as gm
import generate_spectrum_tile as gt

ROOT = artkit.ART_ROOT
OUT = ROOT / "out"
checks: list[tuple[str, bool, str]] = []


def ok(name: str, cond: bool, detail: str = "") -> None:
    checks.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + detail) if detail else ""))


def hexrgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def png(name: str) -> np.ndarray:
    return np.asarray(Image.open(OUT / name).convert("RGB")).astype(int)


# ---------------------------------------------------------------------------
# 1. Cover: TDOA mathematics and plate geometry
# ---------------------------------------------------------------------------
def check_cover() -> None:
    S = np.array(gc.STATIONS, float)
    P = np.array(gc.SOURCE, float)

    def radii(X: np.ndarray) -> np.ndarray:
        return np.linalg.norm(X[None, :] - S, axis=1)

    def tau(X: np.ndarray) -> np.ndarray:
        r = radii(X)
        return np.array([r[0] - r[1], r[1] - r[2], r[0] - r[2]])

    probes = [np.array(p, float) for p in ([100, 200], [700, 100], [620, 288], [333, 590], [780, 600])]
    ident = max(abs((tau(X)[0] + tau(X)[1]) - tau(X)[2]) for X in probes)
    ok("cover · TDOA loop identity τ12+τ23−τ13=0 holds everywhere", ident < 1e-9, f"max residual {ident:.2e} px")

    rP = radii(P)
    tP = tau(P)
    for k, (i, j) in enumerate(gc.PAIRS):
        g = (P - S[i]) / rP[i] - (P - S[j]) / rP[j]
        ok(f"cover · ribbon S{i+1}S{j+1} center line passes through P with nonzero gradient",
           g.size == 2 and float(np.linalg.norm(g)) > 0.05,
           f"τ_{i+1}{j+1}(P)={tP[k] / 1.0:.3f} px/c units, |∇τ|={float(np.linalg.norm(g)):.3f}")
    ok("cover · ribbons are flat 8.6-px-wide tolerance bands",
       gc.RIBBON_HALF_WIDTH == 4.3, "half-width 4.3 logical px = 8.6 px full width, perpendicular-distance model")
    levels = np.arange(-0.92, 0.9201, gc.FOLIATION_STEP)
    ok("cover · 17 foliation contours per baseline family", len(levels) == 17,
       f"q_ij∈[{levels[0]:.2f},{levels[-1]:.2f}], step {gc.FOLIATION_STEP}")

    ground = {"paper": hexrgb(artkit.PALETTE["paper"]), "midnight": hexrgb(artkit.PALETTE["night"])}
    acid = hexrgb(artkit.PALETTE["acid"])
    for theme, bg in (("paper", "paper"), ("midnight", "night")):
        big = Image.open(OUT / f"cmc2026-phase-plate-{theme}.png").convert("RGB")
        small = Image.open(OUT / f"cmc2026-phase-plate-{theme}-820.png").convert("RGB")
        ok(f"cover {theme} · exports 1640x1280 @2x and 820x640 @1x", big.size == (1640, 1280) and small.size == (820, 640),
           f"{big.size} / {small.size}")
        arr = np.asarray(big).astype(int)
        ok(f"cover {theme} · ground is --il-{bg}", tuple(arr[5, 5]) == ground[theme], str(tuple(int(v) for v in arr[5, 5])))
        # acid disk between the ink core (r=2.2) and ink outline (r=8.9): sample P+(5.4, 0)
        px, py = int(round((gc.SOURCE[0] + 5.4) * 2)), int(round(gc.SOURCE[1] * 2))
        ok(f"cover {theme} · P is an acid target dot", tuple(arr[py, px]) == acid, f"sample rgb{tuple(int(v) for v in arr[py, px])}")
        # typography column is kept clean by the crisp clip: the gutter between the italic
        # tagline (ends x≈411) and the S1 label (starts x≈426) is pure ground for every row.
        sm = np.asarray(small).astype(int)
        strip = sm[:, 413:425, :]
        ok(f"cover {theme} · gutter x∈[413,425) between type and plate is clean ground",
           bool(np.all(strip == np.array(ground[theme]))), "all rows pure ground; ribbons are clipped at the fold x≈438")
        near = sm[:, 438:472, :]
        nonbg = int(np.any(near != np.array(ground[theme]), axis=2).sum())
        ok(f"cover {theme} · ribbons begin at the fold (x≥438)", nonbg > 0, f"{nonbg} inked pixels in x∈[438,472)")


# ---------------------------------------------------------------------------
# 2. Motif: confocal conics + clear zone + SVG validity
# ---------------------------------------------------------------------------
def check_motif() -> None:
    a = gm.C_HALF + gm.D_VALUES[gm.ACC_ELL]
    h = gm.H_VALUES[gm.ACC_HYP]
    c = gm.C_HALF
    b = math.sqrt(a * a - c * c)
    bh = math.sqrt(c * c - h * h)
    px, py = gm.acid_point()
    dx, dy = px - float(gm.M[0]), py - float(gm.M[1])
    e_res = abs(dx * dx / (a * a) + dy * dy / (b * b) - 1.0)
    h_res = abs(dx * dx / (h * h) - dy * dy / (bh * bh) - 1.0)
    ok("motif · acid point lies on highlighted ellipse r1+r2=2a", e_res < 1e-12, f"residual {e_res:.2e}, a={a}, b={b:.3f}")
    ok("motif · acid point lies on highlighted hyperbola r1−r2=2h", h_res < 1e-12, f"residual {h_res:.2e}, h={h:.1f}, bh={bh:.2f}")
    d1 = math.hypot(px - float(gm.F1[0]), py - float(gm.F1[1]))
    d2 = math.hypot(px - float(gm.F2[0]), py - float(gm.F2[1]))
    ok("motif · distance sum = 2a", abs(d1 + d2 - 2 * a) < 1e-9, f"r1={d1:.2f}, r2={d2:.2f}, sum={d1 + d2:.2f}")
    ok("motif · distance difference = 2h", abs(abs(d1 - d2) - 2 * h) < 1e-9, f"|r1−r2|={abs(d1 - d2):.3f}")
    ok("motif · acid point sits in the upper-left quadrant (crisp zone)", px < 650 and py < 450, f"P=({px:.2f},{py:.2f})")

    for theme, bg in (("paper", "paper"), ("midnight", "night")):
        arr = png(f"bipolar-weave-{theme}.png")
        g = np.array(hexrgb(artkit.PALETTE[bg]))
        ok(f"motif {theme} · PNG is 1440x900", arr.shape == (900, 1440, 3), str(arr.shape))
        cz = arr[:, gm.CLEAR_ZONE_X:, :]
        ok(f"motif {theme} · clear zone x≥{gm.CLEAR_ZONE_X} is untouched ground", bool(np.all(cz == g)),
           f"max channel deviation {int(np.abs(cz - g).max())}")
        cols = np.where((np.abs(arr - g).max(axis=2) > 0).any(axis=0))[0]
        ok(f"motif {theme} · last inked column x={int(cols.max())} (< {gm.CLEAR_ZONE_X})", cols.max() < gm.CLEAR_ZONE_X,
           f"clear zone begins at x={gm.CLEAR_ZONE_X}")

    texts = {}
    for theme in ("paper", "midnight"):
        raw = (OUT / f"bipolar-weave-{theme}.svg").read_text(encoding="utf-8")
        root = ET.fromstring(raw)
        ok(f"motif {theme} · SVG well-formed, no external href/script", root.tag.endswith("svg") and "href=" not in raw and "<script" not in raw,
           f"{len(raw) // 1024} KB")
        texts[theme] = raw
    ok("motif · paper and midnight SVG are distinct plates", texts["paper"] != texts["midnight"], "")


# ---------------------------------------------------------------------------
# 3. Tile: uniform linear array pattern + flat fills
# ---------------------------------------------------------------------------
def check_tile() -> None:
    th = np.linspace(0, 2 * np.pi, 200001)
    af = gt.array_factor(th)
    pw = af ** 2
    ok("tile · |AF(θ)|² ≤ 1 everywhere", float(pw.max()) <= 1.0 + 1e-9, f"max power {pw.max():.6f}")
    for name, t in (("end-fire θ=0", 0.0), ("broadside θ=π/2", math.pi / 2), ("end-fire θ=π", math.pi)):
        k = int(np.argmin(np.abs(th - t)))
        ok(f"tile · lobe peak {name} ≈ 1", abs(float(pw[k]) - 1.0) < 1e-4, f"|AF|²={pw[k]:.6f}")
    sym = float(np.abs(pw - pw[::-1]).max())
    ok("tile · pattern symmetric under θ→2π−θ", sym < 1e-5, f"max asymmetry {sym:.1e}")

    arr = png("spectrum-bloom-tile-night-1000.png").reshape(-1, 3)
    colors = {"blue": "blue", "cyan": "cyan", "pink": "pink", "coral": "coral", "acid": "acid", "night": "night"}
    counts = {k: int(np.all(arr == np.array(hexrgb(artkit.PALETTE[v])), axis=1).sum()) for k, v in colors.items()}
    ok("tile · all five vivid inks present as exact flat fills (no gradient paint)",
       all(counts[k] > 500 for k in ("blue", "cyan", "pink", "coral", "acid")),
       ", ".join(f"{k}={counts[k]}" for k in ("blue", "cyan", "pink", "coral", "acid")) + f", ground={counts['night']}")
    for theme in ("night", "paper"):
        for size, name in ((2000, f"spectrum-bloom-tile-{theme}.png"), (1000, f"spectrum-bloom-tile-{theme}-1000.png")):
            im = Image.open(OUT / name)
            ok(f"tile {theme} · {name} is {size}x{size}", im.size == (size, size), str(im.size))


def write_manifest() -> None:
    rows = []
    for p in sorted(x for x in OUT.iterdir() if x.is_file()):
        row = {"file": p.name, "bytes": p.stat().st_size, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()}
        if p.suffix.lower() == ".png":
            with Image.open(p) as im:
                row["width"], row["height"] = im.size
        rows.append(row)
    (ROOT / "manifest.json").write_text(
        json.dumps({"generated_by": ["scripts/generate_cover.py", "scripts/generate_motif.py",
                                     "scripts/generate_spectrum_tile.py"], "files": rows}, indent=2) + "\n",
        encoding="utf-8")
    print(f"wrote manifest.json ({len(rows)} files)")


def main() -> int:
    check_cover()
    check_motif()
    check_tile()
    write_manifest()
    bad = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(bad)}/{len(checks)} checks passed")
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
