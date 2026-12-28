# 博客体检与性能优化（2026-12-28）

范围：`my-blog` 公开站。**不下线任何内容、不改课程/审阅证据、不改主题、不改公开 URL。**
状态：已提交并推送到 `origin/main`。过程证据（脚本、前后截图、日志、性能 JSON）在仓库外
`../../work/health-check-20261227/`，不入库。

工作区已有 7 个他处改动（`docs/ITERLIGHT-2.7-Acceptance-Report.md`、`docs/course-collection/**`、
`tools/course-catalog/test_quality_gate.py`）与 1 个领先 `origin/main` 的本地提交 `a73d7ff1`（其说明写
“未 push / 未部署”）。它们均未纳入本轮，也没有被改写。

## 1. 结果摘要

| 项目 | 改前 | 改后 | 变化 |
| --- | ---: | ---: | ---: |
| 干净构建产物（raw） | 84,702 KB / 762 文件 | 77,135 KB / 1,099 文件 | **−7,567 KB（−8.9%）** |
| 干净构建产物（gzip-6 全文件合计） | 54,795 KB | 50,808 KB | **−3,987 KB（−7.3%）** |
| 读本图片（`public/images/course-reader/`） | 291 张 PNG，20.24 MB | 648 张 WebP，15.85 MB；原 PNG 不再发布 | PNG 退出产物 |
| 普通页面的独立请求（课程目录 / 关于） | 23 / 27 | 20 / 24 | 各少 3 个 |
| 读本 `lesson-01` 冷滚动全页（桌面 / 手机） | 5,274 / 5,274 KB | 3,317 / 3,062 KB | **−37.1% / −41.9%** |
| 读本 `lesson-10` 冷滚动全页（桌面 / 手机） | 7,459 / 7,459 KB | 6,005 / 5,112 KB | **−19.5% / −31.5%** |
| 冷构建耗时（`resources` 为空） | 11.99 s | 21.75 s | +9.8 s，仍远低于 CI 10 分钟超时 |

访客侧读本图片字节：`lesson-01` 桌面 2,855 → 900 KB（−68.5%）、手机 → 645 KB（−77.4%）；
`lesson-06` 869 → 300 / 200 KB；`lesson-10` 3,332 → 1,885 / 993 KB。以上为同机 headless Edge
冷缓存、单次桌面 1440×900 / 手机 390×844 的 CDP 传输字节；全页读数含滚动触发的懒加载。
LCP 单次读数在毫秒级波动，不把它当收益；CLS 前后一致，未新增控制台错误或失败请求。

## 2. 改动

### 2.1 读本图片（最大收益）

- `layouts/_partials/reader-figure.html`：保留源 PNG 为唯一出处，构建期另出无损 WebP：
  原尺寸（仅对 ≤ 2,000,000 像素者）与 720 / 1080 宽档；只有比原 PNG 更小的候选才进入 `srcset`。
  3 张画布导出图（2 张 8000×4500、1 张 1830×1230）跳过原尺寸重编码，以免 CI 编码 OOM。
- 输出 `<img src="最大 WebP" srcset="…" sizes="…">`；原 PNG 回退不再随公开产物发布
  （整站主视觉本来就要求 WebP）。GIF / SVG / JPEG 按原样输出；GIF、SVG 不动。
- `width` / `height`、`alt`、`loading="lazy"`、`decoding="async"`、图注及练习内嵌图链路保持。
  源 PNG、课程清单、审阅文件与哈希均未改动。
- 验真：288 张原宽 WebP 与源 PNG 逐像素比对，**277 张 RGBA 完全一致**；其余 11 张是同一透明底
  R 标志的不同章节副本，只有 `alpha=0` 像素下被 WebP 置零的隐藏 RGB 有差异，Alpha 与可见像素
  全同（0 个可见差异）。54 次读本图片路径请求（桌面 + 手机）均未回退 PNG。

### 2.2 字体样式表

- `tools/iterlight/subset-fonts.py` 现在一次生成完整的 `static/fonts/iterlight/fonts.css`：
  原 CJK `unicode-range` 声明 + 原拉丁 `@font-face`，不再生成 `fonts-cjk.css`，也没有 `@import`。
  现有字体二进制未重编码，字形覆盖未变。
