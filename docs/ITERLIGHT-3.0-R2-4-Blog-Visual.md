# ITERLIGHT 3.0 · R2-4 Blog 公开站视觉 / 体验改进与原创字标候选

日期：2026-12-25（Asia/Shanghai）｜范围：Blog 公开站；过程区 `work/iterlight-3.0/r2/blog-visual/`  
完整报告（含全部命令输出、前后截图索引与字标判断）：`work/iterlight-3.0/r2/blog-visual/REPORT.md`。  
状态：**本地完成与验证，未 commit / 未 push / 未部署；未改 `hugo.toml` 品牌槽位、正式 Logo / H1 / 原画、内容与工具目录。字标 4 套仅为候选。**

> **后续状态（2026-12-26）**：本报告的 7 个视觉修复已提交（Blog `2229c769`）并随发布上线；文中「未 commit/未部署、未改槽位」是当时状态。之后所有者允许使用本地模型服务并选定 ANIREEAL 风格，主控真实生成并应用了四个角色插画槽位（`ilAboutStudy` 原抽象习作保留）；字标 4 套仍是未上线候选。最新艺术记录见过程区 `work/iterlight-3.0/r2/art/R2-5-EXECUTION-REPORT.md`。
>
> **字标进展（2026-12-26 稍后）**：所有者另行确认了 C1 英文星轨 + B2 抽象中文几何标识（独立品牌包，非本文四套候选）；四套旧候选未采用。新字标接入与实测见 [ITERLIGHT 3.0 C1+B2 品牌接入记录](ITERLIGHT-3.0-C1-B2-Brand-Integration.md)。

## 1. 真实看到的三个问题（已修）

- **CMC 项目长文在 390 整页横向溢出**（实际量测 `documentElement.scrollWidth − clientWidth`）：
  `problem-01/问题一/` +117px（507 vs 390；两条超宽行内 KaTeX）、`problem-02/问题二/` +148px（538；宽表仍把页面撑宽）、`problem-03/问题三/` +247px（637；宽表）。这是 2.6 报告登记的既有移动端溢出。
- **首页 901–1599px**：`il-hero-art-credit`（如 1440 日/夜 [1241..1392, 776..803]）被 fixed `il-quick-nav` 上按钮 [1368..1408, 794..834] 压住 24×9px，右缘「光」被切；960–1440 扫描均重叠。
- **关于页 1440**：`il-about-lead`（27em）把一句话折成「…原创角色设 / 定。」，在「设定」中间断词；1156、820 同类。

## 2. 改动（最小、只碰允许文件）

- `layouts/projects/single.html`：项目顶层页与嵌套长文的内容表用读本同款 `replaceRE` 包成 `<div class="table-scroll" role="group" aria-label="数据表" tabindex="0">…</div>`（Chroma 行号表带属性，不误包）。
- `assets/css/iterlight/50-workshop.css`：项目文档 `.il-detail-body .table-scroll` 为 `width:100%; max-width:100%; overflow-x:auto; overscroll-behavior-x:contain; contain:paint;`，内部 `table` 复位为 `display:table; width:100%; max-width:none; margin:0; overflow:visible`；`.il-detail-body .katex.il-katex-wide` 为 `inline-block; max-width:100%; overflow-x:auto; overflow-y:hidden;`。
- `assets/js/project-scroll.js`（新）+ `layouts/_partials/iterlight-head.html`（只对 `Section=projects && Kind=page` 以 `resources.Get | minify | fingerprint` + `defer` 外链，文案用已有 `i18n "ilScrollRegion"`）：仅给**比所在文本列更宽**的 `p/li/dd/blockquote > .katex` 加 `.il-katex-wide`、`tabindex=0`、`role=group`、`aria-label`；字体就绪 / load / resize / ResizeObserver 重测；普通行内公式不加类。无 JS 时此兜底不生效（表格包裹为服务端输出，无需 JS）。
- `assets/css/iterlight/20-home.css`：`@media (min-width:901px) and (max-width:1599px) { .il-hero-art-credit { right: calc(var(--il-hero-pad) + 56px); } }`，让图注避开右侧快捷控件栏。
- `assets/css/iterlight/60-about.css`：`.il-about-lead { max-width: 34em; text-wrap: pretty; }`（其余不变），1440 整句一行；390/320 在词意边界换行。
- 未改 `hugo.toml`、`themes/`、`content/`、`course-chapters/`、`tools/`、`static/`、`i18n/`；未 commit。

## 3. 实测结果

