# 课程模块维护说明（schema v2，2026-12-21）

> **在架范围：只保留回归分析（`regression-analysis`）。** 2026-12-17 按用户决定，除回归分析外的课程目录条目、中文读本、旧 6.042J 读本、18.01SC 读本、线性代数样张和候选审核页均已下架。源文件副本在 `../work/备份/withdrawn-courses-2026-12-17/`，Git 历史仍可恢复；旧读本模板只留代码，不再有数据驱动它们出页。

## 单一事实来源（schema v2，2026-12-21）

| 文件或入口 | 角色 |
| --- | --- |
| `data/course-catalog.yaml` | 课程目录：学科、在架课程、资源分组与资源（schema_version 2）。目前只有 `regression-analysis`；目录页只列 `status: published` 的课程。 |
| `data/textbooks/regression-analysis.yaml` | 读本元数据与章节索引，**不再包含正文**。草稿/审阅中/已发布章节都在 `chapters`，公开页只取 published。 |
| `course-chapters/regression-analysis/<slug>.md` | **唯一公开正文来源**（Markdown + Hugo 短代码 + LaTeX）。目前 4 章；每章文件字节哈希与清单 `manuscript_sha256` 绑定。 |
| `docs/course-collection/manifests/regression-analysis.yaml` | 18 个单元的范围、原文定位、来源权利、三向审校与发布状态。 |
| `docs/course-collection/course-resource-manifest.{json,md}` | 由 `tools/course-catalog/export_manifest.py` 从目录生成的人类/机器快照，不要手改。 |
| `layouts/_partials/course-progress.html` | 进度读取入口：已上线数取公开读本/清单，总数取清单，两者不一致时构建失败。 |
| `content/courses/_content.gotmpl` | 按课程目录与读本状态生成课程门页、主读本及补充读本章节；旧的 `materials/` 改为宿主页别名。 |
| `layouts/_partials/course-primary-resource.html`、`course-reader-url.html` | 解析 `primary` 读本与主/补充读本路由；模板不再写死 reader id。 |

完整字段、状态机与校验规则见 [课程内容模型](content-model.md)。目录里不手写“已上线 N / 18”：`course-progress` 现算出 **4 / 18 个单元**。新增或发布一章需要同步章节正文、读本索引与清单并过门禁，目录/课程页/搜索会跟随变化。

## 页面与阅读能力

- `/courses/`：新的 ITERLIGHT 课程目录。按学科分组，卡片只保留课程名与学科；支持搜索与学科筛选，状态写入 URL（`?subject=…&q=…`），清除筛选不刷新页面。没有 JS 时仍显示完整目录。
- `/courses/regression-analysis/`：课程门页。按 `resource_groups` 展示主要学习资源、官方资料与参考书；主读本 CTA、章节目录、来源/许可和发布状态；草稿或未发布章节不生成链接。
- `/courses/regression-analysis/<slug>/`：主读本正文；补充读本在 `/courses/regression-analysis/read/<reader>/<slug>/`。正文页侧栏有全书目录（默认折叠，打开后只列当前章的 h2，避免公式源码污染目录）、随滚动高亮、上一单元/下一单元、读本搜索（`/` 或 `Ctrl/⌘+K`）。
- 阅读器设置：Aa 面板可调字号（百分比）、正文字宽（620 / 728 / 880 px）、专注模式、复制公式源码、打印；桌面端可折叠侧栏，窄屏保留抽屉。设置保存在浏览器本地（`reading-controls` 的既有键 + 新 `reader-width`、`reader-sidebar`），不写服务器。
- **续读位置只在本机**：`assets/js/reader-memory.mjs` 在 `localStorage` 的 `ais-reader-position:v1` 中按 reader 记录最近一次章节、标题锚点、滚动偏移与文本片段；同一章且没有 hash 时显示“回到上次阅读位置”条，`?resume=1` 自动恢复。只用于当前浏览器，不上传、不做账号同步、不参与推荐；用户可点“从头开始”清除该条，清站点数据也会清掉。
- **PDF 下载**：`static/downloads/courses/regression-analysis-notes.pdf` 是仅含已公开 4 课（不是 18 单元全书）的 A4 打印版，191 页，由 CourseForge 从同一批 `course-chapters/` 内容的迁移转换稿用 Pandoc + XeLaTeX 排版；含独立封面、出版说明（来源与 CC BY-NC / CC BY-NC-SA 许可）、目录、页码、公式/图片/表格/代码与练习。统一登记在目录 `kind: download` 的 `regression-analysis-pdf` 资源；Aa 面板的下载链接与课程门页资源卡都读这条记录。文件校验 `export_manifest.py` 的站内路径检查。
- 随堂实践仍按 `reader-exercise` 发布，带编号、来源和「已理解 / 待回看」自评；自评只在当前页面内存中，刷新/离开即清空。练习专注面板与「本课讨论」保持不变（Giscus 按 pathname）。
- `/courses/regression-analysis/materials/`：宿主页 alias → `/courses/regression-analysis/`；旧 `data/textbooks` 内联正文不再被模板读取；`produce.py` 的正文导入链属于遗留工具，新内容走 Course Studio / CourseForge 并在保存前过 `check_textbooks`。
- 在 Aa 设置中仍可切换整课与分节阅读；分节只隐藏其他小节，打印与无 JS 阅读保留整课。课程门的未发布范围只显示清单中的英文原题与编号，不生成链接。

