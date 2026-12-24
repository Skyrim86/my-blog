# B1-Topic3 独立三方向审阅报告 · 专题 3 泊松回归与非线性回归

- **审阅者**：`blog-reader`（独立审阅者；未参与 `optional-topic-03` 的写作或修订，非 `lead`）。
- **审阅/复审日期**：2026-12-24（Asia/Shanghai）；初稿 `reviewed_at = 2026-12-24T09:55:00Z`；P2 修复稿 `10:05:00Z`；标题修正稿 `10:28:00Z`；MathML 标记修正稿 `11:13:00Z`；最终 LF 归一化稿 `reviewed_at = 2026-12-24T11:22:00Z`。
- **审阅对象**：`candidate/courseforge-library/courses/stat501-regression-analysis/chapters/optional-topic-03/manuscript.md`
  - **42,827 bytes / 728 行 / SHA-256 `df9fc904e3025ea55ab471772689184e1b0013f6b5c05e357a23dbc242bbcb29`**（lead 把 092d 的 CRLF 换回 LF 后的最终当前哈希；文本与 092d 逐字节等价，无内容变化；`0 CRLF / 728 LF`）。
  - 前序版本：`092db27363cea6564b5670b1ffda0ecc48d7817ef5ceb1440bd11a41de986a0b`（43,555 B / 728 行，CRLF，MathML 标记修正）、`34cd38dafba826ac3f0ab3a26eaffd516b9dfbd6739344ca516df915fb52abbe`（42,855 B / 728 行，标题去数学化）、`910e62d50bcd87b4c21b12d91d9c1e59a44ec863ff949a32dc048ac84033bc31`（42,859 B / 728 行，P2 译者注）、`4eba5ed342682842d5df3a6496deaa4ecac3fffb985f1b253d01ab8d6a4ccf45`（42,464 B / 724 行，初稿）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Topic3Poissonnonlinear.html`
  - **139,480 bytes / SHA-256 `711837281cb9af46414f0ebda2c7dae953a32f43858accb38b2365acd36110d4`**。
  - 本轮从 `https://online.stat.psu.edu/stat501/Topic3Poissonnonlinear.html` 独立 GET（2026-12-24，HTTP 200）：139,480 bytes，SHA-256 与锁定源完全相同，保存为 `evidence/B1-Topic3/reviewer-live-topic3.html`；记录 `reviewer-live-check.json`。
- **当前计划**：`candidate/.../plan.yaml` SHA-256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`；`optional-topic-03.title = 专题 3 · 泊松回归与非线性回归`。
- **范围**：`scope = full_chapter`；从 Overview 经 T.3.1–T.3.6、Software Help、Minitab Help、R Help 到稿末（L728）；含全部段落、标题、公式、13 表、7 图、3 个代码块、链接和 12 条译者注（原 11 条源问题注 + 本次 P2 修复注）。
- **结论：`passed_with_minor`**（`fidelity: passed_with_minor` / `specialist: passed_with_minor` / `language: passed_with_minor`）。
  **0 项 P0/P1/P2 open**：`T03-REV-01` 已在当前 SHA `df9fc904…` 上 **verified**（L120–122 译者注保留；原表 0.099436、Chi-Square 27.84、P-Value 0.473 均保留）。092d 阶段仅 L252/L280 两个 display 式：删除两个未被引用的 `\label`（nommod/ordmod），将两处 `\hbox{j=…}` 改为 `\text{j=…}`；逐 token 变换后与源公式多重集完全相等（51/51），数组、数值、语义、覆盖与正文其余内容不变；最终 df9fc 仅 CRLF→LF，字节与“092d 的 LF 归一化副本”完全相同（无文本改动）。4 项非阻断 P3 可选建议仍 open。按 REVIEWER-GUIDE，可记 `passed_with_minor`。

**独立性声明与复审记录**：本报告先从锁定 HTML、官方数据、初稿正文和真实文件独立取证；作者自查 `reviews/B1-Topic3.md` 与作者脚本只在独立检查之后作交叉对照/定位线索，未作为通过依据。

1. 初稿哈希 `4eba5ed3…`（42,464 B / 724 行），初次独立审阅结论 `failed`（仅 `T03-REV-01` 一项 P2 open）；旧报告/JSON 由 lead 归档于 `reviews/history/B1-Topic3-review-failed-4eba.md`、`reviews/history/optional-topic-03-failed-4eba.json`。
2. lead 仅在 Goodness-of-Fit 表后新增一条译者注，得 `910e62d5…`（42,859 B / 728 行）。本审阅用 `git diff --no-index --unified=4` 对归档 4eba 稿（`reviews/history/content-pre-render-fix/optional-topic-03.md`，SHA-256 复核一致）与新稿核对：**仅 +4 / −0 行**（L120–122 的 remark 开始/正文/结束、L123 空行），无其他 hunk；重跑结构/公式/图/表检查后 P2 关闭，得 `passed_with_minor`。该阶段报告/JSON 已由 lead 归档为 `reviews/history/B1-Topic3-review-prehead.md`、`reviews/history/optional-topic-03-prehead.json`。
3. lead 为解决 PDF/XeLaTeX 书签中的标题数学问题，把 T.3.1 的 `#### 伪 $R^{2}$ {.unnumbered}` 改为 `#### 伪 R² {.unnumbered}`，得 `34cd38da…`（42,855 B / 728 行）。`git diff` 对归档 910e 稿仅 **+1/−1 行**（L130 标题）；重跑结构/公式/图/表检查通过，得 `passed_with_minor`。
4. lead 为解决 CourseForge standalone HTML MathML 的 `\label`/`\hbox` 解析问题，只改两处 display 式：删除 `\label{nommod}`、`\label{ordmod}`，并把两处 `\hbox{j=…}` 改为 `\text{j=…}`，得 `092db273…`（43,555 B / 728 行，CRLF）。对归档 34cd 稿（`reviews/history/content-pre-webmath-fix/optional-topic-03.md`，SHA-256 复核 34cd）与该稿：**内容 diff（CRLF 归一化后）只有 L252 与 L280 两行**；`git diff --no-index --numstat` 2/2；原始字节增加 700 来自全文件 LF→CRLF（+728）与删去 2 个 `\label`（−28）。无新增 `\label`/`\ref` 引用；两个方程经预期的标记变换后与源 display token 多重集 51/51 完全相同（`display_equivalent_after_label_hbox_to_text_fix=true`）。092d 阶段重跑 `reviewer_checks.py`、Pandoc MathML（exit 0、stderr 0）与常规 `--mathjax` render，均通过。
5. lead 仅把 092d 的 CRLF 统一为 LF（无文本改动），得当前 `df9fc904…`（42,827 B / 728 行）。本轮直接比对当前文件与此前由 092d 生成的 LF 归一化副本 `evidence/B1-Topic3/reviewer-normalized-092d.md`：**两者的 bytes、SHA-256 `df9fc904…` 完全相同（42827 B；0 CRLF / 728 LF）**，无任何文字/表格/公式变化；`label`/`hbox` 修正保留。当前 SHA 上重新运行 `reviewer_checks.py`、常规 `--mathjax` 与 `--mathml` Pandoc，均 exit 0、stderr 0；13/13 表、7/7 图、51/51 display（按预期变换）、126/126 源 inline、3/3 代码、16 个覆盖段、12 remark 保持。**本审阅只写本报告、`reviews/final/optional-topic-03.json` 和 `evidence/B1-Topic3/`；未修改 manuscript、plan、锁定源、真实 CourseForge 库、approval、Published、latest 或 `reviews.yaml`；未 commit/push/deploy。**

