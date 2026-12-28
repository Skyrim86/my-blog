# 公共组件与设计规范

适用于[建设顺序](blog-direction.md)的第 00 阶段及后续改版。站点使用 Hugo、仓库内的 PaperMod 和原生浏览器组件。内容、展示和本地管理分开维护。公开网站不需要后台服务。

## 从页面找到源码

| 入口 | 负责的内容 | 变更时一起核对 |
| --- | --- | --- |
| `layouts/home.html` | 独立首页，展示澪与塞莱斯特的昼夜海港、更新、唱片和语录 | `assets/bell/home.css`、`assets/js/home-tone.js`、`assets/js/home-cover.js`、`layouts/_partials/home-recent.html`、`assets/js/home-recent.js`。不要从旧的 profile 模板开始改首页 |
| `layouts/baseof.html` | 通用内页，组合 PaperMod、导航、正文和迷你播放器 | `layouts/_partials/extend_head.html`、`bell-styles.html`、`music.html`。关于页由 `bell-about.html` 输出 |
| `layouts/_partials/room-header.html` | 品牌、图标、菜单顺序、更多菜单、主题按钮 | 首页直接渲染。内页由 `room-nav-script.html` 将同一模板与样式编成 `bell/nav.js`，用 `assets/js/room-nav.js` 挂到 `#room-head` 的 Shadow DOM |
| `static/quotes/index.html` | 语录库独立页面，跳过 Hugo 模板 | 使用构建后的 `bell/initial-tone.js`、`bell/nav.js` 固定路径和 `static/bell/` 下的样式。直接打开源码目录不能预览完整导航 |
| `assets/js/tone.js` | 换色、主题随链接传递、搜索快捷键 | 首页和内页都以 `html[data-theme]` 为准；导航内看 `.room.dark`。首页的 `body.dark` 只给仍用旧选择器的首页样式，不能再单独作为主题判据。导航必须先于 tone.js 初始化 |
| `layouts/_partials/music-scripts.html` | 首页与内页的播放逻辑、Media Chrome、曲目 | `assets/js/music.js`、`assets/css/music/player.css`、`assets/js/tracks.js`。保留同站导航、返回与原曲链接，不预取音频 |
| `layouts/index.json` | 公开搜索索引 | `assets/js/fastsearch.js`、`search-rank.mjs`、`scripts/check-search.mjs`。搜索输入优先于全站快捷键 |
| `tools/admin/` | 仅本机运行的管理页 | 界面在 ui，服务在 server.mjs，预览与发布走[现有流程](admin.md)。公开资源不得引用管理页 |

## 复用与视觉

1. 菜单只在共享模板改一次。链接由 Hugo 生成，保留部署子路径。可见文案与辅助名称放 `i18n/zh.toml`。品牌可返回首页，小屏也保留搜索与更多。当前项用 `aria-current` 并辅以形状和字重。
2. 先用 `static/bell/navigation.css` 改共享导航外观。Shadow DOM 不继承页面选择器，专属基础规则放 `assets/bell/room-nav.css`。样式与结构同批加载，避免手机先画出纵向长菜单。不要手改生成文件。CSS 拼接要保留 motion.css 的转场规则。
3. 白昼用蓝白、风铃和清透玻璃，夜晚用近黑、蔷薇红和少量暖金。人物和材质集中在展示区域。阅读区留出连续的正文底色。正文、辅助文字、线条、链接优先使用 `--primary`、`--secondary`、`--border`、`--accent`。首页对应 `--ink`、`--muted`、`--line`、`--accent`。装饰颜色见 finish.css，内页主题值见 study.css，导航颜色在自身的 `--nav-*` 中定义。
4. 界面文字沿用 type.css 的 `--ui`，书面标题使用 `--book`。长文靠字号、行距、字重和留白区分层级。按钮、标签和边框仅用于有操作或分组意义的地方。新组件先验证长标题、无内容、加载失败与深色状态。
5. 链接支持正常打开和浏览器返回，动作用按钮。触控不依赖悬停，键盘有清晰焦点，弹层可通过 Escape 关闭并返回触发位置。输入框、组合输入与打开的对话框优先。减少动态效果时保留完整操作。避免动画改变正文布局。
6. 首页和内页分别加载专属样式。页面首屏只取当前会展示的图片。内页 study.css 已隐藏原主题壁纸，播放器仍使用自己的图。后续若要恢复壁纸，应同时复查预加载与播放组件。

