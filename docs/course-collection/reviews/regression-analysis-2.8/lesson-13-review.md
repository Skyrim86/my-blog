# B1-L13 独立三方向审阅报告 · 第 13 课 加权最小二乘与 Logistic 回归（复审版）

- **审阅者**：`content-l10`（独立审阅；本会话作者只写过 Lesson 10，未参与 Lesson 13 写作/修订，非 `lead`）。
- **审阅日期**：2026-12-24（Asia/Shanghai）；本轮 `reviewed_at = 2026-12-24T11:20:44Z`。
- **审阅对象（当前）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-13/manuscript.md`
  - **当前 SHA-256 `2244c2431bf66d47af29ec014f69cebbdf917084000f26baad8755a69e3348c7`**，66,170 bytes，1,079 行（LF、UTF-8）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson13.html`
  - SHA-256 `611a6510010f928e057c881d641577a53383dca7f99c4bfc3600f3ec9d299de6`，194,702 bytes（与 task-28/B0 索引一致）。
- **当前计划**：`candidate/courseforge-library/courses/stat501-regression-analysis/plan.yaml`
  - SHA-256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`，11,179 bytes；lesson-13 goals =「理解异方差下的加权最小二乘，以及二分类响应的 Logistic 回归模型、估计、解释与诊断。」（作者自查时记录的是更早的 plan `dbbc…`；当前 goals 已由 lead 更新，候选覆盖当前 goals。）
- **范围**：`scope = full_chapter`（概述至 R Help 13 末尾）。任何后续稿件改动都会使本绑定失效。
- **本轮结论：`passed_with_minor`**。首轮 587394 稿的 P1 L13-REV-01 与 P2 L13-REV-02、L13-REV-03 均已在 **978241→8d587a→当前 2244c2** 修订链中经审阅者重新核验为 **verified**；当前没有 open P0/P1/P2。保留 2 项非阻断 P3 open（L13-REV-04、L13-REV-05，见 §4）；`REVIEWER-GUIDE.md` 允许 `passed_with_minor`。
- **历史**：首轮针对 SHA `587394fb3122dfb098e22a7356f925b2d33c4844d12ccc1101b4c24ad56a72b0`（65,078 bytes）的 failed 报告已归档为 `reviews/history/B1-L13-review-failed-5873.md`，不覆盖。**本报告仅绑定当前 `2244c2…`。**
- **复审变更（由 lead 于 2026-12-24T09:57:26Z 写入）**：相对 587394，diff 只有 4 处文本改动——(a) L35–37 新增 WLS 目标函数缺权重的 `.remark`；(b) L172–174 改写原 X2 X3 注（不再把第三项误称为 X3，改说明乘积/联合项 DiscountPromotion）；(c) 约化模型 deviance 表后 L472–474 新增 Adj Mean 注；(d) Seq Dev 表后 L495–497 新增两处算术不一致注。其余内容逐字节未变（`reviewer/` 内 587 快照与 978 快照的 `difflib` 检查）；公式、表值、代码、图均未改。新增注使 remark 数 11→14、行数 1069→1081、字节 65,078→66,226。
- **标题版 delta 复审（lead 于 2026-12-24T10:24:00Z 写入）**：在上一轮 `978241…`（66,226 bytes）之后的 `8d587a…` 稿上，只有 L521 一处变更：`#### $R^{2}$ {.unnumbered}` → `#### R² {.unnumbered}`。审阅者独立 `difflib` 确认只有这一 hunk（其余 1,080 行完全相同，行数不变）；语义/覆盖不变，R² 小节仍为 `####` 标题，只是把标题中的行内数学换成等价纯文本，避免 XeLaTeX 标题/书签问题。重跑审计：h2/h3/h4、29 表、7 代码、display 36、图片 14、remark 14 均不变；inline 数学 149→148（该标题的 1 处 `$R^{2}$`），源 133 个 inline 表达式仍全部存在。该轮为 passed_with_minor。随后另做 MathML 标签/空行修正（下条）。**本报告最终绑定当前 `2244c2…`；`978241…`/`8d587a…` 的 passed_with_minor 结果作为历史依据。**
- **MathML/label delta 复审（lead 于 2026-12-24T11:08–11:13Z 写入）**：`8d587a…` → 中间稿 `1f5343…` → `64ec7f…`（CRLF，67,249 bytes）→ 最终 `2244c2…`（LF，66,170 bytes；仅 CRLF→LF 归一）。中间稿删去 3 个 `\label`（logmod、logmod1、logmod2）和 1 个 `\notag`，但删除整行 label 时在两条 `$$` 显示块内各留下一个空行；审阅者复算发现 Pandoc 3.9 AST 的 DisplayMath 由 36 降为 34，MathML HTML 出现 `<p>$$ …` 的裸文本（`pandoc --mathml` 仍是 exit 0/stderr 0，因此仅看 warning 为 0 不足以发现）。lead 随后只删去这两条空行（旧 L376、L385），得到 `64ec7f…`（CRLF，67,249 bytes）；其后 lead 仅做 CRLF→LF 归一化，得最终 `2244c2…`（LF，66,170 bytes，1,079 个 LF、0 个 CR）。审阅者用 `difflib`（先归一 EOL）确认相对 `8d587a…` 只有 3 处编辑：L291 删 `\label{logmod}` 与 `\notag`、删除 `\label{logmod1}` 整行、删除 `\label{logmod2}` 整行；无 `\ref`/`\eqref`，源与候选均无 label 引用，故删除安全。当前 `\label` 0、`\notag` 0；数学字符/项/符号/公式内容逐项相同，`align` 仍是 3 行（`$$` 块恢复连续）。重跑：DisplayMath **36/36**、MathML block math 36、literal `$$` 0、MathML stderr 0 bytes；正文其余内容不变。另：中间稿 `64ec7f…` 曾使用 CRLF 行尾（1,079 个 CRLF；67,249 bytes），末次 lead 只做 CRLF→LF 归一化，得到当前 `2244c2…`（1,079 个 LF；66,170 bytes）；逐行文本与 64ec7f 完全相同（`read_bytes` 去 `\r` 后恒等）。以 EOL 归一后比较，相对 8d 仍只有删除 label/notag 的 3 处文本变化，数学/教学含义不变；LF 归一属纯格式修正，当前无遗留行尾问题。
- **独立性与写入范围**：作者自查 `reviews/B1-L13.md` 与作者 evidence 只作导航；本轮结构/表格/数学/代码/图片、官方数据下载与复算、静态检查均由审阅者独立运行。仅写 `reviews/B1-L13-review.md`、`reviews/final/lesson-13.json` 和 `evidence/B1-L13/reviewer/`。**未修改 manuscript、plan、锁定源或真实库；未写批准/发布/latest、未 commit/push/deploy。**

