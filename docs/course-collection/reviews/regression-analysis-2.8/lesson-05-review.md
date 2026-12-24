# B1-L05 独立三方向审阅报告（复审后） · 第 5 课 多元线性回归

- **审阅者**：`content-l07`（Lesson07 作者，未参与 Lesson05 写作/修订）
- **审阅日期**：2026-12-24（Asia/Shanghai）；`reviewed_at=2026-12-24T11:28:17Z`。
- **最终结论：`passed_with_minor`**。当前正文（最终 LF 版 sha `2a19cce3…`，68,856 bytes，1,434 行）无 open P0/P1/P2。首轮两项 P2 已由 lead 修订并经复核（§2.2）；2026-12-24 晚另对 web-math 渲染修复做 delta re-review（§2.3）：三处 `\vphantom` 包裹移除、八个 `\hphantom`→`\phantom`，LF 文本与语义复核通过，Pandoc MathML 0 警告。仍有 5 项已披露的 P3 open，依 REVIEWER-GUIDE 允许 `passed_with_minor`。不是任免/发布批准。
- **首轮记录**（只作修订历史）：首轮审阅 sha256 `8d21bb74f7ef6f6cb0218209cf6d1b4fd0fb6678f0ee725ed6a4ceb631accf46`（68,807 bytes）时状态为 `failed`，P2 为 L05-REV-01（166.45 未注）与 L05-REV-02（范围误译）。lead 修改后，本轮重新审阅**当前新哈希**，见下。
- **审阅对象（未改动，最终绑定）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-05/manuscript.md`
  - **最终 LF sha256 `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df`**；**68,856 bytes**；1,434 行（换行计数，0 个 CR）。
  - 历史绑定：`b4ce5a37e38d40489bb2dca4373d35f70a21b50ff9e1a02a5e8fcd2529c87c34`（69,122 bytes；1,446 行；LF，P2 修复后）→ 中间 `e052cfc6…`（70,290 bytes；1,434 LF + 1,434 CR，CRLF）→ 最终 `2a19cce3…`（仅 CRLF→LF；文本与 `e052` 归一化后全相同，见 §2.3）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson05.html`
  - sha256 `c7eb1ac675fffa3493ca7644a47f8a36e96fa53d301d2f8191c7ac4ca82edec6`，221,341 bytes。
  - `work/iterlight-2.8/research/live-html-2026-12-24/Lesson05.html` 与锁定源字节、哈希完全相同。
- **候选计划（检查时点）**：`.../stat501-regression-analysis/plan.yaml` sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`；chapter title `第 5 课 · 多元线性回归`，notes 指向 `stat501/Lesson05.html`。
- **范围**：`scope=full_chapter`；当前候选全章。任何后续正文改动都会使本复审失效。

**方法**：独立从锁定 HTML 提取 h1–h4、26 个表格、41 个行间数学、178 个行内数学、9 个 `<pre>` 代码、6 个 `<img>`、3 个 iframe、188 个正文 `<li>`、7 个 Example 块、3 个 `Note!` 提示、9 个 `Show the code` 折叠，再和候选 Markdown 解析结果比对。用官方数据独立复算各例；用本地 KaTeX 解析数学；用 Pandoc 3.9 做结构渲染；由 lead 的修订 diff 与前后 HTML diff 确认只改了两处。2026-12-24 晚的 web-math 修复另做同法 delta 核验（§2.3）。

**独立性声明**：本轮前没有作者报告。lead 提供旧译稿 sha256 与修订清单；审阅者读了旧译稿（只用于 diff 核实修订）及 `work/课程制作/regression-analysis/审校/lesson-05/{language.md,mathematics.md}` 仅作背景。那些旧审校**不是本轮通过**，也不替代本复审。审阅只写本报告、`reviews/final/lesson-05.json` 与 `evidence/B1-L05/`；未修改候选、批准、发布或推送。

## 1. 覆盖核对

源 `main#quarto-document-content`（不含 header/nav/TOC）7 个 h2、19 个 h3、67 个 h4；当前候选计数与顺序全部对应（7/19/67）。h2/h3 对照如下，全部 h4 行号见 `evidence/B1-L05/candidate-headings.txt`。

| 源 h2 | 候选行 | 候选 h3（源顺序，行号） |
|---|---:|---|
| Overview | 1 | 好消息！(7)、学习目标 (16) |
| 5.1 Example on IQ and Physical Characteristics | 26 | 回归分析：PIQ 对 Brain、Height、Weight (84) |
| 5.2 Example on Underground Air Quality | 137 | （只有 h4 输出子节；见 189 等） |
| 5.3 The Multiple Linear Regression Model | 234 | 总体模型的记号 (236)、模型参数的解释 (257)、方差分析表 (270)、决定系数… (279)、各变量的显著性检验 (285) |
| 5.4 A Matrix Formulation of the Multiple Regression Model | 319 | 多元回归模型的矩阵形式 (323)、向量和标量的定义 (414)、矩阵乘法 (441)、矩阵记号下的最小二乘估计 (544)、进一步矩阵结果 (744) |
| 5.5 Further Examples | 797 | 解释 (936)、回归分析：Height 对 momheight, dadheight (940)、残差图 (993)、回归分析：Bodyfat 对 Triceps, Thigh, Midarm (1027) |
| Software Help 5 | 1096 | Minitab 帮助 5 (1100)、R 帮助 5 (1175) |

- 67 个 h4 全部一一对应：6 组软件输出的 ANOVA/模型摘要/系数/回归方程伪标题、Minitab 帮助 9 个、R 帮助 9 个（含 R 标志后的 9 个例子）。
- 7 个 `Example 5.1–5.7` 全部有对应（保留源编号；以粗体段落而非带编号的学术块呈现，沿用已公开四课格式）；3 个 `Note!`（5.1 记号提示、5.4 矩阵提示、5.5 体脂矩阵提示）全部对应。
- 全部 9 个 R Help 条目、全部 9 段 R 代码、全部 Minitab Help 条目与步骤均在候选内。开头“The content below covers…”有对应句（1098）。
- 无 Try It!/官方解答：源 `Try It` 0 次、`callout-tip`/解答块 0 个；候选没有 `courseforge:exercise` 注释，未造题。源 3 个 `Note!` 不是 Try It。

