# ITERLIGHT · 迭光 — Visual Identity & Design System

生效日期：2026-12-21。本文是行间学社公开站点的现行视觉规范；它取代
`docs/interlinear.md` 的 **PALIMPSEST** 装帧标准（后者保留为历史记录）。
实现与验收证据见 [ITERLIGHT Implementation & Acceptance Report](ITERLIGHT-Implementation-and-Acceptance-Report.md)。

## 1. 一句话与原则

**行间学社 / Academy of Interlinear Studies** 是 Skyrim 的个人数字空间：学生在书页行间、也在
读数与代码之间活动。`ITERLIGHT`（迭光）把这件事说成光穿过棱镜：同一束白昼光在纸面折出蓝、
青、酸绿、洋红，再叠成夜里的星图。刊物英文副题用 **Refraction Edition /  refraction, not decoration**。

四条可执行原则：

1. **把颜色、人物和问题放在一起，但不互相压住。** 高饱和色只做大色块、细线和小面积强调；
   正文与人物面部不叠装饰字，不把数学曲线贴在人像上。
2. **结构先于装饰。** 课程=蓝色的读本/课表；手记=粉色留白；工坊=深蓝档案；关于=纸面两种光。
   读者一眼能判断“我在哪个房间”。
3. **纸与墨仍是底，电光是事件。** 大面积暖纸 `#fbf5e8` 与紫墨 `#17132c`；夜蓝自成体系
   `#0b1024`。没有玻璃拟态、霓虹外发光、重投影或通用 SaaS 渐变。
4. **如实留白。** 空的手记、空的知识库、未开箱的收藏馆都有完成度很高的空态，不生成假内容；
   不恢复归档课程，不把草稿放到首页。

## 2. 品牌与视觉资产

### 2.1 标记：行间折光 / Interval（最终采用 C）

| 文件 | 用途 |
| --- | --- |
| `static/iterlight/brand/brand-mark.svg` | 深墨版，常用刊头标记：两条“行间支架”之间穿出三束折光，右下是一颗酸绿光点 |
| `static/iterlight/brand/brand-mark-paper.svg` | 暖纸/反白版（深色页脚、深色封面） |
| `static/iterlight/brand/brand-mark-mono.svg` | 单色印刷/小尺寸单色传播 |
| `static/iterlight/brand/favicon.svg` | 浏览器图标 SVG 源 |
| `static/favicon.ico`,`favicon-16x16.png`,`favicon-32x32.png`,`apple-touch-icon.png` | 从 SVG 派生的根目录图标；`hugo.toml` + PaperMod `head.html` 读取 |
| `static/iterlight/og-1200x630.jpg` | 全站与首页 Open Graph / Twitter 卡片（1200×630） |

标志不是「彩色斜杠」抽象：两条直角支架是“行间”，中间穿行的青/蓝/洋红折线是“光”，
酸绿点是“一问”。最小使用高度 24px（界面）/ 16px（favicon）；不得重新着色、描边、拉伸或
旋转，不在人物面部上叠用。旧四款候选稿只留在过程区 `work/iterlight/logo-study.html`，
不进入站点；旧 `interlinear/favicon.svg` 已退役。

### 2.2 两位原创主持者

以已有原创正典为准，**本轮不重绘、不回炉角色**：

- **司昼 · 朝凪澪 / Asanagi Mio** — 黑蓝长发、晴蓝眼、水色牵牛花和服、蓝蝴蝶结与玻璃风铃。
  白昼面的情绪：好奇、直接、像刚推门进来。站内用 `mio-day-*`。
- **司夜 · 塞莱斯特·德·瓦尔蒙 / Céleste de Valmont** — 银白长卷发、石榴红眼与小痣、
  黑色高领长裙、酒红披风、红蔷薇与黑猫。夜间面：更冷静、更近、更深。站内用 `celeste-night-*`。

她们是“主持者 / 两位学社同路人”，不是商品标签或恋物贴纸。只在首页 Hero、关于页的
角色档案与空态里大制作出现；课程目录、卡片、读者正文与工具栏不放角色。

### 2.3 图像资产与构图

