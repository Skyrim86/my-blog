# ITERLIGHT · 迭光 — Visual Identity & Design System

生效：2026-12-22（ITERLIGHT 2.3）。2.3 在 2.2 的基础上更新了首页/关于页的双透镜角色
主视觉（官方 Codex 内置 `image_gen`，ChatGPT Plus 额度），修复读本 PDF、搜索噪声、
音乐状态机与读本控件遮挡，并加入 Studio 艺术资源/主题面板与 Course Studio 预览修复；
2.2 的首页、课程门页、阅读器、音乐与 Studio 外壳仍是当前结构。2.3 实现与如实限制见
[ITERLIGHT 2.3 Acceptance Report](ITERLIGHT-2.3-Acceptance-Report.md)；2.2 记录见
[ITERLIGHT 2.2 Acceptance Report](ITERLIGHT-2.2-Acceptance-Report.md)，第二轮基线见
[ITERLIGHT Implementation & Acceptance Report](ITERLIGHT-Implementation-and-Acceptance-Report.md)。
更早的 PALIMPSEST / 行间试验只留作历史（`docs/interlinear.md`、git 历史）。

> **品牌增量（2026-12-26）**：所有者确认 C1 英文星轨 + B2 抽象中文几何标识；公开壳
> 字标位已按 [品牌接入记录](ITERLIGHT-3.0-C1-B2-Brand-Integration.md) 替换（页眉、首页 H1、
> 页脚、关于页、404）。角色原画、色令牌、字体、布局与交互沿用本文；旧 Double Lens
> 字标资源保留用于回滚，现有 favicon 与 OG 分享卡本轮未改。

## 1. 方向

**当代艺术机构的海报，不是个人主页模板。** 每一页只有一个主张、一件主物：大字、真实
内容、一块高纯度色面或一张原画；纸面、夜墨与光谱色负责节奏。安静的地方要真安静（正文、
图注、留白），热烈的地方要敢于满版（首页、工坊封面、关于页）。

1. **先有真实内容，再有装饰。** 数字只从课程/项目数据生成：2 门课程、17 个公开读本单元、
   2 个工坊项目、0 篇公开手记。不编等级、不写空宣言、不铺“待刊”占位、不加装饰英文与编号。
2. **角色原画与标题共用一张海报。** 日间首页是满幅《昼棱镜 · 潮光》，夜间是深墨场里的
   《夜棱镜 · 静潮》；两者都由右侧角色原画、左侧刊名与真实数字组成，原画在靠纸/墨色的
   一侧渐变淡入底色，不再使用独立的墨色刊名块。字不压人脸与公式。
3. **一套原画，两种光。** 2.3 基线标记为双透镜；2026-12-26 起公开壳字标改为 C1+B2
   （见 §2.1）。最重的字形用无衬线 900；英文用 Archivo 的紧凑全大写。黏贴的荧光渐变
   已退场（`--il-grad` 只留给可选的品牌注记，不在新主页面使用）。
4. **该空就空。** 手记、知识库、收藏馆的空态只有一个小色面板和两个真出口，
   不画假封面，不恢复已归档课程。

## 2. 品牌与视觉资产

### 2.1 C1 英文星轨 + B2 抽象中文几何标识

2026-12-26 起，公开壳字标由所有者确认的 C1 英文星轨 + B2 抽象中文几何标识替换
（概念参考包 `reference-B2.png` 中央 B2 栏；矢量稿来自 `ITERLIGHT-C1-B2-brand-kit.zip`，
接入文件与 `SHA256SUMS.txt` 字节一致，未重描、未调用生成模型、未新增字体）。
几何轮廓不因接入而改。

| 文件 | 来源 / 用途 |
| --- | --- |
| `static/iterlight/brand/brand-wordmark-day.svg` | kit `iterlight-day.svg`；完整字标，透明底，电光蓝 #2635ED / 墨黑 #15151F；首页 H1、关于页、404 的日间版 |
| `static/iterlight/brand/brand-wordmark-night.svg` | kit `iterlight-night.svg`；同一几何，荧光黄绿 #E2FC64 / 月白 #F2EFE6；夜间版与恒深底的页脚 |
| `static/iterlight/brand/brand-wordmark-mono.svg` | kit `iterlight-monochrome.svg`；currentColor 版，随品牌目录保留（外部 `<img>` 不继承宿主 CSS `currentColor`；若内联须保证 mask id 页内唯一）；本轮页面未引用 |
| `static/iterlight/brand/brand-symbol-day.svg` / `brand-symbol-night.svg` | kit `iterlight-symbol-{day,night}.svg`；独立 B2 中文图形；页眉日/夜符号（`alt=""`，由相邻 `ITERLIGHT` + `.il-sr`「· 迭光」给出链接名） |
| 接入位置 | 首页 H1 完整字标（`alt="ITERLIGHT · 迭光"`）；页眉 B2 符号 + `ITERLIGHT`（≤860px 高 30px、≤360px 高 26px）；关于页右上（`aria-hidden`，可见阈值 >860px）；404 右图（`aria-hidden`）；页脚完整 night 版（深底，240–300px） |
| 旧 `brand-mark*.svg`、`favicon.svg`、根目录 favicon 与 `og-1200x630.jpg` | Double Lens 旧资源及图标保留用于回滚；favicon 与 OG 分享卡本轮未改，不用于上述新字标位 |