**本轮独立证据（可复跑）**：

- `evidence/B1-Topic3/reviewer_checks.py` → `reviewer-independent-check.json`（结构、标题、表、代码、公式、图片、链接、remark）。
- `evidence/B1-Topic3/reviewer_recalc.py` → `reviewer-recalc.json`（numpy/scipy 独立复算；不使用作者的 `arithmetic_check.py`）。
- `evidence/B1-Topic3/reviewer-data/`（本轮独立下载的三个官方数据文件；哈希见 `reviewer-recalc.json`）。
- `evidence/B1-Topic3/reviewer-render.html`、`reviewer-pandoc.stderr`（Pandoc 3.9 本轮的独立结构 smoke test；exit 0，stderr 0 bytes）。
- `evidence/B1-Topic3/reviewer-live-topic3.html`、`reviewer-live-check.json`（本轮独立 live 源同版核对）。
- `evidence/B1-Topic3/reviewer-rereview.diff`、`reviewer-rereview-910e.json`（初稿 4eba → P2 修复稿 910e 的逐行 diff、字节/行数/SHA 与“仅新增一条 remark”记录）。
- `evidence/B1-Topic3/reviewer-heading-delta.diff`、`reviewer-heading-delta-34cd.json`（910e → 34cd 的 +1/−1 行标题-only diff；T.3.1 `伪 $R^{2}$`→`伪 R²`）。
- `evidence/B1-Topic3/reviewer-math-delta.diff`、`reviewer-math-delta-092d.json`（34cd → 092d：CRLF 归一化后仅 L252/L280 两行；`\label*` 删除 / 两处 `\hbox`→`\text`；并记录全文件 LF→CRLF、无引用、公式等价）。
- `evidence/B1-Topic3/reviewer-lf-delta-df9fc.json`（092d → 当前 df9fc：仅 CRLF→LF；当前 bytes 与此前预计算的 LF 副本 `reviewer-normalized-092d.md` 完全相同）。`reviewer-render-mathml.html` / `reviewer-pandoc-mathml.stderr` 是当前 SHA 的 Pandoc MathML smoke（exit 0、0 bytes stderr）。
- 快照：`reviewer-independent-check-34cd.json`、`reviewer-render-34cd.html`、`reviewer-independent-check-092d.json`、`reviewer-render-092d.html` 等；910e/4eba 快照保留为 `*-910e.*` / `*-4eba.*`；当前 `reviewer-independent-check.json`、`reviewer-render.html`、`reviewer-render-mathml.html` 为 df9fc。

## 1. 原文忠实：源结构与覆盖

独立解析 `main#quarto-document-content` 与候选（`reviewer-independent-check.json`）：

| 项目 | 锁定源 | 当前候选 | 说明 |
|---|---:|---:|---|
| h1 | 1 | 0 | 源章标题 `Topic 3: Poisson & Nonlinear Regression` 不写在 manuscript，由构建器按 plan 生成 |
| h2 | 8 | 9 | 候选 9 = 源 T.3.1–T.3.6 / Software Help / R Help（8）+ 源 h3 `Overview` 按指南提升为 `## 概述`（1） |
| h3 | 16 | 10 | 候选 10 = 9 个教学内容 h3 + 由源 Objectives 块映射的 `### 学习目标`；源其余 6 个 h3 均为 Minitab 输出伪标题（粗体） |
| h4 | 18 | 14 | 14 个内容 h4 保留；4 个输出伪标题（Deviance Table、Nonlinear Regression: Prog…、Equation、Parameter Estimates）为粗体 |
| h5 | 4 | 0 | 4 个均为 Minitab 输出标签，改粗体 |
| 粗体输出伪标题 | — | 14 | 6 个源 h3 + 4 个源 h4 + 4 个源 h5；精确位置见 `reviewer-independent-check.json`（例如 L446 的“非线性回归：Prog =…”含转义 `\*`） |
| remark 译者注 | — | 12 | L37 / **L120**（本次 P2 修复注） / L150 / L200 / L244 / L264 / L298 / L414 / L475 / L557 / L620 / L698 |

候选 L446 的粗体行含转义 `\*`，正则只捕获到 13 个纯粗体行；加上它是 14 个伪标题。源 h1 不写入正文、Overview 提升、Objectives→学习目标以及软件输出伪标题改粗体均符合 TEAM-CONTENT-GUIDE；未发现凭空多出的教学小节。

### 1.1 required_coverage（T03-01…T03-16）

按 `research/extracted/optional-topic-03.md` 的 16 个 required_coverage 标签逐项对照，全部有对应候选内容；候选行区间（`reviewer-independent-check.json` 的标题定位与全文检查）：

