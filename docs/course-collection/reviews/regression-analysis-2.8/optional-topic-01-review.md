# B1-Topic1 独立三方向审阅报告 · 专题 1 稳健回归

- **审阅者**：`content-l12`（独立审阅者；未参与 `optional-topic-01` 的写作或修订，非 `lead`）。
- **审阅日期**：2026-12-24（Asia/Shanghai）；初审 `reviewed_at = 2026-12-24T07:20:00Z`；复审 `reviewed_at = 2026-12-24T09:55:00Z`；二次复审（MathML delta）`reviewed_at = 2026-12-24T11:11:26Z`；最终 EOL rebind `reviewed_at = 2026-12-24T11:21:12Z`。
- **审阅对象（当前 / 最终 EOL rebind）**：`candidate/courseforge-library/courses/stat501-regression-analysis/chapters/optional-topic-01/manuscript.md`
  - **17,351 bytes / 158 行 / SHA-256 `d79547bf334b41cebd3ff0460a53e012c11738e907734b310b6deaa1fc76ed5e`**（与 lead 本轮给出的最终哈希一致）。
  - 上一轮 MathML delta 稿：17,509 bytes / 158 行 / SHA-256 `ee12ce15f592b9b791e322a2a6ba9823267dae6c64a2f0ade875f0be07366ff9`（该轮报告/JSON 归档在 `evidence/B1-Topic1/B1-Topic1-review-ee12ce15.md` 与 `optional-topic-01-ee12ce15.json`）。
  - 更早 `passed_with_minor` 稿：17,411 bytes / 158 行 / SHA-256 `a6e947563f49f84d15d9fb7eed0976e966b36330c6b2b50c38763c57f6f2e4b9`（归档为 `*a6e94756.*`）。
  - 初审旧稿：16,825 bytes / 156 行 / SHA-256 `cca22885f3de37e171fb8a069cb36d0a537400ec62575e7a04d5d0e6b195bd08`（初审 `failed` 报告与 JSON 已归档在 `evidence/B1-Topic1/B1-Topic1-review-failed-cca22885.md` 与 `optional-topic-01-failed-cca22885.json`，不覆盖历史）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Topic1Robustregression.html`
  - **81,649 bytes / SHA-256 `9cd1dc0ccc45e28e6f2c5d9cd97a60c3a28719b8ce95f2241f8086def040978a`**。
  - 本轮从 `https://online.stat.psu.edu/stat501/Topic1Robustregression.html` 重新 GET（2026-12-24，HTTP 200）：81,649 bytes，SHA-256 完全相同，保存为 `evidence/B1-Topic1/live-topic1.html`（锁定源未改）。
- **当前计划**：`candidate/courseforge-library/courses/stat501-regression-analysis/plan.yaml`，sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`；`optional-topic-01.title = 专题 1 · 稳健回归`，`goals` 见下方 P3 记录。
- **范围**：`scope=full_chapter`；全章从 Overview 经 T.1.1、T1.1.1、T.1.2 到 T.1.3 结束（含 1 表、1 图、5 条译者注、全部标题/段落/列表/公式；源无代码、无 Try It、无 iframe）。
- **结论（复审）：`passed_with_minor`**（`fidelity: passed_with_minor` / `specialist: passed_with_minor` / `language: passed_with_minor`）。**原 P2 `T01-REV-01` 已 verified**：lead/作者在现有 L87–91 同一 remark 内追加扩展说明（新 L89–90），未改任何公式或数值；**无 open P0/P1/P2**，仍有 3 项非阻断 P3 可选建议。按 REVIEWER-GUIDE，`passed_with_minor` 只带 P3 open。
- **复审变更核对**：新稿只在旧稿 L89 位置新增一个空行（新 L89）和一段扩展说明（新 L90），并把 remark 结束行从旧 L89 变为新 L91；在内存中删除新 L89–L90 两行后恢复 16,825 bytes / SHA-256 `cca22885…`（与旧稿完全一致，`evidence/B1-Topic1/rereview-hash-check.txt`）；其余行逐字未改。该扩展覆盖初审 `T01-REV-01` 所要求的全部点（详见 §2.5）。
- **二次复审（MathML delta，上一轮稿 `ee12ce15…` / 17,509 bytes）**：该稿与上一轮 `a6e94756…` / 17,411 bytes 的 Pandoc AST **逐叶比较仅 4 个叶子不同**，全部是 4 个 display math 节点（候选 L67、L77、L81、L85）的字符串：旧 `\hbox{if \(condition\)…}` 改为 `\text{if } condition…`（规范写作 `\text{if }`）；把旧式按 `\hbox{if \(...\)punct}` → `\text{if }...punct` 规范化后，4 个公式的整串（包括每个 `condition` 与 `ρ/ψ/w` 函数式、系数、转置和标点）**与当前稿逐一完全相等**；条件分支数旧 20 = 新 20（2+6+6+6）。其余 94 个 math 节点、所有非数学 AST 叶子、正文/注/表/图/资产均无差异；Math 节点数仍 98。Pandoc `-t html5 --mathml --standalone` 当前稿 exit 0、stderr 空、98 个 `<math>`；原先 `\hbox{if \(...\)}` 的 MathML 转换问题是限制说明，现已清除。无新 P0/P1/P2；本二次复审绑定当前 SHA-256 `ee12ce15f592b9b791e322a2a6ba9823267dae6c64a2f0ade875f0be07366ff9`。

- **最终 EOL rebind（`d79547bf…` / 17,351 bytes）**：本稿是上一轮 `ee12ce15…` 稿仅做行尾 CRLF→LF 归一化。字节检查：当前稿 `CR=0`、`LF=158`；在内存中把每个 LF 改回 CRLF 得 17,509 bytes，SHA-256 正好是 `ee12ce15f592b9b791e322a2a6ba9823267dae6c64a2f0ade875f0be07366ff9`（`eol-rebind-check.py`、`eol-rebind-ast-check.txt`）；Pandoc AST 与 `ee12ce15…` **完全相同**；相对 `a6e94756…` 仍只有 4 个 DisplayMath 节点的 4 个 leaf 差异（4 个 `\hbox→\text` display 规范化，20 个条件分支等价），无文本/公式/注/表/图变化。新稿 `--mathml` exit 0、stderr 空、98 个 `<math>`；CourseForge check exit 0、ok:true、0 warnings。无新 P0/P1/P2，结论仍 `passed_with_minor`。

**独立性声明**：先独立读取 REVIEWER-GUIDE、TEAM-CONTENT-GUIDE、`courseforge/references/review.md`、锁定源 `main#quarto-document-content` 全文与候选全文，再形成结论；作者自查报告 `reviews/B1-Topic1.md` 只在独立核对之后作为背景对照阅读，未作为通过依据。本报告与 JSON 只写 `reviews/B1-Topic1-review.md`、`reviews/final/optional-topic-01.json` 与 `evidence/B1-Topic1/`；**未修改 manuscript、plan、锁定源、真实库、批准、发布或 latest；未 commit / push / deploy**。本报告所有路径均为 workspace 相对路径。

