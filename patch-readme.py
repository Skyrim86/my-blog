import io
p = 'docs/course-collection/README.md'
t = io.open(p, encoding='utf-8').read()

old = "| `layouts/_shortcodes/details.html` | 读本可折叠提示块（Goldmark 默认不渲染裸 HTML） |\n"
assert old in t, 'details row missing'
t = t.replace(old, "")

marker = "## 历史内容\n"
assert marker in t
shots = ("## 截图\n\n"
         "`screenshots/` 只留当前版式的六张（旧版 catalog 折叠卡、读本逐章截图等已于 2026-12-09 清掉，"
         "它们展示的界面已不存在或与现在一致）。要重拍：`bash scripts/preview.sh` 起预览，按 1440×950 / 390×844 截整页。\n\n"
         "| 文件 | 内容 |\n| --- | --- |\n"
         "| `desktop.png` / `mobile.png` / `dark.png` | 课程库首页（浅色桌面 / 手机 / 深色） |\n"
         "| `course.png` / `course-mobile.png` | 单门课的课程主页（桌面 / 手机） |\n"
         "| `review.png` | 候选资源审核页 |\n\n")
t = t.replace(marker, shots + marker)
io.open(p, 'w', encoding='utf-8').write(t)
print('README updated')