| ID | 源范围（Topic3Poissonnonlinear.html 行） | 候选行 |
|---|---|---:|
| T03-01 | Overview，608–622 | 1–16 |
| T03-02 | T.3.1 - Poisson Regression，623–1036 | 17–237 |
| T03-03 | T.3.2 - Polytomous Regression，1037–1077 | 238–301 |
| T03-04 | T.3.3 - Generalized Linear Models，1078–1181 | 302–361 |
| T03-05 | T.3.4 - Nonlinear Regression，1182–1222 | 362–407 |
| T03-06 | T.3.5 - Exponential Regression Example，1223–1363 | 408–489 |
| T03-07 | T.3.6 - Population Growth Example，1364–1576 | 490–596 |
| T03-08 | Software Help，1577–1580 | 598–603 |
| T03-09 | Minitab Help，1581–1582 | 604–605 |
| T03-10 | Hospital recovery (exponential)，1583–1591 | 606–612 |
| T03-11 | U.S. Census population，1592–1600 | 613–623 |
| T03-12 | Poisson example，1601–1611 | 624–631 |
| T03-13 | R Help + R logo，1612–1618 | 632–635 |
| T03-14 | Hospital recovery (exponential)，1619–1651 | 636–659 |
| T03-15 | U.S. Census population，1652–1685 | 660–684 |
| T03-16 | Poisson example，1686–1738 | 685–728 |

没有漏掉 T.3.1–T.3.6、Software Help、Minitab/R Help、T.3.5 的非线性回归模型/*Summary* 或 T.3.6 的 *Lack of Fit*/*Summary*。源中 Lack of Fit 与 Summary 虽位于 `div.minitab_output` 内，但含正文句与表格结论；候选保留为真正的 `###` 小节是合理的（与 T.3.6 的 Equation/Parameter Estimates 输出标签区别处理）。

## 2. 逐项核对（表格、图、公式、代码、链接、练习）

### 2.1 表格：13/13 结构等值（64 行含表头；51 行数据）

- 独立用 HTML 解析器取源表，用 Markdown 表解析器取候选表，逐行逐格比较；**13/13 表在把 HTML 缩进与 `<br>` 的空白折叠为空格后完全相等**（含空单元、末尾空列、负号、括号、百分号、`Cook’s D` 的 U+2019）。
- 两个表头换行 `Deviance<br>R-Sq` / `Deviance<br>R-Sq(adj)` 的语义保留为 `<br>`；源 HTML 中 `<br>` 周围缩进换行不构成内容差异。
- 表 13 含 64 行（含表头）和 51 行数据；T.3.1 6 表、T.3.5 4 表、T.3.6 3 表。
- 逐格相等只证明“候选照录源表正确”；**不自动说明源表数值本身正确**。T.3.1 Goodness-of-Fit 表的 Deviance `Mean=0.099436` 与同表基数据矛盾；当前稿已在 **L120–122** 加译者注说明（`T03-REV-01`，verified；原表值 0.099436 保留）；T.3.5 Theta2 表值的负号问题已有候选译者注（见 §3）。

### 2.2 图：7/7，顺序与来源哈希一致

| 候选资产（`assets/…`） | bytes | SHA-256（与源/恢复档案相同） |
|---|---:|---|
| `stat501-topic3-poisson-output-01.png` | 44,698 | `8030b2b2…c543aae5a54` |
| `stat501-topic3-poisson-output-04.png` | 54,446 | `a63d5a44…21cc5c386` |
| `stat501-topic3-poisson-output-03.png` | 60,243 | `7b9625ff…8bfed931d4` |
| `stat501-topic3-fitted-line-prog-versus-days.png` | 8,142 | `cf29a745…17c458ff6e6ab5` |
| `stat501-topic3-census-plot-01.png` | 70,425 | `ab30fbfb…7c637ecf5ff` |
| `stat501-topic3-census-plot-03.png` | 50,462 | `d7a5c7fa…a9e2cfca3be8` |
| `stat501-topic3-rlogo.png` | 48,148 | `78b4fc79…8445c47771582` |

- 7 个候选路径按源 `<img src>` 顺序逐个映射；6 个 poisson/census/fitted-line 图的 SHA-256 与 2026-12-24 官方 source-archive 原件相同；Rlogo 与锁定源 `assets/Rlogo.png` 相同。全部资产存在，未重画、未用别站图。
- 本轮用 `read_image` 逐张查看了 7 个候选图：散点图（y 对 x）、Pearson 残差对拟合值、偏差残差对拟合值、出院后康复的 `prog = 58.6066 * exp(-0.0395865 * days)` 拟合线、人口 `population = 389.166/(1+exp(3.99035 - 0.22662*(year-1790)/10))` 拟合线、残差对年份、R 标志。所见图型/坐标/曲线标题与源 alt/caption、候选中文 alt 与上下文相符；图 1–6 编号与源 caption `Fig 1–6` 一致，R 标志不编号。未发现错图或数据被重画。

### 2.3 公式：display 51/51、源 inline 126/126；22 个额外 token + 1 个注内 R² 与源计数相抵

- 源 `span.math.display` 51 个、`span.math.inline` 126 个；当前候选用 Pandoc 3.9 渲染后 display 51、inline **148**。逐 token 比较（只规范化源/候选在 HTML 输出中的空白/换行）：
  - **display missing=2 / extra=2**（两侧各 51 个）：差异**恰好**是 092d（当前 df9fc 同内容）对源 L1052、L1066 两个 equation 的 MathML 标记修正——`\label{nommod}`/`\label{ordmod}` 删除，以及两处 `\hbox{...}`→`\text{...}`。对源 display token 施加恰好这两类变换后，与候选 display 多重集 **51/51 完全相等**（`display_equivalent_after_label_hbox_to_text_fix=true`）；数组、数值与公式意义均未改。
  - **inline missing=0 / extra=22**（源 126 个全部出现；12 个 remark 内共 23 个 inline 公式，其中 22 个是相对源新增的多重集 token，**全部在 remark 内**；另 1 个 remark 内 `R^{2}` 与源多重集计数相抵——源与当前候选各 4 个，故不算额外。23 个 remark 公式含 P2 注 L121 的 `27.84209/28=0.99436` 与 `26.09324/28=0.93190`，无一条额外公式落入正文结论）。`reviewer-independent-check.json`：`extra_inline_are_all_in_note_math=true`、`inline_missing=0`。