### 覆盖计数（源 → 当前候选）

| 项目 | 源 | 候选 | 结果 |
|---|---:|---:|---|
| h2 / h3 / h4 | 7 / 19 / 67 | 7 / 19 / 67 | 全部对应 |
| 表格 | 26 | 26 | 24 个逐格完全相同；2 个仅 `\(...\)`→`$...$`、空格/不换行空格差异，归一化后 **26/26** 内容与数值相等；未改任何数值 |
| 行间公式（display） | 41 | 41 | 最终稿：**37/41 raw 字符串相等**；另 4 个（#10/#36/#38/#39）只差 §2.3 的布局命令，按该规则归一化后 41/41 等价；KaTeX displayMode 下 41/41 解析成功；Pandoc MathML 0 警告 |
| 行内公式（inline） | 178 个词元（101 种） | 179 个词元（102 种） | 源的 178 个全部出现；候选多 1 个（S 定义译者注）。KaTeX 178+179 全解析成功 |
| 围栏代码块 | 9（共 152 行内容） | 9（共 152 行内容） | **9/9 逐字相同**（含注释、尾随空格、空行、弯引号） |
| `Show the code` 折叠提示 | 9 | **0** | **候选缺失折叠提示**；9 段代码本身仍在（P3-04） |
| 教学图片 `<img>` | 6 | 6 | 6/6 路径存在且字节相等：5 张 L05 图 + 复用 L01 R 标志 |
| 交互图/视频 iframe | 3 | 3（链接） | URL、图号/视频号、顺序一致；标题已译 |
| 正文 `<li>`（不含 nav） | 188 | 188（Pandoc 渲染） | 一致；候选 nested ul 2 |
| Try It!/解答 | 0 | 0 | 一致；未加题 |
| 译者注块（候选） | — | 7 | 115、230、852、989、975、1062、1102 行 |
| 链接实例 | 29 个正文外链 + 4 个坏自链 + 3 个嵌入 | 40 个 Markdown 链接 | 候选保留源全部 29 个外链、4 个坏自链（改写为官方绝对 URL）、3 个嵌入；另在 1102 注内加 4 个 Minitab 替代链接 |

- 源导航 `Lessons` / 本页标题两条 nav 链接不计入正文内容。
- 7 幅图号：Fig 5.1–5.7 全在（5.1/5.3 为 H5P 交互链接，Video 5.1 为 YouTube 链接），R 标志无编号未编造编号。候选图注保留“图 5.x”/“视频 5.1”编号及题注要点。
- **视觉**：用 `read_image` **实际看过 5 张静态图**（5.2、5.4、5.5、5.6、5.7）并与题注/正文核对：5.2 是 Vent/O2/CO2 三变量矩阵图；5.4 为 Moisture(y)–Sweetness(x) 的 4×2 网格；5.5 为按 Sweetness 分组的 Rating–Moisture 散点与两条拟合线；5.6 两面板 Height 对 Mom/Dad Height；5.7 为残差对拟合值水平带。图内可见内容与候选题注、文字描述相符。H5P/视频仅检查 URL（均 HTTP 200）与题注，未交互式观看。

## 2. 修订与复审（首轮 → 最终 2a19cce3）

### 2.1 lead 首轮语言修订（当前稿仍通过）

旧译稿 `work/课程制作/regression-analysis/译稿/lesson-05/lesson-05.md`（sha256 `10758d723804403b446170eb6c86b36951cc3e139a3e98e2cfb1e56c96e8f4e1`）与当前稿 diff；除 Markdown 适配（`{.unnumbered}`、remark、图片、原生公式、去 shortcode）外，正文修订如下，均经复审确认。

| 项 | 候选位置 | 修订文本（已确认在文内且语境正确） | 结论 |
|---|---|---|---|
| P2-1 | L299 | “在变量 $x_{2}$ 和 $x_{3}$ **仍保留**在模型中的条件下” | 通过；不再用“将保留”表述 |
| P2-2 | L981 | “……保持不变的约束。**例如，**”后接 4 个列表项 | 通过；不再以句号截断 |
| P2-3 | L1017 | “**本例可以作如下解释：**”后接 3 个解释项 | 通过 |
| P2-4a/b | L1163、1164 | “预测变量为**九个**预测变量。”“预测变量为**四个**预测变量。” | 通过；无多余空格、中文句号 |
| P2-4c/d | L1366、1367 | 同上（R 帮助处同样两处） | 通过 |
| M05-03 新注 | L989–991（正文 990） | “这里的 *S* 定义为 $\sqrt{SSE/\text{残差自由度}}$，是误差标准差的估计值，并非残差绝对值的算术平均。原文以‘average absolute size of a residual’作直观解释……” | **通过**。实际数据：$n=214$、$p=3$、SSE=870.4970、残差自由度 211、$S=\sqrt{870.4970/211}=2.031152$，与候选表 S=2.03115 相符；区分了 S 与平均绝对残差，解决了旧 math 审校 M05-03 的歧义。 |

- 新注位置在列表之后、`### 残差图` 之前，没有拆散列表；是纯 `.remark` 块，符合格式。
- 旧 math 审校 M05-01（IQ 表常数/总平方和）、M05-02（地下空气质量纯误差）的译者注数字已在本轮复算中确认**正确**；M05-03 已由上述新注解决。

### 2.2 首轮两项 P2 的修复（b4ce5a37；行号已按当前最终稿更新）

