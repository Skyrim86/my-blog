#!/usr/bin/env python3
"""Generate the deterministic CMC2026 field study used on the home/workshop.

It is a conceptual composition (wave fronts + observation triangulation), not
experimental data. No random input: every coordinate is derived below.
Run from the repo root: python tools/iterlight/make-field-art.py
"""
from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "static" / "iterlight" / "art" / "field-cmc.svg"


def fmt(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def main() -> None:
    w, h = 820, 640
    parts: list[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="CMC2026 概念图版：热湿扩散的同心波前、观测交会弧与三站连线，示意而非实验数据">',
        "<defs>",
        '<linearGradient id="band-a" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#273AFF"/><stop offset="1" stop-color="#18D5DF"/></linearGradient>',
        '<linearGradient id="band-b" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#FF4D9A"/><stop offset="1" stop-color="#FF7D33"/></linearGradient>',
        "</defs>",
        # quiet grid
        '<g stroke="#fff" stroke-opacity=".085" stroke-width="1">',
    ]
    for x in range(0, w + 1, 41):
        parts.append(f'<path d="M{x} 0V{h}"/>')
    for y in range(0, h + 1, 41):
        parts.append(f'<path d="M0 {y}H{w}"/>')
    parts.append("</g>")
    # diagonal spectral bands, clipped by the stage naturally
    parts += [
        '<g opacity=".94">',
        '<path d="M496 640 784 0h42L548 640Z" fill="url(#band-a)"/>',
        '<path d="M552 640 840 0h22L574 640Z" fill="url(#band-b)"/>',
        '<path d="M616 640 904 0h9L625 640Z" fill="#DDF43A"/>',
        "</g>",
    ]
    # heat/humidity wave fronts (concentric, deliberately off-centre)
    cx, cy = 246.0, 380.0
    for i, r in enumerate(range(76, 381, 38)):
        col = ["#8CA0FF", "#67E8EC", "#FFF8ED", "#FF8AC4"][i % 4]
        op = max(0.22, 0.82 - i * 0.075)
        parts.append(
            f'<circle cx="{fmt(cx)}" cy="{fmt(cy)}" r="{r}" fill="none" stroke="{col}" stroke-opacity="{op:.2f}" '
            f'stroke-width="{1.8 if i in (1, 3, 6) else 1}" {"stroke-dasharray=\"4 9\"" if i % 3 == 1 else ""}/>'
        )
    # observation points + arcs around the upper field
    nodes = [(176, 214), (452, 162), (628, 286), (300, 470)]
    for idx, (x, y) in enumerate(nodes):
        col = ["#DDF43A", "#67E8EC", "#FF8AC4", "#FFF8ED"][idx]
        parts.append(f'<circle cx="{x}" cy="{y}" r="26" fill="#0B1024" fill-opacity=".62" stroke="{col}" stroke-width="1.5"/>')
        parts.append(f'<circle cx="{x}" cy="{y}" r="6.5" fill="{col}"/>')
        parts.append(f'<path d="M{x-12} {y}h-12M{x+12} {y}h12M{x} {y-12}v-12M{x} {y+12}v12" stroke="{col}" stroke-opacity=".8" stroke-width="1.2"/>')
        if idx < 2:
            parts.append(f'<path d="M{x-46} {y+68} A82 82 0 0 1 {x+40} {y+64}" fill="none" stroke="{col}" stroke-opacity=".55" stroke-width="1.4"/>')
    # triangulation / observation paths
    parts.append(
        '<g fill="none" stroke="#FFF8ED" stroke-opacity=".6" stroke-width="1.1">'
        + "".join(
            f'<path d="M{nodes[i][0]} {nodes[i][1]} L{nodes[j][0]} {nodes[j][1]}"/>'
            for i, j in [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]
        )
        + "</g>"
    )
    # intersection crosshair at the centroid of three observation nodes
    gx = (nodes[0][0] + nodes[1][0] + nodes[2][0]) / 3
    gy = (nodes[0][1] + nodes[1][1] + nodes[2][1]) / 3
    parts += [
        f'<circle cx="{fmt(gx)}" cy="{fmt(gy)}" r="20" fill="none" stroke="#DDF43A" stroke-width="1.6"/>',
        f'<circle cx="{fmt(gx)}" cy="{fmt(gy)}" r="6" fill="#DDF43A"/>',
        f'<path d="M{fmt(gx-36)} {fmt(gy)}h22M{fmt(gx+14)} {fmt(gy)}h22M{fmt(gx)} {fmt(gy-36)}v22M{fmt(gx)} {fmt(gy+14)}v22" stroke="#DDF43A" stroke-width="1.4"/>',
    ]
    # parametric wave ribbon at the bottom-left
    pts = []
    for i in range(80):
        t = i / 79
        x = 18 + t * 410
        y = 556 - 24 * math.sin(t * math.pi * 2.2) - 10 * math.sin(t * math.pi * 5.1)
        pts.append(f"{fmt(x)},{fmt(y)}")
    parts.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="#67E8EC" stroke-width="2.4" stroke-linecap="round"/>')
    for i in range(5):
        parts.append(f'<circle cx="{58 + i * 84}" cy="{586 - 4 * i}" r="{3 if i % 2 else 4.5}" fill="{"#DDF43A" if i % 2 else "#FF8AC4"}"/>')
    # small mono annotation (information, not fake data)
    parts += [
        '<g fill="#FFF8ED" fill-opacity=".72" font-family="monospace" font-size="10" letter-spacing="1.6">',
        '<text x="28" y="34">CMC 2026 / FIELD NOTE 01</text>',
        '<text x="28" y="52">WAVE FRONTS · OBSERVATION ARCS · TRIANGULATION</text>',
        '<text x="650" y="614">CONCEPT STUDY / NOT EXPERIMENTAL DATA</text>',
        "</g>",
        "</svg>",
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n".join(parts), encoding="utf-8")
    print("wrote", OUT.relative_to(ROOT), OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