使用边界：完整字标最小约 240px 宽（首页桌面宽 min(440px, 30.5vw)，留在纸色面纱的
实底区；移动端 ≤440px、受 56px 右边距约束时最小 244px；关于 240–320px；404 最大
420px；页脚 240–300px）。窄于约 240px 的页眉位不再塞完整字标，改用独立 B2 符号 +
可读文字。页面字标按 `html[data-theme]` 切换 day/night，同一几何仅换色；页脚恒为
夜墨底（#09081D / 夜 #050416），固定 night 版。不旋转、不拉伸、不加投影。
旧 PALIMPSEST“行间折光 / 棱镜柱”、旧首页轨道、旧吉祥物图标均已退场。

### 2.2 两位主持者

文字人设（性格、语言、双人关系与本版补写登记）见
[ITERLIGHT Characters](ITERLIGHT-Characters.md)；以下只列视觉正典与当前主视觉。

- **司昼 · 朝凪澪 / Asanagi Mio**：蓝黑长卷发与发顶弯翘、晴蓝眼、白底蓝牵牛花和服、
  深蓝腰带；蓝蝴蝶结、白花与玻璃风铃在本人左侧（观者右）。2.3 的横幅
  **《昼棱镜 · 潮光》**（1536×1024）用于日间首页 hero 与关于页左图：暖纸白留白、青蓝日轮、
  黄/橙/粉折光带，人物半身居右、闭口微笑。文件 `static/iterlight/art/mio-day-r3-{560,840,1536}.webp`。
- **司夜 · 塞莱斯特·德·瓦尔蒙 / Céleste de Valmont**：银白偏淡紫长卷发与编辫、石榴红眼、
  左眼尾下小痣；黑色高领长裙、象牙白层叠领褶、金框红宝石领针、酒红披风、红蔷薇与黑丝带。
  2.3 的横幅 **《夜棱镜 · 静潮》**（1536×1024）用于夜间首页 hero 与关于页右图：午夜蓝/
  茄紫深场、冷青/玫红/紫罗兰透镜与折光带，人物半身居右。文件
  `static/iterlight/art/celeste-night-r3-{560,840,1536}.webp`。

两位只在首页 hero、关于页档案与 404 的品牌图形里出现；课程、读本、工具栏不放角色。
2.3 新作由官方 Codex 内置 `image_gen`（ChatGPT Plus 额度）生成，原图与哈希见
`work/iterlight-2.3/codex-art/` 与 `work/iterlight-2.3/art-review/README.md`；
2.2 的《向日面》《夜棱镜回望》《光先落在她眼里》保留为历史资产，不再用于当前首页/关于页。

### 2.3 图像资产

| 资产 | 规格 / 来源 | 用法 |
| --- | --- | --- |
| `static/iterlight/art/mio-day-r3-{560,840,1536}.webp` | 2.3《昼棱镜 · 潮光》，官方 Codex 内置 `image_gen`，1536×1024 原图（sha256 `da4e687d…`）；560×373 / 840×560 / 1536×1024 | 日间首页 hero 全幅（`data-src` 按当前主题激活；`sizes=100vw`），关于页左图；≤860px 时原图在上、标题与数字在下 |
| `static/iterlight/art/celeste-night-r3-{560,840,1536}.webp` | 2.3《夜棱镜 · 静潮》，官方 Codex 内置 `image_gen`，1536×1024 原图（sha256 `f609ef26…`）；560×373 / 840×560 / 1536×1024 | 夜间首页 hero 全幅、关于页右图；按主题懒激活，空闲不下载另一主题图 |
| `static/iterlight/art/double-lens-study-{560,840,1536}.webp` | 2.3《双透镜习作》，官方 Codex 内置 `image_gen`，1536×1024 原图（sha256 `1e5285da…`）；560×373 / 840×560 / 1536×1024 | 关于页品牌抽象习作；两枚透镜、三条折光、酸橙绿中心点，不是数据图表 |
| `static/iterlight/art/mio-day-r2-{560,840,1536}.webp`、`mio-day-{560,840,1122}.webp`、`celeste-night-{560,840,1122}.webp` | 2.2 及更早的历史角色图 | 保留归档；当前首页/关于页已改用 r3 横幅 |
| `static/iterlight/art/field-phase-day{,-820}.webp` | 1640×1280 / 820×640，120 KB / 50 KB；来自数学艺术研究 **CMC Phase Plate** 纸面版 | 首页“工坊”段、工坊页 CMC 主档、CMC 项目页；始终用纸面版，作为深色场上的印刷海报 |
| `static/iterlight/art/field-phase-night{,-820}.webp` | 同图夜间版，133 KB / 58 KB | 预留给暗色深场；当前模板未接线（不是死资源宣称） |
| `static/iterlight/art/*.` 中已删 | 第一轮 `field-cmc.svg` 与其生成器已删；git 历史可回看 | — |