lead 在首轮审阅后只改了 §2.2 两处；第二轮对 **`b4ce5a37…`** 重新检查并确认（保留为修订历史；当前最终绑定见 §2.3）：

| 首轮 ID | 位置 | 首轮问题 | 当前修订 | 本轮复核 |
|---|---|---|---|---|
| L05-REV-02（P2） | L746；源 L1564 | 原句“课程教材第 5 章和第 6 章的前六节”把源 “Chapter 5 and the first six sections of Chapter 6” 的阅读范围缩小为可能两章都只读前六节 | L746 现为“**课程教材的第 5 章以及第 6 章的前六节**进一步讨论了……” | **verified**；与源范围一致，语义无歧义 |
| L05-REV-01（P2） | 表 L823–826；新注 L852–854；源 L1709 | 源表 Moisture 行 Adj SS 印为 166.45（源 HTML 即如此；同行 Adj MS=1566.45、Regression Adj SS=1566.45）；首轮候选照录但无注 | 新注：说明系数截距 5077 vs 方程 50.77，以及同节 Rating~Moisture 的 ANOVA 表 Moisture Adj SS 印作 166.45 但同行 Adj MS 与 Regression 行 Adj SS 均为 1566.45；按官方数据复算 Adj SS=1566.45，故 166.45 系笔误；表内原值均照录 | **verified**；表 L826 仍保留原值 166.45，复算值 1566.45 正确；注文不再遗漏此项 |

**“只改两处”的独立验证**：保存了首轮渲染 HTML（`pandoc-preview-before-fixes.html`）并与新渲染 `pandoc-preview.html` diff：全文只有 2 个非相同区域 —— L746 的句子（HTML 1425 行）与译者注段（HTML 1668→1672 行）。其余全部渲染内容逐行相同（`revision-verification-round2.json`）。这同时 spot-check 了结构、公式、所有表格、代码、图注等未被此次修订影响。`counts-comparison.json` 在 b4ce 上重跑为 7/19/67、26/26、41/41、9/9、6/6、3/3、188 li；KaTeX 41/41 display、179/179 inline 解析。首轮 `failed` 结论仅对旧哈希 8d21 有效；b4ce 后结论见 §3。**当前最终稿**上 41 个 display 中 37 个 raw 相等、4 个仅布局命令不同；归一化后 41/41 等价，KaTeX 仍 41/41+179/179，Pandoc MathML 见 §2.3。


### 2.3 2026-12-24 晚 web-math 修复 delta（b4ce5a37 → e052cfc6 → 2a19cce3 最终）

- **触发**：CourseForge standalone HTML math audit 发现 L05 矩阵展示/OLS 正规方程的 `\vphantom`/`\hphantom` 使 Pandoc MathML 转换失败（web 中 4 个 raw TeX span）。
- **改动边界**：以 b4ce 快照与最终 2a19 逐项 diff（EOL 归一化后），全部差异为 **8 个 difflib 区**：3 个 `\vphantom{...}` 包裹整段移除（矩阵 Y、Xβ、ε 的 `\underbrace`；旧的每段多行合并为一行，共减 12 行）与 **8 个 `\hphantom`→`\phantom` 命令**（5 个行组；含 `7 & 38.5` 行、逆矩阵与向量等显示式）。没有其他正文、数字、符号、标签、矩阵条目变化。
- **内容等价证明**：把 b4ce 原文按“删除 3 个 `\vphantom{...}` 包裹 + `\hphantom`→`\phantom`”变换后与最终 2a19 **逐字符完全相同**（42,876 字符；`webmath-normalized-equivalence.txt`、`webmath-delta-summary.json`）。
- **LF 等价证明**：lead 的中间版 e052 因写文件使用 CRLF，70290 bytes = 68856 + 1434 CR；lead 随后**仅做 CRLF→LF** 得到当前 final（68856 bytes，1,434 行，0 CR，sha256 `2a19cce3…`）。独立核对 `e052.replace(CRLF,LF)` 与当前 final **逐字节相同**，故 e052→final 无任何文本/formula 变化。本报告所有候选行号已按最终 LF 稿对齐（≥旧 371 行处从 b4ce 起整体 -12）。
- **语义**：`\vphantom` 只提供不可见的垂直占位高度，`\hphantom`/`\phantom` 只提供不可见水平宽度；移除/改名不触及任何矩阵元素、符号、数字、underbrace 标签（Y、X、β、ε）或公式结构。仅改变排版占位，数学意义与数值完全不变。
- **MathML 验证**：Pandoc 3.9 `-f markdown -t html5 -s --mathml`：b4ce 的 stderr 有 **4 条** `[WARNING] Could not convert TeX math`，旧 HTML 仅 216 个 `<math>`/216 个 annotation；最终稿 exit 0、stderr **空**、**0 警告**，`<math>`=220、`annotation encoding="application/x-tex"`=220，正文不再有未转换的 `\(`、`\[`、`vphantom`、`hphantom` 字面量。`pandoc-mathml-final.html`、`pandoc-mathml-final.err.txt`、`pandoc-mathml-b4ce.err.txt`。
- **其他静态复核**：MathJax 渲染 exit0、stderr空；最终计数仍 7/19/67 标题、26/26 表（归一化后）、41 display（37 raw 同源+4 layout-only）、179 inline、9/9 代码、6/6 图、3/3 iframe、188 li、7 个 remark；KaTeX 41/41 display 与 179/179 inline 全解析。`counts-comparison.json`、`pandoc-preview-final.html`、`pandoc-structure-webmath.json`、`katex-parse-check-webmath.txt`。
- **最终门禁**：master 库 `courseforge check` 最终当前态 → exit 0、`ok:true`、**0 errors / 0 warnings**（`courseforge-check-final.json`）；L05 隔离检查也仍 `ok:true`。计划 sha256 仍 `e82c0686…`；源 hash 未变。
- **结论**：本 delta 不引入新的 P0–P2；原 `passed_with_minor` 继续有效，P3=5 open 不变；最终绑定 **sha256 `2a19cce3…` / 68,856 bytes / 1,434 行 / LF**。
- **注**：lead 消息中给出的 hash 字符串在 `cf→fa` 处少写 2 个十六进制字符（62 位，非合法 SHA-256）；以磁盘实际文件计算的 64 位 SHA-256 `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df` 为最终绑定，且 68,856 bytes 与之一致。