## 1. 原文忠实：结构、覆盖与计数（对 2244c2 重跑）

独立脚本 `evidence/B1-L13/reviewer/audit_counts.py` → `audit.json`、`audit-2244c2.txt`（Pandoc 3.9 AST）：

| 项目 | 锁定源 | 候选 2244c2 | 结论 |
|---|---:|---:|---|
| h2 / h3 / h4 / h5 | 4 / 11 / 38 / 0 | 4 / 12 / 16 / 0 | 见下结构说明；无丢失/新增教学小节 |
| 表格 | 29 | 29 | **29/29** 逐行逐列逐格相同（仅空白/数学定界符/强调规范化）；数字 token 逐表多重集 29/29 相同 |
| R 代码块 | 7 `<pre>` | 7 个 ```` ```r ```` | **7/7** 与源逐字相同（去围栏自动末尾换行） |
| display math | 36 | 36 | **35/36** 逐字相同；第 29 个仅删源多余反引号（有注） |
| inline math | 133 | 148 | 源 133 个表达式全部在候选（规范化后 missing 0）；净多 15 个出现，均落在译者注的复算/重引中 |
| 图片引用 | 14 个唯一源文件 | 14 个唯一资产 | 14/14 存在；14/14 SHA-256 与源/恢复档案一致；顺序一致；无 iframe/YouTube |
| Try It / 官方解答 | 0 / 0 | 0 / 0 | 未造题或答案 |
| `.remark` 译者注 | — | 14 | 首轮 11 + 3 条新修注（L35/474/497），原 X2 X3 注在 L172–174 重写；逐条见 §3 |

**结构映射说明（非 finding）**：源 h2 是 `Objectives`、13.1、13.2、Software Help 13（源无 Overview）；候选按全册体例把 Objectives 前 3 段总起文字置于 `## 概述`（L1），把源 Objectives 映射为 `### 学习目标`（L9），保持 h2 4 个，h3 多 1 个（12），源 11 个 h3 一一有对应。源 38 个 h4 中 16 个内容 h4 对应候选 16 个 `####`，22 个 `minitab_output` 伪 h4 为粗体输出标签（另有 7 个源 `<p><strong>` 粗体段）。没有漏段落、摘要式改写、AI 自创题/定理或无关增补。