## 随堂实践与本课讨论（2026-12-20）

| 文件 / 入口 | 职责 |
| --- | --- |
| `layouts/_shortcodes/reader-exercise.html` | 练习题块：`data-practice-id` / `data-practice-source`、编号签、自评状态签、解答与「核对之后」自评按钮。仍只读正文原文，不改题面、解答或顺序。 |
| `layouts/courses/book-chapter.html` | 由渲染后的 `$content` 统计练习数（`class="reading-exercise"`），输出侧栏 / 窄屏入口、练习 `<dialog>` 与本课讨论区；`comments` 为真且有 Giscus 配置时才输出讨论区。 |
| `layouts/courses/book-home.html` | 从每章原始正文统计 `reader-exercise` 出现次数，在章节目录显示「随堂实践 N 题」。 |
| `content/courses/_content.gotmpl` | 公开章节的 `comments` 设为 `true`；材料页与课程主页仍为 `false`。 |
| `assets/js/reader-practice.js` | 练习面板与讨论锚点。面板只克隆当前页已渲染的原题；`Esc` / 关闭按钮 / 点遮罩关闭，关闭即销毁克隆并恢复焦点；自评状态只存内存。讨论跳转用即时定位，避免长文平滑滚动触发懒加载图片而偏移目标。 |
| `assets/css/folio/30-courses.css` 第八节 | 入口、练习编号与自评、练习面板（桌面左右栏 / 窄屏整页 + 顶部题号）、讨论区样式。复用 `--f-*` / `--ix-*` 令牌；打印隐藏新增控件，保留正文与题面。 |
| `layouts/_partials/extend_head.html` | 仅 `book-chapter` 加载压缩后的 `reader-practice.min.*.js`；Giscus 主题同步脚本继续按现有条件加载。 |
| `i18n/zh.toml` | 新增 `practice*`、`discussion*`、`chapterPracticeCount` 文案；JS 动态片段经 dialog 的 `data-label-*` 传入，不把中文写死在 JS 里。 |
| `tools/course-catalog/check_textbooks.py` | 站点门禁新增：每章正式页练习数须等于公开正文的 `reader-exercise` 数；有练习的页面须带编号、折叠解答、自评、面板、`reader-practice.min` 脚本，无练习的页面不得输出面板；每章须有 `reader-discussion` 与 Giscus 容器。 |

- 入口规则：纯文本无 JS 时，练习题、来源与折叠解答仍是普通正文，入口按钮保持 `hidden`，不出现空面板。脚本初始化后显示入口；章节没有练习题时（当前第 1–2 课）只显示讨论入口，不渲染练习面板。
- 无持久化：自评只在当前页面实例的**内存**里计分，切换题目、关闭再打开仍保留到刷新；刷新、跳转或切到含题小节后的重载都会清空。这是 2026-12-18 移除阅读进度记录之后的既定口径，不新增浏览器存储键。
- 分节阅读：面板列出全课已发布练习；若目标在隐藏小节，「回到原文」会带 `?part=<小节锚点>#<练习锚点>` 跳转，由 `assets/js/course-mode.mjs` 的课程模式处理小节，随后练习脚本在加载时对准锚点（自评随重载清空）。
- 讨论：`giscus` 仍使用 `[params.giscus]` 的仓库、分类与 `mapping='pathname'`。讨论按章节 URL 唯一，首次登录留言时由 Giscus 在该分类下创建对应 Discussion；不要因为改标题或目录名而无意改 URL。模板在无 Giscus 配置时不输出讨论区；当前上线态由 `check_textbooks.py` 强制每章具备讨论区与 Giscus 容器，若以后要撤掉讨论需同时改模板与本门禁。
- 维护：新发布的练习只要继续用 `reader-exercise` 短代码并带 `source`、用 `<!-- solution -->` 分隔解答，就会自动进入编号、自评与面板；不要手写编号或另存一份题目清单。若给 `reader-exercise` 增加结构，保持这两个数据属性与 `.practice-rate` 的兄弟位置（CSS 用 `details[open] ~ .practice-rate` 控制自评栏显示）。
- 校验：除 `check-textbooks.mjs`、`check-search.mjs`、`check-css-split.mjs` 等原有门禁外，2026-12-20 已在 Edge（Playwright）对最新生产构建做桌面 1440×1000 / 手机 390×844 与 360×800、暗色、打印、无 JS、分节阅读及 Giscus 实际渲染验证，70 / 70 通过；覆盖焦点环（26 次 Tab 不离开模态、到达首末题时焦点交给对侧按钮、Esc / 遮罩关闭、抽屉让位、焦点恢复）、键盘进入讨论的 2px 焦点描边、当前题号在横向列表和纵向列表自动滚入可视区、11 题解答全部展开无 KaTeX 错误和图裂、原文定位顶边 132px、自评同步与刷新清空、无存储写入、390px 无横向溢出。验证脚本、`report.json` 与截图在过程区 `../work/课程制作/regression-analysis/验证/2026-12-20-讨论与实践/` 与 `../work/样张/course-ux-20261220/`。