**本轮独立证据（可复跑）**：`evidence/B1-Topic1/reviewer_audit.py` → `reviewer-audit.txt` / `reviewer-audit-rereview.txt`；`ast_summary.py` + `reviewer-ast.json` + `reviewer-ast-summary.txt`；`compare_math2.py`；`compare_table.py`；`probe_svg.py`、`probe_svg_elements.py`、`compare_png.py`；`reviewer_rho_psi_check.py` → `reviewer_rho_psi_check.txt`；`pcheck.py`、`reviewer_quality_ols.py`；`reviewer-courseforge-check.json`；`reviewer-pandoc-preview.html` + `reviewer-ast.json`；`live-topic1.html`、`quality_measure.txt`；`rereview_old_hash.py` → `rereview-hash-check.txt`；二次复审 delta：`reviewer-ast-a6e94756.json`、`reviewer-ast-ee12ce15.json`、`delta_ast_compare.py` → `delta-ast-differences.txt`、`delta_math_equiv.py` → `delta-equivalence.txt`、`reviewer-mathml-preview.html` / `reviewer-mathml.err.txt`；最终 EOL rebind：`eol-rebind-check.py`、`eol_rebind_ast_check.py`、`eol-rebind-ast-check.txt`、`reviewer-ast-d79547bf.json`、`reviewer-audit-eol.txt`、`reviewer-audit.txt`（最新稿）、`reviewer-ast-summary.txt`、`reviewer-mathml-preview.html` / `reviewer-mathml.err.txt`（最新稿）；初审 `failed`、`a6e94756…` 与 `ee12ce15…` 报告/JSON 的归档副本。作者目录下的 `extract_source.py`、`verify_manuscript.py` 等只作线索，不替代本轮脚本结果。

## 1. 原文忠实（fidelity）

### 1.1 源结构与覆盖

本轮实际计数（`reviewer-audit.txt` / 复审重跑）：源 `main` 内 **h1=1、h2=3、h3=2、h4=1、h5=0**；`<p>`=45（含 callout/list 内段）、`<li>`=7、`<table>`=1、`<tr>`=5、`<figure>`=1 内 `<svg>`=1、`<img>`=0、`<iframe>`=0、`<pre>`=0。候选 Markdown：`##`=4、`###`=2、`####`=1、h1=0；Pandoc AST 顶层块为 Header 7 / Para 35 / BlockQuote 7 / Div 5 / BulletList 1 / OrderedList 1 / Table 1 / Figure 1，嵌套 Para 共 61、Math 共 98。逐段对读锁定源与 158 行候选（扩展段前是 156 行）后，未发现漏段、漏句、摘要式压缩、段序改动或 AI 增补的内容。

| 源单元 / 源 HTML 行 | 候选行 | 核对 |
|---|---:|---|
| h1 `Topic 1: Robust Regression`（L545） | —（构建器 H1） | 源 H1 由 plan 的 `title` 自动生成，候选不重复写 `#`，符合规范 |
| h3 `Overview`（section L562–578；h3 L563） | **1–15**（`## 概述` L1） | 概述三段 + OLS 公式 + `b` 记号说明；`### 学习目标` L9–15 收录源 `objectiveblock` 的 “Upon completion…” 及 3 条目标（源为样式块非标题，按 TEAM-CONTENT-GUIDE 设为 H3） |
| h2 `T.1.1 - Robust Regression Methods`（L579–712） | **17–91** | 源 L587 `Note!` caution → blockquote L19；5 条源错/口径注之一 L21–23；L25–67 的 OLS/离群值/M-估计/IRLS 叙述、权重公式和逐步公式；L73–85 三种常用函数（Andrews/Huber/Tukey）；L87–91 译者注（含本轮新增的 L89–90 扩展段） |
| h3 `T1.1.1 - Robust Regression Examples`（L654–710） | **93–108** | 与源同层级；源保留无点号写法 `T1.1.1` |
| h4 `Quality Measurements Dataset`（L656–709） | **95** | `#### 质量测量数据集`；质量测量数据链接 L97；说明 L99；1 表 L101–106；结语 L108 |
| h2 `T.1.2 - Resistant Regression Methods`（L712–757） | **110–140** | 稳健/耐抗定义、次序统计量、LQS/LMS/LTS/LTA 三个 callout、崩溃值与效率总结；L124–126 注 |
| h2 `T.1.3 - Regression Depth`（L758–771） | **142–158** | 深度函数/回归深度、非拟合、L/H 混用的定义段 L152–154 注、内联 SVG→PNG L148、图释 L150、上界 L156、结语 L158 |

