#!/usr/bin/env python3
"""Build the reader-only Serif subset and `fonts-reader.css`.

Run after a clean build and `subset-fonts.py` (which regenerates the
production used/extra faces and the global `fonts.css`):

  python tools/iterlight/subset-fonts.py --sans ... --serif ...
  python tools/iterlight/reader-fonts.py [--public public] [--out static/fonts/iterlight]
  hugo --minify --gc --cleanDestinationDir

Reader pages (`book-chapter`) remain serif for body text and headings; their UI
uses the system sans stack, so this stylesheet deliberately contains no
"ITERLIGHT Sans" face. Characters are split into a core shared by every reader
page, tiny per-page deltas, and one shared `extra` face for glyphs that only
exist in the used/extra reserve. All ranges are disjoint.

This is a manual content-change step. It reads the built HTML and does not use
a browser; CI does not need to run it. Generated files live in
`static/fonts/iterlight/` and are committed with the copy change.
"""
from __future__ import annotations

import argparse
import runpy
from html.parser import HTMLParser
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "static" / "fonts" / "iterlight"
LIB = runpy.run_path(str(Path(__file__).with_name("subset-fonts.py")))

SAFE = (
    set("".join(chr(i) for i in range(0x20, 0x7F)))
    | set(LIB["EXTRA"])
    | set("\u00a0\u3000")
)

# Tags whose text is not set in the Serif face (scripts, math, code, vectors).
SKIP_TAGS = {
    "script", "style", "svg", "math", "template", "noscript",
    "pre", "code", "kbd", "samp",
}
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}


class ReaderText(HTMLParser):
    """Collect body text outside math/code/script/vector subtrees.

    KaTeX wraps both its hidden MathML and visible HTML math in `.katex`
    spans; excluded so math glyphs stay with the KaTeX faces instead of
    inflating the Serif subsets. Hidden reader UI (drawers, controls) is in
    the body and is intentionally included so interactive labels are covered.
    """

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack: list[bool] = []
        self.in_body = False
        self.chars: set[str] = set()

    def handle_starttag(self, tag, attrs):
        if tag == "body":
            self.in_body = True
        if not self.in_body:
            return
        if tag in VOID_TAGS:
            return
        cls = (dict(attrs).get("class") or "").split()
        skip = tag in SKIP_TAGS or any(c == "katex" or c.startswith("katex-") for c in cls)
        inherited = self.stack[-1] if self.stack else False
        self.stack.append(inherited or skip)

    def handle_startendtag(self, tag, attrs):
        # Self-closing elements have no text content; nothing to push.
        if tag == "body":
            self.in_body = True

    def handle_endtag(self, tag):
        if not self.in_body:
            return
        if tag == "body":
            self.in_body = False
            self.stack.clear()
            return
        if tag not in VOID_TAGS and self.stack:
            self.stack.pop()

    def handle_data(self, data):
        if not self.in_body or (self.stack and self.stack[-1]):
            return
        for ch in data:
            if not ch.isspace():
                self.chars.add(ch)


def reader_pages(public: Path) -> list[tuple[str, Path]]:
    pages = []
    for path in sorted(public.glob("courses/*/*/index.html")):
        raw = path.read_text(encoding="utf-8", errors="ignore")
        if "study-reader" not in raw:
            continue
        rel = path.relative_to(public).as_posix()
        slug = rel[: -len("/index.html")].replace("/", "--")
        pages.append((slug, path))
    return pages


def chars_of(path: Path) -> set[str]:
    parser = ReaderText()
    parser.feed(path.read_text(encoding="utf-8", errors="ignore"))
    parser.close()
    return parser.chars


def compact(chars: set[str]) -> str:
    return LIB["unicode_range"]("".join(chars))


def face(family: str, filename: str, weight: str, chars: set[str]) -> str:
    return LIB["face"](family, filename, weight, compact(chars))


