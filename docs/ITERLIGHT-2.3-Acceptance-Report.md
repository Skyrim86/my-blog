# ITERLIGHT 2.3 — 实施与验收

日期：2026-12-22（Asia/Shanghai）。2.3 在 2.2 的公开站、读本、音乐与 Studio 结构上
继续：新双透镜角色主视觉（官方 Codex 内置 `image_gen`，ChatGPT Plus 额度）、读本 PDF
归属修复、全站搜索去噪、音乐状态机、读本固定控件遮挡修复、暗色首屏图片按需加载、
Studio 课程预览与艺术资源/主题面板、CourseForge 可移植性与 Image Studio 4.0.0 合规重构。
规范仍以 [Visual Identity & Design System](ITERLIGHT-Visual-Identity-and-Design-System.md)
为准；上一轮见 [ITERLIGHT 2.2 Acceptance Report](ITERLIGHT-2.2-Acceptance-Report.md)。

## 1. 品牌艺术：官方 Codex / Plus，不是旧订阅接口

- 新首屏与关于页：司昼《昼棱镜 · 潮光》、司夜《夜棱镜 · 静潮》、抽象《双透镜习作》，
  均由**官方 Codex CLI v0.153.0** 的内置 `image_gen`（`gpt-6-astra` 会话、ChatGPT Plus
  登录）生成。原图 1536×1024 PNG，在过程区 `work/iterlight-2.3/codex-art/`；站点使用
  `static/iterlight/art/{mio-day-r3,celeste-night-r3,double-lens-study}-{560,840,1536}.webp`。
  原图 SHA-256：`da4e687d…`（昼）、`f609ef26…`（夜）、`1e5285da…`（抽象）。
- 登录凭据最初是 12 月 13 日刷新的旧 token，订阅字段停在 11 月 9 日，Codex CLI 对模型
  返回 `model_not_in_accessible_catalog`。用户确认已续订；通过官方 `codex login
  --device-auth` 刷新后，id_token 显示 Plus 有效期为 2026-12-13 至 2027-01-13，
  `gpt-6-astra` 可用。随后三次内置 `image_gen` 成功。未使用 API Key、未走 CLI/API 回退。
- 审计发现旧 Image Studio 3.1 的 `studio_generate` 走未公开的 `chatgpt.com/backend-api/
  codex/images/*` 订阅接口。审计形成前已有 4 次真实调用（4/5 预算），产生 4 张预审
  原图（另有 13:09 的一张更早预审夜图）；**这些候选没有部署、不追认为合规**，仅保留在
  过程区作为失败路径证据。旧图（2.2 的
  《向日面》《夜棱镜回望》与第一轮关于页双联）也保留归档，但不再用于当前首页/关于页。
- 视觉：两张横幅均以右侧半身、身后大透镜、斜向折光与左侧留白构成双联；日间暖纸白 +
  青蓝日轮 + 黄/橙/粉，夜间午夜蓝/茄紫 + 冷青/玫红/紫罗兰。关于页改为 3:2 双联，下方
  增加《双透镜习作》（两枚透镜、三条折光、酸橙绿中心点；不是数据图表）。OG 源改用新
  司昼图并重渲染。首页/关于页 1440 亮暗、390 移动截图见过程区
  `work/iterlight-2.3/screens/r3-final-*.png`。

## 2. 读本、搜索、音乐与无障碍

- **读本 PDF**：`reader-search.html` 的 `partialCached "reading-controls.html"` 未按课程
  分 key，首个课程的 Aa 面板被所有课程复用；已加 `course:<courseId>` key。控件只取本课程
  资源顺序中第一个 `kind: download` 且 `status: published` 的资源，无 published 不回退。
  新增 `tools/course-catalog/test_reader_pdf.py`：90 HTML 中 19 条课程 PDF 链接、17 个
  公开章节 Aa 面板全部属于本课程且目标存在；`python -X utf8 tools/course-catalog/
  test_reader_pdf.py` 通过。