- 每页字体 CSS 从 2 个串行请求变为 1 个；浏览器实测 `fonts.css` 内 `@import` 数为 0。
- 同步更新了 `docs/ITERLIGHT-Visual-Identity-and-Design-System.md` 与 `tools/iterlight/README.md`。

### 2.3 搜索落地脚本按需加载

- `assets/css/search-landing.css` 的 571 B 规则并入全站已加载的 `assets/css/quick-nav.css`，
  不再单独外链。
- `assets/js/search-shortcut.js` 读取 `data-landing-src`，只在 URL 有 `find` 时注入
  `search-landing.js`；`home.html`、`iterlight-head.html`、`extend_head.html` 传入资源地址，
  `baseof.html` 删除了无条件 CSS/JS 外链。
- 浏览器实测：普通页面 0 次 `search-landing` 请求；带 `?find=…&hit=…` 的落地页仍能加载并
  标记 1 个命中块与目标块。

### 2.4 主题/音乐静态脚本

- `static/bell/tone.js` → `assets/js/tone.js`，`static/bell/tracks.js` → `assets/js/tracks.js`；
  `layouts/home.html`、`layouts/baseof.html`、`layouts/_partials/music-scripts.html` 统一用
  `resources.Get | minify | fingerprint` 输出 `tone.min.<hash>.js`、`tracks.min.<hash>.js`、
  `music.min.<hash>.js`，带 SRI，删掉 `?v=05` / `?v=06` / `?v=iterlight22` 三套手工版本。
- 冒烟：主题按钮 light → dark → light 切换成功、`aria-pressed` 同步；`window.blogTracks`
  仍为 6 首，页脚音乐按钮可打开 shadow DOM 播放器面板。
- 同步更新了 `AGENTS.md`、`docs/architecture.md`、`docs/features.md`、`docs/site-foundation.md`、
  `assets/css/view-transition.css` 中对应的现行路径说明；旧验收/回看文档保持原貌。

## 3. 删除清单

### 3.1 已删除的受版本控制文件（35 个，约 2.46 MB）

删除前对运行时模板、脚本、样式、工具与测试做了引用核对（含动态拼接与 `resources.Match`）：

- **旧效果/导航脚本（6）**：`assets/js/room-nav.js`、`folio-tide.js`、`folio-garden.js`、
  `folio-ritual.js`、`home-almanac.js`、`theme-fade.js`。
- **旧版式样式（6）**：`assets/css/folio/{00-tokens,10-chrome,20-base,25-home,50-effects}.css`、
  `assets/css/extended/20-theme-fade.css`。
- **旧 `assets/bell/` 整组（5）**：`almanac.css`、`decks.css`、`home.css`、`preview.css`、
  `room-nav.css`。
- **`static/bell/` 中已无入口的旧装饰与脚本（18）**：`bell-emblem.webp`、`rose-emblem.webp`、
  `day-desk{,-grid}.webp`、`day-fine{,-grid}.webp`、`fix-table{,-grid}.webp`、
  `night-fine{,-grid}.webp`、`scene-quay-{day,night}.webp`、`gallery.js`、`sample-cards.js`、
  `navigation.css`、`surround.css`、`translation.css`。
- **根目录旧离线脚本（1）**：`static/bell-offline.js`；另 `static/fonts/iterlight/fonts-cjk.css`
  随字体合并删除，`static/bell/tone.js` / `tracks.js` 移入 `assets/js/`（不算净删）。
- **保留**：`assets/css/folio/{30-courses,40-directories}.css` 与 `interlinear.css`（`/toolbox/`
  仍在使用）；`static/bell/` 的 `disc-{day,night}.webp`（`tone.js` 动态拼接）、歌词/主题/公式脚本；
  根 favicon/OG/验证文件、角色素材、课程 PNG、PDF、证据归档全部保留。所有删除都可在 Git 历史恢复。

### 3.2 可再生缓存