| 源 h2（源行） | 候选 h2 行 | 源 h3 → 候选 h3 行 |
|---|---:|---|
| Objectives (L620) | —（映射为 `### 学习目标` L9；`## 概述` L1） | — |
| 13.1 Weighted Least Squares (L629) | 17 | Some possible variance… L675 → 70；Some key points… L685 → 79；13.1.1 L695 → 87 |
| 13.2 Logistic Regression (L1286) | 273 | 13.2.1 L1292 → 279；13.2.2 L1296 → 283；Wald L1425 → 340；Odds… L1496 → 368；Goodness-of-Fit L1811 → 501；13.2.3 L2026 → 637 |
| Software Help 13 (L2418) | 771 | Minitab Help 13 L2421 → 775；R Help 13 L2494 → 837 |

源 16 个内容 h4（`Likelihood Ratio (or Deviance) Test`、`\(R^{2}\)`、14 个 Minitab/R Help h4）与候选 16 个 `####` 全部对应；源 20 个 required-coverage 项（L13-01–L13-20）全部覆盖；截到 R Help 13 的 7 个子节、7 段代码、全部 14 图（含 R 标志）都在。5 个源 Examples 13.1–13.5 的全部小节存在。源站点 chrome、导航/TOC/面包屑未收入（合理）。

## 2. 专业正确性：独立复算与公式（数值不因注的修改而变）

审阅者自行从官方站点下载 7 个正文数据文件与 R Help 引用的 `realestate.txt`、`marketshare.txt`（`reviewer/download_data.py` → `data-download.txt`，存 `reviewer/data/`；下载字节/哈希与作者 evidence 同名文件一致），以自己编写的 `numpy`/`scipy` 脚本复算（**不是运行 R/Minitab**）：

