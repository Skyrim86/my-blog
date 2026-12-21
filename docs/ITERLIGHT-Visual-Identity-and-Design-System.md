# ITERLIGHT · 迭光 — Visual Identity & Design System

生效：2026-12-21（第二轮视觉修订）。上一版规范与验收报告已全部重写；本轮之前的
PALIMPSEST / 行间试验只留作历史（`docs/interlinear.md`、git 历史）。
实现证据与如实限制见 [ITERLIGHT Implementation & Acceptance Report](ITERLIGHT-Implementation-and-Acceptance-Report.md)。

## 1. 方向

**当代艺术机构的海报，不是个人主页模板。** 每一页只有一个主张、一件主物：大字、真实
内容、一块高纯度色面或一张原画；纸面、夜墨与光谱色负责节奏。安静的地方要真安静（正文、
图注、留白），热烈的地方要敢于满版（首页、工坊封面、关于页）。

1. **先有真实内容，再有装饰。** 数字只从课程/项目数据生成：课程 4 / 18 已上线、2 个项目、
   0 篇公开手记。不编等级、不写空宣言、不铺“待刊”占位、不加装饰英文与编号。
2. **醒目的色块与角色互不压住。** 日间首页是一部满幅角色原画（《向日面》），左下压
   一块墨色刊名板；夜间沿用深墨场，塞莱斯特在左、标题在右。字不压人脸与公式。
3. **一套几何，两种光。** 标记是双透镜；最重的字形用无衬线 900；英文用 Archivo 的紧凑
   全大写。黏贴的荧光渐变已退场（`--il-grad` 只留给可选的品牌注记，不在新主页面使用）。
4. **该空就空。** 手记、知识库、收藏馆的空态只有一个小色面板和两个真出口，
   不画假封面，不恢复已归档课程。

## 2. 品牌与视觉资产

### 2.1 Double Lens / 双透镜

| 文件 | 用途 |
| --- | --- |
| `static/iterlight/brand/brand-mark.svg` | 纸面深墨版：左#1F3BFF、右#FF3F83 两枚透镜，交叠为深墨，中心一枚酸绿点 |
| `static/iterlight/brand/brand-mark-paper.svg` | 深色底反白版（页脚等处按底色使用） |
| `static/iterlight/brand/brand-mark-mono.svg` | 单色版：只用两个菱形轮廓，供小尺寸单色印刷 |
| `static/iterlight/brand/favicon.svg` | 64px 圆角纸底的双透镜母图 |
| `static/favicon.ico`、`favicon-16x16.png`、`favicon-32x32.png`、`apple-touch-icon.png`、`safari-pinned-tab.svg` | 由 `tools/iterlight/make-brand-icons.py` 同几何栅格化/单色化 |
| `static/iterlight/og-1200x630.jpg` | 1200×630 分享卡：全幅《向日面》+ 左下墨色刊名板；源 `tools/iterlight/og-source.html`、渲染器 `render-og.cjs` |

标记的最小高度：界面 22px、favicon 16px；不旋转、不拉伸、不加投影。旧 PALIMPSEST 的
“行间折光 / 棱镜柱”标记、旧首页轨道、旧吉祥物图标均已退场。

### 2.2 两位主持者

- **司昼 · 朝凪澪 / Asanagi Mio**：蓝黑长卷发与发顶弯翘、晴蓝眼、白底蓝牵牛花和服、
  深蓝腰带；蓝蝴蝶结、白花与玻璃风铃在本人左侧（观者右）。第二轮新绘的横幅
  **《向日面》**（1536×1024）用于日间首页 hero：白色场、电光青大圆盘、柠檬黄面与橙粉
  光带，人物低机位全身扭转、举臂扬袖；请求 quality high，实际回执为 low。
  文件 `static/iterlight/art/mio-day-r2-{560,840,1536}.webp`。
- **司夜 · 塞莱斯特·德·瓦尔蒙 / Céleste de Valmont**：银白长卷发与编辫、石榴红眼、
  左眼尾下小痣；黑色高领长裙、酒红披风、红蔷薇与黑丝带。夜间首页 hero、关于页右图
  仍是第一轮已审阅的《夜棱镜回望》，文件 `celeste-night-{560,840,1122}.webp`。
  第二轮夜间新图已形成 1536×1024 方案并发起生成，但 Codex 图像额度不可用，**没有新图落地**；
  详见验收报告 6.1，不拿第一轮旧图冒充新作。

两位只在首页 hero、关于页档案与 404 的品牌图形里出现；课程、读本、工具栏不放角色。
第一轮日/夜原图由 `prototype/art-source/iterlight-v2/GENERATION_LOG.md` 记录；
关于页仍用第一轮司昼《光先落在她眼里》与司夜《夜棱镜回望》的竖幅原画。