| 资产 | 规格 / 来源 | 用法 |
| --- | --- | --- |
| `static/iterlight/art/mio-day-{560,840,1122}.webp` | 由 `prototype/site/assets/art/iterlight-v2/mio-day.webp` 派生；原图为一次生成的 1122×1402 opaque 图 | 首页日间 Hero；`srcset` 560/840/1122 |
| `static/iterlight/art/celeste-night-{560,840,1122}.webp` | 同上，`celeste-night.webp` | 首页夜间 Hero；首屏只装饰/预取当前主题对应图 |
| `static/iterlight/art/field-cmc.svg` | `tools/iterlight/make-field-art.py` 确定性生成，820×640 | CMC 项目封面 / 工坊主档。显式标为 **概念构图**，不是实验数据或计算结果 |
| `static/iterlight/og-1200x630.jpg` | 以真实 Hero 人像 + 品牌字排印合成；源见 `tools/iterlight/og-source.html` | 社交分享；不冒称额外生成的角色 |
| `work/iterlight/og-1200x630.png`, `favicon-512.png` | 过程母版 | 不进 GitHub Pages，只供追溯 |

生成记录（过程区 `prototype/art-source/iterlight-v2/GENERATION_LOG.md`）：2026-12 设计阶段以
image 生成服务产出，gpt-image-2 请求、实际由服务端 `gpt-image-2-codex` 交付，实际输出
1122×1402、opaque、quality medium；两张各一次成功。未用生成图冒充实拍或数据。角色身份、
服饰、发色与痣等由设计审阅通过后才被采用；污染样本留在 `review/`，没有进入站点。

**椭圆透镜构图（首页）**：人像以 `clip-path: ellipse(86% 112% at 108% 50%)` 裁成从右页边切入的
透镜，青色与洋红错位 echo 只做边缘折射；三组轨道椭圆 SVG 共用同一圆心围绕角色，从纸面
延伸到图内，形成“数学是空间结构”的视觉论证。轨道线永不在面部或标题上打结。旧版
“P3 棱镜柱压在人像脸上”的方案已否决。

## 3. 色彩令牌（`assets/css/iterlight/00-tokens.css`）

所有页面只读语义令牌（`--il-*`）；旧功能页的 `--f-*` / `--ix-*` 在该文件里集中映射，
不再各自定义第四套颜色。以下为亮/暗两套的关键值：

| 语义 | 日间 | 夜间 | 用法 |
| --- | --- | --- | --- |
| paper | `#fbf5e8` | `#0b1024` | 页面暖纸 / 夜底 |
| paper-2 | `#fff9f0` | `#111834` | 抬升的纸面、卡片 |
| surface | `#fffdf7` | `#151d3d` | 控件、面板 |
| ink | `#17132c` | `#fff8ed` | 标题、正文主墨 |
| body | `#2d2542` | `#e1ddf4` | 长文正文 |
| muted / faint | `#625a77` / `#716a83` | `#b6bcda` / `#a4acd0` | 说明、注记；均通过 4.5:1 正文对比 |
| hair / hair-strong | 紫墨 16% / 36% | 纸白 18% / 40% | 1px 分隔、2px 主分隔（不用灰阶硬编码） |
| blue / blue-ink | `#273aff` / `#1b30c9` | `#93a6ff` / `#b2c0ff` | 主行动、链接；链接文字用 *-ink 以满足对比度 |
| cyan | `#18d5df` | `#62e8ec` | 轨道、光晕、封面大色块 |
| acid | `#ddf43a` | `#e6f763` | 高亮点、选中、进度；**不承载白字** |
| pink / pink-ink | `#ff4d9a` / `#ad1d64` | `#ff8ac4` / `#ffadd6` | 手记、强调注记 |
| coral / orange / iris | `#ff7d33` / `#ff9126` / `#674bff` | 对应提亮 | 光谱色带、标签点、渐变端点 |
| on-vivid | `#100b26` | `#100b26` | 青/酸绿/粉等亮底上的深字 |
| selection / focus | `#e6f85b` / `#1d32d8` | `#e6f763` / `#ffe065` | 选区、键盘焦点环 |
| night | `#0b1024` | 同 | 页脚、工坊主档深色面 |

渐变 `--il-grad`（蓝→紫→粉→橙→金）**只**用于首页 `Iterlight` 主词的粗体字面、徽标三束折光与
OG 字面；其余全为实色。`--il-on-vivid` 确保亮色底上永远是深字；白字只出现在蓝底/深底。

