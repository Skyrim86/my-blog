# 回归分析 · 课程档案

状态：2026-12-16 建立来源档案；**STAT 501 官方现行在线版已锁定为唯一主来源；第 1–3 课已三方向独立复核并公开上线，其余 15 个单元尚未开始**。2026-12-17 按用户决定下架其他全部课程内容，课程模块只保留回归分析。课程名按用户确认用“回归分析”（不只讲线性回归，也含 WLS、Logistic 与官网标注的可选专题）。

## 范围与原课

- 原课：[Penn State STAT 501 · Regression Methods](https://online.stat.psu.edu/stat501/)，Penn State Department of Statistics 的在线课程笔记，属于 Online Master of Applied Statistics / World Campus 体系。
- 官网主页“Contributors”写明：现行在线笔记由 **Dr. Iain Pardoe** 整理并补充，基于 **Dr. Laura Simon** 与 **Dr. Derek Young** 的原始笔记；课程整体设计开发署名 Penn State’s Department of Statistics。课程教师与来源作者分开记在 manifest 的 `course.instructors` 与 `course.source_authors`，不把贡献者擅改成授课教师。
- 现行在线版不是一本有统一版次的 PDF。2026-12-16 将官网主页、13 个 core lesson、3 个 optional topic、Minitab Procedures 与 Notation 原样归档为静态快照；`publication_date` 在这个在线来源上取锁定日并在 `publication_date_note` 说明，不称为官网原出版日。
- 来源清单：[manifests/regression-analysis.yaml](manifests/regression-analysis.yaml)。

## 锁定原件与许可

- 原始快照：`../work/课程制作/regression-analysis/原始资料/stat501-2026-12-16.zip`，**1,076,034 bytes**，SHA-256 `9497a0ffe0b25968578551dabeba6610b58d8c5e3a796195f96d4246bdbdd725`。zip 内 19 个官方 HTML：`index.html`、`Lesson01–13.html`、`Topic1Robustregression.html`、`Topic2TSandAutocorr.html`、`Topic3Poissonnonlinear.html`、`Minitab_procedures.html`、`notationused.html`；另有逐文件大小与 SHA-256 表在过程区 `原始资料/stat501/sha256.index.json`。
- 来源、作者、日期与范围判断见过程区 `原始资料/stat501/来源核验.md`；采集/决策日志见 `../work/课程制作/记录/2026-12-16-四门课选型决定.md`。
- **许可**：主页“About this course”和课程页脚均说明除另有标注外为 **CC BY-NC 4.0**（https://creativecommons.org/licenses/by-nc/4.0/），不是 CC BY-NC-SA。允许非商业使用、翻译/改编与再分发，须保留署名；本项目译本按 CC BY-NC-SA 4.0 发布。软件截图、商标等第三方材料仍逐项另核。数据/算法、单变量微积分、机器学习三门按用户 2026-12-16 确认的 CC BY-NC-SA 4.0 记录，不能无证据套到本课。
- 不使用旧标准“回归分析”学习包作底本；旧包在 2026-12-08 已从站点撤下，过程区备份只作历史证据。也不以第三方中文整理、AI 摘要或其他版本替代官网原件。

## 范围与单元划分（18 个翻译单元）

| 顺序 | manifest id | 官网原文 | 性质 |
| --- | --- | --- | --- |
| 1–13 | `lesson-01` … `lesson-13` | 13 个带编号的 Lesson（Simple Linear Regression 到 Weighted Least Squares & Logistic Regressions） | 核心正文；全课必须覆盖 |
| 14–16 | `optional-topic-01` … `optional-topic-03` | Robust Regression；Time Series & Autocorrelation；Poisson & Nonlinear Regression | 官网列为 Optional Content；用户已选“全课”，纳入并明确为可选专题 |
| 17 | `appendix-notation` | Notation used in the course | 附录：课程符号表 |
| 18 | `appendix-minitab` | Minitab Procedures | 附录：软件操作参考 |

- 官网 `index.html` 是目录/说明页，不单独作翻译单元，但其范围内的学习目标、专题导航、来源与许可说明必须在 manifest/dossier 留存。
- 第 1–13 课正文各自含大量小节、例子、表格、R/Minitab 输出、软件帮助段；各课实际边界在主代理提取并核对后再进入翻译。不得把“小节标题”当成已审结构，也不得把 R 代码/输出改写成自编代码。
- 截至 2026-12-16：`lesson-01`（公开正文哈希 `b8419c29…16798`）与 `lesson-02`（`008b5a1e…aa85f`）为 `translation.status: approved`、`review` 三方向 `passed`、`publication.status: published`；其余 16 单元仍 `translation.status: not_started`、三方向 `not_reviewed`、`publication.status: not_published`、`manuscript_sha256: null`。

## 编辑与技术注意（待逐课落实）

- 来源是 Quarto/HTML 而非 PDF：主内容在 `<main id="quarto-document-content">`，数学以 `\(…\)`/`\[…\]` 等形式嵌在 HTML 中，含 MathJax/KaTeX 资产、很多图、交互 callout 与表格。必须做“官方 HTML → 忠实可译稿”的提取并核对公式；HTML 标签、课件截图内文字、R/Minitab 输出不能静默丢失或改写。
- 同页含 Minitab 与 R 两种软件输出/截图。保留官方数值与文字；不要为了只保留 R 而删 Minitab，除非源文本身明说可选（实际取舍需逐段记录）。
- 图/截图/商标等资产许可要逐项核对；不能把官网 CC 声明直接当作所有第三方商标或截图均可再分发。正式发布前决定哪些图保留、哪些只留说明/链接并记录取舍。
- 原文如出现软件版本、当前页面更新日期、失效链接或明显笔误，按新规范保留原意并加明标 `译者注`；不得静默订正。
- 课堂有“Try It!”等互动/思考题（若原页只是折叠答案），它们是原文内容，不另编习题；所有原文练习保留来源。原页脚注和链接按新规范处理，不使用原始 HTML。

## 当前进度与下一步

- **来源与清单（已完成）**：来源定位、许可核对（CC BY-NC 4.0）、19 个 HTML 归档、逐文件哈希、manifest 4→18 单元登记、课程档案建立。
- **Lesson 1（已三方向独立复核、已公开）**：官方 HTML 忠实提取（42 个源图对象含 R 标志、7 个嵌入、380 个数学区、11 张表、11 段 R 代码）→ 五片独立翻译并整合 → fidelity-a、fidelity-b、statistics、language 四名独立复核者首轮提出 P2/P3 → 主代理修订 R2（`6FC2E038…b550`）→ 四份 addendum 全 PASS → 发布转换 P1（`b8419c29e86b7939e40a3b53ee5b381b4a062d3af5e92e56273f525bdc116798`，96,436 bytes / 1,276 行；8 个标题改等价 Unicode 后正文 371 个数学区）→ 数据与页面接线。公开读本：`data/textbooks/regression-analysis.yaml`；页面 `/courses/regression-analysis/`（`layout: book-home`）与 `/courses/regression-analysis/lesson-01/`；43 个 `reader-figure`、42 个 `figcaption`。公开资产 `assets/images/course-reader/stat501-l01-*`：41 个官方原图 + 图 1.4 的官网 Plotly 交互图实际渲染截图，共 42 个文件；4 个 SVG 原样保留。图 1.4 的静态截图不是原矢量图（原文为 htmlwidget），已在过程区记录来源、sha256 与局限。
- **复核记录（过程区）**：`../work/课程制作/regression-analysis/审校/lesson-01/` 有首轮四份报告、四份修订 addendum、四份发布转换 addendum、`修订记录-01.md`、`复核结论-01.md`、`发布转换记录-01.md`、视觉 QA 记录、冻结 R2/P1 稿与资产映射。发现并修复的实质问题：提取导致的表 1.2/1.3 合计值错列（STAT-001/FIDA-01/02）、Try It 子题字母/罗马编号被 Pandoc 压成数字（FIDB-001）、1.6/1.9 Minitab Correlation 显示语言不一致（LANG-02/FIDB-002）、Caution #6 回指歧义（FIDB-003）、11 处句内公式尾标点（LANG-01）；发布转换期另修 4 个 SVG 的 width/height 支持、7 处 `\mbox`→`\text`、4 处 `%`→`\%`、字面方括号转义、1 处 Goldmark 粗体右翼边界（加源文逗号）、8 个标题的等价 Unicode（修 TOC 显示 raw TeX）与 36 个相对链接改为官网绝对 URL（15 数据 + 21 Minitab 帮助，链接文字不变，R 代码路径不改）。这些技术规范化不改数学/数值与自然语言，详见转换记录。
- **Lesson 2（已三方向独立复核、已公开）**：官方 HTML 提取（15 个 figure 引用 = 13 张静态图 + 内联 SVG 图 2.16 + R 标志；7 个嵌入 = 4 YouTube + 3 H5P；351 个数学区；43 张 Markdown 表；8 段 R 代码；1,566 行）→ 六片独立翻译（clean A1–292、B293–431、C432–583、D584–855、E856–1106、F1107–1566）→ 首轮发现 2.4 Try It 三题编号 1/1/1（FIDA-01/LANG-01）、alt 措辞（FIDA-02）、源 tooltip 灯泡答案缺失（TECH-B-02：12 个 `data-bs-title` 未进 clean）、表题位置（TECH-B-01）等 → R2（`8A4DB0DC…F2F878B`，92,940 bytes / 1,581 行：编号改 1/2/3、恢复 12 项静态参考答案、补表前“方差分析”表题、调 alt 与术语）→ statistics 发现 R2-STAT-01（新增参考答案 #10 沿用源文病式 `1-F<58.790=…`）→ R3（`BC09628E…B8401B8`，92,938 bytes）仅把 #10 改为 `1-F_{(3,10)}(58.790)=1−1.000=0.000`，四名复核者最终全 PASS → 发布转换 P1 `982f4c120bcf123c1f420f23b11cd8dcb3cdb89ed87ce4e059d4ad3d030a226b`（94,366 bytes / 1,553 行；15 个 `reader-figure`（14 题注，R 标志无）、14 个含 TeX 标题改等价 Unicode（β₁/β₀/α；338 个数学区）、31 个相对链接→官网绝对 URL（13 数据 + 18 Minitab 帮助；R 代码路径保留））→ 门禁发现源文病式 `\*\* *SSE*\*\*` 在成品留下字面 `**`，R4 仅规范为 `***SSE***`（92,933 bytes；不改词句/数值）→ **最终 P2** `008b5a1e7280beb75e96d01db716c6d0e229ae88bbcfda26673fb73d3dbaa85f`（94,361 bytes / 1,553 行）。图 2.16 为源内联 SVG 导出（原始 1,637 bytes，SHA-256 `e72c66e8…5fcff212a0`），以 `width=1000 height=600` 矢量呈现；公开资产 `stat501-l02-*` 14 个新文件 + 复用 `stat501-l01-rlogo.png`。因新增第 2 课一页与 15 图，整站 raw 53,357 KB，`scripts/report-size.sh` 的 `MAX_TOTAL_KB` 从 52 MiB 有意调为 54 MiB（55,296 KB）；其余预算未动（单页 raw 最大 911 KB、gzip 单页最大 119 KB、整站 gzip 15,719 KB、搜索索引 71 KB）。`push-blog.sh --validate-only`、`check-textbooks.mjs`、`check-links.mjs`（271 页/24,704 链接）与视觉 QA 均通过。
- **已知限制与未完成**：源文自身疑点（Lesson 1: statistics OBS-01–13 / fidelity-a S / fidelity-b Q；Lesson 2: statistics OBS-01–OBS-13、fidelity-b SRC-B-01–11、fidelity-a 的 F 值/常数疑点、language Q-01–Q-15，如 F 值 98.80 vs 99.80、GPA 常数 3.14 vs 3.41、`White Spruce data` 链接指向 skin cancer 数据、L1190/1200 算式漏负号、`WAge`/`Handcode`、2.10 源文悬空式等）均按源保留，未静默订正，也尚未加编者注；如后续加勘误必须另审。其余 Lesson 3–13、3 个可选专题与 2 个附录仍按顺序推进：先做来源/内容提取与核对，分片翻译，三方向独立复核，再发布转换、门禁、视觉 QA、发布；未复核不得写入公开数据。2026-12-17 按用户决定下架其他三本公开读本及其他全部课程内容；课程模块只保留回归分析。


## 2026-12-18 · 第 3 课

按用户授权，先用第 3 课验证逐课制作，再按相同标准推进后续单元。本次范围仅为 Lesson03.html（锁定快照，HTML SHA-256 为 07a9109b88fea19cf633b9030d1c3799e0983cc7b2ac828ffe702d1299af796e）。保留原文用身高、死亡率和医院感染风险提出问题、区分估计与预测、比较区间再转入软件操作的顺序。第 3.1 节以原 HTML 修复旧提取稿三处缺句，恢复题号与对应解答。

正文六段对应 HTML 起始行 610、641、789、941、1077、1287。38 个正文标题、120 处数学表达、11 表 30 行、3 道练习及解答、3 段 R 代码、7 个图像和一处视频链接。图 3.1–3.5 来自 Lesson03_files/figure-html，图 3.6 来自 assets/hosp_infct_plot.png，均为课程图表，原页未见另行标注，按原页 L2341 的 CC BY-NC 4.0 记录。复用已核对且同哈希的 R 标志，视频和数据仅链接。保留 Penn State 作者署名，中文译本沿用 CC BY-NC-SA 4.0。

初审稿 bd183a7d… 分别进行忠实性、统计与中文独立模型复核。修改软件标题互指、重复表达、标准误的表述及注释后，增量复核通过，终稿 SHA-256 见 manifest。复核证据在过程区 审校/lesson-03/，包含统计数据与复算脚本、逐节快照、问题处置和修订差异。模型审查不替代人工审读。统计复算使用链接数据与 Python，未运行 Minitab 或 R。见[勘误记录](stat501-errata.md)。

## 2026-12-18 · 第 4 课

Lesson04.html 与锁定快照一致。依次保留概述、4.1–4.8 和软件帮助，三方向复核后另核对两处期望符号的 KaTeX 等价排版。原件的 73 处公式、3 张表、16 段代码与输出、47 张图和 11 组练习解答已与渲染结果核对。46 张新增原图使用原课许可，R 标志复用已有文件。外部视频、互动保留来源链接。四张解答图逐一展开检查，原文疑点见[勘误档案](stat501-errata.md)。