- **34cd 相对 910e 的标题去数学化**：仅 L130 `#### 伪 $R^{2}$ {.unnumbered}` → `#### 伪 R² {.unnumbered}`（`R^{2}`（数学 token）→ Unicode `R²`）；去掉的正好是 1 个 inline token（149→148）。源标题为 Pseudo \(R^{2}\)，译者标题仍表达同一“伪 R²”，层级、编号和含义不变；正文 L132 的 `$R^{2}$`、`pseudo R²` 与全部公式/注释/表格未动（见 `reviewer-heading-delta-34cd.json`）。
- **092d 相对 34cd 的 MathML 标记修正**：仅 L252（nominal model equation）与 L280（ordinal model equation）两行；nommod 行删除 `\label{nommod}` 并把两处 `\hbox{j=2,...,k}` / `\hbox{j=1}` 改为 `\text{...}`，ordmod 行仅删除 `\label{ordmod}`；array 列、系数、求和（∑）、上下标、分支条件完全未变。源与当前候选均无 `\ref`/`\eqref` 等引用（源 `latex_ref_commands_source=0`），候选 `\label` 命令为 0，nommod/ordmod 出现为 0，故删 label 不破坏任何交叉引用。Pandoc MathML 当前 exit 0、stderr 0 bytes（`reviewer-render-mathml.html`、`reviewer-pandoc-mathml.stderr`）；MathJax 常规 render 仍是 51 display/148 inline。`reviewer-math-delta.diff`、`reviewer-math-delta-092d.json`。
- **最终 df9fc 仅行尾归一化**：092d → df9fc 是 CRLF→LF；当前 bytes 与 `reviewer-normalized-092d.md` 完全相同（SHA `df9fc904…`），无任何文本/公式改变；上述 label/hbox 修正及全部核对保持。
- 因此没有丢公式、没有用“视觉反推”替换源公式；译者注内公式是解释性（如伪 R² 两式、帽子矩阵转置式、两式 likelihood 的标准写法），不是新增统计结论。
- 源 TeX 的既有小问题（如 `\exp0.50+0.07X` 无括号、`\pi_1\le\pi_2,\le…` 多余逗号、原始/Pearson 残差公式用 `\beta` 而非 `\hat{\beta}`）原样保留；部分仅作为 P3 注记（见 findings）。按 lead 说明，源 HTML TeX 的 CF 保留与 Blog-only 兼容输出分开处理，未把源 TeX 未做 KaTeX 改写视为内容缺陷。

### 2.4 代码：3/3 与源 `<pre>` 逐字符相等

| 候选块 | 行范围（含围栏） | 行数 | 与源 `pre.sourceCode` |
|---|---|---:|---|
| C1，R Help 医院康复 | L644–658 | 13 | exact（含 1 行行尾空格） |
| C2，R Help 人口普查 | L668–683 | 14 | exact（1 行行尾空格） |
| C3，R Help 泊松示例 | L702–728 | 25 | exact（6 行行尾空格） |

- 3/3 代码块逐字符一致（含缩进、引号、大小写、空行、注释与 8 处行尾空格）；无一行的输出被替换或新增；源无独立输出 `pre`，候选同样没有。
- 本环境不运行 Rscript/Minitab；C 类代码只作静态保真与独立数值核对。详见 §4。

### 2.5 链接、练习与结构 UI

- 3 个官方 Data_files 链接（`poisson_simulated.txt`、`recovery.txt`、`us_census.txt`）在候选是 `https://online.stat.psu.edu/stat501/Data_files/…`；本轮独立下载三个 URL 均 HTTP 200，字节数 266/151/293，SHA-256 分别 `580b7f95…ffe8c` / `2a930757…b053` / `27b2bf5b…d233`。
- 源无 Try It! / `callout-tip` / solution；候选 0 个 exercise 注释、0 个 `Try It!`，没有造假题或假解答。
- 源有 3 个 `<details><summary>Show the code</summary>` 折叠壳（R Help 三块）；候选直接给出围栏代码，候选 Markdown 无 `<details>`/“Show the code”。代码本身完整，这只影响折叠 UI 的一致呈现（P3 `T03-REV-04`）。

## 3. 12 条译者注逐条判断（原 11 条 + 本次 P2 修复注）

逐条对照了源上下文与候选：**原有 11 条和新增加的 1 条共 12 条均准确且面向学习者，不含内部工作语言、Agent 日志或私有路径；没有以译者注掩盖未解决错误**。P3 仅是注 9 的措辞可更明确、另 2 个未加注的源 TeX 小问题（见 findings）。

| 候选 remark | 源问题 | 独立判断 |
|---|---|---|
| **L120–122 Goodness-of-Fit Mean** | 源 L799–817 表：Deviance Mean 印 0.099436，与 Estimate/DF 矛盾 | **本次 P2 修复注，已复核准确：给出 27.84209/28=0.99436、Pearson 26.09324/28=0.93190，提到同页 Adj Mean 0.9944，并说明保留原表 0.099436 / Chi-Square 27.84 / P-Value 0.473；P2 verified** |
| L37–39 `categorical outcome` | 源 L631 在计数响应语境写 “the categorical outcome” | 必要且准确；源上下文确是 observed count；保留原句并警示，正确 |
| L150–152 伪 R² 两式 | 源 L839–840 同时把两式写成相等 | 准确；独立复算 log-likelihood 比 0.14519、偏差比 0.42368、ℓ_sat=−46.330≠0，支持注的判断 |
| L200–202 帽子矩阵缺转置 | 源 L932 `XWX` 与后一个 X 缺转置 | 准确；标准 GLM hat matrix 带 `X^T W X` 与 `X^T`；正文照源 |
| L244–246 `polychotomous` 非词 | 源 L1048 | 必要且事实核对：Merriam-Webster 与 Collins 均有该词条；候选保留源说法并提请核对 |
| L264–266 名义/有序 likelihood 与 log-likelihood | 源 L1055/1057（有序 L1069/1071 重复） | 准确；源把多分类 likelihood 写成含 (1−π) 的二元形式，下一行 ∑ yπ 缺 log；候选两处照源 |
| L298–300 有序优势比分母缺减号 | 源 L1074 `/(1\sum…)` | 准确；应为 `/(1−\sum…)`，候选照源并标注 |
| L414–416 指数回归通式下标重复 | 源 L1225 首尾都是 x_{i,1} | 准确；按 β_{p+1} 应为 x_{i,p} |
| L475–477 Theta2 表中漏负号 | 源 L1295/1315 表 `0.0396`、方程负号、起始值 −0.038 | 准确；独立拟合 Theta2=−0.0395865，支持表中应为 −0.0396；表值照源保留 |
| L557–559 Gauss-Netwon / errror | 源 L1485 `Gauss-Netwon`、L1531 `pure errror` | 识别正确；但正文 L548 仍保留 `Gauss-Netwon`，注尾“本译本按正确词义译出”措辞易误解（P3 `T03-REV-03`） |
| L620–622 Minitab Help 起始值串用 | 源 L1595 在 Census 小节复制了医院例子的 56.7 / -0.038 | 准确；T.3.6 给的是 beta1=350、beta2=4.5、beta3=−0.3；候选保留源步骤并指明以 T.3.6 为准 |
| L698–700 least-squares estimation surface | 源 L1691、L1712 | 准确；Poisson GLM 的 `confint()` 默认剖面似然，不是最小二乘曲面；代码注释照源保留，提示正确 |