## 知识库关联（2026-12-21）

知识库原来只是空样张；本轮从真实课程笔记启用了四张有来源的知识卡片，同时没有改动读本正文的定义与定理：

- 来源笔记：`D:\Workspace\01_Learning\Notes\Study\Statistics\STAT501_Simple_Linear_Regression.md`（`slug: stat501-linear-regression-core`）。由既有 `tools/admin/lib/notes.mjs` 的 notebook 流程同步并逐条 approve，写入 `data/notebook.json`；四条被批准词条写入 `data/concepts.json`：**最小二乘**（方法）、**简单线性回归模型**（模型）、**决定系数**（概念）、**预测区间**（概念）。未把例题独立收录为词条（例题仍随所属词条折叠显示）。
- 卡片正文是据 STAT 501 已公开中文读本 4 课写的学习笔记，不是新编教材、未逐字替代原文；正文末尾链接回对应 Study 笔记。修改概念请继续走 notebook 审批流程或 `tools/admin` 的「知识库」，不要手改 `data/concepts.json`（会绕过审核与 note 绑定）。
- 读本 `book-chapter` 页面在 `data/concepts.json` 非空时加载 `reader-terms` 模板与 `assets/js/lookup.js`：标题词在正文 `.Plain` 中首次出现的位置成为 `.concept-inline`（带 `title` = 类型），点击后 `lookup.js` 用 modal `<dialog>` 显示卡片摘要、示例/理由折叠、完整卡片与图谱入口；Esc/关闭后滚动位置不变。本轮浏览器实测：第 1 课有 4 个 inline 链接（最小二乘、简单线性回归模型、决定系数、预测区间）；点最小二乘后 dialog 有 4 个 KaTeX 公式、关闭后 scrollY 仍 500、URL 未变。截图在过程区 `work/course-refactor-20261221/shots/reader-concept-dialog.png`。
- `/library/` 在 concepts 非空时进入既有的 `library-topics` 功能页（学科/专题/类型筛选、关系图谱），四张词条页由 `content/library/_content.gotmpl` 自动生成于 `/library/<concept-id>/`。因此 `scripts/check-css-split.mjs` 对该页按「有知识数据的旧功能模块」分类（正常加载 interlinear/folio 功能表 + ITERLIGHT 公共壳）；空库时仍是原来的空状态新壳。`scripts/check-search.mjs` 的空格词测试现在接受「最小二乘」词条排第 1、第 1 课仍排第 2 且完整覆盖。
- 仍待做：Course Studio 不编辑概念/笔记（使用既有 `tools/admin` 的 knowledge 流程）；`data/concepts.json` 的其余 0 张工具卡/CS 卡仍未启用。只说本轮真实启用了四张，不能声称知识库全站填满。

## STAT 501 分课制作

使用 [生产规范](authoring.md) 和 [术语表](stat501-terms.yaml)。第 3 课起先在仓库外写独立 Markdown，再按 SHA-256 复核。优先采用已核准的中文表达，保留原意、论证、语气与结构。确认的错误就地加经复核的译者注，疑点记入[勘误档案](stat501-errata.md)。可用英文原图保留原件，翻译图题、图注与替代文字。

在仓库根运行下列命令，把 lesson-03 替换为目标单元。生产工具需要 Python 3.10+、PyYAML 和 beautifulsoup4。浏览器验收另需 Python Playwright 和 Edge，也可用 --channel chromium。工具只在本地制作时使用，不随页面加载。

