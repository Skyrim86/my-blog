# 鱼跃成鸟 · 换场精灵来源

`assets/js/folio-ritual.js` 使用的两枚首页换场光体，不放进 `static/` 的说明文件（避免被当成公开页面资源）。

- 来源：`work/样张/background-living-20261217/assets/sprite-goldfish.png`、`sprite-firebird.png`（2026-12-17 背景样张 02 的项目自制／生成光体，原稿留在过程区）。
- 落点：`static/bell/ritual/sprite-goldfish.webp`、`sprite-firebird.webp`。只用两张光体，不引入样张的 HTML、HUD、音效或全局快捷键。
- 处理：Pillow 裁掉四周纯黑留白，长边缩到 576px；按亮度从黑底提取 alpha（alpha = max(r,g,b)，颜色对黑底反预乘），存 RGBA WebP（quality 60，alpha_quality 64，method 6）。处理脚本与参数在 `work/样张/folio-living-20261219/agent-effects/optimize-ritual-sprites.py`。
- 实测：`sprite-goldfish.webp` 576×497，54,246 B；`sprite-firebird.webp` 576×564，61,908 B；合计 116,154 B（113.4 KiB），预算 120 KB 以内。
- 合成：透明底可直接普通 alpha 叠在深色换场幕布上；`50-effects.css` 只给 img 加按 alpha 轮廓的 `drop-shadow` 暖光。不要换成不带 alpha 的黑底图。
- 加载：只在首页主题钮 `pointerenter` / `focus` 时预热；未预热或失败不改变主题切换，退出现有 View Transition / 直接切色。`prefers-reduced-motion`、粗指针、saveData、隐藏页不播放。