## 3. 三方向结论

| 方向 | 状态 | 说明 |
|---|---|---|
| **fidelity 原文忠实** | **passed_with_minor** | 结构、公式、表值、代码、图、嵌入、链接完整且忠实；首轮两 P2 已修并复审；web-math delta 仅布局命令，LF 版 2a19 与 e052 文本相同。无 open P0/P1/P2；P3 open（表内重点/折叠提示、两处源英文小笔误的顺译、源 TeX 指数笔误）。 |
| **specialist 专业正确** | **passed_with_minor** | 官方数据独立复算表明系数、ANOVA/SE/t/F/P、R²/调整 R²/预测 R²、矩阵结果、图意与统计结论一致；166.45 源表笔误已加注、复算 1566.45 正确；移除/改名 phantom 不改任何数学内容。无 open P0/P1/P2；P3 open：`(X'X)^-1` 源 TeX 指数上标问题；C 类代码未实 run（只用静态比对与 Python 独立复算）。 |
| **language 中文表达** | **passed_with_minor** | lead 语言 P2 修订 4/4 逐项验证通过；S 注及扩展的 5077/166.45 注均准确、清晰、无内部工作语句；L746 范围句现已忠实；layout 命令改动不涉自然语言。无 open P0/P1/P2；仅余可选 P3 润色/标点建议。 |

**当前发现计数**：P0=0，P1=0，open P2=0（首轮 2 项 P2 均已 `verified`），P3=5 项 open（已披露）。故整体 **`passed_with_minor`**。

## 4. 问题清单（含首轮已解决项与当前 P3）