1. `python tools/course-catalog/produce.py extract lesson-03` 校验快照及对应 HTML，以清单指定的原件为准。过程区 `提取结果/<id>/audit/` 保存正文片段、纯文本和带行号的结构清单。核对列表 start、每项末尾、图表与外链，勿以纯文本替代原件。
2. 在 `../work/课程制作/regression-analysis/译稿/<id>/<id>.md` 统稿（UTF-8 无 BOM、LF、空行分段）。图件核准后放在课程图片目录，保留原字节。运行 `python tools/course-catalog/produce.py snapshot lesson-03`。在 `审校/<id>/` 查看 current.json、术语命中、全文快照和修订差异。公式比对忽略空白、句末标点及少量排版差异，顺序与语义另由复核者对照。对齐清单适用于当前 STAT 501 HTML、管道表、三反引号代码及 reader-figure。遇到新结构先核对并扩展工具。
3. 按三方向独立复核各节，修改后重新生成快照并复验。总编核对报告后在该审校目录签录 approval.yaml。snapshot 为 current.json 完整内容，reviewed_base 为初审全文哈希，reviews 按 fidelity、mathematics、language 记录报告 file、sha256、status。终稿变化时 delta 用同样格式记录增量报告。sections 以节哈希为键逐一记录三方向结论。另填 title、description、date（引号日期）、assets、open_blockers。仅三向 passed、图件 ALLOWED 且无未决阻断项时可发布。脚本校验记录绑定，不能代替独立判断。
4. 更新 manifest 后运行 `python tools/course-catalog/produce.py export lesson-03`。只追加新单元，反向解析 YAML 核对所有原有数据和新正文。单元各自保留 published 日期。
5. 完成下列构建和检查。运行 `python tools/course-catalog/visual_qa.py lesson-03`，在过程区 `验证/<id>/local/` 检查截图和打印 PDF，另验外链、暗色对比、宽公式与表格。经仓库规定流程发布后加 `--live` 复查。浏览器脚本不上传审校材料。

## 更新一门在架课程

1. 新单元必须按 `docs/course-collection/authoring.md` 完成来源、翻译、独立复核与授权检查；不要为补齐进度自行编写教材。
2. 把正文写到 `course-chapters/regression-analysis/<slug>.md`；在 manifest 中把对应单元标为 `approved` / 三方向 `passed` / `published`，并绑定最终正文哈希。
3. 在 `data/textbooks/regression-analysis.yaml` 的 `chapters` 中按原顺序加入该单元（`status: published`、`slug`、`manifest_id`、日期、标题与摘要）。读取本与课程主页的进度会自动更新；无需改模板或手改数字。只改已有章节时，保存会撤回 `reviewing` 并使旧审校失效，必须重新审阅与发布。
4. 可用本地工作台 `python tools/course-studio/server.py`（或 `启动课程工作台.bat`）完成编辑、审阅、发布并看预览；它保存时自动备份、写后过门禁、失败回滚。保存后仍需明确发布，且公开站点要推送才生效。
5. 运行：

```bash
hugo --minify --gc --cleanDestinationDir
node scripts/check-course-catalog.mjs
node scripts/check-textbooks.mjs
node scripts/check-search.mjs
node scripts/check-links.mjs
python tools/course-studio/test_store.py
```

课程目录校验会用 `tools/course-catalog/export_manifest.py` 生成两份内部清单；改过 `data/course-catalog.yaml` 后运行它同步：

```bash
python tools/course-catalog/export_manifest.py
python tools/course-catalog/export_manifest.py --check
```

## 新增或恢复课程

目录与渲染器已支持多课程、多读本：在 `data/course-catalog.yaml` 的 `courses` 添加新课程（可先用 `status: draft`、`resources: []`），在 `subjects` 里引用已声明学科；为它建立 `data/textbooks/<reader>.yaml`、`docs/course-collection/manifests/<reader>.yaml`、`course-chapters/<reader>/`，再通过 `resources` 中的 `kind: reader` 关联。**新读本不能跳过来源登记与审校直接发布**；manifest 必须有 `sources`，且每条来源的权利与证据都真实可核。

课程的完整制作推荐走独立工具仓库 CourseForge（见其 `skills/courseforge/` 与 `docs/content-spec.md`），由 `blog_adapter.prepare_blog_change` 生成 schema v2 文件后合入 Blog；本地 Course Studio 用于维护已合入的课程、编辑/审校/发布章节与校验。恢复旧课程时，应从 Git 历史与过程区归档取回对应源文件并重新核对权利与审校，不要直接把旧入口链接重新挂上。回归分析之外的历史课程仍未恢复入口（2026-12-17 的决定）；本轮不改变该决定。

## 归档

- 源文件：`../work/备份/withdrawn-courses-2026-12-17/`（2026-12-17 下架前副本，已逐文件核对 SHA-256）。
- 本次下架包括：旧课程目录的其余 30 门、机器学习的 CS229 第 1 章、6.006 第 1 讲、18.01SC 第 1 个 Session、6.042J 十讲、旧 18.01SC 读本、线性代数两讲样张、候选清单与审核页、对应 manifest/资产。回归分析 18 单元的全文、审校记录和公开读本保持不变。
