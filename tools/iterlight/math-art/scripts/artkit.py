"""Shared drawing kit for the ITERLIGHT round-2 mathematical art studies.

Everything is drawn in logical 820x640-ish coordinates on a supersampled
RGB float canvas, then downsampled with Lanczos.  Raster field artwork is
computed in numpy; type is set with Pillow (Noto Serif/Sans SC variable
fonts from the workspace + the project's Instrument Serif / DM Mono).
"""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ART_ROOT = HERE.parent
WORK = ART_ROOT.parents[2]          # work/
REPO = WORK.parent / "my-blog"       # my-blog/


def _find(*candidates: str) -> str:
    for c in candidates:
        if os.path.exists(c):
            return c
    raise FileNotFoundError("none of: " + ", ".join(candidates))


def _build_fontcache() -> None:
    """Derive TTF from the project's OFL-licensed brand webfonts (cached locally).

    Instrument Serif and DM Mono ship in my-blog as WOFF2, which Pillow cannot
    read directly; fontTools (+ brotli) unpacks them into .fontcache/.  If the
    unpacker is unavailable the FONT_PATHS fall back to Georgia / Consolas.
    """
    cache = ART_ROOT / ".fontcache"
    src = REPO / "static/fonts/iterlight/files"
    names = ["instrument-serif-400-italic", "instrument-serif-400-normal",
             "dm-mono-400-normal", "dm-mono-500-normal"]
    if all((cache / f"{n}.ttf").exists() for n in names):
        return
    try:
        from fontTools.ttLib import TTFont
    except Exception:
        return
    cache.mkdir(parents=True, exist_ok=True)
    for n in names:
        w2 = src / f"{n}.woff2"
        dst = cache / f"{n}.ttf"
        if w2.exists() and not dst.exists():
            try:
                f = TTFont(str(w2))
                f.flavor = None
                f.save(str(dst))
            except Exception as exc:  # pragma: no cover
                print("warning: could not unpack", w2.name, exc)


_build_fontcache()

FONT_PATHS = {
    "serif_sc": _find(
        str(WORK / "iterlight/fonts-src/NotoSerifSC-VF.ttf"),
        str(REPO / "tools/iterlight/font-sources/NotoSerifSC-VF-subset.woff2"),
    ),
    "sans_sc": _find(
        str(WORK / "iterlight/fonts-src/NotoSansSC-VF.ttf"),
        str(REPO / "tools/iterlight/font-sources/NotoSansSC-VF-subset.woff2"),
    ),
    "display": _find(
        str(ART_ROOT / ".fontcache/instrument-serif-400-normal.ttf"),
        "C:/Windows/Fonts/georgia.ttf",
    ),
    "display_italic": _find(
        str(ART_ROOT / ".fontcache/instrument-serif-400-italic.ttf"),
        "C:/Windows/Fonts/georgiai.ttf",
    ),
    "mono": _find(
        str(ART_ROOT / ".fontcache/dm-mono-400-normal.ttf"),
        "C:/Windows/Fonts/consola.ttf",
    ),
    "mono_bold": _find(
        str(ART_ROOT / ".fontcache/dm-mono-500-normal.ttf"),
        "C:/Windows/Fonts/consolab.ttf",
    ),
}


def rgb(hexstr: str) -> np.ndarray:
    h = hexstr.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


# ITERLIGHT 00-tokens.css values (day + night); no colours outside the system.
PALETTE = {
    "paper": "#FBF5E8",
    "paper2": "#FFF9F0",
    "surface": "#FFFDF7",
    "ink": "#17132C",
    "body": "#2D2542",
    "muted": "#625A77",
    "faint": "#716A83",
    "blue": "#273AFF",
    "blue_deep": "#1728C9",
    "blue_ink": "#1B30C9",
    "cyan": "#18D5DF",
    "cyan_ink": "#076E77",
    "acid": "#DDF43A",
    "pink": "#FF4D9A",
    "pink_ink": "#AD1D64",
    "coral": "#FF7D33",
    "orange": "#FF9126",
    "iris": "#674BFF",
    "iris_ink": "#4D33C7",
    "on_vivid": "#100B26",
    "night": "#0B1024",
    "night2": "#111834",
    "night3": "#151D3D",
    "night_text": "#FFF8ED",
    "night_muted": "#BBC2E3",
    # night-theme brightened accents (used for small marks on midnight)
    "n_blue": "#93A6FF",
    "n_cyan": "#62E8EC",
    "n_acid": "#E6F763",
    "n_pink": "#FF8AC4",
    "n_coral": "#FF977F",
    "n_iris": "#B39EFF",
    # secondary tints of the day tokens, for overprints only
    "blue_tint": "#C9D0FF",
    "pink_tint": "#FFD3E3",
    "cyan_tint": "#B5F1F3",
    "coral_tint": "#FFD7BE",
    "acid_tint": "#EEF8A8",
}


def C(name: str) -> np.ndarray:
    return rgb(PALETTE[name])


