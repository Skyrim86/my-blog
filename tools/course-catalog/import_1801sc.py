"""Convert the MIT 18.01SC OCW archive into the blog's web textbook."""

import argparse
from collections import Counter
from hashlib import sha256
from html import unescape
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

from PIL import Image
import pymupdf

from pdf_text_layout import LayoutFonts, TextLayout


ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "static/course-reader/18-01sc"
SOURCE_LICENSE = "https://creativecommons.org/licenses/by-nc-sa/4.0/"
TEXT_FLAGS = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES
MATH_FONT = re.compile(r"(?:CM(?:MI|SY|EX)|AMS|MSAM|MSBM|Mathemat|Symbol|MTExtra)", re.I)
LIGATURES = {ord(char): unicodedata.normalize("NFKC", char) for char in "ﬀﬁﬂﬃﬄﬅﬆ"}
pymupdf.TOOLS.set_small_glyph_heights(True)


def document_name(url):
    return unquote(urlsplit(url).path.rsplit("/", 1)[-1])


def read_catalog():
    materials = json.loads((ROOT / "data/reader-1801sc-materials.json").read_text(encoding="utf-8"))
    lessons = [lesson for unit in materials["units"].values() for part in unit for lesson in part["lessons"]]
    return dict.fromkeys(document_name(doc["url"]) for lesson in [*lessons, materials["final"]] for doc in lesson["docs"])


def normalize(line):
    return " ".join(line.translate(LIGATURES).split())


def attribution_page(page):
    value = normalize(page.get_text())
    return re.fullmatch(
        r"MIT OpenCourseWare https?://ocw\.mit\.edu +18\.01SC Single Variable Calculus "
        r"Fall 2010 For information about citing these materials or our Terms of Use, "
        r"visit: https?://ocw\.mit\.edu/terms\.?", value, re.I
    )


def unsafe_span(span):
    return (
        MATH_FONT.search(span["font"])
        or span["flags"] & pymupdf.TEXT_FONT_SUPERSCRIPT
        or any(unicodedata.category(char) in {"Co", "Cc"} or char == "�" for char in span["text"])
    )


def text_regions(page):
    for block_number, block in enumerate(page.get_text("dict", flags=TEXT_FLAGS)["blocks"]):
        for line in block["lines"]:
            spans = [span for span in line["spans"] if span["text"].strip()]
            value = normalize("".join(span["text"] for span in line["spans"]))
            if not spans:
                continue
            box = pymupdf.Rect(line["bbox"])
            if value.isdecimal() and box.y0 > page.rect.height - 85 and abs((box.x0 + box.x1) / 2 - page.rect.width / 2) < 28:
                continue
            heading = len(value) < 120 and all(span["flags"] & pymupdf.TEXT_FONT_BOLD for span in spans)
            yield box, value, line["dir"] != (1.0, 0.0), block_number, heading, line["spans"], None


def visual_regions(page):
    for drawing in page.get_drawings():
        box = pymupdf.Rect(drawing["rect"])
        if drawing.get("fill") in ((1.0,), (1.0, 1.0, 1.0)) and not drawing.get("color"):
            continue
        if box.get_area() > page.rect.get_area() * .9:
            continue
        pad = max(0.8, (drawing.get("width") or 0) / 2)
        stroke = drawing.get("width") or box.height
        rule = None
        if len(drawing["items"]) == 1 and 3 <= box.width <= 500 and box.height <= 1.2 and drawing["items"][0][0] in ("l", "re"):
            y = (box.y0 + box.y1) / 2
            rule = (box.x0, y, box.x1, y, max(.35, stroke))
        yield box + (-pad, -pad, pad, pad), rule
    for image in page.get_image_info():
        yield pymupdf.Rect(image["bbox"]), None


def bands(page):
    # An equation may have multiple text lines, fraction bars and superscripts.
    # Join vertically overlapping pieces before deciding how to render them.
    regions = [*text_regions(page), *((box, "", True, None, False, (), rule) for box, rule in visual_regions(page))]
    regions.sort(key=lambda item: (item[0].y0, item[0].x0))
    result = []
    for region in regions:
        box = region[0] & page.rect
        if box.is_empty:
            continue
        # Minor overlaps between the bounding boxes of adjacent prose lines
        # are common. Require meaningful overlap unless a vector is involved.
        tolerance = 0.6 if not region[1] else -1.3
        if result and box.y0 <= result[-1][0].y1 + tolerance:
            previous, items = result[-1]
            previous.include_rect(box)
            items.append(region)
        else:
            result.append((box, [region]))
    return result


