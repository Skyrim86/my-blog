# ITERLIGHT 3.0 · C1+B2 品牌字标接入

日期：2026-12-26（Asia/Shanghai）

范围：`my-blog` 公开站的既有品牌位（页眉、首页 H1、页脚、关于页、404）

状态：**本地接入并完成验证；已本地 commit，未 push / 未部署**；过程证据在
`work/iterlight-3.0/brand-integration/`（过程区，不入库）。

## 1. 输入与落地

所有者交付 `ITERLIGHT-C1-B2-brand-kit.zip`（932,640 B；解压副本
`work/iterlight-3.0/brand-kit-input/`）。`SHA256SUMS.txt` 的 10 项全部核对通过；
SVG 字节未改：

| Kit 文件 | 站内文件（`static/iterlight/brand/`） | 字节 | SHA-256 | 用途 |
| --- | --- | ---: | --- | --- |
| `iterlight-day.svg` | `brand-wordmark-day.svg` | 2,685 | `33bdc752…` | 首页 H1、关于页、404 日间完整字标 |
| `iterlight-night.svg` | `brand-wordmark-night.svg` | 2,685 | `15e36776…` | 同三位夜间版；页脚（恒深底） |
| `iterlight-monochrome.svg` | `brand-wordmark-mono.svg` | 2,780 | `aaee7336…` | currentColor 静态素材，当前模板未引用 |
| `iterlight-symbol-day.svg` | `brand-symbol-day.svg` | 757 | `c94d8d50…` | 页眉独立 B2 中文符号日间版 |
| `iterlight-symbol-night.svg` | `brand-symbol-night.svg` | 757 | `ab246975…` | 页眉独立 B2 中文符号夜间版 |

旧 `brand-mark*.svg`、`favicon.svg`、根目录图标、OG 卡与《双透镜习作》原画均
**未改、仍保留**；新字标没有重描、重画路径、旋转、拉伸或调用任何生成模型，没有新增
字体或 JS。五张 SVG 已登记进 `data/art-assets.yaml`（`art.test.mjs` 的来源/许可警告
清零）。

## 2. 接入位与约束

- **页眉**（`layouts/_partials/iterlight-header.html`、`10-core.css`）：原内联
  Double Lens 与可见「迭光」黑签改为独立 B2 中文符号（日/夜 `img`，`alt=""`）+
  `ITERLIGHT` 文本 + `.il-sr`「· 迭光」。符号高 34px；≤860px 为 30px；≤360px 为
  26px。窄栏不再塞完整字标；返回首页链接的可访问名实测为 `ITERLIGHT · 迭光`。
- **首页 H1**（`layouts/home.html`、`20-home.css`）：唯一语义 H1 改由完整日/夜字标
  `img` 承担，`alt="ITERLIGHT · 迭光"`；另置 `.il-sr` 且 `aria-hidden="true"` 的
  DOM 文本 `ITERLIGHT · 迭光`（不重复进入可访问树，供文本提取；无图时回退可见 alt
  文本，实测见下）。桌面（≥861px）宽 `min(440px, 30.5vw)`，始终落在首屏纸质面纱的实底内；
  其余文案、按钮、真实数字、rail 与首屏原画未改。手机（≤860px）宽随内容列，
  390px 实测 314px、320px 实测 244px，未低于约 240px。
- **页脚**（`layouts/_partials/iterlight-footer.html`）：换 `brand-wordmark-night.svg`
  完整字标，宽 `clamp(240px, 22vw, 300px)`，`alt="ITERLIGHT · 迭光"`。页脚始终是
  深墨底（日主题 `#09081D` / 夜主题 `#050416`），故固定 night 配色。
- **关于页**（`layouts/_partials/iterlight-about.html`、`60-about.css`）：右上旧
  Double Lens 改为日/夜完整字标，`aria-hidden="true"`、`alt=""`（与 H1 重复的
  装饰）；宽 `clamp(240px, 22vw, 320px)`，不再旋转，去掉旧图注；右列最小 240px；
  ≤860px 隐藏，保留文字 H1。
