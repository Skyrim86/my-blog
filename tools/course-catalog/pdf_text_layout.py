"""Preserve source typesetting as selectable text when reflow would change it."""

from collections import defaultdict
from functools import lru_cache
from html import escape
from pathlib import Path
import re
import shutil
import subprocess
import unicodedata

import freetype
from fontTools import agl, t1Lib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
import pymupdf


def number(value):
    return f"{value:.2f}".rstrip("0").rstrip(".") or "0"


def readable(char):
    return char != "�" and unicodedata.category(char) not in {"Cc", "Co", "Cs", "Cn"}


@lru_cache(maxsize=None)
def tex_file(name):
    result = subprocess.run(["kpsewhich", name], capture_output=True, text=True, check=False)
    return Path(result.stdout.strip()) if result.stdout.strip() else None


class LayoutFonts:
    def __init__(self):
        self.fonts = {}
        self.used = defaultdict(set)

    def get(self, name):
        if name not in self.fonts:
            path = tex_file(name.lower() + ".pfb") if re.fullmatch(r"(?:CM[A-Z]+|MSA[BM]|MSBM|LINE)\d+", name) else None
            if path:
                source = t1Lib.T1Font(str(path))
                source.parse()
                glyphs = source.getGlyphSet()
                codes = {}
                assigned = set()
                for index, glyph in enumerate(glyphs):
                    value = agl.toUnicode(glyph)
                    if len(value) != 1 or not readable(value) or value in assigned:
                        value = chr(0xE000 + index)
                    codes[glyph] = value
                    assigned.add(value)
                self.fonts[name] = (f"CalcLayout{len(self.fonts) + 1}", glyphs, codes)
            else:
                self.fonts[name] = None
        return self.fonts[name]

    def write(self, directory):
        directory.mkdir(parents=True, exist_ok=True)
        files = set()
        css = []
        for name, used in self.used.items():
            family, source, codes = self.fonts[name]
            order = [".notdef", *sorted(used - {".notdef"})]
            strings = {}
            metrics = {}
            for glyph in order:
                pen = T2CharStringPen(0, source)
                source[glyph].draw(pen)
                width = round(source[glyph].width)
                pen.width = width
                strings[glyph] = pen.getCharString()
                bounds = BoundsPen(source)
                source[glyph].draw(bounds)
                metrics[glyph] = (width, round(bounds.bounds[0]) if bounds.bounds else 0)
            font = FontBuilder(1000, isTTF=False)
            font.setupGlyphOrder(order)
            font.setupCharacterMap({ord(codes[g]): g for g in order if g != ".notdef"})
            font.setupHorizontalMetrics(metrics)
            font.setupHorizontalHeader(ascent=1000, descent=-3000)
            font.setupNameTable({"familyName": family, "styleName": "Regular", "fullName": family, "psName": family})
            font.setupOS2(sTypoAscender=1000, sTypoDescender=-3000, usWinAscent=1000, usWinDescent=3000)
            font.setupCFF(family, {"FullName": family, "FamilyName": family, "Weight": "Regular"}, strings, {})
            font.setupPost()
            font.font.flavor = "woff"
            filename = family.lower() + ".woff"
            font.save(directory / filename)
            files.add(filename)
            css.append(f'@font-face{{font-family:{family};src:url({filename}) format("woff");font-display:swap}}')
        for file in directory.glob("calclayout*.woff"):
            if file.name not in files and re.fullmatch(r"calclayout\d+\.woff", file.name):
                file.unlink()
        (directory / "fonts.css").write_text("\n".join(css) + "\n", encoding="utf-8", newline="\n")
        dist = subprocess.check_output(["kpsewhich", "--var-value=TEXMFDIST"], text=True).strip()
        license_file = Path(dist) / "doc/fonts/amsfonts/OFL.txt"
        shutil.copyfile(license_file, directory / "OFL.txt")


def embedded_names(page):
    names = defaultdict(list)
    for xref, _, kind, name, *_ in page.get_fonts(full=True):
        name = name.split("+")[-1]
        if kind != "Type1" or not re.fullmatch(r"(?:CM[A-Z]+|MSA[BM]|MSBM|LINE)\d+", name):
            continue
        _, _, _, payload = page.parent.extract_font(xref)
        if not payload:
            continue
        font = freetype.Face.from_bytes(payload)
        names[name].append(tuple(font.get_glyph_name(i).decode("ascii") for i in range(font.num_glyphs)))
    return names