## 4. 字体与排印

四种角色、全部自托管（`static/fonts/iterlight/fonts.css`），无外部字体 CDN：

| 角色 | 家族 | 文件 / 许可 | 用法 |
| --- | --- | --- | --- |
| 中文展示/阅读衬线 | **ITERLIGHT Serif**（Noto Serif SC VF 子集） | `NotoSerifSC-VF-subset.woff2`，约 665 KB；OFL 1.1 | 大标题、正文长读、图注、导航 |
| 中文界面无衬线 | **ITERLIGHT Sans**（Noto Sans SC VF 子集） | `NotoSansSC-VF-subset.woff2`，约 511 KB；OFL 1.1 | 按钮、标签、元信息、紧凑 UI，不超过 14px 的辅助字 |
| 英文斜体展示 | **Instrument Serif** 400 italic / normal | `files/instrument-serif-*.woff2`，OFL 1.1 | `Iterlight`、`Fields in making`、栏目英文副题；中文大标题旁唯一的“亮”字 |
| 技术注记 | **DM Mono** 400 / 500 | `files/dm-mono-*.woff2`，OFL 1.1 | 日期、编号、图片注记、代码与状态数字 |

排印层级（`clamp()` 在三档视口间连续）：

- 首页 Hero 中文：`clamp(5.4rem, 10.6vw, 10.8rem)`（平板与手机再降两档），字重 900，行高 0.95，
  字距约 `-0.08em`；`Iterlight` 用 Instrument Serif Italic，带唯一允许的渐变字面。
- 栏目大标题按色面在约 4–12rem 之间（课程 9.2rem、手记/工坊 12rem、内页与课表 6–9rem 上限），
  ≤560px 再降一档；英文斜体延伸到下一行，与中文标题组成“一刊一册”的封面节奏；课程页、
  手记页、工坊页共用版式但各有色面。
- 正文：`clamp(0.98rem, 1.02vw, 1.06rem)`，行高约 1.95；长文 46rem 以内；内嵌公式/表格允许横向滚动，
  表格、代码、公式在真正溢出时由脚本补 `tabindex=0` 与 `role=group`。
- 小字灰度只用 `muted` / `faint`；9.5–11px 只作装饰注记，不作为唯一信息载体。

字体子集工具：`tools/iterlight/subset-fonts.py` 扫描 `public/`、`content/`、`i18n/`、`layouts/`、`data/`
中实际出现的字符重新生成两个中文字体；**新增文案后要重跑**（否则缺字回退系统宋体/黑体）。
命令见工具文件头。许可文件在 `static/fonts/iterlight/licenses/`。

## 5. 布局与响应式

- 画布上限 `--il-max: 1400px`；左右边距 `--il-gutter: clamp(20px, 4.4vw, 64px)`；
  `.il-shell` 宽 `min(calc(100% - 2gutter), max)` 居中。Hero 文案用同一条中线，不能出现“只有首页
  多缩进 20px”的错位。
- 公共题签 `--il-header-h: 78px`；桌面为左侧标记/刊名 + 右侧 4 个栏目与检索/主题按钮；
  ≤880px 收起为右侧两个按钮（主题、目录），`.il-index` 原生 popover 打开，左右各留 10px；
  它由浏览器负责 Esc 关闭、外点关闭与焦点归还。
- 断点：`1040px`（双栏收成单栏的起始）、`980px`、`880px`（导航切换）、`768px`、`560px`（大标题
  进一步降档、长页副图退场）、`360px`（最小证物视口）。目标：390 / 360 / 768 / 1280 / 1440
  五档无横向溢出、无被裁标题、无被装饰色压住的文字。