- **WLS/OLS**：Galton OLS 0.12702857+0.21000000 Parent；WLS（1/SD²）0.12796417+0.20480116 Parent。例 13.1 OLS 19.472689+3.268908 x（S=4.59830、R²=88.91%）；WLS 17.300637+3.421106 x（S=1.15935、R²=89.51%）；与源显示舍入一致。例 13.2 OLS 3.195916、−0.333584、0.308076、0.176235；WLS（用源指定 1/0.027、1/0.011 权重）3.175357、−0.324745、0.308326、0.175871，SSEw=33.245645、MSE=1.03893，t=−2.12/4.71/2.33；一致。例 13.3 home_price OLS 1.963614、1.219758、0.110340；WLS 2.376709、1.201356、0.083076；一致。`realestate.txt` 为另一文件（521 vs 522 行；OLS 4.254847、1.221412、0.105948；WLS 4.351891、1.201502、0.079235），确认作者注数据差异。
- **Logistic（独立 IRLS）**：白血病 LI-only β=−3.777140、2.897264；SE=1.378628、1.186823；Z=−2.7398、2.4412；P=.006148、.014639；logLik=−13.036482、null logLik=−17.185883、deviance=26.072965、null deviance=34.371765、G²=8.298801；R²=.241442；AIC=30.072965；Pearson χ²=23.932984；OR=18.124486，95%CI 用未舍入 SE 为 (1.77027,185.56296)（源显示 1.7703,185.5617 系舍入）——均一致。obs8 的偏差残差 −1.944852、学生化偏差 −2.109288、h=.149839264、C_i=.583321（p=2）、DFITS 对应一致（源显示 −1.945/−2.11/.149840/.58）。全模型 7 系数/SE 与源显示一致（64.2581、30.8301、24.6863、−24.9745、4.3605、−0.0115、−100.1734；SE 74.9649、52.1353、61.5261、65.2810、2.6580、2.2663、77.7530；IRLS 9 次）。
- **毒性/疾病**：毒性 β=−2.643675、.673993；SE=.156105、.039109；OR=1.962056，CI (1.817279,2.118366)；fitted 与源一致。疾病暴发 reduced/full deviance 101.054150 / 93.995874；G²=7.058277，df5 尾概率 .21634；一致。
- **例 13.4（无原始数据）**：仅按显示系数代数核对，X=4/12/20/28 的 π=.31213/.67531/.90506/.97763（源表 .312/.675/.905/.97 的前三项一致；X=28 的 `.97` 与 `.9776` 有末位差异，因源称数据不再提供，未列为 finding，见 §7）；OR exp(.19031)=1.2096、exp(.6172)=1.8537；122/249、G=65.125 等无法独立复算。

**公式判断**：权重定义、W 定义与加权闭式估计正确；原稿缺失的 WLS 目标权重已在 L35 新注中明确（见 §3、L13-REV-01 verified）。Logistic 模型/似然/对数似然/Wald/CI/优势/优势比/logit/似然比/deviance/Pearson 与偏差残差/R²/帽子值/学生化残差/C̄/DFDEV/DFCHI 均逐式核对；帽子值缺逆号与 `C_i` 多余反引号已由原注说明。没有发现其他新公式错误。

## 3. 译者注逐条复核（当前 14 条）

| 候选行 | 主题 | 判断 |
|---:|---|---|
| 35–37 | **新**：WLS 目标漏权重，应为 $\sum_i w_i\epsilon_i^{*2}$（等价 $\sum_i\epsilon_i^{*2}/\sigma_i^2$）；下一行闭式解正确，原式照录 | **必要、准确**；数学上正确，与独立复算一致；解决 L13-REV-01 |
| 135–137 | 图 13.3 前“residual vs predictor”文字与 Versus Fits 图注不符 | 准确、必要（首轮已核） |
| 172–174 | **改写**：$X_2X_3$ 是乘积/联合项，系数表列为 DiscountPromotion；$X_3$ 是包装促销指示变量（源未单独定义 $X_3$）；保留原记号 | **改写后准确**；不再说“第三预测变量是 X3”；解决 L13-REV-03 |
| 232–234 | 源称“下图给出”WLS 后学生化残差图但锁定源无此图 | 准确；未补图 |
| 422–424 | LI 两处误写 L1 | 准确 |
| 472–474 | **新**：约化模型 Error 行 Adj Mean 1.06813 应为 101.054/93≈1.0866；1.06813 实为完整模型 93.996/88≈1.0681 | **必要、准确**；解决 L13-REV-02(a) |
| 495–497 | **新**：Age*Middle Seq Mean 4.5397 应为 4.570；Lower*Sector P=.3552 与 χ²=0.35/df1 尾概率≈.554（精确统计量 .353 为 .552）不符 | **必要、准确**；解决 L13-REV-02(b,c) |
| 569–571 | 图 13.11 图注仍写 Pearson，alt/上下文为偏差残差图 | 准确 |
| 579–581 | 帽子值式缺 $(\cdot)^{-1}$；标准 H 定义 | 准确；独立 obs8 h 与源显示一致 |
| 601–603 | `C_i` 公式中源多余反引号已删；公式其余部分未改 | 准确；display 第 29 条是唯一差异 |
| 667–669 | 图 13.12 captions DayssBeer 拼写 | 准确 |
| 783–785 | Minitab 帮助两处 “Create a basic scatterplot” 后孤立 `<` | 准确；两处存在 |
| 931–933 | `marketshare.txt`（R 代码）与正文 `market_share.txt` 不同；前者为 HTML 页、列名不一致 | 准确；独立下载 marketshare.txt 为 200 text/html（title=STAT 501），market_share.txt 为 200 text/plain 1,043 bytes。注没有声称 HTTP 404，只说非数据，准确 |
| 965–967 | `realestate.txt` 与正文 `home_price.txt` 不同数据 | 准确；521/522 行与不同系数已复算 |