## 4. 独立数值复算与代码分级

### 4.1 数值

使用本轮独立下载的官方数据（不使用作者 verify-data）和 numpy 2.5.5 / scipy 1.18.1；Poisson 用自己写的 IRLS，非线性模型用 `scipy.optimize.curve_fit`，不是重跑 R/Minitab。关键结果（`reviewer-recalc.json`）：

| 复核项 | 独立复算 | 与候选/源表 |
|---|---|---|
| Poisson n / mean(y) | 30 / 4.233333 | 与源 4.233 一致 |
| Poisson coef（常数，x） | 0.3078664，0.0763573 | 显示 0.308，0.0764（舍入） |
| SE | 0.2894420，0.0173042 | 显示 0.289，0.0173 |
| Z / p | 1.06365 / 0.28749；4.41265 / 1.021e−5 | 1.06 / 0.287；4.41 / 0.000 |
| 95% Wald CI | (−0.2594, 0.8752)；(.04244, .11027) | 表 (−0.259, 0.875) 与 (.0424, .1103) |
| 偏差 / 零偏差 / G² | 27.84209 / 48.30979 / 20.46770 | 27.84 / 48.31 / 20.47 |
| G² p（df1） | 6.0646e−6 | 显示 0.000 |
| Pearson / 其 p（df28） | 26.09324 / 0.567919 | 26.09 / 0.568 |
| 偏差 p（df28） | 0.472839 | 0.473 |
| 伪 R² 偏差比 / 对数似然比 | 0.423676 / 0.145192 | 偏差比与 42.37% 一致；对数似然比不等，佐证注 2 |
| ℓ_full / ℓ_null / ℓ_sat | −60.25116 / −70.48501 / −46.33012 | 佐证注 2 |
| AIC | 124.5023 | 显示 124.50 |
| **偏差 Mean=Estimate/DF** | **27.84209/28=0.994360** | **源印 0.099436（差一个数量级）；候选 L120–122 已加注说明 → P2 verified** |
| Pearson Mean | 26.09324/28=0.931901 | 0.93190 正确 |
| obs 8：Fit / dev resid / Studentized / leverage | 4.98255 / 1.97433 / 2.01606 / 0.0409688 | 4.983 / 1.974 / 2.02 / 0.040969 |
| obs 21：Fit / dev resid / Studentized / leverage | 8.50320 / −0.90675 / −1.03545 / 0.233132 | 8.503 / −0.907 / −1.04 / 0.233132 |
| 康复：OLS log intercept / slope | 4.0371589 / −0.0379742；exp=56.665 | 4.0372 / −0.03797；56.7 |
| 康复：Theta1 / Theta2 | 58.606565 / **−0.03958645** | 方程 58.6066 * exp(−0.0395865…)，对照表 0.0396 漏负号 |
| 康复：SE(Theta1,Theta2) | 1.472159，0.0017113 | 1.47216，0.00171 |
| 康复：SSE / DFE / MSE / S | 49.45930 / 13 / 3.80456 / 1.95053 | 一致 |
| Census：起始 beta2 / beta3 | 4.47826 / −0.32656 | ≈4.5 / ≈−0.3 |
| Census：beta1/2/3 | 389.16552 / 3.990346 / −0.226620 | 389.166 / 3.990 / −0.227 |
| Census：SE beta1/2/3 | 30.81223 / 0.0703204 / 0.0108569 | 30.8120 / 0.0703 / 0.0109 |
| Census：SSE / DFE / MSE / S | 356.40007 / 18 / 19.8000 / 4.44972 | 一致 |

除源 Goodness-of-Fit 表 `Mean`（当前 L120–122 已加注说明，对应 `T03-REV-01`）之外，未发现另一个能被独立复算揭出的候选数字矛盾；对源的 Theta2 漏负号和 pseudo-R² 两式均已有译者注或保留原文。**未逐一复算**所有 95% CI、SE Fit、Del Resid、Cook’s D、DFITS、迭代数；不把它们写成已独立验证。

### 4.2 A/B/C 代码分级（独立判定）

本专题没有 A 类核心算法实现，也没有 B 类辅助实验；**3 块 R 代码全部判为 C（软件参考）**。理由不是“在 R Help 里”这一位置本身，而是教学作用：正文的估计/推断/残差均由讲授与 Minitab 输出建立；R Help 提供软件等价命令（起始值、`nls`、`glm`、`confint`、`anova`、残差图），属于可选软件操作参考，不是 learner 必须实现的核心算法或独立教学实验。分类不豁免数学/源核对：关键数值的结果已在 §4.1 独立复算。

| 位置 | 角色 | 依据 | 核查方式与结果 |
|---|---|---|---|
| L644–658（C1，R Help 医院康复） | C | `read.table`、`lm` 起始值、`nls` 指数模型、拟合线；可选软件指引 | 与源 pre 逐字符一致（13 行）；**R 未运行**；log OLS 与 NLS 主量独立复算一致（Theta2 为负） |
| L668–683（C2，R Help 人口普查） | C | `nls` Logistic 增长、拟合线/残差图；可选软件指引 | 与源 pre 一致（14 行）；**R 未运行**；Census 参数、SSE、DFE、MSE、S 独立复算一致 |
| L702–728（C3，R Help 泊松） | C | `glm(family="poisson")`、`confint`/`anova`、残差、影响量；可选软件指引 | 与源 pre 一致（25 行）；**R 未运行**；Poisson 系数、SE、偏差/Pearson、G²、p、伪 R²、诊断两观测独立复算一致 |

