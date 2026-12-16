# 课程资源库维护说明

> **2026-12-16 生产规范迁移中。** 现行课程内容标准是 [课程资料生产规范](authoring.md)；旧版“整理、补写、融合、原创习题”规则废止。按用户决定，数据/算法、单变量微积分、机器学习三门旧标准读本已下架并归档到 `../work/课程制作/`；新的 MIT 18.01SC Session 1、CS229 第 1 章、MIT 6.006 Session 1 与回归分析 STAT 501 第 1–2 课已按新规范译出、三方向独立复核并公开（在 `data/textbooks/` 的四份新读本中）。第四门“回归分析”（Penn State STAT 501）官方现行在线来源已锁定，共 18 个翻译单元，第 1–2 课已公开，其余 16 个单元与其余新课程尚未开始；课程边界见[课程档案](regression-analysis.md)。下列涉及三门旧读本的历史说明仅作为代码结构参考，新课程以 manifest 和 authoring.md 为准。

`/courses/` 是数据驱动的课程库：总览页只列**课程名 + 简介**，每门课都有自己的主页
（`/courses/<id>/`），主讲义、中文资料、官方课程、补充材料、课程说明分块陈列。
31 个课程页**不手写**，由 `content/courses/_content.gotmpl`（Hugo content adapter）从
`data/course-catalog.yaml` 生成 —— 改数据即改页面。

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
| `layouts/_partials/reader-search-index.html`、`layouts/_partials/textbook-search-index.html`、`assets/js/reader.js` | 读本全文索引，输入查询后按需加载；搜索结果带课程名与命中片段。搜索弹窗、Ctrl/Cmd+K 与目录滚动高亮 |
| `layouts/_partials/reader-minutes.html` | 按中文字符数估算阅读时长 |
| `assets/css/courses/reader.css` | 读本专用样式，只在 reader layout 加载 |
| `layouts/_shortcodes/note.html` | 注释/解读框；衔接段已改为正文普通段落 |
| `content/courses/_content.gotmpl` | **生成器**：从 YAML 造出 31 个课程页（`layout: course-resource`，只带 `courseId`） |
| `layouts/courses/catalog.html` | 总览页模板（读 `hugo.Data`；分类标签页，一次只显示一类） |
| `layouts/_partials/catalog-course.html` | 总览页的单张卡：序号 + 课程名 + 简介，整张卡是 `/courses/<id>/` 的链接 |
| `assets/js/catalog.js` | 将原生分类锚点增强为标签页，支持左右方向键、Home/End 和 URL hash |
| `assets/css/courses/catalog.css` | 总览页样式（只在 `layout: catalog` 时加载） |
| `layouts/courses/course-resource.html` | **单课主页模板**：页头事实表 + 五个资料分块 + 上一门/下一门 |
| `layouts/courses/course-topic.html` | **类目页模板**（有 `options` 的课）：页头只放类目名、简介；选项只做入口，点进选项页才看介绍与材料 |
| `assets/css/courses/course-topic.css` | 类目页专用样式，只叠加在 `course-page.css` 之上 |
| `layouts/courses/course-option.html` | **选项页模板**：`/courses/<课程>/<选项>/`，写课程介绍、适合、覆盖与材料 |
| `assets/css/courses/course-option.css` | 选项页专用样式，只叠加在 `course-page.css` 之上 |
| `assets/css/courses/course-page.css` | 课程主页样式（只在 `layout: course-resource` 时加载） |
| `content/courses/regression-analysis/_index.md` | 例外：第 14 门课的主页由这个 section 页承担（URL 与 toolbox 目录绑定，无法生成）；有读本时 `layout: book-home`，章节与 materials 页仍由 `_content.gotmpl` 生成，只跳过同路径主页面 |
| `data/course-candidates.yaml` | **候选池**：新查到、尚未并入课程库的资料（kind / 作者 / 访问 / 理由 / 核验记录） |
| `content/courses/review/_index.md`、`layouts/courses/review.html` | 审核页 `/courses/review/`：按课程列出全部候选 |
| `layouts/_partials/course-candidate-items.html` | 候选列表的渲染件（审核页与课程主页共用） |
| `assets/css/courses/candidates.css`、`review.css` | 候选列表样式（两个页型共用）、审核页骨架样式 |
| `docs/course-collection/course-resource-manifest.json` | 从课程 YAML 生成的结构化清单 |
| `docs/course-collection/course-resource-manifest.md` | 从同一份 YAML 生成的可读清单 |
| `docs/course-collection/course-resource-audit.md` | 人工审查报告（候选、抽查、限制） |

## 手机浏览与窄屏读本