**仍保留的两条 P3 建议（非阻断）**：

- **L13-REV-04（P3 open）**：候选 L973、L993、L1055、L1071（首轮时为 963/983/1045/1061）的 R Help 文案照源说 `confint(model)` “based on profiling the least-squares estimation surface”。对 `glm` 的 R `confint` 是 profile likelihood（R stats 文档已存 `reviewer/r-stats-confint-note.txt`），不是最小二乘曲面。代码注释照源保留可接受；建议在首个相关 bullet 后补一句短注区分 `confint.default`（Wald）与 `confint`（profile likelihood）。P3，非阻断。
- **L13-REV-05（P3 open）**：图片 alt 采用中译图注（如 L58），没有保留源 alt 的额外说明（如 Fig 13.1 源 alt 提到 weighted least squares 与 ordinary least squares 两条线）；所有图号/图注/像素正确，仅无障碍描述信息减少（延续 Lesson 05/06 P3 先例）。可选。

无新增 P0/P1/P2；三处首轮 P1/P2 均按上述新注解决，未要求或发现改公式/表值。

## 4. Findings（首轮已修复项 + 当前仍开 P3）

| ID | 等级 | 状态 | 位置 | 摘要 |
|---|---|---|---|---|
| L13-REV-01 | P1 | **verified** | 候选 587 L33；2244c2 新注 L35–37；源 L633–637 | WLS 目标漏权重；新注说明应为 $\arg\min_\beta\sum_i w_i\epsilon_i^{*2}$，闭式解正确。独立复算确认首轮判断。 |
| L13-REV-02 | P2 | **verified** | 候选 2244c2 L472–474（原 L467 行）、L495–497（原 L481/L485）；源 L1677–1678、L1750–1753、L1782–1787 | 三处源表内算术不一致（Adj Mean 1.06813→1.0866；Seq Mean 4.5397→4.570；P .3552→χ²1 tail ≈.554/.552）；新注准确，表值照录。 |
| L13-REV-03 | P2 | **verified** | 候选 2244c2 L172–174（原 L168–170），正文 L170；源 L947 | 原注误把 $X_2X_3$ 当 $X_3$；改写为乘积/联合项 DiscountPromotion、$X_3$ 为包装促销指示变量；准确。 |
| L13-REV-04 | P3 | **open** | 候选 2244c2 L973/L993/L1055/L1071；源 L2653/2676/2749/2768 | R Help 的 confint “least-squares estimation surface” 措辞；建议短注，非阻断。 |
| L13-REV-05 | P3 | **open** | 候选图 alt，例如 L58；源 Fig 13.1 alt | 源 alt 的额外描述未保留；图注/图/号正确，无障碍可改进；非阻断。 |

首轮 P1/P2 的详细原始证据仍保留在 `reviewer/findings-evidence-587394.txt`（首轮报告归档）。**本期无 open P0/P1/P2，故 status=passed_with_minor。**

## 5. 代码块 A/B/C 分级（审阅者判定）

7 个 R 代码块全在 `R Help 13`，是软件参考命令；不是本课核心算法实现，也不是证明理论的模拟/实验，故全部判定 **C（软件参考）**（与 Lesson 06/07/11 对 R Help 的先例一致）。C 不豁免数学/来源核查：7/7 与锁定源 `pre` 逐字相同；关键数值用官方数据以 `numpy`/`scipy` 独立复算（§2），没有把 R 运行当作验证。Rscript/Minitab 不可用，均未执行。