def subset_from(src: Path, dst: Path, chars: set[str], allowed: set[int], label: str) -> int:
    codes = {ord(c) for c in chars if ord(c) >= 0x20 and ord(c) != 0x7F} & allowed
    if not codes:
        raise SystemExit(f"{label}: no covered codepoints")
    options = subset.Options()
    options.layout_features = ["*"]
    options.recalc_timestamp = False
    with TTFont(src, recalcTimestamp=False) as font:
        builder = subset.Subsetter(options=options)
        builder.populate(unicodes=codes)
        builder.subset(font)
        font.save(dst)
    with TTFont(dst) as check:
        got = set(check.getBestCmap())
        if not codes <= got:
            raise SystemExit(f"{label}: {len(codes - got)} requested glyphs missing from subset")
        if "fvar" not in check:
            raise SystemExit(f"{label}: variable axes were dropped")
    size = dst.stat().st_size
    print(f"{label:58s} chars={len(codes):4d} bytes={size:8d} ({size/1024:6.1f} KB)", flush=True)
    return size


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--public", type=Path, default=ROOT / "public",
                    help="built site directory (default: <repo>/public)")
    ap.add_argument("--out", type=Path, default=OUT,
                    help="output directory for woff2 + fonts-reader.css (default: static/fonts/iterlight)")
    args = ap.parse_args()
    public = args.public.resolve()
    out = args.out.resolve()
    src_used = OUT / "NotoSerifSC-VF-used.woff2"
    src_extra = OUT / "NotoSerifSC-VF-extra.woff2"
    if not (src_used.exists() and src_extra.exists()):
        raise SystemExit(f"missing production Serif slices under {OUT}; run subset-fonts.py first")
    with TTFont(src_used, lazy=True) as f:
        used_cmap = set(f.getBestCmap())
    with TTFont(src_extra, lazy=True) as f:
        extra_cmap = set(f.getBestCmap())
    safe_used = {c for c in SAFE if ord(c) in used_cmap}

    pages = reader_pages(public)
    if not pages:
        raise SystemExit(f"no reader pages with study-reader found under {public}/courses/*/*/index.html")
    page_chars = {}
    for slug, path in pages:
        chars = chars_of(path) | safe_used
        page_chars[slug] = chars
    freq: dict[str, int] = {}
    for chars in page_chars.values():
        for c in chars:
            freq[c] = freq.get(c, 0) + 1
    core = {c for c, n in freq.items() if n >= 2}
    union = set().union(*page_chars.values())
    extra_only = {c for c in union if ord(c) in extra_cmap and ord(c) not in used_cmap}
    core_used = {c for c in core if ord(c) in used_cmap}
    print(f"readers={len(pages)} union={len(union)} core_used={len(core_used)} "
          f"extra_only={len(extra_only)} safe_used={len(safe_used)}")

    out.mkdir(parents=True, exist_ok=True)
    total = 0
    total += subset_from(src_used, out / "NotoSerifSC-VF-reader-core-u.woff2", core_used, used_cmap, "reader-core-u")
    if extra_only:
        total += subset_from(src_extra, out / "NotoSerifSC-VF-reader-extra.woff2", extra_only, extra_cmap, "reader-extra")
    css = [
        "/* Generated by tools/iterlight/reader-fonts.py — do not edit by hand.",
        "   Reader-only Serif core + per-page deltas + shared extra.",
        "   No Sans face: reader UI uses the system sans stack.",
        "   Run after subset-fonts.py, then rebuild. OFL licenses in ./licenses/. */",
        face("ITERLIGHT Serif", "NotoSerifSC-VF-reader-core-u.woff2", "200 900", core_used),
    ]
    delta_files = 0
    for slug, _ in pages:
        delta_all = page_chars[slug] - core
        delta_used = {c for c in delta_all if ord(c) in used_cmap}
        if not delta_used:
            continue
        filename = f"NotoSerifSC-VF-reader-delta-{slug}-u.woff2"
        total += subset_from(src_used, out / filename, delta_used, used_cmap, f"delta-{slug}")
        css.append(face("ITERLIGHT Serif", filename, "200 900", delta_used))
        delta_files += 1
    if extra_only:
        css.append(face("ITERLIGHT Serif", "NotoSerifSC-VF-reader-extra.woff2", "200 900", extra_only))
    css.append(LIB["BASE_FONTS_CSS"])
    css_text = "\n".join(css) + "\n"
    (out / "fonts-reader.css").write_text(css_text, encoding="utf-8", newline="\n")
    if "ITERLIGHT Sans" in css_text:
        raise SystemExit("fonts-reader.css must not contain a Sans face")
    print(f"delta files: {delta_files} for {len(pages)} reader pages")
    print(f"wrote {out / 'fonts-reader.css'} ({len(css_text.encode('utf-8'))} B)")
    print(f"new font bytes: {total} ({total/1024:.1f} KB)")


if __name__ == "__main__":
    main()