- **全站搜索**：`search-rank.mjs` / `fastsearch.js` / `search-landing.js` / `reader.js`
  统一原子课程号、子句/词/部分命中分层、Fuse 回退与英文词边界/有限复数/前缀规则；
  高亮与排序共用 `findHighlights`；修复分片缓存后合并 docs 的旧问题。`STAT 501` 从 20 条
  噪声（5 回归 + 15 无关）收为 5 条全回归；`STAT 510` 20→14 条全 TSA。新增
  `scripts/check-search-fix.mjs`：55/55；`check-search-engine.mjs` 17/17；
  `check-search.mjs` 常用查询 Top 3 8/8；浏览器搜索回归 48/48。
- **音乐播放器**：统一 `mediaPhase` 状态机（loading/buffering/unknown/error/ended/
  blocked/playing/paused），修复 `data-now` 永远“正在播放”、图标只看 `audio.paused`、
  跨页续播首帧从 0 开始、未知时长/不可 seek 响应被误报为缓冲等问题；新增状态 i18n 与
  disabled 进度条样式。本地真实 Edge 回归 55/55；2.2 现有音乐回归 71/71（其证据由
  `work/iterlight-2.3/music-fix/` 归档）。
- **读本固定控件**：基线在 1024/1280/1366 宽度用底部固定条盖正文（1024 重叠约 152px）。
  已把 901–1439px 的 `.reading-controls` 改为右侧 40px 竖轨并给 `.reader-shell` 留 64px
  gutter；1440+ 保留底栏，≤900 原移动规则不变。`overlap-probe.cjs` 在 1024/1280/1366/
  1440/768/390 六宽度 `hitCount:0`。主题切换用 `evaluate` 直接点击时 scrollY 保持
  1400；旧“1400→939”是 Playwright `locator.click()` 自动滚入非 sticky 顶栏的探针伪影。
- **主题切换**：`tone.js` 为快速连点排队，并在第一段 commit 后处理第二意图；同一 JS task
  内两次 click 现在回到起始主题且无 pageerror。`ready.catch` 吸收被 skip 的 transition。
- **可访问性**：给普通 div 的 `aria-label` 补 `role="navigation"`/`role="group"`；阅读
  设置、目录关闭、向下浏览等可见文字进入可访问名；修复 `sr-only` 在 ITERLIGHT CSS 中
  不存在导致文字外露的问题（改用 `.il-sr`）。语录译文开关补回按钮/提示/译文样式。
  axe-core 4.14.1 基线 44 上下文 0 violations；修复后 9 个关键状态复验 0 violations，
  且无 `aria-prohibited-attr` / `label-content-name-mismatch` 的 incomplete。仍有大量
  `color-contrast` incomplete（KaTeX/渐变/图片底），不宣称全量对比度通过。
- **Studio 移动导航**：390 下 tab 条由隐藏滚动条改为细滚动条；`activateTab` 自动把
  当前 tab 滚入视口。实测 390 点击艺术/主题后 active tab 可见、无整页横向溢出。

## 3. 性能（同场 3 次中位数，Edge 159，cache disabled）

基线为冻结的 `9c9fc2e9` 构建；当前为最终构建。脚本为
`work/iterlight-2.2/baseline/measure.cjs`，数据 `work/iterlight-2.3/perf-baseline.json`
与 `perf-current.json`。12 条路由 × 3 次，36/36 成功。

| 路由 | LCP ms 基线→当前 | CLS 基线→当前 | 传输 KiB 基线→当前 | 请求数 基线→当前 |
|---|---|---|---|---|
| home-light | 116→132 | 0→0 | 1784.96→1779.81 | 20→20 |
| home-dark | 128→132 | 0→0 | 2356.96→1771.07 | 22→20 |
| courses | 108→124 | 0→0 | 803.09→810.57 | 20→20 |
| tsa-course | 100→112 | 0→0 | 1506.29→1514.47 | 20→20 |
| tsa-lesson-01-light | 284→412 | 0→0 | 1903.04→1918.88 | 25→25 |
| tsa-lesson-01-dark | 284→324 | 0→0 | 1903.04→1918.88 | 25→25 |
| library | 96→100 | 0→0 | 798.22→806.65 | 20→20 |
| search | 76→80 | 0.06→0.06 | 800.82→810.18 | 18→18 |
| projects | 128→140 | 0→0 | 816.33→823.82 | 20→20 |
| about | 100→112 | 0→0 | 1189.16→1008.94 | 22→23 |
| mobile-home | 112→120 | 0→0 | 1581.92→1578.23 | 20→20 |
| mobile-reader | 440→492 | 0→0 | 1903.04→1918.88 | 25→25 |