### 2.3 图像资产

| 资产 | 规格 / 来源 | 用法 |
| --- | --- | --- |
| `static/iterlight/art/mio-day-r2-{560,840,1536}.webp` | 第二轮《向日面》新绘横幅，1536×1024 原图（过程区原图 sha256 `75b8f15b…`）；560×373 / 840×560 / 1536×1024 | 日间首页 hero 全幅：`object-fit: cover; object-position: center top`，`sizes=100vw`，≤860px 改为图上、墨色刊名板在下 |
| `static/iterlight/art/mio-day-{560,840,1122}.webp` | 第一轮《光先落在她眼里》 | 关于页左图；不再用于首页 |
| `static/iterlight/art/celeste-night-{560,840,1122}.webp` | 第一轮《夜棱镜回望》 | 夜间 hero、关于页右图；第二轮新夜间图因生成额度未落地 |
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
- **首页**：`il-hero` → `il-rail`（五项真实入口：课程、工坊、本博客、手记、向下箭头）→
  `il-home-courses`（回归分析大课名、4/18 进度、四讲清单）→ 仅当有公开文章时的
  `il-home-posts`（当前 0，不显示）→ `il-home-work`（深场、CMC 概念海报与项目行）→
  `il-home-about` 短句 → 页脚。
  - **日间**：新绘《向日面》1536×1024 满幅铺开，左下叠 452px 墨色刊名板（kicker、巨字
    「迭光 / ITERLIGHT」、lede、两枚按钮、真实 4/18 credit；白字或酸绿点）。≤860px 时
    原图在上（3:2）、全宽墨色刊名板在下；≤380px 再降字。刊名板永远是实底，不压人脸。
  - **夜间**：`html[data-theme=dark]` 时仍是第一轮深紫场折幅：塞莱斯特在左（原画竖裁）、
    右侧大标题与描边 ITERLIGHT；夜间新图待额度恢复后再换成与日间同构的横幅。
  - 只有日间 hero 的覆盖写在 `html:not([data-theme="dark"])` 下；不要把这些规则误扩到夜间。
- **课程目录**：大 H1 → 主线课程双栏（左：课程名/简介/进度/两个按钮；右：蓝底真实课表）→
  底注；没有课时网格、没有占位卡片。
- **课程主页**：白纸 H1 → 深色进度牌（4 / 18、来源、日期、作者）→ 课节目录 →
  折叠的未发布章（仍可展开）→ 编校记录与许可。
- **手记**：大 H1 → 粉色空态小面板（两个行动）→ 回到首页；有公开文章时才渲染列表。
- **工坊**：深场 CMC 主档（整幅概念图）→ “其他项目”两行（含本博客，含真实标签/链接）→ 回首页。
  CMC 项目页：深场 H1、标签、海报与图注、项目说明、2 列文档目录（16 篇）。
- **关于**：H1 + Double Lens 大标 → 四格真实统计 → 两位原画双联（日/夜）→ 本站事实与
  站点说明链接 → 刊记。统计来自真实数据（课程 / 已上线 / 工坊 / 手记）。
- **搜索**：大 H1；输入框禁用至索引就绪；真实快速入口 6 条（不含尚未有内容的空页面）。
- **404**：深色/浅色都用 Double Lens 大图；不写英文口号，三个出口（首页/搜索/课程）。
- **空页**：知识库、手记、收藏馆、笔记 → 紧凑 `il-blank` 面板（标题 + 一句解释 + 出口）。
  语录 40 条保留搜索/语言筛选；标签总览按学科分组 + 本地筛选（`terms-filter.js`）；
  标签词条页分页列出（每页 10 条，沿用旧 `/page/1/` 重定向）。
- **页脚**：夜墨底、反白 Double Lens、四组真实链接；不出现装饰编号、卷次与英文口号。

## 6. 组件与交互