- 布局基线：
  - 首页：`il-hero`（满幅）→ `il-intro`（两句定位 + 索引号）→ 蓝色 `il-course-spread`（真实 4/18
    进度 + 四讲列表）→ 粉色 `il-journal-band`（空态）→ 深蓝 `il-workshop-band`（CMC 概念图 +
    本博客入口）→ `il-home-close`（关于短句）。
  - 课程：`catalog` 为左侧课程主卡 + 右侧蓝色课表块；`book-home` 为 Hero + 深色进度牌 +
    四讲阅读顺序 + 来源/许可；`book-chapter` 保持功能骨架，仅换皮与 token 继承。
  - 手记：`il-journal-empty` 的粉色留白宣言，不显示假文章；未来有文时显示文章列表（`il-journal-roll`）。
  - 工坊：深色 CMC 主档、纸面“其他项目”列表；CMC/My-blog 项目页、嵌套索引与文档读本。
  - 关于：双栏 Hero（姓名/英文斜体/主张与真实进度）→ 三个数字事实 → “两个方向 / 两个主张”
    → 两位角色档案（大图各占整栏）→ 房间索引 → 页脚。
  - 检索、404：与内页同壳的搜索/遗失光页；不恢复旧 PALIMPSEST 的圆形装饰。

## 6. 组件与交互

| 组件 | 规则 |
| --- | --- |
| `.il-header` | 纸面、78px、1px 分隔；当前栏目用蓝色下划线（2px）。品牌链接不用 aria-label 覆盖可见文字；主题按钮带可见“夜间/日间”与 `aria-pressed`。 |
| `.il-index` | 全站目录 popover：两列 01–09 索引 + 关于/检索；不复制正文导航；手机高度不得超出视口。 |
| 按钮 | `.il-btn` 为 3px 圆角、蓝深底白字（夜间纸白底深字）；次按钮用 `.il-link` 细下划线，hover 下划线变粗/变色；不出现胶囊。 |
| `.il-card`/项目卡 | 纸面、1px 发丝线、3px 圆角（最多一处 3px→32px 的大圆角作“折角”）；不使用浮起阴影。 |
| 课程课表块 | 电光蓝实底；青色圆只在右上角，不压数字；酸绿只作进度条与光点；课名白字，摘要提高对比到 `rgba(255,255,255,.9)`。 |
| 文档目录 `.il-doc-tree` | 嵌套仅用缩进、细线与标题/描述双行网格；移动端长描述换行，不再撑破页面。 |
| 读本控件 | 保留既有 `.reading-open`、`#reading-panel`、专注模式、字号、打印、题注与随堂练习 dialog 的功能；仅替换字体/颜色/圆角与夜间对比。 |
| 音乐 | 默认**不**显示悬浮盘；页脚「音乐 ♪」用 `data-music-open` 打开真实的乐器面板；开始播放后悬浮小盘出现在右下；≤740px 固定于右下 42px，不盖住读本“Aa”或页头。 |
| 页脚 | `--il-night` 深蓝底、暖白字、三列链接；左列品牌+简介，右列阅读/索引/学社（音乐、源码、RSS、回顶）；底部版权与 “Hugo + KaTeX · self-hosted”。 |

## 7. 明暗、动效与无障碍

- 唯一偏好键 `skyrim-tone-v1`（`light` / `dark`）；`pref-theme` 兼容旧值；`?tone=` 与 `#night` 是
  单次覆盖且不写入偏好；无存储值时跟随 `prefers-color-scheme`。`home-tone.js` 首绘前写 `data-theme`
  并预取当前主题的主图；`tone.js` 做跨页链接的 tone 参数传递、View Transition（降级为瞬时）、
  `aria-pressed` 与可见标签同步、夜间图按需换入。
- 动效只做：hero 轨道/echo 的慢速轻微位移、链接下划线与箭头 4px 位移、卡片最多 2px 抬起、
  主题切换的 320ms 颜色过渡。`prefers-reduced-motion: reduce` 下全部取消。
- 对比：正文/说明在亮暗两套均 ≥4.5:1；青、酸绿、粉等亮底上只用 `--il-on-vivid` 深字；不把白字
  放在亮色块。axe-core 2.1/2.2 A/AA 全页扫描目标为 **0 violations**（见验收报告矩阵）。
- 键盘：跳阅读链接、可见 focus ring（2px、offset 4–6px）、所有交互控件 ≥24px（多数 ≥40px）、
  手机菜单 Esc/焦点返还；公式、表格、代码块横向滚动区域自动可聚焦。
- 无 JS：内容、链接、单 h1 与导航原生 popover 仍可用；搜索框给出 noscript 提示；音乐按钮隐藏。

## 8. 文案与品牌声音

- 中文为主，英文只承担刊名/栏目/技术注记；不写没有信息量的英文装饰句。
- 首页文案先给“为什么”，再给事实：`不只是把喜欢的颜色、人物和问题放在一起，还要让它们彼此照亮`
  与真实进度（4/18、已上线课程、CMC 项目、空手记）并列；不写假数字。