**CMC Phase Plate 是概念图版，不是数据或计算结果。** 三座接收站 S₁S₂S₃、源点 P 与三条
时差等值带交于 P；底纹是时差双曲线族。它来自公开选题方向（TDOA / 无线电干扰源定位）的
几何示意，不是 B 题仓库的 bearing-wedge 成果。所有模板 alt、图注与项目页正文都写明
“概念图版 · 非实测数据”。生成脚本与 manifest 归档在 `tools/iterlight/math-art/`；
`Bipolar Weave` 与 `Spectrum Bloom` 未上线。

## 3. 色彩令牌（`assets/css/iterlight/00-tokens.css`）

页面只读 `--il-*`；旧功能表的 `--f-*` / `--ix-*` 在同一个文件里映射，不再另立色盘。

| 语义 | 日间 | 夜间 | 用法 |
| --- | --- | --- | --- |
| paper | `#F4F0E7` | `#0B0822` | 暖纸 / 深紫墨底 |
| paper-2 / surface | `#FBF8F0` / `#FFFDF8` | `#131032` / `#1A1640` | 抬升纸面、控件底 |
| ink / body | `#101118` / `#262232` | `#F8F2E9` / `#E7E0F0` | 标题主墨 / 长文 |
| muted / faint | `#5C566B` / `#6B6478` | `#BBB3D4` / `#A69EC4` | 说明与注记；均过 4.5:1 |
| hair / hair-strong | ink 16% / 42% | paper 19% / 42% | 1px 发丝线与 2px 主分隔 |
| blue / blue-ink | `#1F3BFF` / `#1A2ED0` | `#8CA0FF` / `#B5C3FF` | 大面积电光蓝 / 链接文字 |
| cyan | `#02A6EE` | `#6DEAF0` | 首页日场、功能注记 |
| acid | `#DFFF3F` | `#E6FF67` | 圆点、进度、强调；**不承载浅色字** |
| pink / pink-ink | `#FF3F83` / `#A80A4D` | `#FF7DB4` / `#FFA6D0` | 手记、空态、强调边 |
| coral / orange / iris | `#FF6B3D` / `#FF7E2D` / `#6B44FF` | 各自提亮 | 少量光谱关系 |
| night | `#0D082C` | `#06061A` | 页脚、工坊深场 |
| on-vivid | `#101118` | `#0B0822` | 青/酸绿/粉等亮底上的深字 |
| focus / selection | `#1F3BFF` / `#DFFF3F` | `#FFE070` / `#E6FF67` | 焦点环与选区 |

规则：白字只落深度足够的电光蓝（`#1F3BFF`）或深墨底；亮青、酸绿、粉面上一律用
`--il-on-vivid`。不要新增裸色值；改语义令牌时同时改动旧功能页的映射。

## 4. 排印

| 角色 | 家族 / 文件 | 用法 |
| --- | --- | --- |
| 中文展示 & 界面 | **ITERLIGHT Sans** = Noto Sans SC VF 子集，`font-weight:100 900` | 大标题、栏目字、按钮、标签、元信息；本轮的主字面 |
| 长文阅读 | **ITERLIGHT Serif** = Noto Serif SC VF 子集 | 课程正文、图注、段落的衬线阅读面 |
| 英文展示 / 拉丁正文 | **Archivo** variable，`files/archivo-latin-wght-normal.woff2` | `ITERLIGHT`、`CMC2026`、所有新页面的拉丁副题与字排 |
| 技术注记 | **DM Mono** 400 / 500 | 编号、日期、代码、数学注记 |

Instrument Serif 仅留给旧功能表的历史调用；新页面不使用。字体全部自托管在
`static/fonts/iterlight/fonts.css`（OFL 许可在 `licenses/`），不走外部 CDN。

