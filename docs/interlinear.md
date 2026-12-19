# 行间学社 · PALIMPSEST：公开装帧与原创世界

2026-12-19 起，博客的公开品牌、首页、反白主题与内页校勘统一由这一层接手。它替代已归档的《潮汐帖 · 活页本》成为现行规范；旧 `docs/folio.md` 只用于回看历史。

## 1. 品牌一句话

**行间学社**是一所开在字句之间的私人学社，英文刊头 **PALIMPSEST** 只在封面、卷号与版权页作小字。主张是「在行间，继续读下去」。

- 主色是纸、墨、朱。昼为霜白暖纸、墨黑、黛青；夜为近墨的深蓝黑、月白、深绯。插画负责颜色与情绪，界面只用低饱和纸墨与一个小面积朱红指示。
- 视觉母题是「行间线 / 页边注记」；界面不堆玻璃卡、发光边框或通用 SaaS 渐变。
- 首页是电影序章 + 编辑式四章：01 课程、02 手记、03 工坊、04 学社别册；其后是 COLOPHON 卷尾。没有新卡组时不占首页轮播。
- 两位主持者是既有原创正典：**司昼 · 朝凪澪（Asanagi Mio）**，黑蓝长发、晴蓝眼、水色牵牛花和服、蓝蝴蝶结与玻璃风铃；**司夜 · 塞莱斯特·德·瓦尔蒙（Céleste de Valmont）**，银白长卷发、石榴红眼与小痣、黑色高领长裙、酒红披风、红蔷薇与黑猫。人物与服装以 `work/素材/昼夜角色/`、`work/样张/character-sheets-20261217/` 的原案为准，不能把旧看板娘、旧饰物或既有商业作品的角色混入。
- 她们只在首屏、章节扉页、空态与「关于」里大制作出现；正文、课程与工作台保持安静。关于页把她们写作日课 / 夜读的主持者，而不是恋物化贴纸。

## 2. 现行文件与加载顺序

| 位置 | 职责 |
| --- | --- |
| `layouts/home.html` | 独立首页文档：真实语义标题、首屏内联的 CSS 变量绘景路径、四章与卷尾。它只加载 `assets/css/interlinear.css` + `interlinear-home.css` 的合并表、`home-tone.js` 与 `tone.js`。不再引用旧 `folio`、`assets/bell/home.css`、`room-nav` 或鱼鸟仪式。 |
| `assets/css/interlinear.css` | 画布令牌、日 / 夜纸墨、公共题签 `.ix-header`、索引 popover、卷尾 `.ix-footer`、内页校勘、关于、收藏空态与语录库。加载在课程 / 目录页族表之后。 |
| `assets/css/interlinear-home.css` | 首页序章、四章、卡片式课程书封、空手记、工坊档案、学社别册与响应式；只由首页加载。 |
| `layouts/baseof.html` | 内页公共壳：`body.ix-page ix-<section>`、跳过链接、`room-header.html`、`folio-footer.html`、音乐、延续脚本与 `tone.js`。主题自带的 `header.html` 不再输出，避免第二套导航。 |
| `layouts/_partials/folio-styles.html` | 名字保留给基础接线；现在只发课程 `30-courses.css` 或目录 `40-directories.css` 的旧页族版式，再接 `interlinear.css`。不再加载旧 `00`/`10`/`20` core 或 `50-effects`。 |
| `layouts/_partials/room-header.html` / `folio-footer.html` | 真正静态的 `.ix-header` / `.ix-footer`。主标签是课程、手记、工坊、关于；检索、主题与全长索引入口；旧知识库 / 笔记 / 标签 / 收藏馆在索引里。 |
| `layouts/_partials/bell-about.html` | 新的《学社别册》关于页：缘起、两位主持者与设定表、六个房间、卷末校记与工程档案。 |
| `layouts/_partials/bell-gallery.html` | 当前空清单的收藏馆：不显示丢失图片的旧样卡，改为诚实留白与四枚样张题签。非空清单仍走原有 `deck-wall.html` 与 3D 机制，不删机制。 |
| `content/quotes.md` + `layouts/_default/quotes.html` + `assets/js/quotes-page.js` | 旧 `/quotes/` 由自包含静态页迁入同一纸面。保留搜索、语言筛选、复制、`#qN` 深链与离线数据；`static/quotes/index.html` 已退役。 |
| `static/interlinear/` | 首页与学社别册的响应式绘景产物。详见第 5 节。 |
| `scripts/check-css-split.mjs` | 新的行间装帧契约：61 个公开页都必须带新壳、首页只带 home bundle、内页只带 core、旧活页脚本不得回潮。旧实现已淘汰。 |