## 5. Findings

### `T03-REV-01`（P2，**verified**）— Goodness-of-Fit 表 Deviance “Mean” 0.099436 与 Estimate/DF 不符；初稿缺注，当前新增注复核通过

- **当前状态**：**verified on current SHA `df9fc904…`（2026-12-24）**（修复在 `910e62d5…` 引入，经过 34cd 标题修改、092d 数学标记修改及最终 CRLF→LF 归一化均保留）；P0–P2 已清。初稿 `4eba5ed3…` 上本项为 P2 open，是旧报告 `failed` 的唯一原因。
- **位置**：当前候选 L111–L122（表 L115–L118；问题值在 L117 的 `| Deviance | 28 | 27.84209 | 0.099436 | 27.84 | 0.473 |`；本次新增 remark L120–L122）；源位置 `Topic3Poissonnonlinear.html` L799–L817（`goodness-of-fit-1`，L817 = `<td>0.099436</td>`）。
- **问题（初稿）**：该表列名为 `Test | DF | Estimate | Mean | Chi-Square | P-Value`。按 Minitab 同一表的定义，`Mean` 是 `Estimate/DF`：Deviance 27.84209/28 = **0.994360**，但源印成 **0.099436**；同表 Pearson 行 26.09324/28 = 0.93190 正确。同页前面 Deviance Table 的 Error 行 `Adj Mean` = **0.9944**，与 0.99436 相符；故 0.099436 是源表中的数值/排印错误。初稿逐格照录源表且没有译者注；读者若用该表 Estimate/DF 复核，会得到相差 10 倍的矛盾数值。
- **独立证据**：`reviewer-recalc.json` → `poisson.deviance_mean_estimate_over_df = 0.9943604152`、`pearson_mean_estimate_over_df = 0.9319014805`；官方 Minitab Fit Poisson Model 示例（`support.minitab.com/.../fit-poisson-model/before-you-start/example/`，2026-12-24 阅读）中 Goodness-of-Fit Tests 的 Deviance DF 32 / Estimate 31.60722 / Mean 0.98773 满足 31.60722/32=0.98773，Pearson 31.26713/32=0.97710，确认 Mean=Estimate/DF 列定义；`Topic3Poissonnonlinear.html` L817 原文核对。
- **修复与本次复核（910e）**：
  - 仅新增译者注，未动表：用归档初稿 `reviews/history/content-pre-render-fix/optional-topic-03.md`（SHA-256 复核为 `4eba5ed3…`）与 910e 阶段稿做 `git diff --no-index --unified=4`；结果 **+4 / −0 行**，唯一 hunk 位于 L120–L123（remark 开始/正文/结束 + 尾随空行），无第二处改动。`reviewer-rereview.diff` / `reviewer-rereview-910e.json`。
  - 新 remark（L121）的正文经逐句核对：**“源页 Goodness-of-Fit 表中 Deviance 行的 Mean 印作 0.099436；按同表 Mean=Estimate/DF，该值应为 $27.84209/28=0.99436$。Pearson 行的 $26.09324/28=0.93190$ 正确，同页偏差表 Error 行的 Adj Mean 也为 0.9944；故此处 0.099436 疑为源表排印错误。原表数值与 Chi-Square 27.84、P-Value 0.473 保留，仅在此说明。”** 判断：准确、可复核、面向学习者；没有静默改表，没有写内部日志/路径。
  - 在 910e 上重跑 `reviewer_checks.py`：13/13 表、7/7 图哈希与顺序、51/51 display、126/126 源 inline、3/3 代码、16 个覆盖段全部仍与初稿核对结果相同；remark 11→12，候选 inline 147→149（新增 2 个公式恰为该注中的两个比值）；无其他结构变化。`reviewer-independent-check-910e.json` 与 `reviewer-independent-check-4eba.json` 保存该阶段历史快照。
  - 现行 34cd 的标题-only 改动**不触及本注**：910e → 34cd `git diff` 只在 L130（`伪 $R^{2}$`→`伪 R²`）；当前 `reviewer-independent-check.json` 重跑：13/13 表、7/7 图、51/51 display、126/126 源 inline、3/3 代码、16 个覆盖段均保持，候选 inline 从 149→148（去掉的恰是标题内 1 个数学 token），remark 仍 12，所有额外 inline 仍在备注内。`reviewer-heading-delta.diff` / `reviewer-heading-delta-34cd.json`。
  - 092d 的 MathML 标记-only 改动**不触及本注**：34cd → 092d 仅 L252/L280 两个 display 式（删除未被引用的 `\label`、`\hbox`→`\text`；归一化 CRLF 后 2 行），L120–122 的 remark 及表值等完整保留；当前 `reviewer-independent-check.json` 重跑：13/13 表、7/7 图、148 inline、126/126 源 inline、3/3 代码、16 个覆盖段、12 remark 保持；display 经预期变换后 51/51 等价。`reviewer-math-delta.diff` / `reviewer-math-delta-092d.json`。
  - 最终 df9fc **仅在 092d 基础上 CRLF→LF**：当前 bytes 与此前归一化副本 `reviewer-normalized-092d.md` 完全相同（`df9fc904…`、42,827 B、0 CRLF / 728 LF）；L120–122 的 remark、L252/L280 的 label/hbox 修正及所有表/图/代码/公式保持；当前 `reviewer-independent-check.json` 重跑结果与 092d 一致。`reviewer-lf-delta-df9fc.json`。
- **是否阻断**：**verified，不再阻断**。`required_fix` 已在 L120–122 完整落实；修复不改变任何源表数值或数学，旧 P2 关闭。后续改动仍会改变 SHA，需重新绑定。

### `T03-REV-02`（P3，open）— 源 TeX `\lambda=\exp0.50+0.07X` 未加括号，候选保留但未有学习者注