- **404**（`layouts/404.html`、`70-pages.css`）：右侧旧 Double Lens + 蓝环 + 酸绿
  圆点改为日/夜完整字标，`aria-hidden="true"`、`alt=""`，宽 `min(100%, 420px)`，
  不旋转；不再保留属于旧图形的伪元素装饰。手机 390px 实测 314px、320px 244.4px。
- **主题**：全部靠现有 `html[data-theme]` 的 `.il-only-light` / `.il-only-dark`
  切换，无新 JS、无新状态；页眉/首页/关于/404 的昼夜 SVG 几何同源仅换色。
- **未改**：`hugo.toml`、`themes/`、`content/`、`course-chapters/`、PDF/来源、
  CourseForge、正式角色插画、`i18n/zh.toml`、搜索/读本/Studio 代码、性能预算。

## 3. 实测与门禁（最终一轮）

证据目录：`work/iterlight-3.0/brand-integration/`（`before/`、`after/`、
`after-final/` 最终截图与 verify、`probe-final/`、`evidence/`、`scripts/`）。

- **真实站点前后截图**：`node capture-brand.mjs --label before|after` 各 40/40 状态
  （首页 / 关于 / 404 / 知识库 × 1440×900、1156×603、820×1180、390×844、320×800 ×
  日/夜，各含视口与整页 PNG；实际 404 请求返回 404 状态与预期控制台 404 文档错误，
  其余无 page error）。人工查看：1440/1156/820/390/320 日/夜首页、1440/1156/390
  日/夜关于、1440/390/320 404、390 知识库页脚、1600/1920 首页，以及无图回退与
  无 JS 首页。
- **响应式 / 布局 / CLS 探针**：`node probe-brand.mjs --label probe-final`，**176**
  状态（4 页型 × 22 宽度 320–1920 × 日/夜），**issues 0**。全部
  `pageOverflow=0`；页眉返回键与导航/工具无重叠（`brandNavOverlap`、
  `navToolsOverlap` 全 false）；页脚字标宽 240–300px 且不与链接列重叠；完整字标
  最小 240px（首页 320=244 / 390=314 / 1440=439.2；关于可见时 240–316.8；404
  244.4–420）；首页字标右侧背后纸面覆盖度 ≥0.80（1600=0.944、1920=0.855，其余
  桌面为 1；手机为堆叠纸底）；布局偏移 `CLS` 最大 **0.00769**（<0.01，非零来自
  既有字体加载，新图未导致超阈值位移）。H1 可访问快照全部为
  `heading "ITERLIGHT · 迭光" [level=1]`，页眉链接全部为 `link "ITERLIGHT · 迭光"`。
- **真实主题按钮**：`node verify-brand.mjs` 在首页/关于/404/知识库 × 1440/390
  点击 `.il-theme.toggle` 走 light → dark → light，**8/8** 通过；可见日/夜图源、
  load 状态、`pageOverflow=0` 均核对。非只测 `?tone=`。
- **axe-core 4.14.1**：上述 4 页型 × 1440/390 × 日/夜共 **16 状态，0 violations**
  （wcag2a/2aa/21a/21aa/best-practice 规则集）。
- **无图 / 无 JS**：拦截 `/iterlight/brand/**` 后，首页 H1 仍暴露
  `heading "ITERLIGHT · 迭光"`，页眉链接名不变，404/关于装饰不进入可访问树，页脚
  alt 在；H1 区域实际显示等效 alt 文本（`after-final/noimages-home-light-*.png`）。
  禁用 JavaScript 时默认浅色页面仍加载日字标，`pageOverflow=0`。
- **对比度（WCAG 相对亮度）**：日间蓝/纸 `#2635ED` on `#F4F0E7` **6.56:1**；
  日间墨/纸 `#15151F` on `#F4F0E7` **15.93:1**；夜间酸绿/墨 `#E2FC64` on `#0B0822`
  **17.11:1**；夜间月白/墨 `#F2EFE6` on `#0B0822` **17.04:1**；页脚 acid 在
  `#09081D` / `#050416` 为 17.24 / 17.71:1，月白 17.16 / 17.64:1。均过 AA。