| # | 候选行（2244c2 版） | 子节/作用 | 等级 | 核查 |
|---:|---:|---|---|---|
| 1 | 850–865 | Galton：lm OLS/WLS、两条拟合线 | C | 源逐字 7/7 中；OLS/WLS 系数独立复算一致；未运行 R |
| 2 | 881–901 | 计算机辅助学习：绝对残差回归→WLS、标准化残差 | C | 逐字一致；例 13.1 系数、S、R² 独立复算一致；未运行 |
| 3 | 914–929 | 市场份额：tapply 方差 + 分组权 WLS | C | 逐字一致；用 0.027/0.011 权重复算一致；数据文件名/列名差异有注；未运行 |
| 4 | 947–963 | 房价：realestate.txt、logY/logX、WLS | C | 逐字一致；realestate 与 home_price 两文件复算差异确认；未运行 |
| 5 | 986–1019 | 白血病：glm、confint、anova、GOF、hat/resid/Cook | C | 逐字一致；LI 模型/全模型系数、SE、OR 等独立复算一致；Hosmer-Lemeshow 未复现（§7）；未运行 |
| 6 | 1032–1048 | 疾病暴发：交互项、full/reduced glm、anova | C | 逐字一致；两 deviance 与 G²=7.058 独立复算一致；未运行 |
| 7 | 1062–1079 | 毒性：事件/试验矩阵、glm、OR、fitted | C | 逐字一致；β/SE/OR/CI/fitted 独立复算一致；未运行 |

## 6. 实际静态检查（2244c2）

1. **库级 CourseForge**：`courseforge.exe --library work/iterlight-2.8/candidate/courseforge-library check stat501-regression-analysis --json` → **exit 0，`ok:true`，errors=0，warnings=0，issues=[]**。原始 JSON：`reviewer/courseforge-check.json`；stderr 0 bytes。这是当前完整候选库的静态状态，不是数学/内容审阅通过，不能消除 §4 的 P3。
2. **隔离补充**：临时复制当前库到 `%TEMP%` fixture 并把 plan 的 chapters 临时裁为 lesson-13 一项，同一 CLI → **exit 0，`ok:true`，0/0/0**（`reviewer/courseforge-check-targeted.json`，stderr 0；fixture 已删）。
3. **Pandoc 3.9 结构**：`pandoc -f markdown -t json` exit 0、stderr 0；h2 4 / h3 12 / h4 16 / h5 0、Table 29、CodeBlock 7、DisplayMath 36、InlineMath 148、Image 14；HTML `--mathjax -s` exit 0、stderr 0：`<table>` 29、`<img>` 14、`<pre>` 7、remark 14、display 36、inline 148。`audit-2244c2.txt`、`pandoc-ast.json`、`pandoc-preview.html`、`pandoc-mathml-2244c2.html`（当前=2244c2）。这是结构演练，不是正式 CourseForge/PDF/视觉构建。
4. **独立比对**：29/29 表格逐格相同；7/7 code 逐字；display 36/36（第 29 删反引号）；源 inline 133 全在（148 vs 133；15 种额外式子均在 14 条注中）；14/14 图片引用存在；SVG 无（本课非 image figure 0，所有 14 图片为 PNG）；与源 9 个内容链接（7 data+2 Minitab）全在候选。`audit.json` 记录 candidate sha 2244c2、29 表、0 mismatch。
5. **链接**：`reviewer/check_links.py` → `links-check.txt`（首次独立核对；内容 URL 未因修订变化）：7 个 Data_files 与 2 个 `Minitab_procedures.html#…` 全 HTTP 200；live Minitab 页存在 `perform-a-linear-regression-analysis`、`create-a-basic-scatter-plot` 两锚。
6. **资产**：`reviewer/verify_assets.py` → `assets-verify.txt` 重跑：14/14 引用资产存在，14/14 与 source-archive 的 13 张或锁定源 Rlogo 逐字节同哈希；源/候选顺序一致。独立下载的 7 个数据文件 SHA/字节与作者 evidence 同名一致。
7. **哈希**：审阅结束时重新 Get-FileHash：candidate `2244c2…`、source `611a…`；`reviewer/manuscript-2244c2.md` 为当前快照。没有编辑候选/plan/锁定源。