首页课程入口常驻，头像和标题保留短入场。课程总览把分类紧接在标题下，收录说明与审查统计放在页末。关闭脚本时，全套分类作为原生锚点目录。打开脚本时，分类链接增强为键盘可操作的标签页，分类 ID 同时用于历史链接、刷新和返回定位。

读本在右侧目录收起时，把「本讲目录」放到正文上方。窄屏同时提供「章节目录」与「搜索本读本」。链接继续使用原章节和小节地址。读本搜索接管本页快捷键，关闭弹窗后焦点返回打开入口。

## 单变量微积分自学读本

`/courses/18-01sc/` 由课程内容适配器生成，复用中文读本的首页、目录和搜索。目录页的 `study` 字段将核心课程卡指向站内读本，原课程链接保留在读本出处。`data/reader-1801sc.yaml` 维护五个单元的中文导读，`data/reader-1801sc-materials.json` 保存课次、原 PDF 地址、视频编号与片段时间，来源为 MIT OCW 官方下载包的课程结构和资源元数据。前四个单元含阶段考试，最后一单元含期末卷。

PDF 查看器和视频仅在选择材料时请求，原文件保留在来源站点。PDF 在支持的浏览器中使用按需加载的 PDF.js 分页，兼容性或网络有问题时可直接打开原件。读本的搜索索引覆盖中文导读和讲次标题。此次样板复用了现有页面体积预算，后续扩充时可重新核对构建产物的尺寸。

`/courses/18-01sc/derivatives/` 是第 1 讲的中英文正文样板。它把 5 份讲义和一组例题及解答按原序编入页面，分别记录在 `data/reader-1801sc-derivatives.yaml`。公式由 KaTeX 排版，2 张图来自授权原件。读本首页和正文复用课程侧栏，正文的本讲目录在窄屏收为折叠导航。原文件链接集中在 `/courses/18-01sc/derivatives/downloads/`，从材料清单读取，按讲义、练习与解答分组。语言切换保留当前章节锚点，并支持 `?lang=en` 分享英文阅读入口。后续讲次目前沿用原件预览。

## 读本的日期与搜索

- `data/textbooks/<id>.yaml` 和 `data/reader-1801sc.yaml` 的 `published` 字段决定读本主页与章节页的发布日期。`_content.gotmpl` 通过 `AddPage` 的 `dates` 子表写入；**不要把 `date` 放在顶层**，Hugo 会静默忽略它，页面就变成 0001 年，进不了首页「最近更新」。
- `reader-search-index.html` 覆盖 6.042J 的章节正文与 18-01sc 的单元正文/讲次概览；`textbook-search-index.html` 只覆盖 `data/textbooks/` 中、且通过 `scripts/check-textbooks.mjs` 发布门禁的章节正文（当前为单变量微积分 Session 1、机器学习第 1 章、数据结构与算法 Session 1；旧标准三门读本仍下架）。它们只在搜索页查询时按需读取，结果带课程名和命中上下文。18-01sc 的单讲全文在 `reader-1801sc-text.json`（约 20 MB），不进入搜索页索引，以免每次搜索都下载整份数据。6.042J 的手写章节另有 `date`；教材读本统一继承 YAML 的 `published`。
- 改索引或日期生成后运行 `node scripts/check-search.mjs` 与 `node scripts/check-content-dates.mjs`；后者同时断言首页最近更新确实包含最新课程内容。

## 改一门课

1. 只改 `data/course-catalog.yaml` 对应条目；页面会自动跟随。
2. 安装 PyYAML 并生成两份清单。用 `--check` 可只验收差异。

```bash
python -m pip install PyYAML==6.0.3
python tools/course-catalog/export_manifest.py
python tools/course-catalog/export_manifest.py --check
```

3. 构建并验证产物。CI、`push-blog.sh` 和管理页体检运行同一条课程清单校验，核对课程与选项 ID、分类、材料入口、核验日期、统计数字和两份派生清单。站内链接检查接着核对构建后的路径与锚点。

```bash
hugo --minify --gc --cleanDestinationDir
node scripts/check-links.mjs
node scripts/check-content-dates.mjs
node scripts/check-css-split.mjs
```

4. 若改了链接，更新该课的 `verified` 日期，并在审计报告里补一行证据。

## 改一个类目（有 `options` 的课，2026-12-09）

数据结构与算法是第一个按“类目 -> 选项 -> 材料”组织的课。类目层只写
`intro` / `verified`；每个选项写
`intro` / `provider` / `code` / `title` / `instructor` / `year` / `language` /
`status` / `format` / `workload` / `best_for` / `materials` / `coverage` /
`audit_note`；`shared` 写不绑定选项的通用补充。

