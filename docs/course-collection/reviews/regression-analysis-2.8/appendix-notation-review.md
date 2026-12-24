# B1-Notation 独立三方向审阅报告 · 附录 A 课程记号

- **审阅者**：`content-l11`（独立审阅者；未参与 `appendix-notation` 的写作或修订，不是 `lead`）。
- **审阅日期**：2026-12-24（Asia/Shanghai）；`reviewed_at=2026-12-24T07:19:50Z`。
- **结论**：**`passed_with_minor`**。无 P0/P1/P2 问题；1 项 P3 open（仅下游 KaTeX 兼容性提示，非候选数学/来源错误）；2 项源问题处置（TeX 规范化、`obeservation` 拼写）经独立核对为 **accepted / not_an_issue**。
- **审阅对象**：`candidate/courseforge-library/courses/stat501-regression-analysis/chapters/appendix-notation/manuscript.md`
  - **当前 SHA-256 `dfeb9e485f7db026fd306ec9d519eb0fcc072ff69fbc51127ae5034e7ca5398f`**；2,512 bytes；28 行；UTF-8，无 CRLF，文件以换行结束。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/notationused.html`
  - **SHA-256 `454d660289b41151292832c8a4bea33f755cedb145860e65850efbf230c0d9ed`**；58,536 bytes；`main#quarto-document-content` 有源正文 h1 `Notation used in the course`（L533）和其后唯一的 `<ul>`（L550–L575，24 个 `<li>` 在 L551–L574）；无其他正文块。
  - `research/live-html-2026-12-24/notationused.html` 与锁定源逐字节相同、哈希相同。源未被修改。