- 稳定收益：暗色首页不再下载不显示的日图与重复夜图，传输 −24.9%（−585.9 KiB）、请求
  22→20；关于页在刷新 CJK used 字形覆盖后不再拉 `NotoSansSC-VF-extra.woff2`，传输
  −15.2%。其他页面的 ±1% 级字节变化来自新字体子集/艺术文件，CLS 全部为 0。
- LCP 在本机波动明显（尤其读本/移动读本，历史也在 400–980ms 区间波动）；本轮读本
  LCP 中位数没有改善，不能宣称 LCP 全面变快。传输、请求、CLS 与暗色首屏是稳定读数。
- 字体：`tools/iterlight/subset-fonts.py` 已按新文案/新资产说明重新生成
  `static/fonts/iterlight/*-VF-{used,extra}.woff2` 与 `fonts-cjk.css`；`report-size.sh
  --fresh` 通过（整站 43,888 KB raw / 26,953 KB gzip；单页最大 848 KB raw / 74 KB gzip；
  搜索最坏 249 KB gzip ≤ 280 KB）。

## 4. ITERLIGHT Studio 与工具

- **课程预览修复**（报告 `work/iterlight-2.3/studio-preview-fix.md`）：课程 tab 预览栏
  重新可见，支持 `/courses/`、课程主页、逐章 `/courses/<course>/lesson-XX/` 与关于页；
  父页标注“已保存版本 · 未含未保存改动”；课程子进程停止后 1.19s 内显示离线，重启后
  重试恢复；`server.py` 的 `git_status` 改用 `porcelain=v1 -z` 原始解析，修掉首字符丢失；
  非嵌入模式 `publishDisabled` 隐藏旧发布表单；409 用持久条替代只消失的 toast。
- **艺术资源 / 主题面板**（报告 `work/iterlight-2.3/studio-art-theme.md`）：新增 `#art`
  只读资产面板（实时扫描真实文件，35 项已发布、21 项检出引用；候选只出安全占位，不返回
  路径/哈希/缩略图）；新增 `#theme` 面板，可保存/回滚 `hugo.toml` 的
  `[params.appearance]` 现有字段（版本冲突、白名单、备份、Hugo 构建校验、失败回滚）。
  当前 `hugo.toml` 无 diff；主题写入仅影响走 PaperMod head 的旧页，新 ITERLIGHT 首页/
  关于页角色图与 CSS 令牌仍只读（需改模板/CSS，不在本轮授权范围）。
- **测试**：`node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs`
  65/65；`python tools/course-studio/test_store.py` 11/11；`git diff --check` 通过。
- **CourseForge**：`tests/test_mcp.py` 的 stdio 测试从 PATH 依赖改为
  `sys.executable -m courseforge`，全量 155 passed；本地提交 `2b6c01f`，未推送。
- **Image Studio 4.0.0**：旧 OAuth/Codex 私有路由删除，官方 `studio_generate` 改走
  `api.openai.com/v1/images/{generations,edits}`，读取 DSH `OPENAI_API_KEY`，无 key 时
  联网前失败；无 `unitCosts` 时即使 autoGrant 也等“确认本次费用”；修复预检扣预算、
  reconcile 字段丢失、resolve/release 门禁、参考图强校验、403/401/429 分类等。
  `node --test tests/*.test.mjs` 115/115；`node tests/ui/build.cjs --check` 通过；
  本地提交 `ebd1c0d`，未推送。已重载 DSH 插件；没有真实 API 调用，旧 4 次调用记录
  保留为历史事实。

## 5. 验证命令（本轮最终复跑）

```bash
hugo --minify --gc --cleanDestinationDir          # 105 页
node scripts/check-consistency.mjs
node scripts/check-i18n.mjs
node scripts/check-links.mjs
node scripts/check-search.mjs
node scripts/check-search-engine.mjs
node scripts/check-search-fix.mjs
node scripts/check-css-split.mjs
node scripts/check-content-dates.mjs
node scripts/check-textbooks.mjs
node scripts/check-prose.mjs
node scripts/check-seo.mjs
node scripts/check-math-katex.mjs
bash scripts/report-size.sh --fresh
node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs
python tools/course-studio/test_store.py
python -X utf8 tools/course-catalog/test_reader_pdf.py
```