- **不要把学校、编号、教师、学期、语言、状态写回类目层**：它们属于选项。写回类目层，
  页头又会变成“数据结构 = MIT 6.006”。
- 生成器按 `options` 是否存在选 layout：有 `options` → `course-topic`，否则
  `course-resource`；每个选项再单独生成 `/courses/<课程>/<选项>/`（`course-option`）。
- 新增选项只加一条 `options`，类目页就多一个入口，点进去是独立选项页；不需要
  `preferred` 之类的排序字段。
- 选项页只放读者要的信息：课程介绍、事实表、适合、覆盖、材料；审查结论留在
  `audit_note` 与 `docs/course-collection/`，不上页面。
- 个人博客/题单不是完整课程时放 `shared`，不硬塞成 option；只有能独立学完的
  讲义/课程才做 option（例：Yale CPSC 223 是 option，代码随想录是 shared）。
- 页头不放“方向 / 选项数 / 首选 / 核验”这类统计，也不放先修/产出清单；类目属于哪个分类由课程库的标签页
  负责，页头只回答“这个类目学什么”。
- `materials` 里固定 `primary` / `official` / `supplements` 三组；`shared` 放类目底部，
  不重复塞进每个选项。

## 页面约束

- `official.start` 写明学哪一门核心课、从哪一单元开始和如何推进。设置后，页面最先显示唯一的核心课程入口。`primary.note` 交代教材或补充读物在哪个主题使用，习题和考试优先链接核心课同一版本。
- 主讲义必须免费、免注册；有邮箱/登录/付费的只能放 `supplements` 或 `zh` 的访问说明里，并写明条件。
- 有 `options` 的课，选项的学校/编号/教师/学期/语言/状态只写在 option 里，不写回类目层。
- `zh` 只放中文系统讲义/全资料入口；若下载需要公众号/登录，必须在 `access` / `note` 里写明，不能当成免注册主资源。
- `reader` 是 MCS 中文翻译，按源教材 CC BY-NC-SA 3.0 署名与同许可发布；每章必须写清对应章节与原文链接。
- 第三方笔记写作者与原站链接，不转载全文。
- 分类顺序固定：Mathematics & Foundations → Computer Science → Statistics → Machine Learning → Modern AI & Systems。
- 课程卡状态只允许 `ACCEPT` / `ACCEPT_WITH_LIMITATIONS` / `RESOURCE_GAP`。

## 两个页面各管什么（2026-12-09）

**总览页 `/courses/` 只负责「找到课」**：每张卡是序号 + 课程名 + 中文名 + 简介，整张卡是链接。
31 门课全摊开时一屏放不下两张卡，找课比找资源更费劲 —— 所以资源不在这里出现。

**课程主页 `/courses/<id>/`** 展示课程和学习材料。

设有核心课程的页面先展示核心入口，再展示阅读材料、中文资料、补充材料和课程说明。其他页面使用下列顺序。

1. **主讲义** —— 整块可点，一页里最该被点的那一条；
2. **中文资料** —— `reader`（站内中文翻译，带「开始阅读」）与 `zh`（中文学习站）；
3. **官方课程** —— 视频、作业与考试入口都以它为准；
4. **补充材料** —— `supplements` 逐条列出；
5. **课程说明** —— 覆盖、审查结论、缺口、核验日期。

空块自动不渲染（某门课没有中文资料就没有第 2 块），所以不会留下空标题。

**有 `options` 的课再分一层**：`/courses/<id>/` 只列选项入口（学校 · 编号 + 课程名 +
形式 · 语言），点进 `/courses/<id>/<option>/` 才是这门选项的介绍页；介绍页写课程介绍、
事实表、适合、覆盖与材料，不显示审查结论。

改这块时容易踩的四处：

1. **页面参数里不放资源链接**：生成器只给 `courseId`，模板按它在 YAML 里查 —— 否则改 YAML
   会出现「页面还是旧的」，正是本目录最怕的那类失败。
2. **`regression-analysis` 主页面不能由适配器生成**：`/courses/regression-analysis/` 被 toolbox 目录占着
   （`/library/` 卡片固定链接），所以第 14 门课的主页面由那个 `_index.md` 自己承担
   （有读本时 `layout: book-home`，无读本时 `layout: course-resource`，均带 `courseId`）。
   `_content.gotmpl` 检测 `$manualHome`：仍生成 `materials/` 与书章节页，只跳过同路径主页面。
   新增课程时先确认 URL 没被 content/ 下的目录占用。
