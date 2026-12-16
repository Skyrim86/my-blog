# 回归分析 · 课程档案

状态：2026-12-16 建立来源档案；**STAT 501 官方现行在线版已锁定为唯一主来源，尚未开始翻译或审校，尚无公开读本数据**。课程名按用户确认用“回归分析”（不只讲线性回归，也含 WLS、Logistic 与官网标注的可选专题）。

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
- 全部 18 单元目前 `translation.status: not_started`、三方向 `not_reviewed`、`publication.status: not_published`、`manuscript_sha256: null`。

## 编辑与技术注意（待逐课落实）

- 来源是 Quarto/HTML 而非 PDF：主内容在 `<main id="quarto-document-content">`，数学以 `\(…\)`/`\[…\]` 等形式嵌在 HTML 中，含 MathJax/KaTeX 资产、很多图、交互 callout 与表格。必须做“官方 HTML → 忠实可译稿”的提取并核对公式；HTML 标签、课件截图内文字、R/Minitab 输出不能静默丢失或改写。
- 同页含 Minitab 与 R 两种软件输出/截图。保留官方数值与文字；不要为了只保留 R 而删 Minitab，除非源文本身明说可选（实际取舍需逐段记录）。
- 图/截图/商标等资产许可要逐项核对；不能把官网 CC 声明直接当作所有第三方商标或截图均可再分发。正式发布前决定哪些图保留、哪些只留说明/链接并记录取舍。
- 原文如出现软件版本、当前页面更新日期、失效链接或明显笔误，按新规范保留原意并加明标 `译者注`；不得静默订正。
- 课堂有“Try It!”等互动/思考题（若原页只是折叠答案），它们是原文内容，不另编习题；所有原文练习保留来源。原页脚注和链接按新规范处理，不使用原始 HTML。

## 当前进度与下一步

- **已完成**：来源定位、许可核对（CC BY-NC 4.0）、19 个 HTML 归档、逐文件哈希、manifest 4→18 单元登记、课程档案建立。教材门禁：4 份清单/4 个来源/172 条章节，其他三本公开读本保持；本课 0 公开数据。
- **下一步**：① 对 Lesson 1 做主内容清理、公式与图像清单、官方结构映射；② 写译者任务单并独立翻译；③ 三方向复核（忠实度、专业/数学与统计、中文）→ 技术/视觉 → 才可 `approved`/`published`。以后按 Lesson 2–13、可选专题、附录推进。未独立复核前不得进入 `data/textbooks/` 或公开页面。
