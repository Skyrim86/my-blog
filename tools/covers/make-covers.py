#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""【2026-12-19 已退役】历史列表卡片位图封面生成器（不参与站点构建）。
现行封面是 data/interlinear-covers.yaml + layouts/_partials/ix-cover.html 的
矢量线刻与纸本排印；不要再把下面旧提示写进 front matter。此文件仅留作历史复现。

为什么要有这个脚本：封面是**生成产物**（渐变 + 网格底纹 + 标题字），
手改一张就没人知道它从哪来、配色是不是还和站点一致。这里把封面定义成可复现的输入：
改标题、改配色只改本文件的 TITLES / PALETTES。

用法：
  python tools/covers/make-covers.py            # 写 assets/images/covers/
  python tools/covers/make-covers.py --preview  # 生成到 ../work/结果 供挑选，不写仓库

设计约定：
  - 尺寸 1200x600（2:1，卡片里不会太高）；站点正文最宽 44rem，2:1 在两种主题下都不喧宾夺主。
  - 配色与站点令牌同源：底色取 00-theme.css 的 --theme/--code-block-bg 一系（深蓝黑），
    强调色一个用 --accent（#5b6ee0），一个用酒红（与站点图标底板同色系）。
  - 中文用 Windows 自带的微软雅黑；找不到字体时退回 PIL 默认字（会难看，所以先报错提示）。
"""

import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "assets" / "images" / "covers"

W, H = 1200, 600

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\msyhbd.ttc",   # 微软雅黑 Bold
    r"C:\Windows\Fonts\msyh.ttc",     # 微软雅黑
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc",
]

COVERS = {
    "bayesian-statistics": {
        "label": "课程 · COURSE",
        "title": "贝叶斯统计",
        "subtitle": "先验 · 后验 · 决策",
        "bg": ((14, 17, 30), (46, 34, 78)),
        "accent": (126, 96, 220),
    },
    "single-variable-calculus": {
        "label": "课程 · COURSE",
        "title": "单变量微积分",
        "subtitle": "极限 · 导数 · 积分",
        "bg": ((13, 22, 28), (22, 62, 74)),
        "accent": (72, 154, 176),
    },
    "financial-mathematics": {
        "label": "课程 · COURSE",
        "title": "金融数学",
        "subtitle": "无套利 · 期权 · 布朗运动",
        "bg": ((16, 20, 24), (58, 52, 26)),
        "accent": (178, 150, 70),
    },
    "kaoyan-math-1": {
        "label": "课程 · COURSE",
        "title": "考研数学一",
        "subtitle": "考点 · 证明 · 题型",
        "bg": ((20, 16, 22), (66, 30, 46)),
        "accent": (168, 62, 96),
    },
    "deep-learning": {
        "label": "课程 · COURSE",
        "title": "深度学习",
        "subtitle": "梯度 · 卷积 · 注意力",
        "bg": ((14, 18, 26), (30, 44, 80)),
        "accent": (96, 130, 232),
    },
    "time-series-analysis": {
        "label": "课程 · COURSE",
        "title": "时间序列分析",
        "subtitle": "平稳 · ARMA · 谱",
        "bg": ((15, 20, 22), (28, 58, 54)),
        "accent": (84, 168, 152),
    },
    "numerical-analysis": {
        "label": "课程 · COURSE",
        "title": "数值分析",
        "subtitle": "误差 · 收敛 · 稳定性",
        "bg": ((16, 19, 31), (37, 48, 90)),
        "accent": (91, 110, 224),
    },
    "my-blog": {
        "label": "项目 · PROJECT",
        "title": "本博客",
        "subtitle": "Hugo + PaperMod 的工程记录",
        "bg": ((14, 20, 26), (26, 52, 66)),
        "accent": (91, 110, 224),
    },
    "regression-analysis": {
        "label": "课程 · COURSE",
        "title": "回归分析",
        "subtitle": "最小二乘 · 推断 · 模型诊断",
        "bg": ((13, 21, 24), (24, 64, 58)),
        "accent": (72, 166, 148),
    },
    "cmc2026": {
        "label": "项目 · PROJECT",
        "title": "CMC2026",
        "subtitle": "数学建模：选题分析与建模思路",
        "bg": ((18, 14, 22), (74, 20, 34)),
        "accent": (150, 30, 48),
    },
}


def font(size, bold=True):
    for path in FONT_CANDIDATES:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    raise SystemExit("找不到中文字体（试过：" + "、".join(FONT_CANDIDATES) + "）")


def gradient(size, top, bottom):
    im = Image.new("RGB", (1, size[1]))
    px = im.load()
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        px[0, y] = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    return im.resize(size, Image.BILINEAR)


def build(spec):
    im = gradient((W, H), spec["bg"][0], spec["bg"][1])
    d = ImageDraw.Draw(im, "RGBA")

    # 底纹：细网格 + 右上角同心弧，作用是让纯色渐变不至于像色卡
    for x in range(0, W, 40):
        d.line([(x, 0), (x, H)], fill=(255, 255, 255, 10), width=1)
    for y in range(0, H, 40):
        d.line([(0, y), (W, y)], fill=(255, 255, 255, 10), width=1)
    for r in (180, 260, 340):
        d.ellipse([W - 160 - r, -r + 60, W - 160 + r, r + 60], outline=(255, 255, 255, 16), width=2)

    # 左侧强调色竖条 + 顶部标签
    d.rectangle([72, 150, 78, 450], fill=spec["accent"] + (255,))
    d.text((104, 150), spec["label"], font=font(26, bold=False), fill=(255, 255, 255, 190))
    d.text((104, 214), spec["title"], font=font(96), fill=(255, 255, 255, 255))
    d.text((110, 356), spec["subtitle"], font=font(34, bold=False), fill=(255, 255, 255, 205))
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", metavar="DIR", help="写到指定目录，不动仓库")
    a = ap.parse_args()

    out = Path(a.preview) if a.preview else OUT_DIR
    out.mkdir(parents=True, exist_ok=True)
    for name, spec in COVERS.items():
        path = out / f"{name}.webp"
        # 原子写：先落到同目录的 .tmp，再 os.replace 换名。
        # 直接写目标文件时，正在跑的 hugo server（watch）会读到写了一半的 WebP，
        # 报 "failed to load image config: image: unknown format" 并中断那一次重建。
        tmp = path.with_name(path.name + ".tmp")
        build(spec).save(tmp, format="WEBP", quality=88, method=6)
        tmp.replace(path)
        print(f"wrote {path} ({path.stat().st_size // 1024} KB)")
    if not a.preview:
        print("提示：该位图封面管线已于 2026-12-19 退役；现行封面由 ix-cover.html 统一生成。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