删除并让流程重新生成：`public/`、`resources/`、`.cache/`、`.pytest_cache/`、`.ruff_cache/`、
9 个 `__pycache__/` 目录、`.hugo_build.lock`。重建后 `public/` 75.3 MB，`.cache/knowledge/` 由
`prepare-knowledge.mjs` 重新生成。`.course-studio/`（含 13.3 MB 备份）、`.zcode/`、
`data/vaultpreview.json` 未删。

### 3.3 明确保留的大文件

`docs/` 约 162 MB（课程审阅/批准证据与交付物）、`static/downloads/` 两份 PDF 约 20.7 MB、
`data/reader-1801sc-text.json` 约 18.8 MB（仍被旧读本模板/导入器引用，且属历史课程，需单独立项）、
`static/iterlight/art/` 角色与回滚素材、`assets/images/course-reader/` 源 PNG ~20.24 MB（出处证据）。
重复课程图（如 11 份相同的 R 标志）按章节名分别被引用，未直接删副本。

## 4. 验证

- 干净冷构建：`hugo --minify --gc --cleanDestinationDir`，exit 0，119 pages / 104 HTML / 1099 文件；
  `resources` 从空开始，983 次图片处理，21.75 s。热缓存重跑约 3 s。
- `report-size.sh`：全过，整站 raw 77,134 ≤ 86,016 KB、gzip 50,808 ≤ 57,344 KB；单页最大
  100 KB gzip / 1,417 KB raw；搜索 123 / 266 / 459 KB 对 160 / 320 / 512 预算。
- 阻断检查全部通过：`check-consistency`、`check-i18n`、`check-css-split`（104 HTML，88 检查页）、
  `check-search`、`check-links`（14,500 条，0 坏链；2 条既有 lesson-09/11 锚点警告，非本轮引入）、
  `check-reader-chrome`（51/51）、`check-reader-outline`（31 章）、`check-motion`（29/29）、
  `check-prose`、`check-seo`、`check-content-dates`、`check-katex-pairing`、`check-frontmatter.sh`
  （52 文件）、`check-sections.sh`（31）、`check-tags.sh`（6）、`check-course-catalog`、
  `check-textbooks`、`check-cards`、`check-deck`、`check-knowledge`、`check-editor-schema`、
  `check-math-syntax`、`check-math-katex`（52 文件 / 6,774 数学区）、`gen-cards cs --check`。
- 测试：`python -X utf8 tools/test_content_pipeline.py` 4/4 通过。`node --test tools/admin/test/*.test.mjs
  tools/studio/test/*.test.mjs` 为 **81 通过 / 4 失败**；4 项全是已知的本机 CourseForge 桥接环境
  缺模块（`.venv` 报 `No module named courseforge`），与 `docs/ITERLIGHT-3.0-C1-B2-Brand-Integration.md`
  记录的既有失败一致，本轮未改其代码、无新增失败。
- 浏览器冒烟（headless Edge，本机静态服务器）：首页、课程目录/课程页、`lesson-01`、`lesson-06`、
  `lesson-10`、关于、搜索、项目，桌面/手机与日间；全部 0 page error / 0 失败请求、无横向溢出。
  另测了搜索落地页、主题开关、音乐面板、无 JS 首页、读本图选型与图注公式。
- 未覆盖：Firefox/Safari、真实移动设备、真实屏幕阅读器与线上真实用户字段（CrUX/Lighthouse 实测）。

## 5. 推送与部署入口修复

站主确认后，本轮以 `cafd9e60 perf(blog): optimize reader media and prune unused assets` 提交并推送
`main`（同时带上既有的本地提交 `a73d7ff1` 品牌字标接入）。另一会话的 7 个未提交改动在推送前
临时 stash、推送后恢复，未纳入提交。

首轮 CI 的校验、构建与 Pages 部署成功，但部署后的「线上入口检查」仍硬编码检查已移动的
`bell/tracks.js`、`bell/player.js` 与已删除的 `bell-offline.js`，因此失败。修复：`.github/workflows/deploy.yml`
改为核对当前稳定入口，并从线上首页解析本次指纹 JS/CSS 的 URL 逐一请求 200；以后脚本改名或
内容变化不再让入口检查失效。

上线后建议用真实浏览器/线上缓存再复查一次读本图片的选型与 CDN 压缩表现。