- **生产构建**：`hugo --minify --gc --cleanDestinationDir` exit 0，**119 pages**、
  130 static files。
- **相关门禁**（日志 `evidence/`）：`check-consistency`、`check-i18n`、
  `check-css-split`（104 HTML / 检查 88 页；home 40.0 KB raw / 9.4 gzip，about
  32.3 / 8.0，pages 51.1 / 10.7）、`check-content-dates`、`check-reader-chrome`
  （51 项，89/89 渲染页）、`check-motion --site public`（29/29）、`check-seo`、
  `check-links`（104 页 14,587 条站内链接；0 坏链；2 条既有 lesson-09/11 锚点
  警告非本轮引入）、`report-size.sh` 均 exit 0。体积：整站 **54,795 KB gzip /
  84,702 KB raw**，低于现行 57,344 / 86,016 预算；单页最大 99 KB gzip / 1,413 KB
  raw，低于 160 / 1,638；未改预算。
- **单元测试**：`node --test tools/admin/test/art.test.mjs` **5/5** 通过（含新字标
  登记、字节/SHA-256/SVG 尺寸）。完整 admin+Studio 85 项为 **81 passed / 4 failed**；
  4 个失败全部是既有的 CourseForge 桥接用例（本机 `.venv` 报
  `No module named courseforge` / `COURSEFORGE_COMMAND_FAILED`），与本轮品牌文件
  无关，未改其代码。

## 4. 如实边界

- 未在 Firefox / Safari、真实触屏设备或真实屏幕阅读器（NVDA/VoiceOver）上运行；
  只用 Chromium/Edge headless + Playwright 与 axe-core。无图验证通过请求拦截模拟，
  不是离线阅读器实测。
- 站点当前支持并测试的是 **320–1920px**；低于 320px 的极窄宽度未宣称达标。
  在 320px 首页/404 完整字标 244px、页脚 240px，刚高于约 240px 的优先阈值；若未来
  支持 <316px，应另做紧凑文字回退（本轮未扩大范围）。
- 浏览器会为同一元素的昼夜 `img` 对预取另一张隐藏图（每张 2.7KB 左右；页眉符号
  各 757B）；总共新增静态字标 9,664 B，未新增 JS。无图时的破图图标由浏览器绘制，
  未额外加 onerror 内联处理。
- 本轮**没有替换 favicon、根目录图标、Safari mask 或 OG 分享卡**（仍为旧 Double
  Lens / 2.3 分享卡，按包说明允许保留）；`brand-wordmark-mono.svg` 随目录保留但
  当前模板未使用。关于页下方《双透镜习作》属于正式插画，按范围未动。
  - 2027-01-01 后续：OG 分享卡已另行重绘为含“行间学社”的 C1+B2 版本
    （`tools/iterlight/og-source.html` → `static/iterlight/og-1200x630.jpg`）；favicon、
    根目录图标与本轮历史记录保持不变。
- 本地工作树中另有其他会话的既有改动（`docs/ITERLIGHT-2.7-*`、
  `docs/course-collection/**`、`tools/course-catalog/test_quality_gate.py`），未纳入
  本轮、未打包提交；本轮改动仅见下表。

## 5. 本轮改动文件

- `static/iterlight/brand/brand-{wordmark-day,wordmark-night,wordmark-mono,symbol-day,symbol-night}.svg`（新增，字节同 kit）
- `layouts/_partials/iterlight-header.html`、`iterlight-footer.html`、`iterlight-about.html`
- `layouts/home.html`、`layouts/404.html`
- `assets/css/iterlight/{10-core,20-home,60-about,70-pages}.css`
- `data/art-assets.yaml`（5 个新字标来源/许可登记；旧 Double Lens 条目标为回滚）
- `docs/ITERLIGHT-Visual-Identity-and-Design-System.md`、`docs/ITERLIGHT-3.0-R2-4-Blog-Visual.md`、`docs/ITERLIGHT-3.0-C1-B2-Brand-Integration.md`、`tools/iterlight/README.md`

已本地 commit；未 push / deploy，按「实际站点验收后再决定采用与否」保留给复核。