2.2 起 CJK 可变字体按字形使用频率拆成 `*-used.woff2` 与 `*-extra.woff2` 两档，
`static/fonts/iterlight/fonts-cjk.css` 用互不重叠的 `unicode-range` 声明，`fonts.css`
只 `@import` 这份生成表。当前页面实际只取 `used` 档与拉丁字体（Sans used 552,664 B、
Serif used 717,356 B；extra 分别为 589,300 B / 775,484 B，按缺字 `unicode-range` 才会取）。
拆分前的完整子集已移到 `tools/iterlight/font-sources/`，供重新生成、OG 渲染与
`tools/iterlight/math-art/` 使用，不再随公开站点发布。重新生成用
`python tools/iterlight/subset-fonts.py --sans … --serif …`；改字形覆盖后重跑并检查
`fonts-cjk.css`，不要手工编辑它。

- 大标题：`font-weight: 900`，`line-height 0.86–0.98`，`letter-spacing −0.085em`（中文）
  / `−0.05em`（Archivo）。中文行与紧接的英文行之间至少留 24–34px 的上边距：
  CJK 字面会溢出 line-box，inline 相邻会视觉撞字。
- 栏目字：课程目录 `clamp(4.4rem, 9vw, 8.5rem)`；内页 H1 多用 `clamp(4.5rem, 10vw, 9.8rem)`；
  手机再降到 `clamp(3rem, 17vw, 6rem)` 区间，确保不裁字。
- 正文：新主页面（about/journal 空态/引文/标签等）`clamp(1rem, 1.15vw, 1.08rem)`、
  行高 1.85–1.95，宽度 36–46em。课程读本仍保留衬线正文与 `.reader-content` 宽度。
- 新文案用 i18n：`i18n/zh.toml` 的 `il*` / `ilTerm*` 等；新增可见字眼后要重跑
  `node scripts/check-i18n.mjs`。`subset-fonts.py` 只处理 CJK 子集；Archivo 拉丁覆盖不变。

## 5. 布局与响应式

- `--il-max: 1440px`，`--il-gutter: clamp(20px, 3.4vw, 48px)`，`.il-shell` 居中；
  顶栏固定高 `--il-header-h: 70px`。
- 断点：`1040px` / `980px` 双栏收起；`860–900px` 导航换为按钮与 popover；`560px`
  手机大标题与单列；`380px` 再处理首页 hero 字号。实测 1440 / 768 / 390 / 360 无横向溢出。
  - **日间**：《昼棱镜 · 潮光》1536×1024 满幅铺开，标题、lede、两枚按钮与真实 2 / 17 / 2
    credit 落在左侧纸色区域；原画右缘用纸色 veil 淡入，不再有墨色刊名块。≤860px 时
    原图在上（3:2）、标题与数字在下；≤380px 再降字。
  - **夜间**：同一结构换成深墨场与《夜棱镜 · 静潮》；塞莱斯特在右幅，左侧标题为
    纸白/酸绿，原画左缘用墨色 veil 淡入。首屏只激活当前主题的 `<img>`（`data-src`/
    `data-srcset`），另一主题只在切换/悬停/聚焦意图时由 `tone.js` 预热；切换前先解码。
  - 规则按主题 token 与 `html:not([data-theme="dark"])` 的日间覆盖分开写；不要把日间
    的纸色 veil 或尺寸误扩到夜间。
- **首页**：`il-hero`（原画 + 标题 + 真实 2 / 17 / 2 数字）→ `il-rail`（课程、知识库、
  手记、工坊、向下箭头；知识库始终在，即使空态）→ `il-home-courses`（两张编辑顺序的
  课程卡：学科/代码、中文名、拉丁名、短摘要、已上线进度）→ 仅当有公开文章时的
  `il-home-posts`（当前 0，不显示）→ `il-home-work`（深场、CMC 概念海报与项目行）→
  `il-home-about` 短句 → 页脚。首页不再逐章列出四讲清单。
- **课程目录**：大 H1 → 搜索/学科筛选条 → 两张并排课程卡（默认时间序列分析在前、
  回归分析在后；`data/course-editorial.yaml` 控制编辑顺序与短摘要）→ 底注；没有课时
  网格、没有占位卡片。
- **课程主页**：纸/夜纸 H1、拉丁副题与来源摘要 → 「开始阅读」「下载教材 PDF」→ 章节目录
  （只列标题，不再每章铺简介）→ 折叠的「官方资料与参考书」→ 编校记录与许可。
- **手记**：大 H1 → 粉色空态小面板（两个行动）→ 回到首页；有公开文章时才渲染列表。
- **工坊**：深场 CMC 主档（整幅概念图）→ “其他项目”两行（含本博客，含真实标签/链接）→ 回首页。
  CMC 项目页：深场 H1、标签、海报与图注、项目说明、2 列文档目录（16 篇）。