以上均 exit 0。另：CI 的 54 项 Node 测试、4 项内容管线 Python 测试、标签/front matter/
sections/KaTeX 配对检查、公式真检（52 文件、6774 数学区）、视觉审计 56 张站点截图、
音乐 55/55、搜索浏览器 48/48、axe 关键状态 0 violations 均通过；`work/iterlight-2.3/
visual-audit.md`、`studio-audit.md`、`image-tool-audit.md` 记录审计原始发现与限制。

## 6. 保护与未完成

- `content/`、`course-chapters/`、既有 `data/`、`themes/`、`hugo.toml` 相对基线
  `9c9fc2e9` 无 diff；新增 `data/art-assets.yaml`（艺术清单）与 9 张 r3 WebP 是唯一
  数据/静态资产变化；`static/iterlight/og-1200x630.jpg` 按新司昼图重渲染。未改真实
  课程/笔记/知识库正文，未改真实 KB。
- 未做：Firefox/Safari；官方 Codex `image_gen` 的逐张 quality/seed/模型参数（内置工具
  不暴露）；真实 OpenAI Images API 生图/编辑（4.0.0 仅离线单测，需用户配置 API 计费）；
  Studio 全量 production build 与全站 44 上下文 axe 复跑（本轮只复验 9 个关键状态）；
  主题面板对 ITERLIGHT 新首页的实时消费（当前只读，需后续模板/CSS 接线）。
- 真实 Plus 额度消耗：三次官方 Codex 会话记录 tokens 23,155 / 55,751 / 16,923；
  不把 tokens 换算成图片张数账单。旧 Image Studio 4 次调用不追认，旧预算仍为 4/5。
- 旧 Image Studio 运行库保留原样；本轮没有删除/改写用户原图、旧 journal 或旧候选。

## 7. 复跑入口

```bash
node work/iterlight-2.3/music-fix/test-music-states.cjs --site my-blog/public --label current
node work/iterlight-2.3/search-browser-check.cjs
node work/iterlight-2.3/overlap-probe.cjs http://127.0.0.1:4313/my-blog /courses/time-series-analysis/lesson-01/ 1024,1280,1366,1440
node work/iterlight-2.3/theme-js-click.cjs
node work/iterlight-2.3/axe-recheck.cjs
node work/iterlight-2.2/baseline/measure.cjs --base=http://127.0.0.1:4313/my-blog/ --out=perf-current.json
```

（`work/…` 为过程区，不随仓库发布；截图、原图、日志与全部 JSON 在 `work/iterlight-2.3/`。）

## 8. 部署记录

- 代码提交：`9f2c7679c4900a6eac1e4d42982e2df62aaa463d`（`feat(iterlight): 2.3 official
  Codex art, search/music/reader fixes, Studio art+theme panels`），已推送到
  `Skyrim86/my-blog` 的 `main`。
- CI：<https://github.com/Skyrim86/my-blog/actions/runs/51002256674> —
  **Deploy Hugo Site to GitHub Pages · success**（push-blog 复核 111s）。
- 线上抽查（2026-12-22 15:41–15:44 Asia/Shanghai）：首页、关于、TSA lesson-01、quotes、
  search 均 HTTP 200；首页含 `mio-day-r3-1536`、关于含 `double-lens-study-840`；TSA
  lesson-01 的 Aa 面板 PDF 指向 `time-series-analysis-notes.pdf`，不含回归 PDF；线上
  搜索浏览器回归 48/48；线上暗色首屏只请求 `celeste-night-r3-1536.webp`（无日图）；读本
  1024/1280/1366/1440 控件重叠 0 命中、主题切换 scrollY 保持 1400；线上音乐点击播放后
  `正在播放` 与 `暂停` 图标/标签一致。证据：`work/iterlight-2.3/evidence/
  search-browser-live.json` 与 `live-check.cjs`、`live-music-check.cjs`、`overlap-probe.cjs`
  的实时输出。