`tone.js` 认 `.ix-header` 作顶栏根、`.toggle` 作主题按钮、`.brand` 作同一站点根的来源；`home-tone.js` 在首绘前置 `html[data-theme]` 并只预取当前主题的桌面主视觉。`skyrim-tone-v1` 继续是唯一明暗偏好键；`?tone=light|dark` 是本次会话覆盖，不清用户偏好。不要再引入另一套主题键。

`themes/PaperMod/` 仍不改：主题 hook、`extend_head.html` 和 `baseof.html` 是接线处。旧 CSS / 数据若不再被模板引用，应先改对应门禁、脚本与文档，再退役文件；不要只删图而留下断链。

## 3. 文案与页面法则

- 面向访客的文案固定在 `i18n/zh.toml` 的 `ix*` 键；JS 文案通过 `data-*` 传入。中文为主、英文为刊名与栏目微字，不写没有信息量的英文装饰句。
- 首页课程章节从 `data/textbooks/regression-analysis.yaml` 和 `course-progress.html` 派生；只列真实已上线单元（目前 4 / 18），不恢复归档课程。文章章节从 `site.RegularPages` 读：无文章时出现「待刊」，出现文章后自动改为主稿 + 列表，不另建首页精选副本。
- 关于页之外的正文仍不能为视觉改写。课程正文的唯一来源是公开读本数据与已审校清单；3D / 卡片真实启用前不能拿样张冒充藏品。
- 旧活页效果（鱼鸟换场、水月卷首、页边花信）已退出生产加载；需要新的动效时先有真实的阅读或导航目的，加入 CSS 渐进增强并尊重减少动态偏好，不在阅读区常驻 canvas。
- `interlinear.css` 负责内页，`interlinear-home.css` 负责首页；不要反过来把两者都塞到全站。修改色板只改 `interlinear.css` 里的语义令牌，不需要改页面规则。

## 4. 焦点、动效与响应式

- 所有链接与按钮可键盘到达；焦点是 2px 朱红描边加偏移。`.ix-skip-link` / `.ix-sr` 供跳过与播报；菜单用原生 popover，Escape / 点外由浏览器关闭。
- 主题切换沿用 `window.applyBlogTone` 与 View Transitions，不支持时才立即提交。减少动态时禁用绘景入场、滚动显影与位移动画，并恢复即时滚动。
- 390px 下不能有横向滚动；标题允许以 `word-break` / 稳定列宽断行但不能切掉字。首页 hero 在 ≤880px 改为文字优先、其后独立绘景：561–880px 用 3:2 横幅完整展示，≤560px 才用同源竖幅裁切；`home-tone.js` 的预取断点与 CSS 一致，均为 560px。内页读本在 ≤900px 保留 18px 正文左右内边距（`30-courses.css` 的旧 2px 规则被收口），读本工具条 `Aa` 与目录仍可操作。
- 打印时隐藏题签、卷尾、音乐与主题按钮；正文只留黑字纸面。

## 5. 视觉资产与出处

2026-12-19 v2 返工后，首页主视觉是订阅生图插件实际新生成的原创绘景，不再用旧 `static/bell` 绘景兜底。两张原始 PNG 保留在过程区 `work/interlinear/art-v2/raw/`，由 `work/interlinear/art-v2/derive_art_v2.py` 用 Pillow 定向生成六份公开 WebP（清单 `processed-manifest.json`）；原始生成、参考图、实际回执与审图记录见 `work/interlinear/art-v2/GENERATION_LOG.md`。角色身份仍以既有正典为准，不把旧看板娘、神里绫华或既有商业作品素材带进新品牌：