- **关于**：H1 + C1+B2 完整字标（>860px；更窄隐藏，保留文字 H1）→ 四格真实统计 → 两位原画双联（日/夜）→ 本站事实与
  站点说明链接 → 刊记。统计来自真实数据（课程 / 已上线 / 工坊 / 手记）。
- **搜索**：大 H1；输入框 + 范围选择；两列 8 条真实快速入口（首页、知识库、课程、笔记、
  工坊、手记、标签、关于）。首屏不预取 `index.json`；第一次查询才取主索引与术语，
  读本全文按课程分片、按需取（见 §7 与 architecture.md）。
- **404**：深色/浅色按主题切换 C1+B2 完整字标；不写英文口号，三个出口（首页/搜索/课程）。
- **空页**：知识库、手记、收藏馆、笔记 → 紧凑 `il-blank` 面板（标题 + 一句解释 + 出口）。
  语录 40 条保留搜索/语言筛选；标签总览按学科分组 + 本地筛选（`terms-filter.js`）；
  标签词条页分页列出（每页 10 条，沿用旧 `/page/1/` 重定向）。
- **页脚**：夜墨底、night 完整字标（240–300px，不随页面主题改色）、品牌短句、音乐/RSS/源码入口、阅读与站点索引
  两列真实链接、版权与构建注记；不出现装饰编号、卷次与英文口号。

## 6. 组件与交互

| 组件 | 规则 |
| --- | --- |
| `.il-header` | 70px 纸/夜底；品牌 = B2 独立中文符号（34px 高；≤860px 30px、≤360px 26px）+ `ITERLIGHT` + `.il-sr`「· 迭光」；符号本身读作迭光，不再另挂可见黑签；五项主导航固定为 课程 / 知识库 / 手记 / 工坊 / 关于（`_partials/il-nav-items.html` 从菜单生成，知识库始终在）；当前栏目 2px 下划线；搜索与主题按钮有可见文字；≤860px 收为「主题」「目录」两按钮。 |
| `.il-index` | 原生 popover 全站目录：五个 room 为主，另有搜索/标签/语录等次级入口；点击外区/Esc 关闭，焦点回到目录按钮；屏幕内 10px 边。 |
| 按钮 | `.il-btn` = 2px 圆角实底（日间近黑底暖白字；夜间酸绿底深字）；`.il-link` 为带粉色下划线的文字链接；不出现胶囊按钮。 |
| 首页 rail | 五项等高格：课程、知识库、手记、工坊、向下箭头；1px 分隔；手机 2×2+1 布局。 |
| 课程卡 | 纸/夜纸底、1px 边；顶部学科与 STAT 代码、超大中文课名、电光蓝拉丁副题、两行短摘要、底部已上线进度与「开始阅读」；手机单列，文字换行不挤压。 |
| 空态 `.il-blank` | 粉色 6px 左边 + 粗黑一句 + 一行说明 + 两个真出口；知识库/手记/收藏馆复用同构。 |
| 引文 | 搜索框 + 语言筛选 + 计数（`aria-live`）+ 40 条列表；每条有复制按钮与状态；样式为衬线引文肉身、小号蓝链接。 |
| 标签总览 | 4 列词典式索引（≤900px 2 列，≤560px 1 列）；`terms-filter.js` 复用原脚本和 `data-*` 文案。 |
| 读本控件 / 练习 dialog | 保留 `.reading-open`、`#reading-panel`、专注模式、字号、打印与随堂练习 dialog。≤900px 的普通阅读态把目录/搜索/Aa 收为右侧竖排图标轨，正文让出右边距，面板打开时也在轨道左侧；专注模式仍按原布局在顶部。 |
| 音乐 | 原生 shadow-DOM 播放器，默认隐藏；页脚「音乐 ♪」或键盘触发后出现左下角小圆盘，播放后才常驻；展开为左下方编辑式唱片套面板（底左，不与右轨相撞）。同一套原生 audio 控制器负责六首曲目、连续播放 iframe、Media Session、进度/音量/循环与重试。焦点模式隐藏整个宿主但音频继续。 |
| 搜索 | 首屏只显示快速入口；输入后先取主索引与术语，读本分片按完整命中指向的课程按需取，必要时再补齐其余课程。 |
| 主题切换 | 点 `.il-theme.toggle`：`data-theme`、`aria-pressed`、可见 label、`localStorage` 同步；从按钮位置扩散的圆形日食 View Transition（约 600ms），夜间图先解码再揭幕；读本页用安静交叉淡入并保持滚动位置；`prefers-reduced-motion` 立即切换。 |

