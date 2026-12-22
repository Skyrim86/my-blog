#!/usr/bin/env python3
"""ITERLIGHT Studio — generate WebP derivatives for a local art candidate.

Usage (called by tools/admin/lib/artworkbench.mjs):
  python tools/admin/lib/art_resize.py --src <original> --out-dir <dir> --prefix <family> [--quality 88]

Writes <out-dir>/<prefix>-560.webp / -840.webp / -1536.webp (proportional height) and
prints one JSON object to stdout. Never modifies the source. Requires Pillow only.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except Exception as exc:  # pragma: no cover - reported as JSON to the caller
    print(json.dumps({"ok": False, "error": f"Pillow 不可用：{exc}"}, ensure_ascii=False))
    sys.exit(2)

SIZES = (560, 840, 1536)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", required=True)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--prefix", required=True)
    parser.add_argument("--quality", type=int, default=88)
    args = parser.parse_args()

    src = Path(args.src)
    out_dir = Path(args.out_dir)
    prefix = args.prefix
    if not src.is_file():
        print(json.dumps({"ok": False, "error": "源文件不存在"}, ensure_ascii=False))
        return 2
    if not prefix or any(ch not in "abcdefghijklmnopqrstuvwxyz0123456789-" for ch in prefix):
        print(json.dumps({"ok": False, "error": "prefix 非法"}, ensure_ascii=False))
        return 2

    try:
        with Image.open(src) as im:
            src_format = im.format
            im = ImageOps.exif_transpose(im)
            src_w, src_h = im.size
            if getattr(im, "is_animated", False):
                im.seek(0)
            if im.mode in ("RGBA", "LA", "P"):
                rgba = im.convert("RGBA")
                background = Image.new("RGB", rgba.size, (244, 240, 231))
                background.paste(rgba, mask=rgba.split()[-1])
                rgb = background
            else:
                rgb = im.convert("RGB")
            out_dir.mkdir(parents=True, exist_ok=True)
            outputs = []
            warnings = []
            for target in SIZES:
                if target > src_w:
                    warnings.append(f"源图宽 {src_w}px 小于 {target}px，{target} 档为放大衍生")
                w = target
                h = max(1, round(src_h * (target / src_w)))
                resized = rgb.resize((w, h), Image.Resampling.LANCZOS)
                dest = out_dir / f"{prefix}-{target}.webp"
                resized.save(dest, "WEBP", quality=args.quality, method=6)
                outputs.append({
                    "size": target,
                    "path": str(dest),
                    "width": w,
                    "height": h,
                    "bytes": dest.stat().st_size,
                })
            print(json.dumps({
                "ok": True,
                "source": {"width": src_w, "height": src_h, "format": src_format},
                "outputs": outputs,
                "warnings": warnings,
            }, ensure_ascii=False))
            return 0
    except Exception as exc:  # keep JSON contract on failures
        print(json.dumps({"ok": False, "error": f"生成衍生失败：{exc}"}, ensure_ascii=False))
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