新主视觉由 `image_studio` 新任务 `0f1bf324-bf4` 生成，两张各一次即通过审图，共用 2 次、无修正：请求 `gpt-image-2`，服务回执实际模型 `gpt-image-2-codex`，均为 1536×1024 opaque；日间请求 high、回执 medium（80.3 秒），夜间请求 high、回执 high（145.0 秒）。日间用正典设定裁片 `refs/mio-front.png` 与既有日间角色图 `refs/mio-winter-ref.webp` 锁定人物；夜间用正典设定裁片 `refs/celeste-front.png` 锁定人物。**两个场景、动作与构图都是新绘**：司昼在右侧霜昼阅览长厅提蓝书签抬眼看读者，塞莱斯特在右侧绯月雪夜观测阅览廊按书回望；都不再出现旧水阁白鹭或旋梯。原图未在公开目录分发，只有压缩 WebP 进入站点。

| 现行产物（`static/interlinear/`） | 来源 | 尺寸 / 大小 |
| --- | --- | --- |
| `hero-day.webp` / `hero-day-960.webp` | `raw/interlinear-v2-day-original.png`（司昼 · 霜昼长厅，新生成 q82 / q80） | 1600×1067，约 209 KiB / 960×640，约 93 KiB |
| `hero-night.webp` / `hero-night-960.webp` | `raw/interlinear-v2-night-original.png`（塞莱斯特 · 绯月观测廊，新生成 q82 / q80） | 1600×1067，约 139 KiB / 960×640，约 60 KiB |
| `hero-day-mobile.webp` | 新日间原图 x=790–1536 的主角侧竖裁（q80） | 720×988，约 120 KiB |
| `hero-night-mobile.webp` | 新夜间原图 x=760–1536 的月与主角侧竖裁（q80） | 720×950，约 69 KiB |
| `mio-sheet.webp` / `celeste-sheet.webp` | `work/样张/character-sheets-20261217/preview_Mio.webp` / `preview_Celeste.webp` | 1100×733，约 125 KB / 106 KB |

版式随新图重校：桌面绘景保持完整 3:2 并从顶部取景，首屏高度在 720–1100px 间随视口与宽高比收放；题头由旧的 258px 级缩到 200px 级并收窄 `学社` 尾签，使日间标题、英文小签与摘要都落在纸白墙或经校过的罩染上，不再压住花瓶、台灯与窗格细节。平板在文字之后直接展示 3:2 横幅；手机才加载同源竖幅主角裁切。旧 `static/bell` 素材留作历史正典，不再是首页引用或 OG 图。

人物原案、正式设定与历史生成记录在 `work/素材/昼夜角色/README.md`、`work/样张/character-sheets-20261217/README.md` 与 `work/样张/character-chibi-20261217/`。如果以后追加模型生成的新绘景：先读生图工作流并做角色参考 / 审图；不把提示词文字、界面或水印烧进图；底图存过程区，只把审过的响应式 WebP/AVIF 放入公开目录，同时在本文更新来源、模型、日期和用途。不相干的旧素材直接改名复用前必须确认授权。

## 6. 体积与检查

- 2026-12-19 v2 构建（新主视觉后）：首页装帧约 55.4 KB raw / 11.2 KB gzip，内页约 32.1 KB raw / 7.0 KB gzip；整站约 24,386 KB raw / 12,038 KB gzip（此前 24,273 / 11,925，新六件 WebP 净增约 113 KB），单页最大仍 846 KB raw / 77 KB gzip，搜索首包 176 KB gzip；均低于 `report-size.sh` 的现行硬上限（未调宽上限）。
- 首页首屏只取当前主题的桌面（或手机）主视觉；`img` 于学社别册才加载，另有 `loading="lazy" decoding="async"` 与明确宽高。不要把 `hero-*` 再挂到每个内页。
- 改公开装帧后至少：生产构建 → `node scripts/check-css-split.mjs` → `node scripts/check-content-dates.mjs` → `node scripts/check-links.mjs` → `node scripts/check-search.mjs` → `bash scripts/report-size.sh`。课程正文、公式与搜索契约仍由各自原脚本负责，不用视觉检查替代它们。
- 新脚本或门禁改动沿用三处登记规则（CI `.github/actions/validate/action.yml`、`scripts/push-blog.sh`、`tools/admin/lib/checks.mjs`），并跑 `node scripts/check-consistency.mjs`。`push-blog.sh` 2026-12-19 起默认拒绝替人全收工作区；要全收须显式 `--all`，日常优先走校勘台的已审阅发布。