## 7. 明暗与动效

- 偏好键与首绘脚本沿用 `skyrim-tone-v1`、`bell/initial-tone.js`（来自 `home-tone.js`）：
  首次绘制前写 `data-theme`；`?tone=`/`#night` 是单次覆盖，不改写偏好；无存储时跟随
  `prefers-color-scheme`。
- 夜间原画不空闲预热：只在意图（悬停/聚焦/按下主题按钮）时解码；切换时先把目标图
  解码完成，再用从按钮中心扩散的圆形 View Transition 揭幕（约 600ms），失败或不支持
  View Transitions 时瞬间切换。`tone.js` 负责 `?tone=` 的单次覆盖、清除用户选择后的
  旧参数、跨页持久化与快速连点的最后一次意图；读本页使用 `theme-quiet` 交叉淡入，
  不替换整页快照、不丢滚动位置，并同步右侧目录当前项。
- 动效仅有：链接/箭头 4px 位移、卡片/色块 2px 过渡、控件约 140ms 色彩反馈、
  主题日食约 600ms（读本页更安静）、View Transition 的旧/新快照；`prefers-reduced-motion:
  reduce` 全部立即切换。`view-transition.css` 用命名区域固定页头页脚，避免整页晃动。
- 不使用全站性壁纸或动态背景；除角色原画、CMC 概念图与品牌字标外不铺插画。旧
  `bg-image`、`bell` 样式不再进入新页面；当前只剩课程 toolbox 一页走旧功能表。

## 8. 无障碍、可验证的底线

- **2.2 视觉审计**：45 个状态（13 条路由 × 1440 / 1366 / 768 / 390 / 1920，含明暗与
  1920 宽屏）无页面级横向溢出、无 console/page error、无 ≥400 响应、无缺页头/页脚；
  逐状态截图与 JSON 在 `work/iterlight-2.2/round1/final-shots/`（过程区，不入库）。
- **功能**：24/24 通过（TSA 11 + 回归 13），覆盖移动目录、读本设置/专注模式/随堂练习、
  搜索、主题、续读；音乐另有 71/71 主验收 + 11/11 补充（键盘、焦点返回、360px、连续
  播放 iframe、刷新恢复）；Studio 另有 45 个 Node 测试与 7 个课程工作台测试。
- **axe-core 4.14.1（2026-12-22）**：48 个基础状态（12 条路由 × 1440/390 × 亮/暗）、
  8 个交互状态（移动菜单、音乐面板、阅读设置、读本搜索、专注模式、目录抽屉、练习
  弹层、搜索结果）与 9 个 Studio 状态，**65 个状态 0 violations**。此前修掉了代码
  行号/注释对比度、重复 landmark/空 MathML 表头、可访问名与可见文字不一致、
  焦点模式退出按钮对比度、Studio 嵌套交互等问题。原始 JSON 在过程区
  `work/iterlight-2.2/round1/axe-*.json`。
- 键盘：全站 skip link；焦点环 2px + 4px offset；可交互控件通常 ≥ 40px，个别 24–32px 有 padding；
  原生 popover 焦点回归；表格/公式/代码横向滚动区由既有脚本补可聚焦容器。
- 颜色对比：沿用第二轮已核过的令牌；不要因为改品牌色而破坏 `--il-on-vivid` /
  `--il-blue-ink` 的角色。2.2 新加的音乐面板使用同一组语义 token，深/浅色均实测可读。
- 无 JS：导航（popover 为原生）、课程与关于文案、空态、404 均可用；搜索框有 noscript
  说明；读本功能需要 JS 的部件按旧行为降级。

## 9. 文案与品牌声音

- 以中文为主。英文只作刊名、课程名、必要的技术注记；**不写装饰性英文副题**。
- 首页只说事实：「行间学社 · 个人数字空间」「课程读本、数学建模与本站工程记录。」以及
  2 / 17 / 2、CMC 等数字；不写“自由与秩序”等没有落点的宣言。
- 2.2 改到：全站主页 hero、导航与页脚、课程目录/课程主页、读本控件与移动轨、
  知识库空态、搜索快速入口、音乐面板、主题过渡与 Studio 外壳；保留课程正文与项目
  现行文档原文，未改 `content/` 正文、未改真实知识库数据。
- 禁用：空口号、卷次/罗马数字/装饰编号、“未来可期”、假数据；不用“老婆/看板娘”口吻。

## 10. 维护契约

- **公壳**：`layouts/_partials/iterlight-header.html`、`iterlight-footer.html`、
  `iterlight-styles.html`、`iterlight-is-fresh.html`、`iterlight-head.html`。
  `layouts/baseof.html` 根据 `iterlight-is-fresh.html` 决定走干净 `<head>` 还是旧
  `head.html`（后者保留 PaperMod + 旧研究样式）。**不要给 fresh 页面再加旧样式表。**
