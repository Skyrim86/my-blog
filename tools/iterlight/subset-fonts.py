#!/usr/bin/env python3
"""Build the self-hosted CJK variable fonts used by ITERLIGHT.

The source fonts are the OFL Noto Sans SC / Noto Serif SC variable TTFs.
This keeps public pages from downloading 20+ MB of unicode-range slices.
The charset is split into two disjoint unicode-range faces per family:

  * `-used` — printable ASCII (including U+0020 SPACE), the punctuation /
    Greek / maths used by the site and every character currently used by the
    rendered site, course readers or their UI copy.  This is the only file a
    visitor normally downloads.
  * `-extra` — the rest of GB 2312 level-1 Han characters.  A future course
    that introduces one of these glyphs triggers the extra face on demand;
    it costs nothing on pages that do not use it.

Unusual future glyphs outside GB 2312 level-1 may still fall back to the
system stack; re-running this script after adding content refreshes coverage.

`fonts.css` is the global (non-reader) stylesheet. Reader pages get a smaller
`fonts-reader.css` from `reader-fonts.py` (Serif core + per-page deltas + shared
extra, system sans for UI). When a built site exists, this script runs
`slice-fonts.py` and then `reader-fonts.py`; generated files are committed, so
CI does not need to run either generator.

2026-12-21 fix: the previous collector dropped every whitespace character
(``c.isspace()``), so mixed headings like "第 1 课" split their runs between
the bundled face and a system font. Keep U+0020 / U+00A0 / U+3000.

Usage:
  python tools/iterlight/subset-fonts.py \
    --sans tools/iterlight/font-sources/NotoSansSC-VF-subset.woff2 \
    --serif tools/iterlight/font-sources/NotoSerifSC-VF-subset.woff2
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "static" / "fonts" / "iterlight"

# Latin faces are static downloads, not subset by this script. They share the
# generated CJK stylesheet so every page discovers all fonts in one CSS file.
# Keeping them here makes fonts.css reproducible without a second source file
# (the previous `@import "./fonts-cjk.css"` serialized discovery behind it).
BASE_FONTS_CSS = """/* ITERLIGHT self-hosted fonts. Original families, OFL; licenses in ./licenses/. */
@font-face {
  font-family: "Archivo";
  src: url("./files/archivo-latin-wght-normal.woff2") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("./files/instrument-serif-400-normal.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("./files/instrument-serif-400-italic.woff2") format("woff2");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "DM Mono";
  src: url("./files/dm-mono-400-normal.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "DM Mono";
  src: url("./files/dm-mono-500-normal.woff2") format("woff2");
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
"""

EXTRA = (
    "，。、；：？！“”‘’（）《》〈〉「」『』【】〔〕—…·•–‑∞≤≥×÷±→←↑↓↗↘"
    "∑∏∫√≈≠∈∉⊂⊆∪∩∂∆∇αβγδεζηθλμπρστφχψωΓΔΘΛΞΠΣΦΨΩ"
    "āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹ"
    "₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹■□◆◇●○◎★☆✓✗"
)


def collect_used_chars() -> str:
    chars: set[str] = set(chr(i) for i in range(0x20, 0x7F))
    chars.update(EXTRA)
    # Rendered output is the best evidence of which glyphs public pages use.
    public = ROOT / "public"
    if public.exists():
        for p in public.rglob("*.html"):
            chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    # Source text catches new copy before a build has rendered it.
    for folder in ("content", "course-chapters", "i18n", "layouts", "assets/js"):
        base = ROOT / folder
        for p in base.rglob("*"):
            if p.is_file() and p.suffix in {".md", ".toml", ".html", ".yaml"}:
                chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    for p in (ROOT / "data").rglob("*"):
        if p.is_file() and p.suffix in {".yaml", ".yml", ".json"} and p.stat().st_size < 4_000_000:
            chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    for p in (ROOT / "static" / "bell").glob("*.js"):
        chars.update(p.read_text(encoding="utf-8", errors="ignore"))
    # Strip control chars; keep printable ASCII and Unicode spaces such as
    # U+00A0 / U+3000. Newlines are only line breaks, never mapped glyphs.
    return "".join(sorted(c for c in chars if ord(c) >= 0x20 and ord(c) != 0x7F and c not in "\r\n"))


def collect_gb2312_level1() -> set[str]:
    """GB 2312 level-1 Han characters (3755): the on-demand reserve."""
    chars: set[str] = set()
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try:
                chars.add(bytes((hi, lo)).decode("gb2312"))
            except UnicodeDecodeError:
                pass
    return chars


def unicode_range(text: str) -> str:
    """Compact CSS unicode-range for a set of codepoints."""
    cps = sorted({ord(c) for c in text if ord(c) >= 0x20 and ord(c) != 0x7F})
    if not cps:
        return ""
    ranges = []
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp == prev + 1:
            prev = cp
            continue
        ranges.append((start, prev))
        start = prev = cp
    ranges.append((start, prev))
    return ", ".join(f"U+{a:04X}" if a == b else f"U+{a:04X}-{b:04X}" for a, b in ranges)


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


def face(family: str, src: str, weight: str, ranges: str) -> str:
    return (
        "@font-face {\n"
        f'  font-family: "{family}";\n'
        f'  src: url("./{src}") format("woff2-variations");\n'
        f"  font-weight: {weight};\n"
        '  font-style: normal;\n'
        "  font-display: swap;\n"
        f"  unicode-range: {ranges};\n"
        "}\n"
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sans", type=Path, required=True)
    ap.add_argument("--serif", type=Path, required=True)
    ns = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    used = collect_used_chars()
    gb = collect_gb2312_level1()
    extra = "".join(sorted(c for c in gb if c not in used))
    scratch = ROOT.parent / "work" / "iterlight"
    scratch.mkdir(parents=True, exist_ok=True)
    used_file = scratch / "charset-used.txt"
    extra_file = scratch / "charset-extra.txt"
    used_file.write_text(used, encoding="utf-8")
    extra_file.write_text(extra, encoding="utf-8")
    print(f"charset: {len(used)} used + {len(extra)} on-demand GB 2312 level-1 characters")
    for stem, src in (("NotoSansSC", ns.sans.resolve()), ("NotoSerifSC", ns.serif.resolve())):
        subset(src, OUT / f"{stem}-VF-used.woff2", used_file)
        subset(src, OUT / f"{stem}-VF-extra.woff2", extra_file)
    used_range, extra_range = unicode_range(used), unicode_range(extra)
    cjk_css = (
        "/* CJK families are split into a used-glyph face and an on-demand GB 2312\n"
        "   reserve, with disjoint unicode-range slices, so a page downloads only\n"
        "   the glyphs it actually needs. Latin faces follow below. */\n"
        + face("ITERLIGHT Serif", "NotoSerifSC-VF-used.woff2", "200 900", used_range)
        + face("ITERLIGHT Serif", "NotoSerifSC-VF-extra.woff2", "200 900", extra_range)
        + face("ITERLIGHT Sans", "NotoSansSC-VF-used.woff2", "100 900", used_range)
        + face("ITERLIGHT Sans", "NotoSansSC-VF-extra.woff2", "100 900", extra_range)
    )
    fonts_css = (
        "/* Generated by tools/iterlight/subset-fonts.py — do not edit by hand. */\n"
        + cjk_css
        + "\n"
        + BASE_FONTS_CSS
    )
    (OUT / "fonts.css").write_text(fonts_css, encoding="utf-8", newline="\n")
    # In a built checkout, also refresh the per-page unicode ranges and the
    # reader-only Serif faces (core + deltas + extra). Reader pages no longer
    # preload font files; fonts-reader.css is linked by baseof.html instead.
    if (ROOT / "public/index.html").exists():
        subprocess.run([sys.executable, str(Path(__file__).with_name("slice-fonts.py"))], check=True)
        reader_fonts = Path(__file__).with_name("reader-fonts.py")
        if reader_fonts.exists():
            subprocess.run([sys.executable, str(reader_fonts)], check=True)
    print("→ static/fonts/iterlight/fonts.css (global: non-reader pages)")
    print("→ static/fonts/iterlight/fonts-reader.css (reader pages, generated by reader-fonts.py)")
    for p in sorted((OUT / "files").glob("*.woff2")):
        print(f"  {p.name}: {p.stat().st_size:,} B")


if __name__ == "__main__":
    main()