| ID | 级别 | 状态 | 位置（候选 / 源） | 问题与证据 | 处置 / 修复需求 |
|---|---|---|---|---|---|
| **L05-REV-02** | **P2** | **verified**（2026-12-24，复审） | 候选 L746；源 HTML L1564 | 首轮把 “Chapter 5 and the first six sections of Chapter 6” 译成“第 5 章和第 6 章的前六节”，范围误读。 | 现为“课程教材的**第 5 章以及第 6 章的前六节**……”。与源一致，已修复；本轮 diff 仅该处和下一注变化。 |
| **L05-REV-01** | **P2** | **verified**（2026-12-24，复审） | 候选 L823–826 表、L852–854 注；源 HTML L1709 | 源 HTML 表 Moisture 行 Adj SS 印作 166.45，不符合同行 Adj MS=1566.45、Regression Adj SS=1566.45、Total=1967、R²=79.64%。官方 `pastry.txt` OLS：`Rating~Moisture` SSE=400.55、SSTO=1967、Adj SS=Adj MS=**1566.45**、F=54.75047、p≈3.36e-6；166.45/1967=8.46%。首轮无译者注。 | 新注 L852–854 准确记录 5077/50.77 与 166.45/1566.45 两处源表印误、复算值 1566.45，并声明表内原值照录；L826 仍为源值。已修复。 |
| L05-REV-03 | P3 | open | 候选 L1025 与 L1037；源 L2330、L2383 及 table 7/8 的粗斜体 | 候选正文写“MSE（**已突出显示**）”，但候选表 L1037 的 `6.150` 没有粗体；源 table 7（ANOVA 公式）行名粗体/变量斜体、table 8 合计行粗体也未保留。纯排版保真，无数字错误。 | 建议把 L1037 改为 `**6.150**` 与正文相符；若模板允许也可恢复 table 7/8 的强调。可选，不阻断。 |
| L05-REV-04 | P3 | open | 源 9 个 `<details><summary>Show the code</summary>`（L2654 等 9 处）；候选 9 个代码围栏前 | 候选 9 段代码逐字在，但 details/“显示代码”提示计数 9→0；已公开 lesson-01..04 习惯保留“显示代码”。 | 建议在 9 个代码块前加 `显示代码` 一行（或由模板统一渲染）；不改代码。可选，不阻断。 |
| L05-REV-05 | P3 | open | 候选 L3、L151；源 L608、L871/874/877 | 源英文笔误 `only predictors`（脱 one）与 `Underground Ari Quality`（应为 Air）；候选按明显意图译为“只有一个预测变量”“地下空气质量数据”，中文正确但未加译者注。 | 可加简短源笔误注（保持正确译文即可）；不影响数学含义。可选，不阻断。 |
| L05-REV-06 | P3 | open | 候选 L712；源 L1538 | 源 TeX 的 `(X'X)^-1` 未给指数加花括号。本地 KaTeX MathML 实测：负号上标、`1` 与句点落回基线，显示而非正确的 `(X'X)^{-1}`；源下一段同一逆写法正确。候选逐字保留源 TeX（非候选新错）但无说明。 | 建议加简短译注说明读作 $(X'X)^{-1}$；若校订为 `^{-1}` 须明确标为源文修正。可选，不阻断。 |
| L05-REV-07 | P3 | open | 候选 L35、L145、L750 等及软件帮助标点 | 旧语言审校的 P3 建议尚有可选润色项：L35“依据 MRI 扫描所得计数的脑部大小”可改“以 MRI 扫描计数衡量的脑部大小”；L145 Vent 定义句“……空气总体积，的百分比增加”语序拗口（含义与源一致）；L750“我们说矩阵 A 的列：……”可更顺；Minitab 帮助个别中文句末英文句点、变量并列英文逗号。 | 可选润色，不阻断；若保持原样请在 language 审阅记录说明理由。 |

**source errors / 译者注逐条判断**：
- L115–117（IQ 常数 11.4 vs 方程 111.4；Total SS 188946）：复算验证 intercept=111.35361、SSTO=18894.5526，注中给出的 111.35/18894.55 正确；必要且准确。
- L230–232（babybirds 纯误差 205172/18063）：复算为 SS 2806282.6667、MS 28062.8267，注正确；必要且准确。
- L852–854（5077/50.77 与 166.45/1566.45）：复算 intercept 50.775、Moisture Adj SS=1566.45；已修复首轮 P2；必要且准确。
- L975–977（方程左侧写 Rating 实为 Height）：源方程确实如此；必要且准确。
- L989–991（S 定义）：解决 M05-03；必要且准确。
- L1062–1064（Bodyfat 与 117.1 之间缺等号）：源确实如此；必要且准确。
- L1102–1104（四处页内链接缺目标）：源确有 4 个自链无对应 id；注给出 `Minitab_procedures.html` 四个现存锚点链接；必要且准确。
- 注中无内部工作语句、无私有路径/Agent 日志。

## 5. 代码块逐块分级（本轮 reviewer 独立判定）

源 9 个围栏全在 `R Help 5`；每段与源 `<pre>` 逐字相等（共 **152 行内容**，不含“Show the code”控件）。**本报告定为全部 C 类软件参考**：本课教学对象是多元回归公式、矩阵与统计推断，代码只是“在 R 里如何做”的参考实现，不是学生必须实现的核心算法，也不是辅助模拟实验。C 分类不豁免数学/数值审查：主要数值已由官方数据独立复算；本报告未发现应归 A 或 B 的代码块。

| 块 | 候选行（含围栏） | 软件帮助子节/作用 | 级别 | 本轮核查方式与结论 |
|---|---|---|---|---|
| C1 | L1188–1202 | IQ：`pairs`、`lm(PIQ~Brain+Height+Weight)`、`anova`(I 型)、`car::Anova`(III 型) | C | 与源逐字一致；R 不在环境，未实跑；IQ 系数/ANOVA 已用 numpy/scipy 复算。 |
| C2 | L1213–1230 | 地下空气质量：散点图矩阵、`scatter3d`、`Anova` | C | 与源一致；未实跑；SSE、系数、纯误差已复算。 |
| C3 | L1240–1260 | 肥皂泡沫（矩阵）：`model$x`、`t(X)%*%X`、`solve`、`%*%`、添加 `soap2` 共线 | C | 与源一致；未实跑；X'X、逆、X'Y、b 独立复算吻合；共线结论有源正文/秩支持。 |
| C4 | L1271–1293 | 糕点：cor、三模型 lm/summary、分组散点/拟合线 | C | 与源一致；未实跑；三模型系数、SSE、F、R²、Adj SS 独立复算；166.45 源表笔误及注已复核。 |
| C5 | L1302–1315 | 女性统计学学生：pairs、lm(Height~momheight+dadheight)、summary、残差图 | C | 与源一致；未实跑；系数、S、F、R² 与图 5.7 描述已核对。 |
| C6 | L1322–1329 | 医院感染：`lm(InfctRsk~Stay+Age+Xray)`、`summary` | C | 与源一致；未实跑；系数/t/P 用 OLS 复算吻合。 |
| C7 | L1341–1360 | 生理测量（矩阵）：MSE、`XTXinv`、`sqrt(MSE*diag(...))`、协方差/相关 | C | 与源一致；未实跑；MSE=6.1503055、SE、cov=-7.7791451、corr=-0.9991072 已独立复算。 |
| C8 | L1372–1394 | 秘鲁血压：full(9)/reduced(4) 模型、SSE、GLF、`pf`、`anova(model.2,model.1)` | C | 与源一致；未实跑；全 SSE=2172.5840、简化 SSE=2629.7078、F=1.2203523、p≈0.32473 已复算；代码注释的 F=1.220371/p=0.3247213 来自舍入 SSE 的手算式（差异属舍入）。 |
| C9 | L1407–1434 | 大学生测量数据：full/reduced、SSE、GLF、`anova`、LeftFoot-only、partial R² | C | 与源一致；未实跑；全 SSE=238.3537、简化 SSE=240.1826、F=0.1918253、p≈0.82606、partial R²=0.3084802 已复算；注释 F=0.1919446/p=0.8259579、partial R²=0.3084962 为舍入手算。 |

- Minitab 帮助文字块（8 个 h4）属 C 类软件操作参考正文，不含围栏代码；逐段核对菜单名、字段名、Step 保留原文。源 4 个页内自链缺目标，候选 L1102 译注给出官方 Minitab 替代链接；已核 live `Lesson05.html` 无这 4 个 id，而 `Minitab_procedures.html` 对应 4 个目标均存在。原坏链按源保留也符合规定。
- 本课没有 A/B 代码块；A/B 的核心数学对象是公式与矩阵推导，已逐字核对源，不因 C 分类豁免。代码分级为本审阅结论；如后续整书审阅有不同意见应保留逐块证据并说明。

## 6. 独立数值复算（摘要）

官方数据由 `online.stat.psu.edu/stat501/Data_files/` 下载到 `evidence/B1-L05/data/`（9 个文件，未进教材 assets）。Python 3.14.6，numpy 2.5.5，scipy 1.18.1；脚本只排用 numpy/scipy，没有复用旧 math 审校脚本。可以复算的关键结果如下。

| 例 | 本轮主要复算结果（对照候选/源） |
|---|---|
| 5.1 IQ（n=38） | β=(111.35361, 2.06037, −2.73193, 0.00056)，S=19.79439，R²=29.4939%，adj R²=23.2728%，F=4.74093，SSE=13321.8082，SSTO=18894.5526；Brain/Height 的 Type III Adj SS=5239.23/1934.71。候选表去掉源印误后相符；源 Total SS=188946、Constant=11.4 已由注说明，复算 18894.55/111.35 正确。 |
| 5.2 地下空气质量（n=120） | β=(85.90083, −5.33, 31.10278)，S=157.37066，R²=26.8178%，F=21.4374，SSE=2897566.4183，SSTO=3959385.1667；纯误差 SS=2806282.6667/df100/MS=28062.8267，LOF SS=91283.7517、F≈0.1913、p≈0.9998。源 Pure Error 205172/18063 已由注说明；复算值正确。 |
| 5.3 | MSE=SSE/(n−p)、S=√MSE、R²、adjusted R² 公式与自由度均和源一致；符号量词核对无异常。 |
| 5.4 肥皂泡沫 | n=7；X'X=[[7,38.5],[38.5,218.75]]；逆=[[4.464286,−0.785714],[−0.785714,0.142857]]；X'Y=[347,1975]；b=(−2.678571,9.50)。与表及回归方程在舍入内一致。 |
| 5.5 糕点（n=16） | corr(Moisture,Sweetness)=0；Moisture 单变量 β=(50.775,4.425)，S=5.34890，R²=79.637%，F=54.75047；Sweetness β=(68.625,4.375)，R²=15.569%，F=2.582；联合 β=(37.65,4.425,4.375)，SSTO=1967，SSE=94.30，R²=95.206%，F=129.083；Moisture Adj SS=1566.45、Sweetness Adj SS=306.25。**源 Moisture 行的 166.45 已确认是印误，复算值 1566.45，现已加注（L05-REV-01 verified）**。其余输出吻合。 |
| 5.5 女性统计学学生（n=214） | β=(18.54725,0.30351,0.38786)，S=2.031152，R²=43.3508%，adj R²=42.8139%，F=80.734，SSE=870.4970，SSTO=1536.646，Adj SS mom=128.12、dad=278.49；与表及 S 注一致。 |
| 5.5 医院（n=113） | β=(1.00116,0.30818,−0.023005,0.019661)，t=(0.76,5.19,−0.98,3.41)，p≈(0.448,<0.001,0.330,0.001)；与 Table 22 等价输出一致。 |
| 5.5 体脂（n=20） | β=(117.0847,4.3341,−2.8568,−2.1861)，S=2.47998，R²=80.1359%，adj R²=76.4113%，F=21.5157，SSE=98.4049，MSE=6.1503055；`sqrt(MSE*diag(XTXinv))`=(99.7824,3.0155,2.582,1.5955)，cov(b1,b2)=−7.7791451，corr=−0.9991072；与表及手算清单一致。 |
| 5.5 R 帮助注释（Peru） | n=39；全 SSE=2172.5840、简化 SSE=2629.7078；F=1.2203523、p≈0.32473（严格 OLS）。注释 F=1.220371/p=0.3247213 来自 2 位小数 SSE 的手算式，差异属舍入。 |
| 5.5 R 帮助注释（Physical） | n=55；全/简化 SSE=238.3537/240.1826；F=0.1918253、p≈0.82606；LeftFoot-only SSE=347.3257；partial R²=0.3084802。注释 F=0.1919446/p=0.8259579、partial R²=0.3084962 来自舍入数算式；差异属舍入。 |
| R-sq(pred) | 独立 PRESS 复算与各表显示（12.76%、22.78%、72.71%、92.46%、41.58%、67.55%）一致；Sweetness 单变量 PRESS 得负值约 −10.28%，Minitab 文档规定负值显示为 0.00%，故该表并非错误（源支持文档已核）。 |

- 自动扫描 7 个 Minitab ANOVA 表（`Adj MS = Adj SS/DF`、`F = Adj MS/Error MS`、`Total SS = Regression SS + Error SS`）和 8 个系数表（`T=Coef/SE`）：除已由候选译者注说明的 IQ 常数/总平方和、babybirds 纯误差、以及糕点/身高/体脂的截距/等号/响应名外，**唯一新问题就是 5.5 糕点 Moisture Adj SS=166.45**，现已由 L852–854 注解决。使用错误分母产生的若干表面 LOF F 差异均已改用 Pure Error MS 复算排除，不是问题。
- R 不在本机（`Rscript` 无，PowerShell 的 `r` 只是 `Invoke-History` 别名），Minitab 亦不可用；因此 9 个 R 代码块和 Minitab 步骤未实跑。上述是静态逐字比对 + 官方数据 Python 独立复算，不冒充软件运行结果。C 类等级基于教学作用，见 §5。

## 7. 修订后实际静态检查

1. **master 库 `courseforge check`**（最终态，2026-12-24 晚在最终 LF 稿上复跑）：`courseforge.exe --library work/iterlight-2.8/candidate/courseforge-library check stat501-regression-analysis --json` → **exit 0，`ok:true`，0 errors / 0 warnings**。`courseforge-check-final.json`，stderr 空。此前 b4ce 版本时的库级检查曾为 exit1/6 errors（均为其他尚未生成章节的 `CHAPTER_MANUSCRIPT_MISSING`，无 lesson-05 issue）；其他章随后补齐，首轮后同已修复；最终全面通过。
2. **独立 L05 隔离检查（reviewer 用，非 master 门禁）**：当前候选库临时副本只保留 lesson-05 章与资产（含复用的 L01 R 标志），临时把 plan.chapters 裁到 lesson-05，用同一 CLI → exit 0，`ok:true, errors:0, warnings:0`。`courseforge-check-isolated.json`；fixture 已删除。只是补充（e052 与最终 LF 稿同文；master 已通过）。
3. **Pandoc 结构检查**：最终 LF 稿 `pandoc 3.9 -f markdown -t html5 -s --mathjax` exit 0、stderr 空；渲染后 188 `<li>`（与源正文 188 相等）、6 `<img>`、26 表、9 `<pre>`、7 个 `div.remark`、41 span.math.display、179 span.math.inline。**MathML** 模式另见 §2.3（exit0、0 警告、220 math/annotation）。**不是** CourseForge 正式构建（本环境 pandoc 3.9、pandoc-crossref 缺失；正式工具链要求 3.15 + crossref）。
4. **数学语法**：本地既有 KaTeX 包解析：最终稿 41/41 display（displayMode）与 179/179 inline 全成功；源 41/41+178/178 也全成功（源 `^-1` 解析成功但上标语义有误，见 L05-REV-06）。`katex-parse-check-webmath.txt`（最终稿）。
5. **资产**：5 个 L05 图与锁定源 `Lesson05_files/figure-html/` 逐字节一致（sha256 与 122,259/86,805/87,719/57,317/114,858 bytes）：`asset-check.json`；`stat501-l01-rlogo.png` 与锁定源 `assets/Rlogo.png` 一致。这 5 图不在 recovered archive 中，因为锁定源本来就有（archive 只补缺失）。未修改资产。
6. **链接**：候选保留的 29 个正文外链、4 个（源即坏链的）`Lesson05.html#…` 自链、3 个 iframe 链接都在；1102 译注的 4 个 Minitab 替代链接在 live `Minitab_procedures.html` 中存在，源 Lesson05 页确实没有这 4 个 id。H5P 2 个/YouTube 1 个 embed、相关数据/Minitab 链接在此前的本轮网络核对中返回 HTTP 200（除源坏自链）。
7. **版本绑定**：源/候选哈希见文首及 JSON；任何后续修订会使本复审失效，须对新哈希再核。

## 8. 限制与未验证 / 给后续复审的建议

- **最终结论只绑定 sha `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df`（68,856 bytes，1,434 LF 行，0 CR）**。8d21 首轮 failed、b4ce 第二轮、e052 CRLF 中间版、最终 2a19 LF 版的历史关系见 §2；若再改正文须重新绑定并审阅。未写 `reviews.yaml`；本任务未做任何 approval/Published/latest 操作；`reviews/final/lesson-05.json` 是给证据生成器的审阅 JSON，不是批准记录。
- **工具限制**：R、Minitab、正式 CourseForge 构建均未运行；只做了静态文本比对、KaTeX 解析、Pandoc 3.9 结构演练、官方数据 Python 独立复算。R 包（`car` 等）版本/当前软件行为未测试；代码块中的 `anova`/`Anova`、矩阵运算等未实 run。
- **R 帮助注释的舍入值**：Peru F=1.220371 vs 全精度 1.220352、Physical F=0.1919446 vs 0.1918253、partial R²=0.3084962 vs 0.3084802，来源于帮助中使用舍入 SSE 的手算式；与源逐字相同，已披露，不作为错误。未来用全精度数据运行 `anova()`/`pf()` 可能打印末位不同的值。
- **图**：5 张静态 PNG 已实际 `read_image` 目视并与题注/文字对照；2 个 H5P 交互图与 1 个 YouTube 视频未交互或观看，仅核对标题/URL/HTTP 200。图内可见内容与题注相符；交互内容未核。
- **alt**：候选 alt 采用译后图注（同已公开四课惯例），未保留源 `<img alt>` 更详细的英文描述。若 accessibility 有要求可补译 alt，不影响本审阅的 P2/P3 判定。
- **TeX 与中文数学**：候选保留原 TeX 的 `\\`/`\ ` 等历史写法（KaTeX 全解析）；`\text{残差自由度}` 在 KaTeX 成功，但尚未在 CourseForge PDF/XeLaTeX 模板中构建验证。`^-1` 的渲染语义问题列为 P3，不在 P0–P2 范围。最终 LF 稿的 3 个 `\vphantom` 已移除、8 个 `\hphantom` 改为 `\phantom`（仅布局；§2.3），Pandoc MathML 现 0 警告、220 `<math>`；CourseForge standalone build 本身仍未运行。
- **P3 未强制修复**：L05-REV-03..07 全部是可选/非阻断；`passed_with_minor` 明文允许 open P3。后续整书终审若要求，可择机处理。
- **背景审校**：旧 language/mathematics 审校和 `B1-L05-stage.json` 只作背景/对照，不作本轮通过依据。本轮没有作者报告；lead 的修订清单由旧稿/当前稿 diff 及前后渲染 HTML diff 独立验证。

## 9. 证据与定位索引（全部相对 `work/iterlight-2.8/evidence/B1-L05/`）

- `reviews/final/lesson-05.json`（与 `evidence/B1-L05/review-l05.json` 内容相同）— 按 REVIEWER-GUIDE.md 的最终 JSON：`chapter, reviewer, reviewed_at, scope, manuscript_sha256, source_sha256, status, directions, findings, limitations, code_blocks`；status=`passed_with_minor`。
- `counts-comparison.json`、`source-parsed.json`、`manuscript-parsed.json`、`source-headings.txt`、`candidate-headings.txt`（最终稿行号）、`candidate-headings-b4ce.txt`、`pandoc-preview-before-fixes.html`、`pandoc-preview-b4ce.html`、`pandoc-preview-final.html` — 结构/表/公式/代码比对与渲染留档。`verify_l05.py` 可重跑（对 tables[6]、tables[7] 的 raw 差异只是数学定界符/空白，归一化结果 26/26）。
- `independent_recompute.py`、`independent-recompute.txt`、`data/*.txt`（9 个官方文件，sha256 见复算输出/可复算）— 独立数值复算；重点 `PRINTED Table 10 check`。
- `revision-verification.json`（首轮 5 项语言/数学修订）；`revision-verification-round2.json`（b4ce 时的 hash 与两处 P2 修订；只有 2 个 HTML 渲染区域变化）；`asset-check.json`；`katex-parse-check.txt`。
- `courseforge-check.json`、`courseforge-check-isolated.json`、`courseforge-check-final.json`、`*.err.txt` — 本轮实际 CLI 输出（stderr 空，fixture 已删）。
- `manuscript-b4ce.md`、`manuscript-e052-crlf.md`、`webmath-delta-diff.txt`、`webmath-normalized-equivalence.txt`、`webmath-delta-summary.json`、`pandoc-mathml-final.html`、`pandoc-mathml-final.err.txt`、`pandoc-mathml-b4ce.html`、`pandoc-mathml-b4ce.err.txt`、`pandoc-preview-final.html`、`pandoc-structure-webmath.json`、`katex-parse-check-webmath.txt` — web-math delta 的原始快照/差异/MathML、MathJax、KaTeX 与检查记录；`B1-L05-review-b4ce.md`、`review-l05-b4ce.json`、`counts-comparison-b4ce.json`、`manuscript-parsed-b4ce.json`、`pandoc-preview-b4ce.html` — 上一版 b4ce 绑定留档。
- `source-pandoc.md`、`source-main.html` — 只读辅助抽取/源段留档（非规范正文，不入教材）。

**最终结论：`passed_with_minor`。** L05 最终 LF 稿（sha `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df`，68,856 bytes，1,434 行，0 CR）无 open P0/P1/P2；首轮两项 P2 已实际修复并 verified，晚间的 web-math delta（`\vphantom`×3 移除、`\hphantom`→`\phantom`×8；Pandoc MathML 4→0 警告）已复核通过且与 e052 LF 归一化文本一致。结构、公式、表值、代码、图、嵌入与链接完整，主要统计数值独立复算吻合。余下仅为 5 项已披露的 P3（排版强调、代码折叠提示、源小笔误与源 TeX 指数提示、可选中文本润色）。不是独立批准、不是发布许可，也不代表 CourseForge 全库/整书/PDF 构建通过。

---

## 10. 追加：R1 Blog 渲染空白增量复核（2026-12-24 晚；`reviewed_at=2026-12-24T14:26:34Z`）

- **对象**：`work/iterlight-2.8/candidate/blog-repo/course-chapters/regression-analysis/lesson-05.md`（旧 `28e24ef8…`/68,186 B → 新 `9cc579f16c5c15b3d703c34e27224981e1d0a3800b7b1cbdfe8edb7d13a31e1f`/68,190 B；二者均 LF、1,434 行）。**CF canonical manuscript unchanged**：仍是 `2a19cce3…`/68,856 B/1,434 行/LF；本追加未改 reports/final JSON 的 CF hash 绑定，也没有 CF edit/commit。
- **逐字符差异**：对新旧 L05 Blog body 做 SequenceMatcher：只有 **4 处单空格插入**（无删除/替换/数字/标点变化），行级只变更 **L350、L358 两行**（同在 `Y=Xβ+ε` 的矩阵显示块，旧 L346–359）。L350：`\vdots\\y_n`→`\vdots\\ y_n`；L358：`\epsilon_1\\\epsilon_2\\\vdots\\\epsilon_n`→`\epsilon_1\\ \epsilon_2\\ \vdots\\ \epsilon_n`。将新行这 4 个空格去掉后，逐字重算旧 body = `28e24ef8…`/68,186 B，吻合；旧 `\\`+字母模式 **4** 处 → 新 **0** 处。旧 body 快照已保存为 `evidence/B1-L05/lesson-05-blog-body-old-28e24.md`；差异/坐标见 `blog-whitespace-delta-summary.json`、`blog-body-whitespace-diff.txt`。
- **静态预检**：`node my-blog/scripts/check-math-syntax.mjs`（check_textbooks 同规则）：旧 body → **exit 1**、1 个文件/1 个数学区被报“疑似双重转义（4 处连续反斜杠+字母）”；新 body → **exit 0**（通过）。`blog-math-syntax-old.log` / `blog-math-syntax-new.log`。
- **KaTeX/等价性**：本地 KaTeX `throwOnError:true` 对改动的显示公式旧、新均可解析；旧/新的 `output:'html'` 输出**完全相同**；MathML 去掉 raw-TeX `<annotation>` 并作空白归一化后也相同。进一步用 Hugo 内嵌 KaTeX 的真检 `scripts/check-math-katex-all.mjs`：旧 body 与新 body 都 exit 0，均 **1 个文件、220 个数学区（去重 141 条）全部可解析**。故旧稿不是实际 KaTeX 渲染失败，而是静态预检的启发式“疑似双重转义”报警；加空格只把 `\\` 行分隔符与后续命令/文本分开，行分隔/矩阵行数、数字与数学含义均未改变，真实可见渲染等价。
- **whole-content fp**：独立用当前 18-unit payload + manifest + 官方 archive 复算得 **`b5755b7cf1a569a3106228004d7dc0936eb99b9f87af61204eae0c50c3ad978a`**，与 `evidence/candidate-content-fp.json`、`r1-content-fp-2.log` 一致。旧 `772ee687…` 只见于更早的 `post-r1-content-fp.log` / `candidate-state.json`；旧整包快照未保留，单把旧 L05 body hash 代入当前 payload 得 `609c511c…` 而非 `772ee…`，因此本审阅不将 `772ee→b575` 的全部差异归因于本次 whitespace（本次已直接证明的只是 L05 body `28e24→9cc5` 的 4 空格 delta）。目前 `candidate-state.json` 仍写旧 `772ee…`（本审阅未改它，仅供 lead 的 evidence rebind 参考）。
- **结论**：无新 P0–P2、无新问题；L05 仍 **`passed_with_minor`**，P3=5 open 不变；CF canonical 仍以 §2.3 / `reviews/final/lesson-05.json` 的 `2a19cce3…` 为准。证据：`blog-math-katex-compare.txt`、`blog-math-katex-test.txt`、`blog-math-katex-hugo.log`、`blog-math-katex-hugo-old.log`、`blog-math-katex-old-render.html`、`blog-math-katex-new-render.html`、`blog-body-math-context.txt`、`blog-whitespace-delta-summary.json`。