- 源 `Overview` 位于首个 h2 之前且为 h3（源结构异常）；按 TEAM-CONTENT-GUIDE 与同批其他 optional topic 做法升为 `## 概述`，并新增 `### 学习目标`。这是唯一层级规范化，没有改变节次顺序，也没有新增学习观点。候选 **h2=4**（源 h2 3 + Overview 提升）、**h3=2**（学习目标 + T1.1.1）；h4=1 与源一一对应。
- 源有 **7 个 callout**（1 个 `callout-caution` “Note!”，6 个 titled `callout-note`：三种 M-估计函数、三种耐抗回归方法）→ 候选 7 个 `BlockQuote`；文字内容全部保留，标题与公式未改。源 4 个 `<hr>` 为纯装饰分隔，未以 Markdown 规则重复（不涉教学内容）。
- 源有 2 个面包屑自链接（同一页/“Optional Content”）在 `main` header 内；候选未把该 site-chrome 当正文。源正文唯一内容链接 `Data_files/quality_measure.txt` 在候选 L97 写为官网绝对 URL `https://online.stat.psu.edu/stat501/Data_files/quality_measure.txt`；2026-12-24 GET 200，正文数据 `quality_measure.txt` 为 15 行观测（无表头；行以 `\r` 分隔），用于 OLS 复算见 §2.3。
- 源无 `<pre>`/代码围栏、无 Try It!/Solution/exercise、无 YouTube/H5P/iframe；候选同样 **0** 代码块、**0** `courseforge:exercise`/`solution` 注释，未自造题、学习目标或代码。
- 5 条译者注位置与源依据逐条见 §1.3。

### 1.2 计数（源 vs 候选）

| 项目 | 源 | 候选 | 说明 |
|---|---:|---:|---|
| 标题 h1/h2/h3/h4/h5 | 1/3/2/1/0 | 0/4/2/1/0 | h1 由 plan 生成；Overview 升 h2；Objectives 增 H3；其余一一对应 |
| 段落/列表 | p=45；正文 li=5（学习目标 3 + M-估计两步 2；另 2 个 li 为 header 面包屑，非正文） | 顶层 Para 35 + BlockQuote 7 + BulletList 1（3 项）+ OrderedList 1（2 项）（AST；嵌套 Para 共 61） | 1 个有序列表（2 项，M-估计两步）与 1 个无序列表（3 项，学习目标）保留；逐段对读无漏 |
| 表 | 1（5 列 × 4 数据行） | 1（同 5 列 × 4 数据行） | **4 行数据逐格文本完全相同**（`compare_table.py`）；表头 `Method / β0 / p-value / β1 / p-value` 对应 |
| 图 | 1 `<figure>` 内 1 个 inline `<svg>`；语义 `<img>`=0 | 1 个 Markdown 图片引用 PNG；另存同一源 SVG | 见 §2.2；源无 caption/图号/alt；候选没有编造图号 |
| display math | 11 个 `span.math.display` | 正文（去 remark）**15** 个 `$$…$$` | 源 11 个 display 原样有 11 个；另将源 4 个 inline 馆藏 `\begin{equation*}`（L607 M23、L727 M39/LQS、L740 M47/LTS、L753 M50/LTA）提升为 display（合法排版；原本即 equation 环境）。见下 |
| inline math | 47 个 `span.math.inline` | 正文（去 remark）**43** 个 `$…$` | 4 个已提升 display（见上一行）；去注后 15+43=58，与源 11+47=58 数量相等。当前 MathML 规范化后 4 个 display 的文本包装由 `\hbox{if \(…\)}` 改为 `\text{if }…`，原始 multiset 仅差这 4 个（only_src=4/only_ms=4，`reviewer-audit.txt`）；按 `delta-equivalence.txt` 的规则归约后逐 token 相等（§1.2 上方二次复审） |
| 含 remark 的数学 | 58 | 98 个 Math AST 节点（15 display + 83 inline） | 初审 80 = 58 + 22（5 条 remark）；本轮扩展注再增 18 个 inline math，全部在 remark 内；除 4 个 display 的 MathML `if` 文本包装规范化外，未改动源式 token |
| 代码 / 输出 pre | 0 / 0 | 0 / 0 | A/B/C 无对象（§2.4） |
| Try It / solution / exercise | 0 / 0 / 0 | 0 / 0 / 0 | 源无，不造题 |
| 译者注 `.remark` | — | 5（L21、69、87、124、152 的 opener；第 3 条 L87–91 本轮扩展） | 逐条核对见 §1.3 |
| 正文外链 | 1（`Data_files/quality_measure.txt`） | 1（官网绝对 URL L97） | HTTP 200；无其他内容链接 |
| 图 assets | 无外部图 | `stat501-topic1-regression-depth.png`（正文引用）+ `.svg` | 两者哈希与来源见 §2.2 |

**数学核对方法**：从锁定 HTML 的 `span.math` 拆出 58 个 TeX 字符串（11 display/47 inline），从候选去 remark 后拆出 58 个 `$$…$$`/`$…$`，归一化空白后比较。4 个 `equation*` 由 inline container 变为 display 是初审唯一的类型变化；当前 MathML 规范化后 4 个 display（候选 L67/77/81/85）的 `\hbox{if \(…\)}` 变为 `\text{if }…`，是唯一新增的字符串差异（旧→新按 `delta-equivalence.txt` 的规则规范化后 4/4 整个公式完全相等；条件分支 20=20）。其余全部数学内容没有缺失、增补或改符号。候选含 remark 的 98 个数学片段也全部由 Pandoc 解析（AST Math=98；`reviewer-ast.json`、`reviewer-ast-summary.txt`）；新稿 `--mathml` 输出 98 个 `<math>`、stderr 空、exit 0（`reviewer-mathml-preview.html`、`reviewer-mathml.err.txt`）。

### 1.3 五条译者注逐条核对