- `hugo --minify --gc --cleanDestinationDir`：exit 0，119 pages，16.3s；产物 10 个 `table-scroll`（problem-01）、`project-scroll.min.*.js` 已引用。
- `node scripts/check-css-split.mjs`：exit 0，扫 104 HTML / 检查 88 页（home 1、旧功能页 1、跳过 16 重定向），所有 bundle 符合页族。
- `node scripts/check-reader-chrome.mjs`：51/51（89 页）；`node scripts/check-motion.mjs`：24/24；`node scripts/check-consistency.mjs`：通过。
- 前后矩阵各 96 态（12 路由 × 1440×900 / 1156×603 / 820×1180 / 390×844 × 日 / 夜）：全部 `pageOverflow=0`、`pageErrors=0`、已发布路由 console error 0；仅草稿 `post-tone` 的 Giscus 外部 404（前后相同，非本轮引入，非公开页）。before/after 布局指标 diff 只有 about 的 `docHeight`（1440 2833→2794 等），其他 header/h1/hero/facts/indicator 全同。
- 项目 70-run 矩阵（7 项目路由 × 320/390/820/1156/1440 × 日/夜）：**issues 0**；390 下 p1/p2/p3 = 10/8/12 个包裹，5/6/4 个实际可滚；滚轮/设置 scrollLeft 生效、wrapper 全部可聚焦语义；390 p1 标 2 条、p3 标 1 条宽行内公式（320 p1 4 条；≥820 0 条）；`unmarkedWide=0`。
- 首页 credit：修复后 1440 为 [1241..1336] 与 quick-nav 左缘 1368 留 32px；861–1600 共 16 个宽度扫描 `creditQnOverlap=false`、`brandNavOverlap=false`、`navToolsOverlap=false`。
- 读本 TOC 收起后中心：1440=720、1156=578、1024=512（误差 0，未回归）；Aa 面板、代码「复制→已复制！」、公式选择复制、目录抽屉、菜单 popover/Esc 焦点、搜索中英查询/键盘/Esc、无 JS 首页、减弱动态探针均通过。
- 前后对照图：`evidence/compare-home-credit-1440.png`、`compare-home-credit-1156.png`、`compare-about-lede-1440.png`、`compare-p1-formula-390.png`、`compare-p1-table-390.png`、`compare-p2-table-390.png`、`compare-p3-table-390.png`。

## 4. 原创「迭光 / ITERLIGHT」字标候选（4 套，仅候选）

位置：`work/iterlight-3.0/r2/blog-visual/wordmarks/`；联系表 `../contact-sheet.png`（1640×1741 真实渲染），隔离预览 `../preview.html`（模拟首页日/夜 hero、480/300/180/104px 实宽、30px 高页眉缩略、currentColor 三底、无图降级）。

| 编号 | 名称 | 文件目录 | 结构记忆点 / 判断 |
|---|---|---|---|
| D1 | 折光切面 PRISM CUT | `d1-prism-cut/` 1700×360 | 上升对角切面把「迭光」切开，下半错位 13 单位并换蓝/酸绿；三根斜向光谱片引向 Archivo 800 ITERLIGHT。结构最干净、读字顺；30px 高会糊（缝约 1px）。**推荐与 D4 一起先看** |
| D2 | 光栅层 RASTER STRATA | `d2-raster-strata/` 1660×390 | 「迭光」5 条 55 高/7 缝光栅带，各带横移 0/12/−8/18/4，中带换色；英文保持完整。最像光栅、动势强，但小尺寸碎成条码，只宜大尺寸 campaign。 |
| D3 | 折纸日轮 FOLDED SOL | `d3-folded-sol/` 1180×600 | Noto Serif SC 900「迭光」压双色折纸日轮（斜折线过圆心；日粉/橙，夜粉/紫）+ .16em 字距 Archivo 600。最有编辑/和风海报差异，但 390 宽整版约 198px 高、英文行约 52px 字高，只能大标题，不合适页眉。 |
| D4 | 双镜错版 DOUBLE LENS OFFSET | `d4-double-lens-offset/` 1240×470 | 双透镜环线稿（r=86×2 + 中心色点）+ 压窄 14%「迭光」+ (−15,+10) 第二色副版 + Archivo 800 宽字距 + 细线。最稳、最连续、72px 仍可读。**最值得作为首选候选提交** |

每套 `primary-light.svg` / `primary-dark.svg` / `primary-mono.svg`（currentColor）+ `wordmarks/generate.py`（仅标准库确定性生成，4 套 12 文件）、`extract-glyphs.py`（从站内 OFL 字体抽轮廓，需要已安装 fontTools；`glyphs.json` 已随附）、`build-preview.py`、`README.md`（设计/语义/降级/许可/尺寸判断）。SVG 含 `<title>`/`<desc>`、`role="img"`、`aria-labelledby`、`<g aria-label>` 与命名 `clipPath` / `<use>`。30px 高全锁版对四套都偏小：若真进页眉需再做简化紧凑子标 + 纯文字回退，本轮未做；**未改正式站品牌槽位**。预览页只读引用站内正式原画作背景（未复制/修改）。

## 5. 未验证

Firefox/Safari、真实触屏/读屏（NVDA/VoiceOver）、真实设备、真实用户性能字段、axe 全页扫描均未做；`project-scroll.js` 无 JS 时宽行内公式兜底不生效（已知边界）。其余见过程区 `REPORT.md` 第 7 节。