## 复测方法

先生成无草稿的生产构建。在独立预览目录的上一级启动仅限本机的静态服务，保持站点路径与构建地址一致。例如在仓库根目录执行以下两条命令。

```sh
hugo --minify --gc --cleanDestinationDir --destination ../work/样张/phase00/my-blog --baseURL http://127.0.0.1:14860/my-blog/
python -m http.server 14860 --bind 127.0.0.1 --directory ../work/样张/phase00
```

另开终端，使用能找到 playwright-core 的 Node 环境和已安装的 Edge。可将 NODE_PATH 指向仓库外已有的 node_modules，或用 BROWSER_CHANNEL 选择本机浏览器。

```sh
node tools/site-baseline.mjs http://127.0.0.1:14860/my-blog/ 3
```

每个页面和主题组合用新浏览器上下文。加载并首次绘制后再等 650 毫秒，记录请求数、响应体字节、首次内容绘制和 load 时间。shift 是采样期内无近期输入的布局偏移之和，不代表完整访问周期的 CLS。对比时固定浏览器版本、屏幕、服务端压缩与动效偏好。本地静态服务不压缩，线上结果单列。浏览器复测为可选工具，不增加正式构建依赖。

第一轮另查 320、390、740、941、1080、1440 像素宽度，检查页面溢出、导航一致性、更多菜单、Escape、昼夜切换和音频请求。改版还要手动核对正常动效、键盘焦点、播放器切页和返回。发布前按仓库既有规则检查体积、链接和模板。第 01 阶段重点复测手机首页的语录、样卡与唱片初次排版，给动态区域预留空间。

## 首页插画与旧链接

昼夜封面为 `static/bell/scene-quay-{day,night}.webp`。换图时同步检查首页预加载地址和 home.css，确保首屏只请求当前一幅。角色原画与设定在项目手册的「昼夜角色正式人设与绘制依据」。首页背景不放画集，收藏馆原有 `?card=N` 深链接仍通过 home-gallery.html 打开样卡，特效样式按需加载。播放器唱片与收藏馆缩略图由 `tools/backgrounds/make-bell-rasters.py` 从原图生成 `disc-{day,night}.webp` 与 `*-grid.webp`；列表与大图分开加载，换原图后要重跑该脚本。

### 潮汐帖：首页的历书层（2026-12-18）

首页 `hero` 的背景叫「潮汐帖」：不是第二套壁纸，也不是新入口，只用一枚按本地时辰转动的星盘、一条册页题签和一面拱窗画片，把已有的昼／夜封面装进同一册书。新增样式 `assets/bell/almanac.css` 由 `layouts/home.html` 拼进首页表，星盘由 `assets/js/home-almanac.js` 在浏览器内生成 SVG，不请求新图片。

- 宽屏（≥1240px）把 `scene-quay-{day,night}.webp` 收进拱窗画片，左栏留题签；741–1239px 仍是整幅插图，只加细框；≤740px 沿用原图在上、文案在下的堆叠。标题字号和 `--alm-arch-left` 一起处理 1240px 断点及 1920px 以上的宽屏留白。
- 星盘按读者的本地时钟每分钟走一格，不读定位、不请求时间服务；JS 按题签的实测位置把圆心锚在题签上方（圆盘下缘距文字 11px，缩放与字体就绪后重算），圆盘不压标题。日轮与月牙、题签的「晨汐／夜航」只看 `html[data-theme]`，仍由站点的主题按钮两态切换，没有新增背景偏好或切换入口。`prefers-reduced-motion: reduce` 下无过渡、无星屑呼吸、无指针偏转；只有精细指针才启用那不到 2° 的倾斜。
- 插图与星盘同放在 `.hero-backdrop` 里裁切；`.hero` 本身不设 `overflow:hidden`，否则底部接缝的宝石星徽会被削成半颗。
- 题签名必须以 `alm-` 开头。`assets/js/music.js` 用全局 `.vol` 写音量；2026-12-18 首版曾因此把 `VOL. I · 晨汐` 写成 `50%`，`verify-home.cjs` 保留这一条断言。改图、改标题字号或断点后，按 `../../work/样张/background-rework-20261218/` 的截图与脚本重跑 320–1920px 的昼夜两态。

### 组件层的几处收整（2026-12-18）