def native_math(glyphs):
    """Recognize uncomplicated one-baseline notation without inferring operators."""
    if not glyphs or max(g[1] for g in glyphs) - min(g[1] for g in glyphs) > .65:
        return None
    value = "".join(g[4] for g in sorted(glyphs)).strip()
    if not re.fullmatch(r"[a-zA-Z0-9α-ωΑ-ΩΔ′+−=×÷.,()[\]<>≤≥∞/|· −]+", value) or re.search(r"[a-zA-Z]{3,}", value):
        return None
    result = []
    for token in re.findall(r"\d+(?:\.\d+)?|[^\s]", value):
        tag = "mn" if token[0].isdecimal() else "mi" if token.isalpha() else "mo"
        result.append(f"<{tag}>{escape(token)}</{tag}>")
    return "<math><mrow>" + "".join(result) + "</mrow></math>"


class TextLayout:
    def __init__(self, page, fonts):
        self.page = page
        self.fonts = fonts
        self.spans = page.get_texttrace()
        self.names = embedded_names(page)

    def render(self, bounds, rules=(), inline=False):
        runs = []
        glyphs = []
        for span in self.spans:
            if not pymupdf.Rect(span["bbox"]).intersects(bounds):
                continue
            selected = []
            for code, gid, (x, y), (x0, y0, x1, y1) in span["chars"]:
                if bounds.x0 - .15 <= (x0 + x1) / 2 <= bounds.x1 + .15 and bounds.y0 <= (y0 + y1) / 2 < bounds.y1:
                    selected.append((code, gid, x, y))
            if not selected:
                continue
            if span["dir"] != (1.0, 0.0):
                return None
            name = span["font"]
            font = self.fonts.get(name)
            if font and self.names.get(name):
                family, _, font_codes = font
            else:
                family, font_codes = "serif", {}
            run = []
            for code, gid, x, y in selected:
                char = chr(code)
                if font_codes:
                    candidates = {names[gid] for names in self.names[name] if 0 <= gid < len(names)}
                    if len(candidates) > 1:
                        candidates = {g for g in candidates if font_codes.get(g) == char}
                    if len(candidates) != 1 or (glyph := candidates.pop()) not in font_codes:
                        return None
                    if glyph == ".notdef" and char.isspace():
                        continue
                    if glyph == ".notdef":
                        return None
                    web_char = font_codes[glyph]
                    self.fonts.used[name].add(glyph)
                else:
                    web_char = char
                    if not readable(web_char):
                        return None
                run.append((x, y, web_char))
                glyphs.append((x, y, family, span["size"], web_char))
            if run:
                runs.append((family, span["size"], run))
        if not glyphs:
            return None
        if inline and not rules and (markup := native_math(glyphs)):
            return {"math": markup}
        width = bounds.width + 2
        height = bounds.height + 2
        view = " ".join(map(number, (bounds.x0 - 1, bounds.y0 - 1, width, height)))
        dimensions = f'width="{number(width * 1.17)}" height="{number(height * 1.17)}" viewBox="{view}"'
        leaf = []
        for family, size, run in runs:
            x = " ".join(number(g[0]) for g in run)
            y = number(run[0][1]) if all(abs(g[1] - run[0][1]) < .025 for g in run) else " ".join(number(g[1]) for g in run)
            chars = escape("".join(g[2] for g in run), quote=False)
            leaf.append(f'<text x="{x}" y="{y}" font-family="{family}" font-size="{number(size)}">{chars}</text>')
        for x0, y0, x1, y1, stroke in rules:
            values = " ".join(f'{key}="{number(val)}"' for key, val in zip(("x1", "y1", "x2", "y2", "stroke-width"), (x0, y0, x1, y1, stroke)))
            leaf.append(f'<line {values} stroke="currentColor"/>')
        return {"layout": f'<svg class="reader-typeset-text" {dimensions} fill="currentColor">' + "".join(leaf) + "</svg>"}