| 候选注（行） | 源依据 / 事实核对 | 判定 |
|---|---|---|
| L21–23：源称 “Sections 13.3-13.6” | 锁定 Lesson13.html 的真实 h2 仅 `13.1 Weighted Least Squares`、`13.2 Logistic Regression`、`Software Help 13`（h3 有 13.1.1、13.2.1–13.2.3 等子节；**没有 13.3–13.6**）；本页正文确为 T.1.1–T.1.3 进阶专题。 | 注准确且有用；**通过** |
| L69–71：IRLS 权重 $w_i^{(t)}$ 分母缺减号、小写 t | 源 L612 分母为 `(y_i \textbf{x}_i^{\textrm{t}}\beta^{(t)})/\hat\tau^{(t)}`，同一式分子与分支条件却用残差 `y_i - \textbf{x}_i^{\text{T}}\beta`；按源 L594 的 $\epsilon_i(\beta)=y_i-\textbf{x}_i^{\text T}\beta$，分母应为 `(y_i-\textbf{x}_i^{\text{T}}\beta^{(t)})/\hat\tau^{(t)}`；分子、分母里的 `\textrm{t}` 应为 `\textrm{T}`。候选正文照源保留错式（含小写 t/漏减号），未静默改式。 | 注准确；**通过** |
| L87–91（本轮扩展）：Tukey 双权 $\rho$ 平台在 $\vert z\vert\ge c$ 写 $2c$；并补 Huber/Tukey 的 $\rho$ 与 $\psi$ 差 2 倍 | 源第一支在 $\vert z\vert<c$ 为 $\frac{c^2}{3}\{1-(1-(z/c)^2)^3\}$，$z\to c^-$ 的极限是 $c^2/3$；第二支写 $2c$，两者不接（$c=1$ 时 1/3 vs 2）。原 L87–89 注对平台/边界判断正确；新 L89–90 段补充：Huber/Tukey 的 $\rho'$ 都是所印 $\psi$ 的 2 倍，Andrews 一致；常见归一化（Huber $z^2/2$、$c\vert z\vert-c^2/2$；Tukey $c^2/6\{1-[1-(z/c)^2]^3\}$ 及外支 $c^2/6$）才满足 $\psi=\rho'$；原式照录。 | 平台部分准确；扩展段完整准确，**`T01-REV-01` 已 verified**（§2.5） |
| L124–126：LQS 定义前文用大写 $P$，此处写 *p* = 0.5 | 源 L727：公式/前文用 $\nu=P*n$、$P^{\textrm{th}}$ percentile、$0<P\le1$，同句末却写 “where p = 0.5”。按上下文二者同指分位数比例；注准确说明源的大小写混用。 | 注准确；**通过** |
| L152–154：回归深度定义同段用 $\mathcal{H}$ 又写 $\mathcal{L}$ | 源 L760–761：先 “hyperplane $\mathcal{H}$”，后 “hyperplane (say, $\mathcal{L}$) … makes $\mathcal{H}$ into a nonfit”。注说二者按上下文同指，属实。 | 注准确；**通过** |

以上五条均为学习者可核查的源文问题，无内部工作语句/私有路径；正文照源保留。另核对源/候选的 58 个公式（4 个 display 仅 MathML `if` 文本包装规范化，内容等价）、4 个数据行、1 图 SVG 均与源一致（见 §2.2 与 §1.2）。初审发现的 Huber/Tukey ρ 标度问题现已由 L89–90 扩展段覆盖（§2.5）；未发现其他未加注的数学矛盾。

## 2. 专业正确（specialist）

### 2.1 概念与定义核对