- **fresh 页型**：首页；课程 `catalog` / `book-home` / 全部 17 个 `book-chapter`；全部
  projects；全部 posts；about、search、404；空 library/notes/collection；quotes；
  taxonomy 总览与 term 词条页。**仍走旧功能表**：只剩 `courses/regression-analysis/
  toolbox/` 一页（另有 `cs/` 等 16 个重定向跳过）。它保留 `interlinear.css` 兼容层与
  旧 `30-courses.css` 行为样式；迁移它时改 `iterlight-is-fresh.html`，再改
  `check-css-split.mjs` 页型表。
- **样式**：`assets/css/iterlight/{00-tokens,10-core,20-home,30-courses,31-reader,32-reader-tools,40-journal,50-workshop,60-about,70-pages}.css`。
  `iterlight-styles.html` 按页生成 `home` / `courses` / `journal` / `workshop` / `about` /
  `pages` bundle，页面只加载一个 family；`node scripts/check-css-split.mjs` 是阻断门禁
  （当前：扫 90 个 HTML，检查 74 页 = 首页 1 + 旧功能页 1，跳过 16 个重定向）。
- **段落 reset 守卫**：`10-core.css` 的 `:where(body.il-page p)` 必须保持零特异度。
  若写回 `body.il-page p { margin: 0; }`（0-2-1），会静默压过所有 `<p class="il-*">`
  的 `margin-top`（课程英文名、引语 lead 与标题撞字的根因）；`check-css-split.mjs` 已加断言。
- **模板入口**：`layouts/home.html`；`layouts/courses/{catalog,book-home}.html`；
  `layouts/posts/{journal,single}.html`；`layouts/projects/{list,project-home,single}.html`；
  `layouts/taxonomy.html` + `layouts/_default/term.html`；`layouts/_default/{quotes,notebook,
  library-topics,collection}.html`；`layouts/search.html`；`layouts/404.html`；
  `_partials/iterlight-about.html`。
- **数据源**：`data/course-catalog.yaml`、`data/course-editorial.yaml`（编辑顺序、短摘要、
  拉丁名）、`data/textbooks/<reader>.yaml` 的公开状态、项目 front matter、`site.RegularPages`；
  首页/关于页数字由模板计算，不写死可验证数字（数字通过 i18n 占位符带入）。
  `data/workshop.yaml` 的 `my-blog` 自环已删除。
- **资产重生成**：C1+B2 字标直接使用 `static/iterlight/brand/brand-{wordmark,symbol}-*.svg` 静态源，不靠脚本重画路径；`python tools/iterlight/make-brand-icons.py` 仍只负责旧 Double Lens 根图标回滚；
  `node tools/iterlight/render-og.cjs`（OG）；`python tools/iterlight/math-art/convert-site-webp.py`
  （数学封面转码；原图生成见其 README）；中文字体子集见 `tools/iterlight/subset-fonts.py`。
- **验收**：任何视觉改动后：`hugo --minify --gc --cleanDestinationDir` + 全部 `scripts/check-*`
  与 `report-size.sh`；至少跑 `work/iterlight-stage2-20261221/scripts/functional-check.cjs tsa`
  与 `regression`、主题探针、音乐验收（`work/iterlight-2.2/music-after/test-music.cjs`）与
  45 状态的视觉审计（`work/iterlight-2.2/scripts/visual-audit.cjs`）；检查 1440/1366/768/390/1920、
  亮/暗，再看 `git diff` 与 `git status`。搜索预算口径见 `scripts/report-size.sh`：
  基础首包（index + terms）约 120 KiB gzip，单课程分片约 71 KiB，全课程最坏合计约 249 KiB。

## 11. 来源与许可