@lru_cache(maxsize=256)
def font(role: str, size: float, weight: int | None = None, ss: float = 1.0) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(FONT_PATHS[role], max(1, int(round(size * ss))))
    if weight is not None and role in ("serif_sc", "sans_sc"):
        f.set_variation_by_axes([weight])
    return f


class Canvas:
    """Float RGB canvas in logical units, supersampled by `ss`."""

    def __init__(self, w: float = 820, h: float = 640, ss: int = 4, bg: str = "night"):
        self.w, self.h, self.ss = w, h, ss
        self.W, self.H = int(round(w * ss)), int(round(h * ss))
        self.rgb = np.empty((self.H, self.W, 3), dtype=np.float32)
        self.rgb[:] = C(bg)
        xs = (np.arange(self.W, dtype=np.float32) + 0.5) / ss
        ys = (np.arange(self.H, dtype=np.float32) + 0.5) / ss
        self.xs = xs
        self.ys = ys

    # ---- raster compositing ------------------------------------------------
    def fill_rgb(self, color: np.ndarray | str) -> None:
        self.rgb[:] = C(color) if isinstance(color, str) else color

    def over(self, color: np.ndarray | str, alpha: np.ndarray | float) -> None:
        """Normal alpha compositing of a flat colour over the canvas."""
        c = C(color) if isinstance(color, str) else color
        a = alpha[..., None] if isinstance(alpha, np.ndarray) and alpha.ndim == 2 else alpha
        self.rgb = self.rgb * (1 - a) + c * a

    def over_rgb(self, layer: np.ndarray, alpha: np.ndarray | float) -> None:
        a = alpha[..., None] if isinstance(alpha, np.ndarray) and alpha.ndim == 2 else alpha
        self.rgb = self.rgb * (1 - a) + layer * a

    def multiply(self, color: np.ndarray | str, alpha: np.ndarray | float) -> None:
        """Ink-on-paper multiply: flat ink transparency, paper shows through."""
        c = C(color) if isinstance(color, str) else color
        a = alpha[..., None] if isinstance(alpha, np.ndarray) and alpha.ndim == 2 else alpha
        self.rgb = self.rgb * (1 - a + a * c)

    def screen(self, color: np.ndarray | str, alpha: np.ndarray | float) -> None:
        """Additive light on midnight: pure colour emitted over the ground."""
        c = C(color) if isinstance(color, str) else color
        a = alpha[..., None] if isinstance(alpha, np.ndarray) and alpha.ndim == 2 else alpha
        self.rgb = 1 - (1 - self.rgb) * (1 - np.clip(c * a, 0, 1))

    def add(self, emission: np.ndarray) -> None:
        self.rgb = np.clip(self.rgb + emission, 0, 1)

    # ---- vector drawing (Pillow, one full-size RGBA layer per call) --------
    def new_mask(self, mode: str = "L"):
        return Image.new(mode, (self.W, self.H), 0 if mode == "L" else (0, 0, 0, 0))

    def paste_mask(self, mask: Image.Image, color: np.ndarray | str, alpha: np.ndarray | float = 1.0,
                   mode: str = "over") -> None:
        a = np.asarray(mask, dtype=np.float32) / 255.0
        if isinstance(alpha, np.ndarray):
            a = a * alpha
        else:
            a = a * alpha
        if mode == "over":
            self.over(color, a)
        elif mode == "multiply":
            self.multiply(color, a)
        elif mode == "screen":
            self.screen(color, a)
        else:
            raise ValueError(mode)

    def draw(self, fn, color: np.ndarray | str, alpha: float = 1.0, mode: str = "over") -> None:
        """fn(draw, ss) paints white on an L mask; then tinted & composited."""
        mask = self.new_mask("L")
        d = ImageDraw.Draw(mask)
        fn(d, self.ss)
        self.paste_mask(mask, color, alpha, mode)

    def text(self, x: float, y: float, s: str, *, role: str = "mono", size: float = 10,
             color: str = "ink", weight: int | None = None, tracking: float = 0.0,
             alpha: float = 1.0, anchor: str = "ls", mode: str = "over",
             features: list[str] | None = None) -> float:
        """Draw text at logical baseline-left (anchor 'ls') or other Pillow anchors.
        Returns the logical advance width. `tracking` in logical px (only when not 0)."""
        ss = self.ss
        f = font(role, size, weight, ss)
        mask = self.new_mask("L")
        d = ImageDraw.Draw(mask)
        kw = {}
        if features:
            kw["features"] = features
        if tracking == 0.0 or "\n" in s:
            d.text((x * ss, y * ss), s, font=f, fill=255, anchor=anchor, **kw)
            width = f.getlength(s) / ss
        else:
            total = sum(f.getlength(ch) for ch in s) + tracking * ss * (len(s) - 1)
            if anchor.startswith("m"):
                start = x * ss - total / 2
            elif anchor.startswith("r"):
                start = x * ss - total
            else:
                start = x * ss
            cx = start
            for ch in s:
                d.text((cx, y * ss), ch, font=f, fill=255, anchor="ls", **kw)
                cx += f.getlength(ch) + tracking * ss
            width = total / ss
        self.paste_mask(mask, color, alpha, mode)
        return width

    def rich(self, x: float, y: float, runs, *, color: str = "ink", alpha: float = 1.0, anchor: str = "ls",
             mode: str = "over") -> float:
        """Draw mixed-size/size/role runs on one baseline.

        runs: iterable of (text, role, size, weight, dy[, tracking]) with dy in logical px
        (positive = down, used for subscripts).  Returns the logical advance width.
        """
        ss = self.ss
        mask = self.new_mask("L")
        d = ImageDraw.Draw(mask)
        widths = []
        total = 0.0
        for run in runs:
            text, role, size, weight, dy = run[:5]
            tracking = run[5] if len(run) > 5 else 0.0
            f = font(role, size, weight, ss)
            w = sum(f.getlength(ch) for ch in text) + tracking * ss * max(0, len(text) - 1)
            widths.append((text, f, tracking, w, dy))
            total += w
        if anchor.startswith("m"):
            cx = x * ss - total / 2
        elif anchor.startswith("r"):
            cx = x * ss - total
        else:
            cx = x * ss
        for text, f, tracking, w, dy in widths:
            if tracking == 0.0:
                d.text((cx, (y + dy) * ss), text, font=f, fill=255, anchor="ls")
                cx += w
            else:
                for ch in text:
                    d.text((cx, (y + dy) * ss), ch, font=f, fill=255, anchor="ls")
                    cx += f.getlength(ch) + tracking * ss
        self.paste_mask(mask, color, alpha, mode)
        return total / ss

    def text_width(self, s: str, *, role: str = "mono", size: float = 10, weight: int | None = None,
                   tracking: float = 0.0) -> float:
        f = font(role, size, weight, 1.0)
        if tracking == 0.0:
            return f.getlength(s)
        return sum(f.getlength(ch) for ch in s) + tracking * (len(s) - 1)

    def line(self, pts, color: str, width: float = 1.0, alpha: float = 1.0, mode: str = "over",
             joint: str | None = None) -> None:
        def fn(d, ss):
            xy = [(px * ss, py * ss) for px, py in pts]
            d.line(xy, fill=255, width=max(1, int(round(width * ss))), joint=joint)
        self.draw(fn, color, alpha, mode)

    def polygon(self, pts, color: str, alpha: float = 1.0, mode: str = "over") -> None:
        def fn(d, ss):
            d.polygon([(px * ss, py * ss) for px, py in pts], fill=255)
        self.draw(fn, color, alpha, mode)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float | None = None, *, fill: str | None = None,
                outline: str | None = None, width: float = 1.0, alpha: float = 1.0, mode: str = "over") -> None:
        ry = rx if ry is None else ry
        if fill:
            def fn1(d, ss):
                d.ellipse([(cx - rx) * ss, (cy - ry) * ss, (cx + rx) * ss, (cy + ry) * ss], fill=255)
            self.draw(fn1, fill, alpha, mode)
        if outline:
            def fn2(d, ss):
                d.ellipse([(cx - rx) * ss, (cy - ry) * ss, (cx + rx) * ss, (cy + ry) * ss], outline=255,
                          width=max(1, int(round(width * ss))))
            self.draw(fn2, outline, alpha, mode)

    def arc(self, cx: float, cy: float, rx: float, ry: float, start: float, end: float, *, color: str,
            width: float = 1.0, alpha: float = 1.0, mode: str = "over") -> None:
        def fn(d, ss):
            d.arc([(cx - rx) * ss, (cy - ry) * ss, (cx + rx) * ss, (cy + ry) * ss], start, end, fill=255,
                  width=max(1, int(round(width * ss))))
        self.draw(fn, color, alpha, mode)

    # ---- output ------------------------------------------------------------
    def image(self, out_w: int | None = None, out_h: int | None = None) -> Image.Image:
        arr = np.clip(self.rgb, 0, 1)
        im = Image.fromarray((arr * 255 + 0.5).astype(np.uint8), "RGB")
        if out_w is None:
            return im
        out_h = out_h or int(round(out_w * self.h / self.w))
        return im.resize((out_w, out_h), Image.Resampling.LANCZOS)

    def save(self, path: str | Path, out_w: int = 1640, preview_w: int | None = None) -> None:
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        im = self.image(out_w)
        im.save(path, optimize=True)
        if preview_w:
            im.resize((preview_w, int(round(preview_w * self.h / self.w))), Image.Resampling.LANCZOS).save(
                path.with_name(path.stem + f"-{preview_w}" + path.suffix), optimize=True)
        print(f"wrote {path} ({im.size[0]}x{im.size[1]}, {path.stat().st_size/1024:.0f} KB)")