- **OLS/L2 与 LAD/L1**：候选 L3–37 的 $\hat\beta_{\text{OLS}}=\arg\min\sum\epsilon_i^2$、$L_2$ 范数解释、LAD 定义 $\hat\beta_{\text{LAD}}=\arg\min\sum|\epsilon_i(\beta)|$ 及“residuals 绝对值”解释均正确；对应源 L564–597。
- **M-估计量**：$\hat\beta_M=\arg\min\sum\rho(\epsilon_i(\beta))$、尺度不变的 $\rho(\epsilon_i(\beta)/\tau)$、$\hat\tau=\text{med}_i|r_i-\tilde r|/0.6745$、$\psi=\rho'$、影响函数、$p$ 个非线性方程及 IRLS 更新式、权重 $w_i=\psi(r_i/\tau)/(r_i/\tau)$ 的意图与源码一致。源式漏减号/小写 t 已由 L69–71 注单独指出，候选没有把它改正，符合照源；对 $y_i\neq x_i^T\beta$ 的分支定义正常。
- **三种函数**：Andrews Sine 两段 $\rho,\psi,w$ 与阈值 $\pi c$ 正确；Huber 的 $\psi$ 与 $w$ 连续并给出正确软阈值权重；Tukey 的 $\psi$ 与 $w$（$|z|<c$ 内 $(1-(z/c)^2)^2$，外 0）为标准双权形式；**Huber 与 Tukey 的 $\rho$ 常数与 $\psi=\rho'$ 相差 2 倍（初审 `T01-REV-01`；已在 L87–91 的注中说明，见 §2.5）**。Andrews 的 $\rho'$ 与其 $\psi$ 一致，已逐点数值验证。
- **耐抗回归**：稳健 vs 耐抗区分、trimming、order statistics 定义以及 LQS、LMS（特例 $P=0.5$）、LTS、LTA 四式的目标函数与 $h=n$ 退化到 OLS/LAD 的陈述均与源一致；LQS 的 $\nu=P*n$ / $h$ 取整约定与源相同；`breakdown values`、`efficiency` 的定性比较没有数值断言，未发现数学冲突。源 L753 LTA 公式把绝对值残差写成 $|\epsilon(\beta)|_{(i)}$（未写单观测下标 i），候选照源保留；结合上下文“h 个最小残差绝对值”可读，未视为独立 P2。
- **回归深度**：用残差变号/非拟合（nonfit）定义、水平旋转后不穿过数据点、恰好落在超平面上的点算作穿过、组合意义上等价于水平超平面等均与源一致。源 L766 的 “$n$ points in $p$ dimensions” 上界 $\lceil n/(p+1)\rceil$（$p$=变量数=响应+预测变量）以及简单线性回归的 $\lceil n/3\rceil$ 结论：上界及“对任意点集存在某条深度至少 $\lceil n/(p+1)\rceil$ 的超平面”可由 Amenta–Bern–Eppstein–Teng 的 [Regression Depth and Center Points](https://browse.arxiv.org/abs/cs/9809037v1) 结果独立核实；源句 “In other words, there exist point sets…” 与 “this means there is always a line…” 的逻辑连接较松（前者是上界/尖锐性，后者是存在性定理），但**两句的数学结论本身为真**，候选逐句忠实翻译，不是误译。作者自查把它列为关注点，本轮判定：无需改译，最多可加可选说明（P3 `T01-REV-04`）。
- 回归深度的图释“移除红色点并旋转至水平（蓝色虚线）说明黑色直线深度 3”与源一致；图中 3 个红点、7 个黑点、蓝色虚线与黑线均经 `read_image` 核对（§2.2），无误述。

### 2.2 图/SVG 与 PNG 核对（`read_image` 实际图像输入）

- 源 L762–764 是 `<figure>` 内一个 inline `<svg viewbox="0 0 478.99 246.7">`，无 `<figcaption>`、无 `<img>`；本轮独立比较严格得出：**把源 SVG 属性 `viewbox` 改为独立 XML 所需的 `viewBox`、并去掉文末换行后，与候选 `assets/stat501-topic1-regression-depth.svg` 完全相等**。候选 SVG 2910 bytes（含一个 CRLF 行尾），SHA-256 `edaa67ffe1ed26c605f9928d41b724e21b93796bef4a2a5a704ef15d20bcce22`；未重画。
- 候选 PNG 32565 bytes，1496×771，RGBA；SHA-256 `ffb91bb72bb7e11497f8711e7437ba40448213977a74c64aa457fac8d62189a1`。本轮用 ImageMagick 从同一 SVG 重新渲染到 `evidence/B1-Topic1/reviewer-render.png`（1496×771），与候选 PNG 用 PIL 逐像素比较：**max diff=0，diff pixels=0，bbox=None**。ImageMagick 对该 SVG 声明的 `MyriadPro-Regular` 字体回退为 Sans 的警告同样出现；轴上数字、标签仍可读，且这属于本机字体而非内容改动，源 SVG 保留字体声明。 
- `read_image` 实际看到候选 PNG：白底黑色矩形坐标框；横轴 x、纵轴 Y；横轴刻度 2、4、6、8、10，纵轴刻度 4、6、8、10、12、14；10 个数据点中 **3 个红色实心点、7 个黑色实心点**；一条黑色上升实线、一条蓝色虚线水平线、黑线与蓝虚线交点处一个蓝色空心圆叠加十字标记。这与源 SVG 的 11 个 `<circle>`（3 个 `fill="red"` + 8 个默认填充、其中最后一个为 `stroke="#00f"` 的空心蓝圆）、`#0600e7` 虚线、黑色线段、13 个 `<text>` 元素（x、Y、5 个横轴数字、6 个纵轴数字）一致。
- 源图本来**没有 caption、图号、alt/aria 或 title**；候选 L148 的 Markdown alt 是新增的**描述性可访问文本**，不是从源翻译来的图题，也没有编造“图 T.1.x”编号。它所述 3 红、7 黑、黑线、蓝色虚线均正确；未提及蓝色空心圆/十字与轴刻度，属可选的描述完整性建议（P3 `T01-REV-02`），不是错误题注。正文引用 PNG、另存 SVG 源资产的方案不影响内容；PNG/SVG 均未丢失坐标、点或线。
- 本地复现了作者报告中的哈希/尺寸；还额外核验了源 SVG 与候选 SVG 的原始文本相等、PNG 与 SVG 渲染逐像素相等。源图在 HTML 中的 SVG 与候选图在页面上的 PNG 并非字节相同格式，但坐标元素、文本、颜色与轨迹均来自同一源 SVG；后续模板中的最终渲染尺寸未构建验证，见 §5。

### 2.3 质量测量表与数据复算

- 1 张表的数据 4 行逐格与源一致：OLS `29.2342 / 0.0276 / 0.5235 / 0.0045`；Andrew’s Sine `29.0080 / 0.0177 / 0.5269 / 0.0024`；Huber `29.5428 / 0.0204 / 0.5183 / 0.0036`；Tukey `29.1399 / 0.0203 / 0.5248 / 0.0030`。`compare_table.py` 给出 exact strings=True。
- 独立从官方 `quality_measure.txt`（live GET 200，15 个观测、3 列；第二列为响应、第三列为预测变量）用 numpy 复算 **OLS 行**：$\hat\beta=(29.23421126,\,0.52348074)$，SE $(11.7830224,\,0.15248969)$，$t=(2.481045,3.432893)$，双侧 $p=(0.027556,0.004452)$（df=13）→ 四舍五入为表里的 `29.2342 / .0276 / .5235 / .0045`。**OLS 行完全吻合**；说明表格转录数值与官方数据相符。
- **未独立复算** 三行稳健估计的系数与 p 值（需要 R 的对应 M-估计实现及特定调谐常数；本环境无 Rscript/Minitab，Python 无 statsmodels/robust 包）。本报告只确认它们逐格照源，不声称已独立验证其数值或 p 值；候选的稳健方法概念/公式与源、标准定义总体一致（Huber/Tukey 的 ρ 标度差异已由 L87–91 注说明，§2.5）。这是**验证范围限制**，不是对表的错误指控。

### 2.4 代码块 A/B/C 分级

锁定源 `main` 中 `<pre>`=0、代码围栏=0、`courseforge:exercise/solution`=0、iframe/视频=0；候选同样为 0。**A/B/C 均无对象，`code_blocks=[]`**。没有借“无代码”豁免数学审查：58 个公式已比对（4 个 display 的 MathML `if` 包装规范化、内容等价）、表/图已核对、5 条译者注已复核。Minitab 未运行；R 未运行。

### 2.5 复审：`T01-REV-01`（原 P2，现 verified）

**位置**：候选 L59（`ψ(·)=ρ′(·)`）、L81（Huber 的函数表）、L85（Tukey 的函数表）；扩展后的译注 L87–91（新增 L89–90 段）。源位：L607（`ψ=ρ′`），L637（Huber），L650（Tukey），L624（Andrews 对照）。

**初审问题（历史记录，现已解决）**：候选/源正文明确写 $\psi(\cdot)=\rho'(\cdot)$，但源表所印 Huber 与 Tukey 的 $\rho$ 求导均是其 $\psi$ 的 **2 倍**，并非相等；Andrews 的对应关系反而成立。初审时 L87–89 的译注只指出 Tukey $\rho$ 的边界平台 $2c$ vs $c^2/3$，没有指出这处标度不一致（Huber 的 $\rho$ 也未加注）；初审判 P2 open、`failed`。

**修复内容（已核对新稿）**：作者/lead 在现有 L87–91 同一 remark 内增加 L89（空行）+ L90 段：源文 $\psi=\rho'$，但 Huber 与 Tukey 所印 $\rho$ 求导均为所印 $\psi$ 的 2 倍（Huber 内 $2z$、外 $2c\,\mathrm{sgn}(z)$；Tukey 内 $2z[1-(z/c)^2]^2$），Andrews 一致；若取常见归一化（Huber 内 $z^2/2$、外 $c|z|-c^2/2$；Tukey 内 $\frac{c^2}{6}\{1-[1-(z/c)^2]^3\}$、外 $c^2/6$）才满足 $\psi=\rho'$；$\rho$ 相差正常数倍不改变既定 $\psi$ 与加权估计方程的解；“原式照录”。原关于边界平台 $2c$ vs $c^2/3$ 的说明仍在。**未改变任何公式、ψ、w 或数值。**

**修复后复核**：
- 旧/新哈希差：从 17,411-byte 新稿内存删除 L89–90 两行，得 16,825 bytes、SHA-256 `cca228…`，与初审旧稿逐字节一致（`rereview-hash-check.txt`）→ 除该扩展外没有其他改动。
- 上轮修复稿（`a6e94756…`）全套独立检查重跑（`reviewer-audit.txt` / `reviewer-audit-rereview.txt` / `reviewer-ast-summary.txt`）：源 58 个数学 token 与去 remark 候选 58 个 multiset 完全一致（only_src=0, only_ms=0；15 display/43 inline）；含 remark 的 Math AST 98（15 display + 83 inline；本轮新增 18 个 inline 全部在 remark 内）且 Pandoc 解析成功；5 条 remark 均在；1 表 4 行 exact strings=True；源 SVG/candidate SVG 相等、PNG 哈希/像素不变；`courseforge check` exit 0、ok:true、0 errors/0 warnings；其他 4 条译注内容未变。
- 修复段自身：三个关键句（Huber 内/外导数为 $2z$/$2c\,\mathrm{sgn}(z)$；Tukey 内导数 $2z[1-(z/c)^2]^2$；常见归一化常数）与 `reviewer_rho_psi_check.txt` 的独立求导/数值结果一致；未发现新增数学或措辞错误。新增说明不涉及任何公式/ψ/w 的修改。
- **二次复审 delta（`ee12ce15…`）**：与上轮 `a6e94756…` 的 Pandoc AST 逐叶比较仅 4 个 leaf 不同，全部是 display math 字符串（候选 L67/77/81/85 的 Math 节点），其余 94 个 math 节点及全部非数学 AST 叶子（所有段落/注/表/图）逐项相同。旧式 `\hbox{if \(condition\)punct}` 按规则规范为 `\text{if }condition punct` 后，4/4 整个公式逐字等于当前稿；条件分支 20=20（2+6+6+6），条件与 ρ/ψ/w 没有变化。新稿 `--mathml` 输出 98 个 `<math>`、exit 0、stderr 空。报告 §1.2 的源/候选 math multiset 原始比较现在 only_src=4/only_ms=4，恰好对应上述 4 个 display 的包装差；按该规则归约后相等（`delta-equivalence.txt`）。故此次仅有 MathML 等价规范化，无其他稿件改动，无新 P0/P1/P2。

**判定**：`T01-REV-01` 已 resolved/verified，原 P2 不再 open；修复已按要求保留源式并补充依据；二次复审只做 MathML 等价规范化，没有其他稿件改动；随后仅行尾 CRLF→LF 归一化（AST 与 `ee12ce15…` 完全相同、内存 LF→CRLF 恢复 `ee12ce15…` 的 17,509 bytes）。**当前最终绑定为 SHA-256 `d79547bf334b41cebd3ff0460a53e012c11738e907734b310b6deaa1fc76ed5e`（17,351 bytes / 158 行）**；本报告不替代批准。

**原初审可复算证据（保留）**：

- Huber（源 L637）：$|z|<c$ 时 $\rho(z)=z^2$，其导数 $2z$，而源 $\psi(z)=z$；$|z|\ge c$ 时 $\rho=2c|z|-c^2$，导数 $2c\,\mathrm{sgn}(z)$，而源 $\psi=c[\mathrm{sgn}(z)]$。数值（`c=1`）：$z=0.5$ 时数值导数$\approx1.0$ vs $\psi=0.5$；$z=2$ 时 $\approx2.0$ vs $\psi=1.0$；比值均 2。
- Tukey（源 L650）：$|z|<c$ 时 $\rho=\frac{c^2}{3}\{1-(1-(z/c)^2)^3\}$，逐项求导得 $\rho'=2z[1-(z/c)^2]^2=2\psi$（源 $\psi=z[1-(z/c)^2]^2$）；$|z|\ge c$ 时 $\rho$ 与 $\psi$ 在源写法下的外支分别为常数 $2c$ 与 0（把平台改 $c^2/3$ 后外支导数也为 0）。数值（`c=1`，$z=0.5$）：导数为 `0.5625`，$\psi=0.28125$，比值 2。`reviewer_rho_psi_check.py` 输出见 `reviewer_rho_psi_check.txt`。
- Andrews（源 L624）：$c[1-\cos(z/c)]$ 的导数为 $\sin(z/c)=\psi$（`z=0.5,c=1`: `0.47942554` vs `0.47942554`），故 Andrews 表没有此问题，可作对照。
- 增加 2 倍常数不影响估计方程的根/权 $w(z)$；本项定为 P2 而非 P1 即因此。

## 3. 中文表达（language）

- 逐段阅读 158 行复审候选（新 L89–90 为扩展注）：术语首次出现基本都给出英文括注（ordinary least squares、nonconstant variance、outliers、robust regression、least absolute deviation、M-estimators、influence function、iteratively reweighted least squares、resistant regression、order statistics、least quantile of squares、least median of squares、least trimmed sum of squares、least trimmed sum of absolute deviations、breakdown values、efficiency、statistical depth functions、regression depth、nonfit、affine transformations、hyperplane 等）；中文叙述流畅，指引、指代、公式与中文混排、列表/blockquote 结构自然；无漏译、无机翻式硬译改变含义；5 条译注可自学且无内部工作语句。
- 术语一致性：全章 `resistant regression` 统一作“耐抗回归”、`resistant statistics` 作“耐抗统计量”，中文统计文献可接受，且候选没有混用“抵抗”。**但 plan.yaml L124 的 optional-topic-01 goals 文字仍写“抵抗回归”**；`plan.title` 是“专题 1 · 稳健回归”。这是课程计划文字与候选术语的轻微不一致（非候选内部不一致）；建议 lead 可选把 goal 统一为“耐抗回归”（或在 plan 中写“耐抗（抵抗）回归”）。列为 P3 `T01-REV-03`，不阻断，也无需为它改候选。
- 可选润色（非阻断）：L61 “用于迭代地估计加权最小二乘估计”中“估计…估计”重复，可作“用于迭代求解加权最小二乘估计”；L108 “Andrews 正弦法给出的回归估计值最为显著”中的“估计值最为显著”略生硬，可作“回归估计结果最为显著”。不改含义。列为 P3 `T01-REV-04` 的可选部分（与源 L766 逻辑连接的可选说明同属非阻断润色）。
- 候选无私有绝对路径、账号、内部任务语句或调试文字；`character` 计数均在 remark 或术语/公式中，属于学习内容。

## 4. 问题汇总与结论

| ID | 严重度 | 状态 | 摘要 | 位置 |
|---|---|---|---|---|
| `T01-REV-01` | **P2** | **verified** | 初审：源 Huber/Tukey 的 $\rho$ 与 $\psi=\rho'$ 相差 2 倍、候选未注；**复审**：L87–91 扩展现涵盖导数差 2 倍、Andrews 一致、常见归一化与“原式照录”，公式未改 | 候选 L59、L81、L85、L87–91（新增 L89–90）；源 L607、L637、L650 |
| `T01-REV-02` | P3 | open | 候选新增的图 alt 正确但未提交点处蓝色空心圆+十字（以及轴刻度）；源图无 caption/alt/图号，候选未编造图号 | 候选 L148；源 L762–764 |
| `T01-REV-03` | P3 | open | 候选统一用“耐抗回归”，plan goal 仍用“抵抗回归”；术语可接受，可选对齐 plan | 候选 L110/112/114/116/140；plan.yaml L124 |
| `T01-REV-04` | P3 | open（可选） | L156 源句 “this means there is always a line…” 的论证连接略松：上界/尖锐性不能单独推出存在性；结论本身由存在性定理为真，可考虑加一条可选说明；另 L61/L108 两处轻微重复/生硬可润色 | 候选 L156、L61、L108；源 L766 |

- **最终结论：`passed_with_minor`**。原 P2 `T01-REV-01` 已 verified（L89–90 注段；公式、ψ、w、数值、其他 4 条注、表、图均未改；旧哈希可逐字节恢复）；**二次复审只把 4 个 display 的 MathML `if` 包装由 `\hbox{...}` 改为 `\text...`，经 AST 逐叶证明条件/ρ/ψ/w 完全等价，无其他改动**；**无 open P0/P1/P2**，余 3 项非阻断 P3。三向状态均为 `passed_with_minor`（`language` 侧仅术语/可选润色 P3）。
- **最终绑定**：当前 manuscript SHA-256 为 `d79547bf334b41cebd3ff0460a53e012c11738e907734b310b6deaa1fc76ed5e`（17,351 bytes、158 行）；上一轮 `ee12ce15…`（17,509 bytes，仅 CRLF 行尾）、`a6e94756…` 与初审 `cca228…` 报告/JSON 归档在 evidence。任何后续改动都会使本绑定失效并需重审；当前结论不是批准或发布，不改 manuscript。

## 5. 未验证范围、限制与工具证据

- 未运行 Rscript（本环境没有 `Rscript`）或 Minitab；三行 M-估计系数与 p 值未独立复算，只逐格核对源表；候选无代码块可分级/运行。OLS 行已由官方数据复算（§2.3）。
- 未做完整 CourseForge PDF/A4、独立网页审阅版或源包构建；未做模板中的最终图尺寸/分页/视觉核验。图像只做了源 SVG 文本等价、候选 PNG 与 SVG 重渲染逐像素一致、以及 `read_image` 视觉读图；没有浏览器整页截图。
- 运行 `courseforge --library work/iterlight-2.8/candidate/courseforge-library check stat501-regression-analysis --json`（当前候选库）→ **exit 0，`ok:true`，errors 0，warnings 0，issues []**（`reviewer-courseforge-check.json`）。这是格式/资源静态检查，不替代学术审阅。
- Pandoc 3.9 独立解析：`pandoc -f markdown+fenced_divs+tex_math_dollars -t html --mathjax --standalone` exit 0；HTML 有 1 table、1 image、7 blockquote、4 h2/2 h3/1 h4；AST 顶层 58 块、Math 98（`reviewer-ast.json`、`reviewer-ast-summary.txt`、`reviewer-pandoc-preview.html`、`reviewer-pandoc.err.txt`）；当前稿 `--mathml --standalone` 也 exit 0、stderr 空、98 个 `<math>`（`reviewer-mathml-preview.html`、`reviewer-mathml.err.txt`）。只是结构冒烟，不是模板构建。
- 唯一正文链接 official `quality_measure.txt` GET 200（15 行观测）；源页 live 重新获取与锁定 SHA/字节一致。
- 逐项读源 main 全文（45 `<p>`、7 `<li>`、7 callout、1 objectiveblock、1 表、1 图、58 语义数学 span）与复审候选 158 行（含新 L89–90）；未发现漏段、漏句、篡改图/表数据或额外添加内容。未逐句对中文做形式化相似度评分——判定来自人工对读并列出上下文对应。
- 本审阅仅覆盖 `optional-topic-01`；不包含其他单元、全书终审、批准/发布/latest。作者自查 `reviews/B1-Topic1.md` 与作者 evidence 在独立核对后仅作背景，不作为通过依据。
- 结论证据：`evidence/B1-Topic1/reviewer-audit.txt`（结构/计数/公式/表/SVG）、`reviewer-audit-rereview.txt`、`reviewer-ast-summary.txt`、`rereview-hash-check.txt`、`reviewer_rho_psi_check.txt`（P2 数值证据）、`reviewer-ast.json`（候选 AST）、`reviewer-courseforge-check.json`（静态检查）、`reviewer-pandoc-preview.html`（Pandoc 冒烟）、`reviewer-render.png` + `compare_png.py`（PNG 像素等价）、`live-topic1.html`（同版核验）、`quality_measure.txt`（官方数据）；二次复审 delta：`reviewer-ast-a6e94756.json`、`reviewer-ast-ee12ce15.json`、`delta-ast-differences.txt`、`delta-equivalence.txt`、`reviewer-mathml-preview.html`、`reviewer-mathml.err.txt`；初审 `failed` 报告/JSON 与上一轮 `a6e94756…` 报告/JSON 归档在 `B1-Topic1-review-*.md` / `optional-topic-01-*.json`。

**审阅者最终意见（最终 EOL 复审，独立审阅，不含 lead 决定）**：`optional-topic-01` 当前最终稿（SHA-256 `d79547bf…`，17,351 bytes / 158 行）源覆盖与结构、表、图、公式总体忠实；5 条译注方向正确，第 3 条已按初审 `T01-REV-01` 补全 Huber/Tukey ρ–ψ 的 2 倍关系及常见归一化说明；MathML delta 仅将 4 个 display 的 `\hbox{if \(…\)}` 包装等价替换为 `\text{if }…`（旧→新逐式规范化完全相等，20 个条件分支不变），随后仅做 CRLF→LF 行尾归一化（AST 与 `ee12ce15…` 完全相同；内存 LF→CRLF 恢复 `ee12ce15…` 的 17,509 bytes）。**原 P2 已 verified，无 open P0/P1/P2；3 项 P3 可选，结论为 `passed_with_minor`**。这不是批准或发布，不改 manuscript。

## R1 发布渲染修正增量复核（Blog only，2026-12-24T13:46:13Z）

**范围**：仅 2.8 Blog 渲染层文件 `candidate/blog-repo/course-chapters/regression-analysis/optional-topic-01.md` 的 L122 一个 math token；**不改变 CF canonical manuscript**（仍为 SHA-256 `d79547bf334b41cebd3ff0460a53e012c11738e907734b310b6deaa1fc76ed5e`，17,351 bytes / 158 行）及既有全章三向结论。**增量复核结论：`passed_with_minor` 仍有效，无新 P0/P1/P2；无需修改 CF 审查 JSON 的 hash 或 findings（JSON 仍绑定 CF `d79547bf…`）**。

- **唯一变更与等价性**：Blog body L122（与 CF L122 为同一句）由 `$0<P\leq 1$` 改为 `$0\lt P\leq 1$`；`\lt` 是 LaTeX 数学关系命令，与 `<` 同义（TeX 的标准关系符号别名）。用仓库自带 `static/bell/katex.min.js` 对本 token 两形式独立 `renderToString`：两者产生相同 MathML `<mo>&lt;</mo>`；去除仅保留源 TeX 字面量的 `<annotation>` 后，MathML 与 katex-html 完全相同（`r1-katex-normalized.txt`: MathML+katex-html identical after removing annotation=True；MathML mrow identical=True；两者均含 `<mo>&lt;</mo>`）。条件仍是 $0<P\leq1$（P 的百分位比例在 (0,1] 内），变化量词、变量、不等号方向与数值端点均未变，也无任何 claim 改变。
- **Blog 正文 delta**：当前 Blog body 17,539 bytes / 158 行 / SHA-256 `9e1375faf7b9b6f633f799992e86bf6f7f4f89140a9943216dfeb926b1f5ed54`；上一份 Blog 快照（`scratch/blog-preview-repo/.../optional-topic-01.md`）17,536 bytes / 158 行 / SHA-256 `64a5a9ebcba3e307e438a634c20d252ce99af469a39d56503accdcdd5b540613`。逐行 diff 只有 L122 一处，5 个 diff 行（含 hunk/header）；把当前 `$0\lt P\leq 1$` 替换回 `$0<P\leq 1$` 后与旧 body 完全相等（`r1-final-facts.txt`: one token change=True，+3 bytes 恰为 `<` → `\lt `）。没有数值、术语、段落或来源信息变化。
- **范围核对**：当前 Blog repo 的 `course-chapters/regression-analysis/` 18 个章节文件与上一 Blog 快照逐一 SHA-256 比较：仅 `optional-topic-01.md` 不同，其余 17 个字节相同（`r1-all-chapters-diff.txt`）；因此 lead 所说“无其他 chapter body 改动”成立。`evidence/candidate-content-fp.json` 已记录新 `content_fingerprint=772ee687b7ef7464c709e76be23ebebeedab81325fd07b7172b51ac63886516e`（旧 `candidate/candidate-state.json` 的 `ce87…` 是 R1 前记录；本复核只依该记录/ payload 文件，不重算整书指纹）。
- **发布层目的**：原字面 `<` 在 Markdown math passthrough 中被 Hugo/Goldmark 当作 raw HTML，导致 `check_textbooks` 失败；`\lt` 避免原始 `<` 且保持排版相同。该修正属于 Blog 渲染层，**CF 仍保留原 `0<P` 写法**，CF 的 MathML/正文审查结论不受影响。
- 证据（`evidence/B1-Topic1/`）：`r1-katex-check.cjs`、`r1-katex-equivalence.txt`、`r1-katex-normalized.cjs`、`r1-katex-normalized.txt`、`r1-blog-prev-diff.py`、`r1-blog-delta.txt`、`r1-blog-all-chapters-diff.py`、`r1-all-chapters-diff.txt`、`r1-final-facts.py`、`r1-final-facts.txt`。本轮只核对 Blog body 与上列数学等价性，未改任何 manuscript/CF、JSON、批准、发布或 latest；未 commit/push/deploy；结论仍为 `passed_with_minor`。