- **搜索页**（`assets/css/search.css`）：「快速前往」与结果不再是一张张独立白卡；提示变成带尾线的目录小标题，条目标题共用上下细线，悬停时整行淡底、箭头右移一点。保留整行 `.entry-link` 点击范围与 `:focus-visible` 焦点环，有查询/空查询只由同一条 `.searchResults` 规则承接。
- **标签分组**（`00-theme.css` + `static/bell/sections.css`）：把 `.terms-group-title` 从旧的全局玻璃底衬名单里移出，分组标题改成素面宋体 + 一条渐隐细线。隐藏组的 `[hidden]` 仍由原规则控制；`display:flex` 只写在 `:not([hidden])` 上。
- **读本左栏**（`assets/css/courses/reader-materials.css`）：侧栏桌面列从 184–200px 放宽到 204–232px（1440px 实得 230px），目录 summary 行高 1.45 并 `text-wrap: balance`，单元标题不再剩一个孤字。≤900px 的抽屉形态不变。
- **工坊总览**（`static/bell/sections.css`）：只补 `.main:has(>section.workshop)` 的 1050px 卷首；**不要写成 `>.workshop`**，否则也会命中单项目的 `.project-home.workshop` 并改坏它的纸页。页头的面板底、边、阴影与旧伪元素在 `section.workshop>.page-header` 上清掉，重新接回花枝题首。
- **首页最近更新**（`assets/bell/home.css`）：行有悬停淡底与题名变色；展开摘要时整行保持淡底。底色只用已有 `--wash`，不新增色值；减少动态时去掉过渡，不改变高度或展开逻辑。

四处的复测脚本、截图与指标在 [`../../work/样张/component-polish-20261218/`](../../work/样张/component-polish-20261218/)。

### 组件层第三轮：正文容错、剩余索引与阅读记忆清理（2026-12-18）

- **窄屏宽表**（`assets/css/extended/08-reader.css`）：390px 下 CMC 的 `problem-01/02/03` 被表格里的 KaTeX 撑出 194 / 130 / 3px。主题虽让 `table` 自己 `overflow-x:auto`，表格内的厚度仍让 `documentElement` 变宽；加 `.post-content:has(table){overflow-x:clip}` 把页面截回正文列，表格保留独立横滑区（实测 `table.scrollLeft=100` 可滚、窗口 `scrollX=0`）。旧的“宽表格不用管”结论已在 `docs/features.md` ㊱ 改正。
- **关于页站点索引**（`27-bento.css` + `bento.html` + `data/about-bento.yaml`）：八格白卡收成两列细线目录，题名、说明、箭号同页；类别色只留在题名下的短线。`wide` 字段与 sections.css 的白卡覆盖一起删掉；390 一列、1440 两列。
- **项目详情索引栏**（`05-project.css` + `16-list-tools.css` + `list-tools.js`）：项目标签从白面板改成细线文本行；排序与标签筛选不再是一整排胶囊按钮，改成有可见小标签（排序／按标签筛选）的文字索引，激活项用 accent + 下划线，并补上 `aria-pressed`。
- **课程总览核验页脚**（`courses/catalog.css`）：`.catalog-method-single` 的白卡改成细线下的页尾注，课程卡里的主按钮仍是实底。
- **交互态**：列表工具、项目索引行、关于页索引、项目标签、核验页脚统一 `--wash` / accent / 2px 焦点环；触屏（`pointer:coarse`）下筛选按钮、项目标签、核验页脚链接与分页药丸扩到 44px；新过渡都覆盖 `prefers-reduced-motion`。
- **去掉本地阅读记忆**：删除阅读清单（`reading-list.{js,css,html}`）、课程续读（`course-progress.js` 与 `data-course-resume`）、知识速查的“最近查阅”（`study.recent.v1`）及其文案、样式与接线；`home-tone.js` 首绘时顺手移除访客旧版本留下的三类键（`reading-list:*`、`skyrim-course-progress-v1`、`study.recent.v1`）。明暗、音乐、字号、读本语言等设置偏好不动；阅读进度条也不含存储，保留。

本轮的脚本、截图与量测数字在 [`../../work/样张/component-polish-r3-20261218/`](../../work/样张/component-polish-r3-20261218/)。

### 搜索、打印与本地发布加固（2026-12-19）