- **计划**：`candidate/courseforge-library/courses/stat501-regression-analysis/plan.yaml`（sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`）的 `appendix-notation` 为 `title: 附录 A · 课程记号`，`notes` 指向 `stat501/notationused.html`。候选不重复写 H1，由构建器按 plan 加章标题，符合规范。
- **范围**：`scope=full_chapter`（源主内容的全部 24 个条目、43 个行内公式、13 个读音括注、1 个译者注）。任何后续正文改动都会使本哈希绑定失效。
- **独立性与写入范围**：本报告和 JSON 由我独立编写。我先读锁定源 HTML 与候选全文，再用本人编写的 `evidence/B1-Notation/reviewer_audit.py` 重新解析两边并核对；作者的 `reviews/B1-Notation.md` 与 `evidence/B1-Notation` 只作定位背景，其统计结论不直接作为我的通过依据。未修改候选稿件、计划、锁定源、真实库、批准/发布/latest；未 commit/push/deploy。只写了本报告、`reviews/final/appendix-notation.json` 和 `evidence/B1-Notation/reviewer_*` 文件。

## 1. 原文忠实审阅（fidelity）：`passed`

### 1.1 实际结构读数（独立脚本结果）

`evidence/B1-Notation/reviewer-audit.txt` / `reviewer-audit.json`：

| 项目 | 锁定源正文 | 候选 | 结论 |
|---|---:|---:|---|
| h1 / h2–h5 | 1 / 0 | 0 / 0 | 源唯一 h1 是页面标题，候选按规范不重复；无新小节 |
| 无序列表 / 有序列表 | 1 / 0 | 1 / 0 | 源唯一 `<ul>` → 候选 L1–L24 的无序列表 |
| 列表项 `<li>` / `- ` 项 | 24 | 24 | 24/24，顺序、条目边界一致；无漏译、无多译 |
| 行内数学 span / `$...$` 词元 | 43 | 43 | 24 条各自的公式数完全相同：`[2,1,2,1,2,2,1,1,2,1,3,3,3,3,3,1,1,1,1,2,1,2,2,2]`；总数均为 43 |
| 行间数学 | 0 | 0 | 一致 |
| 表格 / 图 / `<img>` / `<pre>` / iframe / SVG | 0 各 | 0 各 | 一致；候选无 `|` 表行、图片、围栏代码、原始 HTML |
| 读音括注（弯引号） | 13 | 13 | 逐条字符串、大小写、顺序与所在条目 13/13 相同 |
| Try It / 练习 / 官方解答 | 0 / 0 / 0 | 0 / 0 / 0 | 一致；无 `courseforge:exercise`/`solution` 标记 |
| 原始 HTML 注释 / 链接 / 作业构造 | 0 | 0 | 一致 |
| 译者注 remark | — | 1（L26–L28） | 唯一新增块，只说明源 TeX 的 `\_` 笔误；块外只有 L25 一个空行 |

候选无标题、表格、图片、代码块、外链、HTML 标签（remark 的 `:::` 语法除外）；L1–L24 全部是 `- ` 项；无行尾空白；只有 L25 一个空行；无 `$` 之外的行内代码（3 个反引号 span 全在 L27 的注里）。

源正文的 13 个读音括注，按条目顺序逐字为：
`b-zero`（1）、`beta-zero`（2）、`b-one`（3）、`beta-one`（4）、`epsilon-i`（6）、
`r-squared`（11）、`R-squared`（12）、`mean square error`（16）、`sigma-squared`（18）、
`x-bar`（20）、`y-bar`（22）、`y-hat`（23）、`expected value of Y`（24）。候选逐项完全相同；
源有 11 个条目没有读音括注，候选也没有添加。

### 1.2 24 个条目逐条对读（源 L551–L574 → 候选 L1–L24）

我将锁定 HTML 的 24 个 `<li>` 展开为只读纯文本（源数学 span 标为 `⟦M…⟧`），与候选逐条并排阅读，核对含义、限定词、符号与读音（并排文本：`evidence/B1-Notation/reviewer-audit.txt` 的 “side-by-side source items and candidate lines”）。

| # | 源行→候选行 | 源条目核心（含读音） | 候选对应与核对结果 |
|---:|---|---|---|
| 1 | 551→1 | $b_0$（“b-zero”）：估计的样本 y 截距；更一般地，所有预测变量为零时 y 的估计值 | 保留 $b_0$、读音、样本/总体区分与“所有预测变量都等于零时 $y$ 的估计值”；准确 |
| 2 | 552→2 | $\beta_0$（“beta-zero”）：回归模型中的总体 y 截距 | 保留 $\beta_0$、读音、“总体 y 截距”；准确 |
| 3 | 553→3 | $b_1$（“b-one”）：估计的样本斜率；更一般地，保持其他预测变量不变、相应预测变量每增加一个单位时 y 的估计样本变化量 | 所有限定（保持其他预测变量不变、每增加一个单位、样本中 $y$ 的估计变化量）均保留；准确 |
| 4 | 554→4 | $\beta_1$（“beta-one”）：线性回归模型中的总体斜率 | 保留 $\beta_1$、读音、总体斜率；准确 |
| 5 | 555→5 | $e_i$：第 i 个（样本）预测误差（或残差误差），等于 $y_i-\hat{y}_i$ | 保留 $e_i$、“第 *i* 个”、样本/残差限定与残差公式；源 TeX `\_` 的规范化见 §1.3；语义准确 |
| 6 | 556→6 | $\epsilon_i$（“epsilon-i”）：第 i 个（总体）误差，等于 $y_i-\mbox{E}(Y_i)$ | 保留 $\epsilon_i$、读音、“第 *i* 个（总体）误差”、公式原样；准确 |
| 7 | 557→7 | $i$：第 i 个观测或实验单位的索引（源拼写 `obeservation`） | 保留 $i$ 与“第 *i* 个观测或实验单位的索引”；`obeservation` 处理见 §1.4；准确 |
| 8 | 558→8 | $n$：样本量（观测的总数） | 保留 $n$ 与“样本量（观测的总数）”；准确 |
| 9 | 559→9 | $p$：线性回归模型中回归系数的个数（包括截距）；共有 $p-1$ 个预测变量项 | 保留 $p$、包含截距、$p-1$ 个预测变量项；准确 |
| 10 | 560→10 | $r$：两个定量变量之间的（Pearson）相关系数 | 保留 $r$、定量变量、Pearson；准确 |
| 11 | 561→11 | $r^2$（“r-squared”）：简单线性回归模型中的决定系数，等于 $SSR$/$SSTO$ | 保留小写 $r^2$、读音、“简单线性回归模型”、$SSR$/$SSTO$；准确 |
| 12 | 562→12 | $R^2$（“R-squared”）：多元线性回归模型中的决定系数，等于 $SSR$/$SSTO$ | 保留大写 $R^2$、读音、“多元线性回归模型”、$SSR$/$SSTO$；与 11 未混同；准确 |
| 13 | 563→13 | $SSR$：回归平方和（衡量 $\hat{y}$ 偏离 $\bar{y}$ 的程度） | 保留 $SSR$、回归平方和、$\hat{y}$ 对 $\bar{y}$；准确 |
| 14 | 564→14 | $SSE$：误差平方和（衡量 $y$ 偏离 $\hat{y}$ 的程度） | 保留 $SSE$、误差平方和、$y$ 对 $\hat{y}$；准确 |
| 15 | 565→15 | $SSTO$：总平方和（衡量 $y$ 偏离 $\bar{y}$ 的程度） | 保留 $SSTO$、总平方和、$y$ 对 $\bar{y}$；准确 |
| 16 | 566→16 | $MSE$（“mean square error”）：（样本）均方预测误差（或残差误差） | 保留 $MSE$、读音、样本限定、均方预测误差（或残差误差）；准确 |
| 17 | 567→17 | $S$：回归（残差）标准误（MSE 的平方根） | 保留 $S$、回归（残差）标准误、MSE 的平方根；准确 |
| 18 | 568→18 | $\sigma^2$（“sigma-squared”）：线性回归模型中的（总体）公共误差方差 | 保留 $\sigma^2$、读音、（总体）公共误差方差；准确 |
| 19 | 569→19 | $x$：线性回归模型中的预测变量、解释变量或自变量 | 保留 $x$ 与三类同义限定；准确 |
| 20 | 570→20 | $\bar{x}$（“x-bar”）：$x$ 的样本均值 | 保留 $\bar{x}$、读音、$x$ 的样本均值；准确 |
| 21 | 571→21 | $y$：线性回归模型中的响应变量、结果变量或因变量 | 保留 $y$ 与三类限定；准确 |
| 22 | 572→22 | $\bar{y}$（“y-bar”）：$y$ 的（单变量）样本均值（忽略任何预测变量） | 保留 $\bar{y}$、读音、（单变量）、忽略预测变量；准确 |
| 23 | 573→23 | $\hat{y}$（“y-hat”）：线性回归模型中 $y$ 的预测值或拟合值（即考虑了预测变量） | 保留 $\hat{y}$、读音、预测值或拟合值、考虑了预测变量的说明；准确 |
| 24 | 574→24 | $\mbox{E}(Y)$ 或 $\mu_Y$（“expected value of Y”）：线性回归模型中 Y 的总体均值 | 保留两种写法、读音（大写 Y）、总体均值；准确 |

24 个条目全部覆盖，没有把不同记号合并（$b_0$ 与 $\beta_0$、$b_1$ 与 $\beta_1$、$r^2$ 与 $R^2$、$S$ 与 $\sigma^2$、$\mbox{E}(Y)$ 与 $\mu_Y$ 均分别保留），也没有新增源中没有的记号、符号、例子或说明。

### 1.3 第 5 条 TeX 规范化与译者注（独立判断：可接受）

- **源**：`notationused.html` L555 写作 `\(y_i-\hat{y}\_i\)`。在 TeX 数学模式中 `\_` 是产生字面下划线（`_`）的转义，不能当下标；该页其他下标（如 $y_i$、$\beta_0$）均直接使用 `_`，且同一页第 5 条定义的是样本残差 $e_i=y_i-\hat y_i$。因此这是源 TeX 排印笔误。
- **候选**：L5 为 `$y_i-\hat{y}_i$`；L26–L28 为一条 `::: {.remark title="译者注"}`，明确写出源写作 `\hat{y}\_i`、`\_` 会显示为字面下划线而不是下标，说明“本稿按原意将这个 TeX 排印笔误规范为 `\hat{y}_i`（即第 *i* 个观测的拟合值）；数学含义不变，该条目其余文字照源译出”。
- **我的判断**：规范化在数学上是正确的（下标 $i$ 对应第 i 个观测；与 $e_i=y_i-\hat y_i$ 一致），并且不是静默修改——正文紧邻列表之后的译注明确标出原源写法、错误性质与规范化后的含义。译注是学习者可读的简短说明，不需要复算数值；不含内部工作语、私有路径或候选状态，也不含 `$...$` 数学词元（因此候选数学词元仍为 43）。**接受，无修复要求**（记录为 `NOT-REV-01`，`accepted`）。
- 独立脚本比较：43 对源/候选行内词元中 **42 对逐字相同**，唯一差异是第 8 个词元（第 5 条的第 2 个公式）：`y_i-\hat{y}\_i` → `y_i-\hat{y}_i`；无其他 TeX 改动（另 42 对中包括 `\mbox{E}(Y_i)`、`\mbox{E}(Y)`、`\mu_Y`、上下标、`\bar`/`\hat` 等，均原样）。

### 1.4 源拼写 `obeservation`（独立判断：not_an_issue）

源 L557 原句为 “index for the *i*-th obeservation or experimental unit”，`obeservation` 是 `observation` 的英语拼写笔误。候选 L7 译为“第 *i* 个观测或实验单位的索引”，保留了原条目含义与“观测或实验单位”的并列，没有漏译、增译，也没有把错拼带入中文。此笔误在中文译文表面不可见，不影响符号、数学或教学理解，**不要求学习者在正文中看到一条英文拼写注**；记录为 `NOT-REV-02`，`not_an_issue`。作者的作者自查报告已登记该拼写处理，我的独立阅读也确认。

### 1.5 忠实结论

未发现漏译、误译、摘要式改写、原课没有的导语/结语、AI 自创内容或结构性删改。所有源正文块（h1 + 1 个 ul/24 li）均有对应；候选仅多出 1 条解释源 TeX 笔误的必要译注。**无 P0/P1/P2 fidelity 问题；fidelity = passed**。

## 2. 专业正确审阅（specialist）：`passed_with_minor`

### 2.1 数学/统计内容逐条核对

- **样本与总体**：$b_0,b_1$ 明示“估计的样本”截距/斜率；$\beta_0,\beta_1$ 明示“总体”截距/斜率；$S$ 与 $\sigma^2$ 分别标为（样本）回归（残差）标准误与（总体）公共误差方差。定义与 OLS 记号一致，限定词未被省略或互换。
- **误差与残差**：$e_i$ 为样本预测（残差）误差，$e_i=y_i-\hat y_i$；$\epsilon_i$ 为总体误差，$\epsilon_i=y_i-\mbox{E}(Y_i)$。两者在下标、量纲与“样本/总体”位置上均与源一致，未混同。
- **索引与计数**：$i$ 为观测/实验单位的索引；$n$ 为观测总数；$p$ 为回归系数个数（**包含截距**），故 $p-1$ 为预测变量项数——与源一致，包含截距的提醒正确。
- **相关系数与决定系数**：$r$ 是两定量变量间的（Pearson）相关系数；$r^2$ 对应**简单**线性回归，$R^2$ 对应**多元**线性回归，二者均定义为 $SSR/SSTO$。小写/大写与简单/多元的对应保留正确。
- **平方和**：$SSR$ 衡量 $\hat y$ 偏离 $\bar y$；$SSE$ 衡量 $y$ 偏离 $\hat y$；$SSTO$ 衡量 $y$ 偏离 $\bar y$。三者“偏离基准”的符号选择与平方和分解 $SSTO=SSR+SSE$ 一致；中文“回归平方和/误差平方和/总平方和”是标准名称。
- **均方与标准误**：$MSE$ 为（样本）均方预测误差（或残差误差）；$S=\sqrt{MSE}$。定义与常规 OLS 一致（$MSE=SSE/(n-p)$、$S$ 为回归/残差标准误）。
- **总体方差与均值**：$\sigma^2$ 为（总体）公共误差方差；$\mbox{E}(Y)$ 或 $\mu_Y$ 为线性回归模型中 Y 的总体均值。无误。
- **变量类型**：$x$ 为预测变量/解释变量/自变量；$y$ 为响应变量/结果变量/因变量；$\bar x,\bar y$ 为样本均值，$\bar y$ 条目保留“单变量、忽略任何预测变量”的限定；$\hat y$ 为预测值/拟合值，保留“考虑了预测变量”的说明。均正确且互不矛盾。

**辅助数值 sanity check（不是重算任何源输出；仅为验证这些标准记号关系）**：用官方 `influence1.txt`（n=20，p=2）独立做 OLS，得 $b=(1.73217763, 5.11686902)$；逐点 $e_i=y_i-\hat y_i$ 全部成立；$SSTO=4506.999150=SSR(4386.067944)+SSE(120.931205)$；$SSR/SSTO=0.9731681322=r^2$；$S=\sqrt{MSE}=2.591987713$；$p-1=1$ 个预测变量项。见 `reviewer-definition-check.txt` / `reviewer_definition_check.py`。这是示例性的定义自洽核对，源条目本身不含数值数据可复算。

### 2.2 数学渲染核验与限制

- **Pandoc 3.9 MathML 冒烟**（我独立执行）：`pandoc -f markdown -t html5 --mathml --standalone` exit 0、stderr 为空；渲染产物 `reviewer-render-check.html` 有 24 个 `<li>`、**43 个 `<math>`**、1 个 `.remark`，h1–h5/table/figure/img/pre/a 均为 0，无残留 `$` 或 `:::`。说明候选 43 个行内数学 TeX（包括两处 `\mbox`）在本环境 Pandoc MathML 中均可解析。
- **本地 KaTeX 0.16.22 解析**（我独立执行，`reviewer-katex-check.cjs` → `reviewer-katex-check.txt`）：**41/43** 成功；仅第 10 个（条目 6）`y_i-\mbox{E}(Y_i)` 与第 42 个（条目 24）`\mbox{E}(Y)` 报 `Undefined control sequence: \mbox`。`\mbox` 是源 TeX 的原样（源 L556、L574）；Pandoc MathML 正常，且 `CourseForge build.py` 的网页审阅版参数为 `--mathml`（只读查看工具源码），因此这**不是**数学/来源/候选手稿缺陷。它提示下游 Blog/KaTeX 渲染器可能不支持 `\mbox`（`docs/known-limitations.md` 也说明 MathML 与 Blog KaTeX 语法覆盖不完全相同）。作为可选的 **P3 open（NOT-REV-03）** 记录，非 P0–P2，不阻断。
- 未发现任何符号、公式、读音、定义、限定词或算术关系方面的专业错误。

### 2.3 代码、媒体与数据

源与候选**无** `<pre>`、代码围栏、算法/实验、数据、表格、图片、SVG、iframe、视频或链接。因此 **A/B/C 代码块 = 0/0/0**；没有用代码分级豁免任何内容。没有数值表或 Minitab 输出需要复算，没有数据/媒体需要核对。`reviewer-courseforge-check.json`（我独立运行的真实 CLI，`--library` 指向候选库）：`ok=true`、`errors=0`、`warnings=0`，2026-12-24 当前快照整库静态 check 通过；这不是整书终审，也不替代三向审阅。**无 P0/P1/P2 specialist 问题；specialist = passed_with_minor（仅 P3 renderer 提示）**。

## 3. 中文表达审阅（language）：`passed`

- 我逐条读 24 条中文（候选 L1–L24）与 L26–L28 译注。句子短、准确、可自学；中文术语与公开的 STAT 501 课程一致：样本/总体、简单/多元、弹/残差、决定系数、回归平方和、误差平方和、总平方和、公共误差方差、回归（残差）标准误、预测值/拟合值等。
- 属性和限定词都保留下来：`sample`/`population`（样本/总体）、`simple`/`multiple`（简单/多元）、`univariate`（单变量）、`ignoring any predictors`（忽略任何预测变量）、`holding all other predictors constant`（保持其他所有预测变量不变）、`including the intercept`（包括截距）。没有因中文顺畅而省略逻辑限定。
- 源同义并列均保留：predictor/explanatory/independent → 预测变量/解释变量/自变量；response/outcome/dependent → 响应变量/结果变量/因变量。用词自然。
- 13 个英文读音括注原样保留，大小写精确（`R-squared`、`expected value of Y`），位置仍附在对应符号之后；没有自行给无读音条目补注。
- 标点统一为中文全角（冒号、括号、逗号），“Pearson”等专名保留；数学与中文混排自然；列表统一为 `- ` 无序项，结构无歧义。无漏译、增译、机翻腔、内部工作语或私有路径。$\mbox{E}$ 等 TeX 的差异只属于格式/渲染（§2.2），不是语言问题。
- **无 P0/P1/P2 language 问题；language = passed**。

## 4. 问题台账（含源问题的处置）

| ID | 级别 | 状态 | 位置 | 问题/核对 | 处置 |
|---|---|---|---|---|---|
| NOT-REV-01 | P3 | `accepted` | 候选 L5；译注候选 L26–L28；源 L555 | 源 TeX `\(y_i-\hat{y}\_i\)` 中的 `\_` 会显示字面下划线而非下标；候选规范化为 `$y_i-\hat{y}_i$` 并加译注 | 数学语义正确；译注准确、透明、必要；无静默修改；接受 |
| NOT-REV-02 | P3 | `not_an_issue` | 候选 L7；源 L557 | 源英文拼写 `obeservation`（应为 observation） | 中文自然译为“观测/实验单位”，保留原意，无漏译；不需学习者拼写注；登记即可 |
| NOT-REV-03 | P3 | `open` | 候选 L6（`y_i-\mbox{E}(Y_i)`）与 L24（`\mbox{E}(Y)`）；源 L556/L574 | `\mbox` 是源 TeX 原样，Pandoc MathML 43/43 通过；本地 KaTeX 0.16.22 41/43，仅此二式因 `\mbox` 未定义失败，若下游 Blog 用 KaTeX 可能显示失败 | 可选、非阻断：发布 Blog/KaTeX 前确认其 KaTeX 配置支持 `\mbox`，或经明确译注改为 `\mathrm{E}(...)` 并重新绑定审阅；**不改源 TeX/数学，也不影响当前 PDF/MathML 审阅版** |

**通过标准核对**：没有未解 P0/P1/P2；存在的仅 1 项 P3 open（允许 `passed_with_minor`）与 2 项已接受的源问题处置。故总体 **`passed_with_minor`**。

### 4.1 逐条判断作者译者注的必要性/准确性

候选仅 1 条实质译者注（L26–L28；与作者报告一样）。我已逐句阅读：
1. “源 HTML 在预测误差（prediction error）条目的残差公式中，把拟合值的下标写成 `\hat{y}\_i`”——与源 L555 一致；
2. “其中 `\_` 是转义的下划线字符，会显示为字面下划线，而不是下标”——TeX 语义正确；
3. “本稿按原意将这个 TeX 排印笔误规范为 `\hat{y}_i`（即第 *i* 个观测的拟合值）；数学含义不变，该条目其余文字照源译出”——与候选 L5 及源该条其余文字一致；
4. 不含未经验证的数值/来源房产、无内部工作语/私有路径、无候选状态、无 `$...$` 数学词元。**必要、准确、可接受**。

## 5. 未验证 / 方法边界（不是 finding）

- 本审阅只绑定当前哈希 `dfeb9e48…`；未操作 `reviews.yaml`、批准、发布或 latest（`courseforge review record`/`decision` 由 lead 决定执行）。若正文发生任何改动，本报告与 JSON 的哈希绑定失效，须重新审阅。
- 未构建正式 CourseForge PDF（XeLaTeX/模板）或正式网页审阅版；未做任何视觉版式检查、浏览器渲染或屏幕截图。只做了独立 Pandoc 3.9 MathML 冒烟与本地 KaTeX 0.16.22 解析（工具版本不等于 PDF 构建链的 pandoc-crossref/XeLaTeX 环境）。
- 未在真实 Hugo/Blog KaTeX 渲染器上验证 `\mbox`；`reviewer-katex-check.txt` 只覆盖本地 KaTeX 0.16.22。`\mbox` 在下游 Blog 目标是否可用是 NOT-REV-03 所述 P3 建议，未核实正式发布路径。
- 未重新联网抓取 `notationused.html`：使用本地锁定源和提供的工作副本（逐字节相同、SHA 一致）。未做许可/署名/整书来源审计（留给 book review）；本附录无链接/图/视频/数据，无需链接状态或媒体核查。
- 未运行统计软件/R/Minitab，因为本附录没有任何代码块、实验、数据或软件输出（A/B/C=0）；`reviewer-definition-check.py` 的 OLS 是作者/审阅者的定义 sanity check，不是 R/Minitab 输出替代。
- 未做整书终审、跨章术语一致性、全书交叉引用与编号、PDF/HTML/源包构建与视觉检查。`reviewer-courseforge-check.json` 的 `ok=true` 仅是 2026-12-24 当前快照的静态 check，不构成批准/发布建议。
- 作者 `reviews/B1-Notation.md` 与作者 evidence（`verification.json` 等）只作背景；本报告的计数、哈希、比对、Pandoc/KaTeX/CLI 结果均由我本轮的 `reviewer_*` 文件重新产生。

## 6. 本轮独立证据文件（`work/iterlight-2.8/evidence/B1-Notation/`）

- `reviewer_audit.py` → `reviewer-audit.txt`、`reviewer-audit.json`：锁定源/工作副本/候选哈希、源结构计数、24 条逐条 side-by-side、43 数学逐项、13 读音、结构/无额外内容检查。
- `reviewer-render-check.html`、`reviewer-render-check.stderr.txt`：Pandoc 3.9 MathML 冒烟（exit 0）。
- `reviewer-katex-check.cjs` → `reviewer-katex-check.txt`：本地 KaTeX 0.16.22 对候选 43 个行内公式的结果（41/43；2 个 `\mbox` 失败原文）。
- `reviewer_definition_check.py` → `reviewer-definition-check.txt`：用官方 `influence1.txt` 的 OLS 定义 sanity check/复算输出。
- `reviewer-courseforge-check.json`、`reviewer-courseforge-check.stderr.txt`：真实 CourseForge CLI 对当前候选库的静态 check（`ok=true`, 0 errors, 0 warnings）。
- `reviewer_extra_checks.py`：候选行尾空白/空行/结尾换行的辅助检查（无行尾空白、仅 L25 空行、以换行结束）。
- 未修改作者已有 evidence 文件；本报告的独立文件均以 `reviewer-`/`reviewer_` 前缀命名。