- 本轮访客可见文字在 `i18n/zh.toml` 的 `il*` 键（190 个 `il*` 键）；JS 文案用 `data-*` 传入
  （如 `ilScrollRegion`、音乐按钮 aria 原已本地化），模板不写硬编码中文。
- 禁用：叹号轰炸、销售式形容词、“未来可期”空话、把角色当“老婆/看板娘”的措辞。

## 9. 内容与主题解耦 / 维护契约

- 模板只读事实源：首页课程数字与四讲来自 `data/textbooks/regression-analysis.yaml`、公开单元清单
  与既有 course partials；手记从 `site.RegularPages` 读取（现为 0 篇公开）；项目列表从 `site.Sections`
  的真实页面读取；关于页的数字从真实内容/时间生成。**不为视觉改正文与 front matter**，不新增公开内容。
- 内容与页面类型映射：`layouts/home.html`、`layouts/courses/{catalog,book-home}.html`、
  `layouts/posts/{journal,single}.html`、`layouts/projects/{list,project-home,single}.html`、
  `layouts/search.html`、`layouts/404.html`、`layouts/_partials/iterlight-about.html`。
- 公共壳：`iterlight-header.html` / `iterlight-footer.html` / `iterlight-styles.html`；页面级 CSS
  位于 `assets/css/iterlight/00-tokens.css, 10-core.css, 20-home.css, 30-courses.css,
  40-journal.css, 50-workshop.css, 60-about.css, 70-pages.css`。
- 样式按页拆包：首页只加载 `css/iterlight/home.min.<hash>.css`；新主页面按 family 只加载
  `courses/journal/workshop/about/pages` 之一；仍使用旧功能版式的页面（读本正文、library、notes、
  collection、quotes、tags 等）加载 `pages` 核心 + `interlinear.css` 兼容层 + 原有功能表。
  `scripts/check-css-split.mjs` 是这条契约的阻断门禁；新增页面必须登记其 family 与预期构件。
- **旧功能模块留待下一轮**：`interlinear.css` 兼容层与 `assets/css/folio/30-courses.css` 仍在为读本、
  知识库、收藏馆、语录等提供必要行为样式；不要再向它们加新品牌样式，也不要直接删文件。
  先迁移该页模板，把它纳入 fresh，再删对应旧规则。
- 新增页面/组件的顺序：先看 00-tokens 的语义色 → 用 `.il-shell` / `.il-kicker` / `.il-btn` /
  `.il-link` 等基础类 → 在所属分桶写规则 → 在 `iterlight-styles.html` 接 bundle →
  跑 `hugo --minify --gc --cleanDestinationDir` 与 `node scripts/check-css-split.mjs` →
  按 1440/768/390/360 + 亮暗测溢出与对比。不要内联 `<style>`；新文案先加 i18n。

## 10. 来源与许可

| 资产 | 来源 | 许可 / 边界 |
| --- | --- | --- |
| Noto Serif SC / Noto Sans SC | google/fonts 官方可变字体；子集由本仓库脚本生成 | SIL OFL 1.1，许可原文在 `static/fonts/iterlight/licenses/` |
| Instrument Serif / DM Mono | 官方 Google Fonts 静态文件 | SIL OFL 1.1 |
| 日/夜角色主图 | 本轮沿用 2026-12 已审阅的 ITERLIGHT v2 原案；生成日志在过程区 | 角色与图稿为本项目原创资产；不重生成、不混入其他商业角色 |
| 轨道、棱镜、field-cmc.svg | 本项目手写 SVG / `make-field-art.py` 确定性生成 | 项目原创；明确为概念构图，非实验数据 |
| 品牌标记与 OG | 本项目设计 / 本项目字排印合成 | 项目原创；候选稿不进站点 |
| 既有课程笔记、公式与文章正文 | 见 `data/textbooks/` 与原课程门禁 | 原许可（CC BY-NC-SA 等）不变，本轮未改正文 |

变更此文档时：保持具体数值可实现、与 `00-tokens.css` 及模板一致；过程图与实验结论放
过程区（`work/iterlight/`、`prototype/docs/iterlight-v2/`），不要写进本规范冒充已上线。
