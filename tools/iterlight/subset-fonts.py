#!/usr/bin/env python3
"""Build the two self-hosted CJK variable fonts used by ITERLIGHT.

The source fonts are the OFL Noto Sans SC / Noto Serif SC variable TTFs.
This keeps public pages from downloading 20+ MB of unicode-range slices.
The subset always keeps printable ASCII (including U+0020 SPACE), the
punctuation/Greek/maths used by the site, GB 2312 level-1 Han characters,
and every character currently used by the rendered site or course readers.
Unusual future glyphs may still fall back to the system stack; re-running
this script after adding content refreshes coverage.

2026-12-21 fix: the previous collector dropped every whitespace character
(``c.isspace()``), so mixed headings like "第 1 课" split their runs between
the bundled face and a system font. Keep U+0020 / U+00A0 / U+3000.

Usage:
  python tools/iterlight/subset-fonts.py \
    --sans ../../prototype/font-src/NotoSansSC-VF.ttf \
    --serif ../../work/iterlight/fonts-src/NotoSerifSC-VF.ttf
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "static" / "fonts" / "iterlight"

EXTRA = (
    "，。、；：？！“”‘’（）《》〈〉「」『』【】〔〕—…·•–‑∞≤≥×÷±→←↑↓↗↘"
    "∑∏∫√≈≠∈∉⊂⊆∪∩∂∆∇αβγδεζηθλμπρστφχψωΓΔΘΛΞΠΣΦΨΩ"
    "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹ"
    "₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹■□◆◇●○◎★☆✓✗"
)


def collect_chars() -> str:
    chars: set[str] = set(chr(i) for i in range(0x20, 0x7F))
    chars.update(EXTRA)
    # GB 2312 level-1 Han characters (3755): covers virtually all modern
    # academic Chinese, so a newly authored course does not depend on the
    # visitor's system font for ordinary prose.
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try:
                chars.add(bytes((hi, lo)).decode("gb2312"))
            except UnicodeDecodeError:
                pass
    # Rendered output is the best evidence of which glyphs public pages use.
    public = ROOT / "public"
    if public.exists():
        for p in public.rglob("*.html"):
            chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    # Source text catches new copy before a build has rendered it.
    for folder in ("content", "course-chapters", "i18n", "layouts"):
        base = ROOT / folder
        for p in base.rglob("*"):
            if p.is_file() and p.suffix in {".md", ".toml", ".html", ".yaml"}:
                chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    for p in (ROOT / "data").rglob("*"):
        if p.is_file() and p.suffix in {".yaml", ".yml", ".json"} and p.stat().st_size < 4_000_000:
            chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    # Strip control chars; keep printable ASCII and Unicode spaces such as
    # U+00A0 / U+3000. Newlines are only line breaks, never mapped glyphs.
    return "".join(sorted(c for c in chars if ord(c) >= 0x20 and ord(c) != 0x7F and c not in "\r\n"))


def subset(src: Path, dst: Path, text_file: Path) -> None:
    if not src.exists():
        raise SystemExit(f"missing source font: {src}")
    cmd = [
        sys.executable, "-m", "fontTools.subset", str(src),
        f"--text-file={text_file}",
        f"--output-file={dst}",
        "--flavor=woff2",
        "--layout-features=*",
        "--no-hinting",
        "--desubroutinize",
    ]
    print("→", " ".join(cmd[2:4]), "→", dst.relative_to(ROOT))
    subprocess.run(cmd, check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sans", type=Path, required=True)
    ap.add_argument("--serif", type=Path, required=True)
    ns = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    chars = collect_chars()
    scratch = ROOT.parent / "work" / "iterlight" / "charset.txt"
    scratch.parent.mkdir(parents=True, exist_ok=True)
    scratch.write_text(chars, encoding="utf-8")
    print(f"charset: {len(chars)} unique characters")
    subset(ns.sans.resolve(), OUT / "NotoSansSC-VF-subset.woff2", scratch)
    subset(ns.serif.resolve(), OUT / "NotoSerifSC-VF-subset.woff2", scratch)
    for p in sorted((OUT / "files").glob("*.woff2")):
        print(f"  {p.name}: {p.stat().st_size:,} B")


if __name__ == "__main__":
    main()