- **搜索**：`assets/js/search-rank.mjs` 是中文多词、摘录与排序的唯一实现；`fastsearch.js` 把主索引、按课程按需取到的读本分片、术语与按需长尾合并后再取前 20。`layouts/index.json` 只带每页前 12000 字，长尾按内容指纹写入 `search/deep/`；2.2 起搜索页首屏不预加载索引，第一次查询的基础首包约 123 KiB gzip，2.8 的 18 单元 STAT 501 单课程分片最大约 266 KiB，全课程最坏约 459 KiB（预算：首包 160 / 单课程 320 / 最坏 512 KiB）。结果链接的 `find` 是查询、`hit` 是上下文定位片段，`search-landing.js` 在落地页只处理这两个参数：滚动对应块、聚焦、用 `mark` 标出词项，公式内部不改。落地样式并入全站共享样式包；`search-landing.js` 只在网址带 `find` 时由 `search-shortcut.js` 按需加载，普通页面不下载。搜索索引不在非搜索页下载。搜索引擎先做的无构建回归是 `scripts/check-search-engine.mjs`，生产检查是 `scripts/check-search.mjs`，两者口径见[架构](architecture.md)第 3 节。
- **打印**：课程读本的“打印本页”和 A4 样式延续原实现；文章／笔记的 `paper-tools` 新增同名按钮，`paper.js` 与 `course-mode.mjs` 在原生 `beforeprint` 时展开折叠内容、`afterprint` 还原。`assets/css/features/paper.css` 新增打印规则，隐藏站点壳与工具栏，正文独占纸面；实际 PDF 用 Chromium 生成并抽查公式、图、表与最后一页。打印不存储额外状态，也不依赖服务端。
- **管理后端**：编辑写盘必须携带 GET 文件时返回的 `version`，不匹配返回 409、缺版本返回 428；同仓库同时只允许一个管理服务，发布任务、已审阅快照、对账状态落盘到管理状态目录；源码快照在独立目录校验并试恢复构建。具体 API、环境变量和失败口径见[管理手册](admin.md)，快照命令见[维护手册](maintenance.md)。

## 播放与本地偏好

- 首页和内页共用 `assets/js/home-tone.js`，在首屏应用昼夜选择并把结果写到 `html[data-theme]`。链接的 `?tone=dark` 或 `?tone=light` 优先。只有手动切换才写入本机 `skyrim-tone-v1`；读取时兼容旧站的 `pref-theme`，避免访客原有选择丢失。
- 首页喇叭控制静音，歌单内调音量与播放模式。内页点黑胶展开，电脑可拖到左右边缘，手机未播放时放在页头，播放后固定在安全区。播放期间由外层页面保留音频元素，内页共享控制。浏览器允许时可使用系统媒体键。
- 曲目、进度、音量、静音、播放模式、浮窗位置存在浏览器的 `skyrim-music-v1`。播放意图仅保留在当前标签页。新访客不预取音频，不主动缓存歌曲。受到自动播放限制时需点播放。
- `assets/js/tracks.js` 只登记站主选定的歌单。新增主题时在 `blogPlaylists` 添加稳定 id、title 和非空 tracks，存在多份歌单时自动显示选择框。每首保留 title、kind、page 及按优先级排列的匿名 HTTPS sources。首个 URL 兼作曲目标识。只有配置了备选地址才会在错误或持续等待时切源。改动后内容指纹会自动更新，无需再手改版本参数。

## 后续维护与恢复

| 任务 | 入口 | 改动后核对 |
| --- | --- | --- |
| 工坊链接与关于页 | 项目 repo、data/workshop.yaml、data/about-bento.yaml | 演示指向实际页面，源码包指向正确分支。工坊条目来自公开项目，目录摘要只读取 Description |
| 搜索 | layouts/index.json、assets/js/fastsearch.js、assets/js/search-rank.mjs、assets/js/search-landing.js | 中文多词、上下文、范围和落地都要用键盘与触屏测；首包预算与长尾按需读取见架构文档。公开笔记取 data/notebook.json，文件预览独立于搜索 |
| 恢复正文 | 本地管理页 → 编辑 → 查看与恢复旧版正文 | 仅替换正文。保存后校对预览，再核对发布路径。详见 [管理手册](admin.md) |
| 知识库与课程 | [单变量微积分档案](course-collection/single-variable-calculus.md) | 讲义索引与私人知识卡片分开。检查术语锚点、侧栏、题解、公式、手机与打印 |
| 语录与主题 | static/quotes/index.html 和 assets/js/home-tone.js | 检查独立打开语录页、手动切换以及返回时的偏好 |

