"""从两张完整卡片插画生成播放器唱片图与收藏馆缩略图。

源文件是仓库里已经交付的 `static/bell/{day-desk,fix-table,day-fine,night-fine}.webp`。
播放器和收藏馆都要用它们，但原图按 1024×1536 / 1774×887 保存，直接塞给 56px 的
迷你唱片和手机上的 170px 缩略卡片太重。这里只产出可替换的派生物，不改原图：

- `<角色>-grid.webp`：按收藏馆 `5:7` 画框与 `object-position` 裁切，缩到 500×700；
- `disc-day.webp` / `disc-night.webp`：保留全幅、宽度 960，供唱片的 `cover` 裁切。

用法：`python tools/backgrounds/make-bell-rasters.py`。
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BELL = ROOT / "static" / "bell"
GRID = {
    "day-desk.webp": (0.50, 0.38),
    "fix-table.webp": (0.50, 0.38),
    "day-fine.webp": (0.76, 0.50),
    "night-fine.webp": (0.76, 0.50),
}
DISC = ["day-fine.webp", "night-fine.webp"]


def crop_cover(image, ratio, px, py):
    width, height = image.size
    if width / height > ratio:
        new_width = round(height * ratio)
        left = round((width - new_width) * px)
        return image.crop((left, 0, left + new_width, height))
    new_height = round(width / ratio)
    top = round((height - new_height) * py)
    return image.crop((0, top, width, top + new_height))


def save_webp(image, target, quality):
    image.save(target, "WEBP", quality=quality, method=6)
    print(f"{target.relative_to(ROOT)}: {target.stat().st_size} bytes")


for name, (px, py) in GRID.items():
    source = Image.open(BELL / name).convert("RGB")
    thumb = crop_cover(source, 5 / 7, px, py).resize((500, 700), Image.Resampling.LANCZOS)
    save_webp(thumb, BELL / name.replace(".webp", "-grid.webp"), 80)

for name, target in zip(DISC, ("disc-day.webp", "disc-night.webp"), strict=True):
    source = Image.open(BELL / name).convert("RGB")
    disc = source.resize((960, round(source.height * 960 / source.width)), Image.Resampling.LANCZOS)
    save_webp(disc, BELL / target, 80)
