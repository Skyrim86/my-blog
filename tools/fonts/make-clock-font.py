#!/usr/bin/env python3
"""生成使用 OFL 的 Rose Clock 数字子集。输入为 Playfair Display 600。"""

import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


def main():
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, default=root / "assets/fonts/rose-clock.woff2")
    args = parser.parse_args()

    options = subset.Options()
    options.hinting = False
    options.layout_features = []
    options.desubroutinize = True
    subsetter = subset.Subsetter(options=options)
    characters = "0123456789:"
    subsetter.populate(text=characters)
    with TTFont(args.source, recalcTimestamp=False) as font:
        subsetter.subset(font)
        if set(font.getBestCmap()) != set(map(ord, characters)):
            parser.error("输入字体缺少时钟字形")
        # 保留上游版权，替换子集改动版的家族、完整名称和 PostScript 名称。
        names = font["name"]
        for record in list(names.names):
            if record.nameID in {1, 3, 4, 6, 16, 18, 21, 25}:
                value = record.toUnicode().replace("Playfair Display", "Rose Clock").replace("PlayfairDisplay", "RoseClock")
                names.setName(value, record.nameID, record.platformID, record.platEncID, record.langID)
        names.setName("Licensed under the SIL Open Font License, Version 1.1.", 13, 3, 1, 0x409)
        names.setName("https://openfontlicense.org/open-font-license-official-text/", 14, 3, 1, 0x409)
        font.flavor = "woff2"
        font.save(args.output)


if __name__ == "__main__":
    main()