| 资产 | 来源 | 边界 |
| --- | --- | --- |
| Noto Serif SC / Noto Sans SC | google/fonts 可变字体；子集由 `subset-fonts.py` 生成 | SIL OFL 1.1 |
| Archivo / DM Mono / Instrument Serif | google/fonts 官方字体文件；许可在 `static/fonts/iterlight/licenses/` | SIL OFL 1.1 |
| 司昼《昼棱镜 · 潮光》、司夜《夜棱镜 · 静潮》、抽象《双透镜习作》 | 官方 Codex 内置 `image_gen`（ChatGPT Plus 额度），1536×1024；原图 sha256 `da4e687d…`、`f609ef26…`、`1e5285da…`；过程区 `work/iterlight-2.3/codex-art/` 与 `art-review/README.md` | 项目原创资产；身份参考为 2.2 原图，不复制旧构图；内置工具不提供逐张 quality/seed 参数，不宣称具体 quality 档；人工审阅后接入 |
| 2.2/第一轮历史角色图（《向日面》《夜棱镜回望》《光先落在她眼里》） | 2.2 及更早记录，见 `docs/ITERLIGHT-2.2-Acceptance-Report.md` 与过程区 | 保留归档；不再用于当前首页/关于页 |
| CMC Phase Plate | `tools/iterlight/math-art/scripts/generate_cover.py` 确定性计算绘制 | 项目原创；明确为概念图版，非数据/计算结果 |
| C1 英文星轨 + B2 中文几何 | `ITERLIGHT-C1-B2-brand-kit.zip`（所有者确认；`generate.py` 显式轮廓，非生成图描摹）；接入文件见 §2.1 | 项目原创；本次接入不改路径/轮廓，旧包过程归档在 `work/iterlight-3.0/brand-kit-input/` |
| 旧 Double Lens / OG 字排 | 本项目设计与栅格化 | 项目原创；字标为回滚资源，OG 卡本轮未改 |
| 课程笔记、公式与项目文档 | 见 `data/textbooks/`、项目正文与原许可 | 本轮未改正文，许可不变 |

## 12. 2.4 可配置外观层（Studio → 新站，未改变默认观感）

- **唯一配置路径**：`hugo.toml [params.appearance]` 基础段新增 `ilPalette`、`ilContrast`、`ilHomeDay`、`ilHomeNight`、`ilAboutDay`、`ilAboutNight`、`ilAboutStudy`；白名单 / 默认值 / 合法范围在 `tools/admin/lib/iterlight-look.mjs`，模板消毒在 `layouts/_partials/il-appearance.html`。
- **默认值**：`ilPalette = 'spectrum'`、`ilContrast = 'standard'`、五个槽位 = `mio-day-r3` / `celeste-night-r3` / `mio-day-r3` / `celeste-night-r3` / `double-lens-study`。默认输出与 2.3 逐字节等价（`00-tokens.css` 原 tokens 不动；新的 palette 规则只由 `html[data-il-palette]` 触发）。
- **接线**：`layouts/baseof.html` 与 `layouts/home.html` 在 `<html>` 上输出 `data-il-palette` / `data-il-contrast`（非法值回退 `spectrum` / `standard`）；`layouts/_partials/il-art-family.html` 解析槽位 → `-{560,840,1536}.webp` 三档；三档不全或图族名非法则模板自动回退该槽位 `fallback`，并可从 `data/art-assets.yaml` 取 `work` 写入通用 alt / 图题（非默认图不再错用 2.3 作品名）。
- **配色预设**（均含 `html[data-theme="dark"]` 对应套，位于 `00-tokens.css` 末尾）：`spectrum`（现行电光蓝 / 暖纸）；`vermilion`（暖纸 + 朱砂 / 铜橙 / 酸黄）；`jade`（冷纸 + 青玉绿 / 古金 / 青柠）。各套按语义令牌成对替换；关键对比对在 CSS 文件头注释列出（light: ink/paper 16.1、muted/paper 7.0、blue-ink/paper 6.2、cyan on night 9.6、white on blue 5.2 起；dark: ink/paper 17.2 等）。**不改变**字体、版式、阅读宽度、动效；仍有 axe incomplete（非自动通过）。
- **对比预设**：`standard`（2.3 现行）与 `high`（`color-mix` 把正文 / muted / faint / hairline 加深，跟随当前 palette 与明暗，不写死颜色、不改布局）。
- **槽位**：`ilHomeDay`、`ilHomeNight`（首页 3:2 主视觉 560/840/1536 srcset）；`ilAboutDay`、`ilAboutNight`、`ilAboutStudy`（关于页三图，3:2 裁切）。关于页说明文字仍为两位主持者与《双透镜习作》的固定文案；换用不同主题作品时需人工审阅文案（界面提示）。
- **管理与验收**：Studio「艺术资源 → ITERLIGHT 新站外观」工位先写草稿，再真实预览（`hugo --config hugo.toml,override` 构建进状态目录，不写仓库），确认后保存（真实 Hugo 构建校验 + 失败回滚）；文档与接口见 `docs/admin.md` 2.4 bullet。**Art 槽位不是“已自动发布”**：保存只改工作区 / 待提交状态，上线仍走统一发布。
- **保护边界**：该层不包含 OG 自动重生成、不写品牌标记 / 字体 / 布局；`ilOg`、`ilDensity` 等未实现，不声称可配。新立体主义候选（2.4 另一独立方向）不是此层的默认值，未进入生产 `hugo.toml`。