| 组件 | 规则 |
| --- | --- |
| `.il-header` | 70px 纸/夜底；品牌 = Double Lens + `ITERLIGHT` + 小型「迭光」黑签；当前栏目 2px 下划线；主题按钮有可见文字（夜间/日间）与 `aria-pressed`；≤860px 收为「主题」「目录」两按钮。 |
| `.il-index` | 原生 popover 全站目录：从菜单生成，过滤掉 `search/collection/library/notes` 等重复页；点击外区/Esc 关闭，焦点回到目录按钮；屏幕内 10px 边。 |
| 按钮 | `.il-btn` = 2px 圆角实底（日间近黑底暖白字；夜间酸绿底深字）；`.il-link` 为带粉色下划线的文字链接；不出现胶囊按钮。 |
| 首页 rail | 五项等高格 + 末格向下箭头；1px 分隔；手机 2×2+1 布局。 |
| 课程课表 | 电光蓝实底、右上浅青弧、白色课名、浅蓝 `#E4E7FF` 摘要、酸绿小点与 4/18 大字；手机单列，文字换行不挤压。 |
| 空态 `.il-blank` | 粉色 6px 左边 + 粗黑一句 + 一行说明 + 两个真出口；知识库/手记/收藏馆复用同构。 |
| 引文 | 搜索框 + 语言筛选 + 计数（`aria-live`）+ 40 条列表；每条有复制按钮与状态；样式为衬线引文肉身、小号蓝链接。 |
| 标签总览 | 4 列词典式索引（≤900px 2 列，≤560px 1 列）；`terms-filter.js` 复用原脚本和 `data-*` 文案。 |
| 读本控件 / 练习 dialog | 保留既有 `.reading-open`、`#reading-panel`、专注模式、字号、打印与随堂练习 dialog 的功能；新 token 通过兼容层生效。 |
| 音乐 | 默认不显示悬浮盘；页脚「音乐 ♪」打开真实乐器面板；播放后才出现右下小组件。 |
| 主题切换 | 点 `.il-theme.toggle`：`data-theme`、`aria-pressed`、可见 label、`localStorage` 同步；日间/夜间 hero 原画互换且夜间图按需载入，无需刷新。 |

## 7. 明暗与动效

- 偏好键与首绘脚本沿用 `skyrim-tone-v1`、`bell/initial-tone.js`（来自 `home-tone.js`）：
  首次绘制前写 `data-theme`；`?tone=`/`#night` 是单次覆盖，不改写偏好；无存储时跟随
  `prefers-color-scheme`。
- 首页夜色图在 `data-night-hero` 页空闲时预热；点击切换时换 `src`（`data-src`）并隐藏日图。
  `tone.js` 负责跨页传递 tone 参数与 View Transition（不支持时瞬间切换）。
- 动效仅有：链接/箭头 4px 位移、卡片/色块 2px 过渡、切换时 320ms 颜色与 160ms 视图过渡。
  `prefers-reduced-motion: reduce` 全部取消。
- 不使用全站性壁纸或动态背景；除角色原画、CMC 概念图与 Double Lens 外不铺插画。旧
  `bg-image`、`bell` 样式只在仍走旧功能表的读本页加载，不覆盖新页面。

## 8. 无障碍、可验证的底线

- **axe-core**：全 21 页 × 1440/768/390 × 亮/暗 = 126 个状态，**全部 0 violations**；
  主要 10 页另测 360 亮/暗 = 20 个状态，同样干净。
- **布局审计**：同 146 个状态无页面级横向溢出、无破图、无 h1 缺失；检查了 24px 可点目标和
  正常滚动下的 visible 元素越界。审计脚本与原始 JSON 在 `work/iterlight/round2/audit-final.log`
  与 `audit-360.log`（过程区，不入库）。
- **功能**：40 项交互核验通过，覆盖主题、持久化、OS 偏好、URL 覆盖、移动目录、音乐面板、
  搜索（真实结果、零结果、范围筛选、`/` 快捷键）、读本设置/专注模式/随堂练习开关、
  无 JS 基线。
- 键盘：全站 skip link；焦点环 2px + 4px offset；可交互控件通常 ≥ 40px，个别 24–32px 有 padding；
  原生 popover 焦点回归；表格/公式/代码横向滚动区由既有脚本补可聚焦容器。
- 颜色对比：`axe` 为 0；不要因为改品牌色而破坏 `--il-on-vivid` / `--il-blue-ink` 的角色。
- 无 JS：导航（popover 为原生）、课程与关于文案、空态、404 均可用；搜索框有 noscript
  说明；读本功能需要 JS 的部件按旧行为降级。

## 9. 文案与品牌声音

- 以中文为主。英文只作刊名、课程名、必要的技术注记；**不写装饰性英文副题**。
- 首页只说事实：「Skyrim 的个人空间」「课程读本、数学建模与本站工程记录。」以及
  4/18、CMC 等数字；不写“自由与秩序”等没有落点的宣言。
- 本轮删改范围：全站主页 hero、栏目引言、工坊/关于/空态/404/搜索；保留课程正文与项目
  现行文档原文。未改 `content/` 与正文。
- 禁用：空口号、卷次/罗马数字/装饰编号、“未来可期”、假数据；不用“老婆/看板娘”口吻。

## 10. 维护契约