def image_block(page, bounds, label, counts, inline=False, edges=None):
    padding = (-.4, -1.6, .4, 2.1) if inline else (-2.5, -2.8, 2.5, 3.2)
    crop = (bounds + padding) & page.rect
    if edges:
        crop.y0 = max(crop.y0, edges[0])
        crop.y1 = min(crop.y1, edges[1])
    pix = page.get_pixmap(matrix=pymupdf.Matrix(2, 2), clip=crop, alpha=False)
    if not pix.width or not pix.height:
        return None
    buffer = BytesIO()
    Image.frombytes("RGB", (pix.width, pix.height), pix.samples).save(buffer, format="WEBP", lossless=True, method=3)
    payload = buffer.getvalue()
    name = sha256(payload).hexdigest()[:24] + ".webp"
    target = ASSETS / name
    if not target.exists():
        target.write_bytes(payload)
    counts["figures"] += 1
    return {"img": name, "w": (pix.width + 1) // 2, "h": (pix.height + 1) // 2, "alt": label}


def readable_label(value):
    return "".join(char for char in value if unicodedata.category(char)[0] != "C" and char != "�")


def retype(layout, bounds, counts, rules=(), inline=False):
    result = layout.render(bounds, rules, inline)
    if result:
        counts["nativeMath" if "math" in result else "typesetBlocks"] += 1
    return result


def inline_math(page, spans, counts, layout):
    parts = []
    math = []
    prose = []

    def flush_math():
        if math:
            bounds = pymupdf.Rect()
            for span in math:
                bounds.include_rect(span["bbox"])
            converted = retype(layout, bounds, counts, inline=True)
            if not converted:
                label = readable_label(normalize("".join(span["text"] for span in math)))
                converted = image_block(page, bounds, label, counts, inline=True)
                counts["mathFallbacks"] += bool(converted)
            if converted:
                parts.append(converted)
            math.clear()

    for span in spans:
        value = span["text"]
        if unsafe_span(span) or (math and len(value.strip()) and re.fullmatch(r"[\s\d\W]+", value)):
            if prose:
                parts.append("".join(prose).translate(LIGATURES))
                prose.clear()
            math.append(span)
        else:
            flush_math()
            prose.append(value)
    flush_math()
    if prose:
        parts.append("".join(prose).translate(LIGATURES))
    counts["textChars"] += sum(len(part.strip()) for part in parts if isinstance(part, str))
    return parts


def append_line(output, block_number, previous_block, value):
    if block_number == previous_block and output and any(key in output[-1] for key in ("p", "inline")):
        previous = output[-1]
        if "p" in previous and isinstance(value, str):
            if re.search(r"[a-z][-\u00ad]$", previous["p"]) and re.match(r"^[a-z]", value):
                previous["p"] = previous["p"][:-1] + value
            else:
                previous["p"] += " " + value
        else:
            parts = previous["inline"] if "inline" in previous else [previous.pop("p")]
            addition = [value] if isinstance(value, str) else value
            if isinstance(parts[-1], str) and parts[-1].rstrip().endswith("\u00ad") and isinstance(addition[0], str):
                parts[-1] = parts[-1].rstrip()[:-1] + addition[0].lstrip()
                previous["inline"] = [*parts, *addition[1:]]
            else:
                previous["inline"] = [*parts, " ", *addition]
    else:
        output.append({"p" if isinstance(value, str) else "inline": value})


def convert_page(page, counts, fonts):
    output = []
    previous_block = None
    rows = bands(page)
    layout = TextLayout(page, fonts)
    for index, (bounds, regions) in enumerate(rows):
        top = (rows[index - 1][0].y1 + bounds.y0) / 2 if index else page.rect.y0
        bottom = (rows[index + 1][0].y0 + bounds.y1) / 2 if index + 1 < len(rows) else page.rect.y1
        edges = (top, bottom)
        words = [item for item in regions if item[1]]
        if any(item[2] for item in regions) or len(words) != 1:
            label = " ".join(item[1] for item in sorted(words, key=lambda item: (round(item[0].y0 / 5), item[0].x0)))
            rules = [item[6] for item in regions if not item[1]]
            if not words and len(rules) == 1 and rules[0]:
                output.append({"rule": True})
                counts["separators"] += 1
                previous_block = None
                continue
            typeset = words and all(rules) and all(not item[2] for item in words)
            block = retype(layout, bounds, counts, rules=rules) if typeset else None
            if not block:
                block = image_block(page, bounds, readable_label(label), counts, edges=edges)
                counts["mathFallbacks" if typeset else "visualFigures"] += bool(block)
            if block:
                output.append(block)
            previous_block = None
            continue
        _, value, _, block_number, heading, spans, _ = words[0]
        if any(unsafe_span(span) for span in spans):
            if re.search(r"\b[A-Za-z]{3,}\b", " ".join(span["text"] for span in spans if not unsafe_span(span))):
                append_line(output, block_number, previous_block, inline_math(page, spans, counts, layout))
                previous_block = block_number
            else:
                block = retype(layout, bounds, counts)
                if not block:
                    block = image_block(page, bounds, readable_label(value), counts, edges=edges)
                    counts["mathFallbacks"] += bool(block)
                if block:
                    output.append(block)
                previous_block = None
        elif heading:
            output.append({"heading": value})
            counts["textChars"] += len(value)
            previous_block = None
        else:
            append_line(output, block_number, previous_block, value)
            counts["textChars"] += len(value)
            previous_block = block_number
    if not output:
        # Preserve a page whose contents were not represented by text, paths or images.
        fallback = image_block(page, page.rect, "", counts)
        if fallback:
            output.append(fallback)
            counts["fallbackPages"] += 1
    return output


def convert_archive(archive):
    ASSETS.mkdir(parents=True, exist_ok=True)
    catalog = read_catalog()
    metadata = {}
    overviews = {}
    files = {}
    counts = Counter()
    fonts = LayoutFonts()
    with ZipFile(archive) as source:
        for entry in source.namelist():
            if entry.startswith("resources/") and entry.endswith("/data.json"):
                item = json.loads(source.read(entry))
                name = document_name(item.get("file") or "")
                if name.lower().endswith(".pdf"):
                    metadata[name] = item
            session = re.search(r"^pages/.*/session-(\d+)-[^/]+/data\.json$", entry)
            if session:
                html = json.loads(source.read(entry))["content"]
                section = re.search(r'<h3 id="overview">.*?</h3>(.*?)(?:<h3\b|$)', html, re.S)
                if section:
                    paragraphs = re.findall(r"<p>(.*?)</p>", section[1], re.S)
                    if paragraphs:
                        overviews[f"{int(session[1]):02}"] = [normalize(unescape(re.sub(r"<[^>]*>", "", p))) for p in paragraphs]
        # The ZIP also contains transcript duplicates and retired problem-set versions.
        absent = {name for name, item in metadata.items() if item.get("learning_resource_types")} - set(catalog)
        if absent:
            raise ValueError(f"PDFs missing from the course sequence: {sorted(absent)}")
        for index, name in enumerate(catalog, 1):
            item = metadata[name]
            if item["license"] != SOURCE_LICENSE:
                raise ValueError(f"Unexpected license for {name}: {item['license']}")
            pages = []
            with pymupdf.open(stream=source.read(f"static_resources/{name}"), filetype="pdf") as pdf:
                for page in pdf:
                    counts["sourcePages"] += 1
                    if page.number == len(pdf) - 1 and attribution_page(page):
                        counts["attributionPages"] += 1
                        continue
                    pages.append(convert_page(page, counts, fonts))
                if not pages or any(not page for page in pages):
                    raise ValueError(f"Missing web content for {name}")
            files[name] = pages
            if index % 50 == 0:
                print(f"Converted {index}/{len(catalog)}", flush=True)
    counts["documents"] = len(files)
    fonts.write(ASSETS / "fonts")
    index_path = ROOT / "data/reader-1801sc-text.json"
    document_names = {}
    with index_path.open("w", encoding="utf-8", newline="\n") as output:
        output.write('{"counts":' + json.dumps(counts, sort_keys=True) + ',"overviews":' + json.dumps(overviews, ensure_ascii=False, sort_keys=True) + ',"documents":{\n')
        for index, (name, pages) in enumerate(files.items()):
            payload = json.dumps(pages, ensure_ascii=False, separators=(",", ":"))
            fingerprint = sha256(payload.encode("utf-8")).digest()
            canonical = document_names.setdefault(fingerprint, name)
            output.write((",\n" if index else "") + json.dumps(name) + ":" + (payload if canonical == name else json.dumps(canonical)))
        output.write("\n}}\n")
    used_assets = set()
    for pages in files.values():
        for page in pages:
            for block in page:
                if "img" in block:
                    used_assets.add(block["img"])
                used_assets.update(part["img"] for part in block.get("inline", ()) if isinstance(part, dict) and "img" in part)
    # Only prune names emitted by this converter, within its dedicated directory.
    for asset in ASSETS.glob("*.webp"):
        if re.fullmatch(r"[a-f0-9]{24}\.webp", asset.name) and asset.name not in used_assets:
            asset.unlink()
    print(json.dumps(counts, sort_keys=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="MIT's 18.01sc-fall-2010.zip")
    convert_archive(parser.parse_args().archive)