- **位置**：候选 L47（`$\lambda=\exp0.50+0.07X$`）；源 L636。
- **说明**：源 TeX 中 `\exp` 后没有花括号，数学上按普通 TeX 会读成 `exp(0.50)+0.07X`，而本课的对数连接泊松模型及后续拟合（0.308+0.0764x）支持原意是 `exp(0.50+0.07X)`。候选忠实保留源串且没有改数（正确），但读者看不到括号、也没有解释；作者自查把它写成“按源输出读作…”而没有进学习者正文。
- **建议（可选，不阻断）**：如补注，可写“源式未加花括号；按泊松回归的对数连接与下文拟合，应读作 `\lambda=\exp(0.50+0.07X)`；正文照源保留”。不得改源串；如 lead 认为源 TeX 保真优先，也可保留为公开 P3。
- **证据**：源 L636 原始 span 文本；候选 L47；独立 Poisson 拟合截距 0.3079、斜率 0.0764 更接近 0.50/0.07 的对数连接；`reviewer-independent-check.json` 中 `unbraced_rate_formula_in_candidate=true`。

### `T03-REV-03`（P3，open）— 注 9 措辞与正文保留的 `Gauss-Netwon` 拼写不吻合

- **位置**：候选 L548（正文“使用 Gauss-Netwon”），L557–559（译者注末句“本译本按正确词义译出”）。
- **说明**：正文表/步骤也显示 “Gauss-Netwon”；注正确指出源拼写，但“按正确词义译出”易让读者以为正文已写正确拼写。中文的“按正确词义”本身并非数学错误，且 L405/428/442 已多处正确写 `Gauss-Newton`。不阻断。
- **建议**：把 L558 改为“正文照源保留该拼写；该算法名为 Gauss-Newton”或把 L548 改为正确拼写并在注中说明“源作 Gauss-Netwon”。两者择一即可。

### `T03-REV-04`（P3，open）— 源的 3 个代码折叠壳 `Show the code` 未保留为页面提示

- **位置**：候选 L644/668/702 围栏前无 `<details>/Show the code`；源 L1631–1632、L1664–1665、L1703–1704 的 `<details><summary>Show the code</summary>` 三处。
- **说明**：3 段代码本身完整且逐字符保真；仅折叠 UI/“显示代码”提示省略。候选作者说明沿用了 optional-topic-02 的体例。若要求与已公开 lesson-01–04 的阅读体验一致，可加回不隐藏内容的中文提示；不阻断。
- **证据**：`reviewer-independent-check.json` `source_counts.code_fold_details=3`，`misc.candidate_details_markers=0`。

### `T03-REV-05`（P3，open）— 两处未单列加注的源 TeX/记号小问题

- **位置**：候选 L282（`\pi_{1}\leq\pi_{2},\leq \ldots,\leq\pi_{k}` 的 `\pi_2` 后多余逗号；源 L1067）；L160 与 L168 的原始/Pearson 残差公式写 `\beta` 而非 `\hat{\beta}`（源 L877、L885）。
- **说明**：均是源 TeX 的排印/记号不一致，候选逐字保留，不改变源忠实；与已加注的 12 处相比影响很小。可在相应位置加一句简短注说明（不要求重写公式）；不阻断。
- **证据**：源 L1067（约束式）、L877/L885（残差式）与候选对应 token 完全一致；`reviewer-independent-check.json` `residual_beta_not_hat=true`。

## 6. 未验证 / 本次限制

- **绑定**：本审阅只绑定当前 manuscript SHA-256 `df9fc904…`（42,827 B / 728 行，LF）。初稿 4eba（failed、P2 open）、910e（P2 修复）、34cd（标题去数学化）与 092d（MathML 标记修正，CRLF）阶段快照留档在 `reviews/history/` 及 `evidence/B1-Topic3/*-4eba.*`、`*-910e.*`、`*-34cd.*`、`*-092d.*`。四次 delta：4eba→910e **+4 / −0** 行（L120–L123 remark/空行）；910e→34cd **+1 / −1** 行（L130 标题）；34cd→092d 内容归一化后**仅 L252/L280 两行**（label/hbox→text；全文件 LF→CRLF 另 +728、减 label 28，合计 +700 B）；092d→df9fc **仅 CRLF→LF**（字节数 −728；当前与预计算 LF 副本逐字节相同，无文本变动）。任何进一步改动都会产生新 SHA，必须重新计算 hash 并重审/重新绑定；本报告不预批后续稿。
- **R/Minitab**：本环境没有运行 R 或 Minitab；3 块 R Help 代码仅静态逐字核对（C 类），Minitab 菜单步骤未实际点击。关键数值用 numpy/scipy 从官方数据独立复算；未把 R/Minitab 输出当作可复跑结果，未替换任何显示输出，也未把“迭代数 5/8”当成定理。
- **未逐项复算**：所有 95% CI、SE Fit、Cook’s D、DFITS、Deleted residual 及每个小数位；已复算系数/std error、Wald CI、Z/p、deviance、null deviance、Pearson、G²/p、伪 R²、AIC、两行诊断的 Fit/deviance residual/studentized/leverage，以及两个非线性模型的主参数/SSE/DFE/MSE/S 与起始值。初稿 `Mean` 的 P2 是由其中一项内部一致性检查发现的，当前稿已由新增注修复。
- **未做完整 CourseForge build**：本轮只做 Pandoc 3.9 结构 smoke（当前 `reviewer-render.html`；h2 9/h3 10/h4 14/tables 13/imgs 7/pre 3/math display 51/inline 148/div.remark 12；stderr 0）与 `--mathml` smoke（`reviewer-render-mathml.html`，exit 0、stderr 0 bytes），未跑 `courseforge build`、PDF/A4、book 级预览、跨章术语/编号终审、浏览器/移动端视觉检查。源 TeX 的 KaTeX 兼容/博客适配按 lead 指示由 lead 另行处理，不记为本审阅内容缺陷。未实际执行 XeLaTeX/PDF 构建；本步核对 MathML 标记 delta、公式等价与语义/覆盖不变。
- **视觉**：用 `read_image` 查看了 7 张图（图型、坐标、方程、图题与 alt 相符），未把自动几何/文件哈希当作视觉验收；未做 human-style 逐句红笔校对或全书排版检查。
- **作者材料**：作者自查报告/复算脚本只作线索；独立脚本与独立订阅数据另存在 `evidence/B1-Topic3/reviewer-*`。未复用作者 `arithmetic-check.json` 的数值。
- **记录边界**：没有运行 `courseforge review record`，没有写 `reviews.yaml`、approval、Published、latest；没有改 manuscript/plan/锁定源/真实库，没有 commit/push/deploy。