- **公壳**：`layouts/_partials/iterlight-header.html`、`iterlight-footer.html`、
  `iterlight-styles.html`、`iterlight-is-fresh.html`、`iterlight-head.html`。
  `layouts/baseof.html` 根据 `iterlight-is-fresh.html` 决定走干净 `<head>` 还是旧
  `head.html`（后者保留 PaperMod + 旧研究样式）。**不要给 fresh 页面再加旧样式表。**
- **fresh 页型**：首页；课程 `catalog` / `book-home`；全部 projects；全部 posts；about、search、
  404；空 library/notes/collection；quotes；taxonomy 总览与 term 词条页。
  **仍走旧功能表**：4 个 regression-analysis 读本章节、`materials`、`toolbox`（共 6 页，
  以及 cs 重定向）。它们保留 `interlinear.css` 兼容层与旧 `30-courses.css` 行为样式；
  迁移其中一页时改 `iterlight-is-fresh.html`，再改 `check-css-split.mjs` 页型表。
- **样式**：`assets/css/iterlight/{00-tokens,10-core,20-home,30-courses,40-journal,50-workshop,60-about,70-pages}.css`。
  `iterlight-styles.html` 按页生成 `home` / `courses` / `journal` / `workshop` / `about` /
  `pages` bundle，页面只加载一个 family；`node scripts/check-css-split.mjs` 是阻断门禁
  （当前：扫 76 个 HTML，检查 61 页 = 首页 1 + 旧功能页 6，跳过 15 个重定向）。
- **段落 reset 守卫**：`10-core.css` 的 `:where(body.il-page p)` 必须保持零特异度。
  若写回 `body.il-page p { margin: 0; }`（0-2-1），会静默压过所有 `<p class="il-*">`
  的 `margin-top`（课程英文名、引语 lead 与标题撞字的根因）；`check-css-split.mjs` 已加断言。
- **模板入口**：`layouts/home.html`；`layouts/courses/{catalog,book-home}.html`；
  `layouts/posts/{journal,single}.html`；`layouts/projects/{list,project-home,single}.html`；
  `layouts/taxonomy.html` + `layouts/_default/term.html`；`layouts/_default/{quotes,notebook,
  library-topics,collection}.html`；`layouts/search.html`；`layouts/404.html`；
  `_partials/iterlight-about.html`。
- **数据源**：`data/course-catalog.yaml`、`data/textbooks/regression-analysis.yaml` 的公开状态、
  项目 front matter、`site.RegularPages`；首页/关于页数字由模板计算，不写死“4 / 18”以外的
  可验证内容（数字通过 i18n 占位符带入）。`data/workshop.yaml` 的 `my-blog` 自环已删除。
- **资产重生成**：`python tools/iterlight/make-brand-icons.py`（图标）；
  `node tools/iterlight/render-og.cjs`（OG）；`python tools/iterlight/math-art/convert-site-webp.py`
  （数学封面转码；原图生成见其 README）；中文字体子集见 `tools/iterlight/subset-fonts.py`。
- **验收**：任何视觉改动后：`hugo --minify --gc --cleanDestinationDir` + 全部 `scripts/check-*`
  与 `report-size.sh`；至少跑 `work/iterlight/audit.cjs` 与 `functional.cjs`（过程区）；
  检查 1440/768/390、亮/暗，再看 `git diff` 与 `git status`。

## 11. 来源与许可

| 资产 | 来源 | 边界 |
| --- | --- | --- |
| Noto Serif SC / Noto Sans SC | google/fonts 可变字体；子集由 `subset-fonts.py` 生成 | SIL OFL 1.1 |
| Archivo / DM Mono / Instrument Serif | google/fonts 官方字体文件；许可在 `static/fonts/iterlight/licenses/` | SIL OFL 1.1 |
| 司昼《向日面》新绘 | 由图像创作服务生成：请求 high / 1536×1024，实际回报 quality low / 1536×1024；原图 sha256 `75b8f15b…`、2,066,535 B，在过程区 `work/iterlight/round2/art-review/` | 项目原创资产；同一身份参考 `blog-mio-day-v2`，人工审阅通过后才接入日间 hero；不能宣称 high 档生效 |
| 司夜第一轮《夜棱镜回望》、司昼第一轮《光先落在她眼里》 | 第一轮已审阅 v2 原案，服务端图像模型生成；日志在过程区 | 项目原创资产；关于页继续使用；第二轮夜间新图尚未生成 |
| CMC Phase Plate | `tools/iterlight/math-art/scripts/generate_cover.py` 确定性计算绘制 | 项目原创；明确为概念图版，非数据/计算结果 |
| Double Lens / OG 字排 | 本项目设计与栅格化 | 项目原创 |
| 课程笔记、公式与项目文档 | 见 `data/textbooks/`、项目正文与原许可 | 本轮未改正文，许可不变 |
