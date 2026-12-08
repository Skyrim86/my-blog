# 课程资源库维护说明

`/courses/` 是数据驱动的课程资源总览，不再为每门课建 Hugo 子目录。

## 单一事实来源

| 文件 | 角色 |
| --- | --- |
| `data/course-catalog.yaml` | **唯一事实源**：31 门课、分类、主讲义、官方课程、补充资源、审查状态、缺口；末尾 `collections` 为讲义合集/索引 |
| `data/course-catalog.yaml` 的 `collections` 字段 | 讲义合集：独立笔记站、PDF/LaTeX 课程笔记、资源索引；页面底部单独展示 |
| `data/course-catalog.yaml` 的 `zh` 字段 | 可选的中文学习站（作者、类型、访问、限制）；页面显示为「中文学习站」行并加「中文」徽标 |
| `data/course-catalog.yaml` 的 `reader` 字段 | 可选的中文翻译读本（内部 URL）；页面显示为「中文翻译」行 |
| `content/courses/6-042/` | 中文翻译正文：`_index.md` + 10 个章节（全译），`layout: reader` / `reader-chapter` |
| `data/reader-6042.yaml` | 书级元数据：三部分分组、分组导语、“怎么读”三条建议 |
| `layouts/courses/reader.html`、`reader-chapter.html`、`_partials/reader-sidebar.html` | 分组首页、章节页、侧栏、右侧本页目录 |
| `layouts/_partials/reader-search.html`、`assets/js/reader.js` | 读本内嵌章节索引、搜索弹窗、Ctrl/Cmd+K、目录滚动高亮 |
| `layouts/_partials/reader-minutes.html` | 按中文字符数估算阅读时长 |
| `assets/css/courses/reader.css` | 读本专用样式，只在 reader layout 加载 |
| `layouts/_shortcodes/details.html` | 读本可折叠提示块（Goldmark 默认不渲染裸 HTML） |
| `layouts/_shortcodes/note.html` | 注释/解读框；衔接段已改为正文普通段落 |
| `layouts/courses/catalog.html` | 页面模板（读 `hugo.Data`；分类标签页，一次只显示一类） |
| `assets/js/catalog.js` | 分类切换、键盘方向键、URL hash 记忆 |
| `layouts/_partials/catalog-course.html` | 单张课程卡 |
| `assets/css/courses/catalog.css` | 页面样式（只在 `layout: catalog` 时加载） |
| `docs/course-collection/course-resource-manifest.json` | 由 YAML 转出的结构化清单 |
| `docs/course-collection/course-resource-manifest.md` | 由 JSON 生成的可读清单 |
| `docs/course-collection/course-resource-audit.md` | 人工审查报告（候选、抽查、限制） |

## 改一门课

1. 只改 `data/course-catalog.yaml` 对应条目；页面会自动跟随。
2. 重新生成清单：

```bash
yq -o=json '.' data/course-catalog.yaml > docs/course-collection/course-resource-manifest.json
python tools/course-catalog/export_manifest.py
python tools/course-catalog/export_manifest.py --check
```

3. 构建与检查：

```bash
hugo --minify --gc --cleanDestinationDir
node scripts/check-links.mjs
node scripts/check-css-split.mjs
```

4. 若改了链接，更新该课的 `verified` 日期，并在审计报告里补一行证据。

## 页面约束

- 主讲义必须免费、免注册；有邮箱/登录/付费的只能放 `supplements` 或 `zh` 的访问说明里，并写明条件。
- `zh` 只放中文系统讲义/全资料入口；若下载需要公众号/登录，必须在 `access` / `note` 里写明，不能当成免注册主资源。
- `reader` 是 MCS 中文翻译，按源教材 CC BY-NC-SA 3.0 署名与同许可发布；每章必须写清对应章节与原文链接。
- 第三方笔记写作者与原站链接，不转载全文。
- 分类顺序固定：Mathematics & Foundations → Computer Science → Statistics → Machine Learning → Modern AI & Systems。
- 课程卡状态只允许 `ACCEPT` / `ACCEPT_WITH_LIMITATIONS` / `RESOURCE_GAP`。

## 历史内容

2026-12-08 清理了 `/courses/` 下 8 个旧课程包（单变量微积分、回归分析、数值分析、贝叶斯、深度学习、时间序列、金融数学、考研数学一）。原文件在仓库外：

`../work/备份/courses-2026-12-08/`

数学库（`/library/`）的卡片页固定链接在 `/courses/regression-analysis/toolbox/<id>/`，因此只保留了 `content/courses/regression-analysis/toolbox/` 与一个最小父页；这不是课程入口，原课程笔记已移入上述备份。