### 建立可复原的已发布版本

在仓库根目录运行以下 PowerShell 命令，归档中仅含已提交的文件。使用独立目录解压并构建，避免覆盖工作区。恢复时先检验哈希，再按需从解压目录取回目标文件。完整历史仍由 Git 保存，源码包不包括私人草稿、浏览器暂存、外部知识库与在线音源。

```powershell
$rev = git rev-parse --short=12 HEAD
$dir = New-Item -ItemType Directory -Path "../work/备份/site-$rev"
if (!$dir) { throw "备份目录已存在或无法创建" }
git archive --format=zip --output="$dir/site.zip" HEAD
if ($LASTEXITCODE) { throw "归档失败" }
Get-FileHash "$dir/site.zip" -Algorithm SHA256 | Select-Object -ExpandProperty Hash | Set-Content "$dir/site.sha256"
Expand-Archive -LiteralPath "$dir/site.zip" -DestinationPath "$dir/source"
hugo --source "$dir/source" --destination "$dir/web" --minify
if ($LASTEXITCODE) { throw "恢复构建失败" }
```

每阶段结束时集中检查。外链与 GitHub Actions 更新沿用现有周检，报告中的重复资源和失效链接需人工判断，勿自动删除。生成归档后宜在另一存储设备另存一份。

### 潮汐帖 · 活页本：全站装帧与三项活页效果（2026-12-19）

公开首页与内页现在共用一本装帧。[`docs/folio.md`](folio.md) 是这一层的单一入口：`assets/css/folio/` 分为 `folio-core`（令牌、静态顶栏/卷尾、焦点与打印）和按页族的 `25-home` / `30-courses` / `40-directories`，有对应效果的页面才再加 `50-effects.css`。`layouts/_partials/folio-styles.html` 在 `home.html` 与 `baseof.html` 最后输出；两张大页族表不互相串页，`check-css-split.mjs` 已把加载关系和效果脚本条件列为阻断核对。

- **静态壳层**：`room-header.html` 直接输出 `<header class="folio-header">`，首页与内页（包括无脚本）自带导航；≤740px 收成单行“目录 + 三枚主题钮”，目录用原生 popover。`folio-footer.html` 是共用卷尾。`tone.js` / `home-tone.js` 改读常驻 DOM 的 `.toggle`，`skyrim-tone-v1` 与 `html[data-theme]` 仍是唯一状态链；它同时写 `--disc-art-*`，别删掉这一步或悬浮播放器会回退请求旧壁纸。静态 `quotes/index.html` 自包含同一抬头与页脚。主题页脚已退出公开壳层；代码复制按钮由 `a11y-controls.js` 在 `.code-head` 创建，排版不再恢复 PaperMod footer 的内联脚本。
- **三项“活页”**（详见 folio.md 与各脚本文件头）：首页只在用户主动点主题钮、两枚已有光体已由意图预热时播放 860ms 鱼鸟换页；知识库无卡片时是一块雕版水纹海报，指针/触屏唤出 4 秒左右自写 WebGL2 波场后归海报；长读本右缘按 4+ 个 h2 生长固定 120×558 花信藤，滚动定位，点叶跳标题。三个模块都只读 `window.__folio*` 暴露状态，缺能力不报错、不占位。
- **量测**（同机 Edge headless，干净 HEAD 基线 vs 只含本次改动的候选树，1440×900、每项两次取上中位）：首页初始 gzip 185,941 → 198,256 B（+12,315，+6.6%），首屏无光体请求；`/courses/` +8,350 B（+5.0%）；lesson-01 +14,436 B（+3.7%）；`/search/` +10,510 B（+3.6%）；知识库空态 +18,597 B（+10.5%，含水月脚本/效果样式）。各页 CLS 0。光体合计 116,154 B，仅在悬停/聚焦主题钮后加载；没有增加首屏图片请求或放宽 `report-size.sh` 上限。
- **回归口径**：现有首页星盘、读本目录/字号/专注/搜索/打印、搜索查询、收藏 dialog、无 JS、减少动态与 320–1920 无横向溢出均需在修改 `assets/css/folio/` 或三个 `folio-*.js` 后重跑。过程证据在 `work/样张/folio-living-20261219/README.md`；`static/bell/ritual/` 只留两枚 576px RGBA WebP，来源与处理记在 `docs/ritual-assets.md`。