## 7. 结论

**passed_with_minor（0 项 P0–P2 open；4 项 P3 open 可选）**：当前 SHA `df9fc904…` 上 `T03-REV-01` 仍 **verified**（L120–122 的译者注准确说明源 Goodness-of-Fit 表 `Mean=0.099436` 与 `Estimate/DF=27.84209/28=0.99436` 的矛盾，同时保留源表值、Chi-Square 27.84 与 P-Value 0.473；修复自 910e 保留）。34cd→092d 的内容变化为 L252/L280 两个 display 式：删除两个未被引用的 `\label`、两处 `\hbox`→`\text`；经该预期变换后 source/candidate display token 51/51 完全等价，array/数值/分支/下标未变，无任何 `\ref` 引用受影响；最终 092d→df9fc 仅 CRLF→LF，当前 bytes 与预计算 LF 副本完全相同（无文本变动）。Pandoc `--mathml` exit 0、stderr 0。当前稿在 16 个覆盖段、结构、13 表、7 图、51 display/126 源 inline 公式、3 块代码逐字、12 条译者注、A/B/C 分级与中文表达上均通过；开放 P3（`T03-REV-02`…`T03-REV-05`）仅作可选改进。**本次复审结论：passed_with_minor。**

## 8. R1 publish-precheck 增量附录 — Blog 渲染空白 only（2026-12-24 22:27 Asia/Shanghai）

**范围**：只审核 Blog 读本正文的 TeX 行末空白修复，不改 CF 审阅绑定；CF canonical manuscript 仍是 **df9fc904…（42,827 B / 728 行，LF）**，本次未改任何 CF 稿件、批准或发布状态。最终 `reviews/final/optional-topic-03.json` 仍绑定此 CF SHA 与 `passed_with_minor`；本节是其 Blog-only 渲染增量。

**Blog 正文字节/hash**：

- 旧 Blog body：`33730ea3baba010fc7d4193d14a796355957b831f3aa82a7b1ef6d4da00561c0`（43,249 B）。
- 新 Blog body：`work/iterlight-2.8/candidate/blog-repo/course-chapters/regression-analysis/optional-topic-03.md` 与 `my-blog/course-chapters/regression-analysis/optional-topic-03.md` 同内容：**`87d11e02788ce65b81f9a2ba4761834b2f9021b3a1477fbeccc8822e0255f58b`，43,255 B / 728 行**。
- 校验旧 hash：旧正文当前不在 scratch 原位，本轮从 CF canonical 的 L252/L372/L538/L546 覆盖当前 Blog 的四行还原旧 Blog；还原文件 `evidence/B1-Topic3/reviewer-reconstructed-pre-blog-math-33730e.md` 的 bytes=43,249、SHA-256 恰为 **33730e…**，因此下述 diff 是给定 old→new 的完整变更，而不是抽样估计。
- lead 提供的 whole-content fp `b5755b7cf1a569a3106228004d7dc0936eb99b9f87af61204eae0c50c3ad978a` 与 `evidence/candidate-content-fp.json` 记录一致；本轮没有独立重算 whole-content fingerprint。

**实际差异**（`reviewer-blog-whitespace.diff`、`reviewer-r1-blog-whitespace.json`）：

- 仅 **4 行**（L252、L372、L538、L546）有差异；`git diff --no-index --numstat` = **4 行新增 / 4 行删除（4 行替换）**，净增 **6 个 ASCII 空格（+6 B）**，无其他字符/数字/文字/数组/公式节点变化。
- 5 个 `\\` TeX 换行命令的相邻空白被补开：L252 1 个、L372 2 个、L538 1 个、L546 1 个（共 **5 spots**）；各行的反斜杠总数保持 `27/22/13/13`，`\\` 命令计数保持 `1/2/1/1`。只是把 `\\` 与后续命令/字母隔开空格（例如 `\\\beta`→`\\ \beta`、`\\\dfrac`→`\\ \dfrac`），没有删除或增加换行命令，没有改数学。

**独立数学/渲染验证**：

- **旧稿**（还原的 33730e）：`node scripts/check-math-syntax.mjs` exit **1**：报告 1 文件 **4 行 / 5 个spot**（L252 1 处、L372 2 处、L538 1 处、L546 1 处）的“连续反斜杠 + 字母”疑似双重转义；`reviewer-r1-old-math-syntax.log`。
- **新 Blog body**：同脚本 exit **0**（1 文件通过，无触发项）；`node scripts/check-math-katex.mjs`（Hugo 内嵌 KaTeX 逐式真检）exit **0**，**199 个数学区 / 去重 149 条**全部可解析。日志 `reviewer-r1-math-syntax.log`、`reviewer-r1-math-katex.log`。
- **Hugo 内嵌 KaTeX 旧/新输出等价**：把四条被改动的 display 式原样放入本地最小 Hugo 页面，逐条 `transform.ToMath`（`displayMode=true`、`output=htmlAndMathml`、`throwOnError=true`）；old/new 各 4 个公式块、各 0 个 `data-math-error` 占位。两边原始 HTML 仅差 6 字节，差异完全在 `<annotation encoding="application/x-tex">` 内保留的原始 TeX 空格；**剥去 annotation 原文后两份渲染 HTML 逐字节相同**（各 48,288 bytes，`html_equal_after_stripping_annotation_source=true`）。因此 MathML 结构与 HTML 视觉渲染节点均相同，仅原始 TeX 源文本的空白不同；见 `evidence/B1-Topic3/reviewer-blog-math-equiv/{old,new}/public/index.html` 与 `comparison.json`。

**结论**：这次 Blog 渲染增量只补了 5 个 `\\` 换行命令后的空白（4 行、6 个空格）；旧稿的 math-syntax precheck 失败已消除，KaTeX 真检通过，Hugo KaTeX 渲染输出与旧稿视觉/MathML 等价；CF 稿件未变（df9fc904…），**无新 P0–P2，结论保持 `passed_with_minor`**。未修改 manuscript、CF、批准、Published、latest；未 commit / push / deploy。