3. **`description` 要写**：课程页正文只有一句简介（`content` 来自 YAML 的 `intro`），
   RSS / 搜索索引 / meta description 全指望它。
4. **索引体积**：31 个页面每个约 0.5 KB 进 `index.json`（45 → 60 KB），所以
   `scripts/report-size.sh` 的 `MAX_INDEX_KB` 同步从 56 抬到 68；机器学习读本新增第一篇第 2–6 章后，
   又按实际条目数从 68 调到 72 KB。2026-12-16 三套旧读本下架，新标准单变量微积分 Session 1、
   机器学习第 1 章、数据结构与算法 Session 1 上架后，主索引实测约 68 KB，仍保留 72 KB 上限；
   后续新增章节再按实测复核。涨的是条目数，不是某一条变胖。

## 候选资源怎么审（2026-12-09）

课程主页底部和 `/courses/review/` 各有一块「候选资源（待审）」，数据只来自
`data/course-candidates.yaml`。流程是「先摆出来、再审、最后才并入」：

1. 找资源时只加进 `data/course-candidates.yaml`，**不动** `data/course-catalog.yaml`。
   每条必须带 `evidence`：本轮打开核验的日期 + HTTP 状态 + 页面标题（能写清抽查到哪一节更好）。
2. 打开 `/courses/review/` 逐条看：类型、作者、访问条件、入选理由、核验记录。
3. 审核通过后，把条目移进 `data/course-catalog.yaml` 的 `primary` / `zh` / `supplements`，
   同时从候选文件里删掉（两处同时存在等于两套事实源，页面会以候选身份重复显示一次）。
4. 未通过的直接从候选文件删掉即可 —— 页面按数据渲染，不需要改模板。

两条硬口径：

- **没打开过就不要写进去**。候选区的价值在于「这条已经有人核过」，掺进没核的链接就整块不可信了。
- **付费墙 / 要注册的写清条件**，不要用「免费」两个字盖过去；许可核不到就写「许可以原站为准」（与正式资源同一条规则）。

## 18.01SC 自学读本

`/courses/18-01sc/` 按原课顺序展开五个单元、101 讲、11 组习题和期末卷。`data/reader-1801sc-materials.json` 管理讲次、题号、视频及原件引用，`data/reader-1801sc-guides.yaml` 保存每讲中文导读。讲义、题目和解答在对应章节直接渲染，原件集中在 `/courses/18-01sc/originals/`。

用 [MIT 官方 2010 秋季课程归档](https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/18.01sc-fall-2010.zip) 重建正文，先安装 `PyMuPDF`、`Pillow`、`fonttools`、`freetype-py`，并准备带 AMSFonts 的 TeX Live（`kpsewhich` 可用），然后运行：

```sh
python tools/course-catalog/import_1801sc.py <18.01sc-fall-2010.zip>
```

脚本核验课程原件许可，生成 `data/reader-1801sc-text.json`、图表 WebP 及公式排版用的字体子集。英语段落输出为网页文字，单行公式可用 MathML，分式、上下标及对齐公式可按源字体和位置重排为可选取的网页文字。图表及无法可靠恢复的符号保留原版。字体声明和授权随子集放在 `static/course-reader/18-01sc/fonts/`。原件最后的重复署名页并入读本版权信息。视频转录及归档旧版题集随官方 ZIP 提供。Hugo 直接使用这些产物。

较长的习题与解答正文在 Hugo 构建时按内容共享，读到对应位置自动加载到同一页。课程原件的链接与排序仍来自课程资料清单。

## 截图

`screenshots/` 保留 2026-12-09 课程库与审核页的版式样张。当前课程总览将分类放在标题下。重拍时用 `bash scripts/preview.sh` 启动预览，按 1440×950 / 390×844 取样。

| 文件 | 内容 |
| --- | --- |
| `desktop.png` / `mobile.png` / `dark.png` | 课程库首页（浅色桌面 / 手机 / 深色） |
| `course.png` / `course-mobile.png` | 单门课的课程主页（桌面 / 手机） |
| `review.png` | 候选资源审核页 |

## 历史内容

2026-12-08 清理了 `/courses/` 下 8 个旧课程包（单变量微积分、回归分析、数值分析、贝叶斯、深度学习、时间序列、金融数学、考研数学一）。原文件在仓库外：

`../work/备份/courses-2026-12-08/`

数学库（`/library/`）的卡片页固定链接在 `/courses/regression-analysis/toolbox/<id>/`，因此保留了 `content/courses/regression-analysis/toolbox/`；那个父页现在是第 14 门课「回归分析」的课程主页（同时兼任 toolbox 的 section 父级），原课程笔记已移入上述备份。