## 7. Limitations / 方法边界（非 finding）

- R/Minitab 未运行（无 Rscript/R 或 Minitab）；7 个代码块为 C 类且静态逐字核对、关键数值由独立 Python 复算；不声称跑通 R。没有做正式 CourseForge build/PDF/网页构建/视觉检查。
- Minitab 输出的全部单元格未逐格重算；独立复算覆盖 §2 的关键项。其余数字与源表逐格一致，但源本身有已知错误（已由新注披露）——源或输出不等于独立真实。
- Hosmer-Lemeshow（源 χ²=6.87，df7，p=.442）未被本审阅复现：按常见分位分组得到不同组数/数值（本审阅发现 8 组、6.62 或 9 等距组 7.33）；无法确认 Minitab 的具体分组和并列值处理，因此既未确认也未否定源值，留待 specialist/后续。
- 例 13.4 原始 STAT 200 数据源称已不可得；只核对了显示系数的代数概率/OR。X=28 的源表 0.97 与显示系数得出 .9776 的末位不一致已记于此，不列为 finding（无 raw 数据，可能为源四舍五入/截断）。
- 未做 PDF/网页的 KaTeX/MathJax 实际渲染、移动端、长表、整书连续性/术语审查；Pandoc 3.9 非文档要求的 3.15，pandoc-crossref 不可用。
- 版本过程：首轮 587394… failed（已归档）；978241… 修复三处 P1/P2 后 passed_with_minor；8d587a… 仅改 R² 标题后仍 passed_with_minor；1f5343… 去 label/notag 时留下两个块内空行，Pandoc DisplayMath 34/36（立即被本复审发现，不作为通过版本）；64ec7f… 只删这两条空行后 DisplayMath 36/36（CRLF 版，passed_with_minor）；最终 2244c2… 仅做 CRLF→LF 归一化，文本与 64ec7f 逐行相同，为当前绑定版本。更早暂态 7f2c 文件（非 lead 选定）已回滚；相关证据仅作过程记录，不是 finding。
- 行尾：最终稿 `2244c2…` 为 LF（1,079 个 LF、0 个 CR）；中间稿 `64ec7f…` 曾为 CRLF（67,249 bytes），lead 只做 CRLF→LF 归一化（66,170 bytes，文本逐行相同），已满足库的 LF 格式要求；当前无遗留行尾问题。
- 本审阅不改 plan/批准/发布/latest，不处理 `reviews.yaml` 的正式登记（由 lead/审批流程另做）。

## 8. 证据文件（均在 `work/iterlight-2.8/evidence/B1-L13/reviewer/`）

`audit_counts.py`、`audit.json`（2244c2）、`audit-2244c2.txt`、`audit.txt`（当前=2244c2）；`pandoc-ast.json`、`pandoc-preview.html`、`pandoc*.err.txt`（2244c2）；`pandoc-ast-2244c2.json`、`pandoc-preview-2244c2.html` 同名副本；`recompute_ols.py`、`recompute-ols.txt`；`recompute_logistic.py`、`recompute-logistic.txt`；`download_data.py`、`data-download.txt`、`data/`（独立下载官方数据，非教材资产）；`verify_assets.py`、`assets-verify.txt`；`check_links.py`、`links-check.txt`；`scan_language.py`、`scan-language.txt`；`probe_structure.py`、`probe_structure.txt`；`r-stats-confint-note.txt`；`findings-evidence-587394.txt`（首轮证据）；`courseforge-check*.json`/`.err.txt`（2244c2）；`manuscript-587394.md`、`manuscript-2244c2.md`、`transient-7f2c-*`、`hash-timeline.txt`；首轮 failure report 归档 `reviews/history/B1-L13-review-failed-5873.md`。

本报告与 `reviews/final/lesson-13.json` 仅绑定 `2244c2…`；任何后续正文修改均使绑定失效，须重新审阅。
