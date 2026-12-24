# B1-L06 独立三方向审阅报告 · 第 6 课 多元线性回归模型评估

- **审阅者**：`content-l07`（Lesson07 作者，未参与 Lesson06 写作/修订）
- **审阅日期**：2026-12-24（Asia/Shanghai）；`reviewed_at=2026-12-24T06:48:00Z`。
- **最终结论：`passed_with_minor`**。首轮（sha `ce9ac4ca…`）曾以 1 项 P2 判 `failed`；lead 按约定仅在 L221 图片后加译者注（现 L223–225）后，本轮对当前哈希复核确认该 P2 已修复、**无未解 P0/P1/P2**；另有 3 项 P3 open（已披露；REVIEWER-GUIDE 允许 passed_with_minor）。不是批准或发布许可。
- **审阅对象（未改动；当前绑定最终哈希）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-06/manuscript.md`
  - sha256 **`51ee6a5ebac2c26bed6ac6c009a6b0954d08d00d2d814e6c62db2c710208ba3a`**；**106,903 bytes**；**1,961 行**（换行计数）。
- **首轮/复审记录**：首轮绑定 sha `ce9ac4ca7fd06ea527726da78666f91ce6961a91fa9cf83f70ba577346c27564`（106,582 bytes / 1,957 行，failed）的全文与 JSON 保存在 `evidence/B1-L06/B1-L06-review-failed-ce9a.md`、`review-l06-failed-ce9a.json`。lead 表示只加图 6.6 的译者注；本轮独立以旧/新 Pandoc 渲染对照确认全文仅新增 1 个 insert 块（L223–225 remark），无其他变化。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson06.html`
  - sha256 `23f9fd1867db940775816d73b0313cbcacbc0b7d67bcff3be7b4f02430cf981e`；283,250 bytes。
  - `work/iterlight-2.8/research/live-html-2026-12-24/Lesson06.html` 与锁定源逐字节、同哈希。
- **当前计划**：`.../stat501-regression-analysis/plan.yaml`（检查时 sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`）；lesson-06 标题 `第 6 课 · 多元线性回归模型评估`。
- **范围**：`scope=full_chapter`；全章。任何候选后续变更都会使本报告失效，需对新哈希重新审阅。本复审只绑定 `51ee6a5e…`。

**独立性说明**：作者自查 `work/iterlight-2.8/reviews/B1-L06.md` 只作背景线索，不作本轮通过依据。本轮独立从锁定 HTML 解析结构/表/公式/代码/图/视频/练习，并从官方数据复算；逐字比对不引用作者的自查结论代替核对。审阅只写本报告与 `reviews/final/lesson-06.json`（及 `evidence/B1-L06/` 证据），没有修改候选、批准、发布或推送。

## 1. 结构与覆盖

源 `main#quarto-document-content`（不含 header/nav/TOC）有：
- 原课真实标题：**h2 9、h3 18、h4 30、h5 2**（共 59 个）。候选标题计数恰为 9/18/30/2，顺序与含义逐项对应。
- 源另有 44 个软件输出伪标题：h3 12（11 个 `Regression Equation` + 1 个 `Coefficients`）、h4 31（17 个 `Analysis of Variance`、6 个 `Coefficients`、4 个 `Regression Equation`、2 个 `Model Summary`、2 个 F 分布输出）、h5 1（F 分布）。候选把它们译为粗体输出标签（如 **方差分析**、**系数**、**回归方程**、**模型摘要**），未当作可学习章节；源正文的 59 个标题全部保留。没有以标题形式误添新章节。

| 源 h2 | 候选行 | 候选 h3（含行号；h4/h5 见后） |
|---|---:|---|
| Overview；h3 Objectives | 1；11 | 学习目标 (11) |
| 6.1 三种假设 | 28 | 一个研究问题 (96)、另一个研究问题 (109)、最后一个研究问题 (123) |
| 6.2 一般线性 F 检验 | 138 | 完整模型 (150)、简化模型 (168)、将检验应用于简单线性回归模型 (275) |
| 6.3 顺序（或额外）平方和 | 428 | 顺序很重要 (569)、二（或三或更多）自由度的顺序平方和 (655)、试一试！(721)、顺序平方和 (723) |
| 6.4 斜率的假设检验 | 858 | 检验所有斜率参数都等于 0 (904)、检验单个斜率参数是否为 0 (974)、检验斜率的某个子集为 0 (1121)、多元线性回归检验小结 (1227)、试一试！(1260)；h5：检验单个斜率参数是否为 0 (1358)、检验斜率的某个子集是否为 0 (1400) |
| 6.5 偏 R 平方 | 1437 | （无 h3） |
| 6.6 多元回归情形下的失拟检验 | 1469 | （无 h3） |
| 6.7 更多例题 | 1483 | （以 h4 组织例题 6.4/6.5） |
| Software Help 6 | 1714 | Minitab 帮助 6 (1718)、R 帮助 6 (1771) |

- 源 5 个 Example 与 1 个 Definition 全部对应（候选保留编号，用既有四课粗体标签风格而不是新增 theorem 环境）：例 6.1@30、例 6.2@352、定义 6.1@432、例 6.3@460、例 6.4@1485、例 6.5@1601。
- 源 1 个 `callout-note`（6.2 开头 general linear test 的 3 步）与 19 个 `callout-tip` 官方解答全部对应；正文 Note! 提示等也均译出；没有删节。
- 源段落/列表逐段读入；候选**重新列出 6.7 的 10 个变量为无序列表**（源是 div 内换行文字而非 HTML `li`），故 Pandoc 的 `li` 计数 230 而源正文 220；只是排版适配，内容未增加。该差异已核对并解释。
- 无 AI 自创新题/新例/新理论；**除带译者注的 4 个数字格与 TeX 写法修复外，未改动源数学内容**（见 §3）。

### 覆盖计数（源 → 候选）

| 项目 | 源 | 候选 | 结果 |
|---|---:|---:|---|
| 真实标题 h2/h3/h4/h5 | 9/18/30/2 | 9/18/30/2 | 全部对应；源另有 44 个输出伪标题，候选作粗体标签 |
| 表格 | 31 | 31 | 25 个 raw cell 完全相同；6 个差异：4 个数字校订格（见 §3/§5）+ 3 个排版差异（T1 表头粗体、T19 内联数学定界符、T21 粗斜体）——均无未披露的数值改动 |
| 行间公式 display | 85 | 85 | 82 个逐字相同；3 个差异是 **明示的 TeX/文本修复**（≠→\ne、去 `*j*`、修复 D72 分隔符错）；KaTeX displayMode **85/85 解析成功** |
| 行内公式 inline | 584 次 | 605 次（HTML 渲染 600） | 源 token 均有对应（个别仅句读移出数学）；7 个源非法 `\boldsymbol{…}` 写法按译者注合法化；新增者来自源重复段落保留、约 5 个 code-span 内 `$`（不是数学）及 Figure 6.6 译者注中 2 个公式；**605/605 KaTeX 解析成功**，未发现新数学内容 |
| R 代码块 | 6（共 107 行） | 6（共 107 行） | **6/6 逐字相同**；位置 1782–1799、1811–1829、1841–1860、1870–1882、1897–1919、1936–1961 |
| `Show the code` 折叠提示 | 6 | **0** | 6 段代码在，但 details/cue 6→0（P3-02） |
| 教学图片 | 11 `<img>`（10 图 + R 标志） | 11 | 6/6 逐字节等于源/恢复档案；11 个 asset 均在，总 882,568 bytes |
| YouTube 视频 | 5 | 5（链接） | 5 个 URL（含原 `?si=` 参数）、顺序、编号完全一致；视频题注译出 |
| 视频/图 iframe/figure | 16 figure（11 img+5 video） | 11 img + 5 embeds | 无缺 |
| 正文 `<li>`（不含 nav） | 220 | 230（Pandoc） | 仅因 6.7 变量清单从换行段落改为列表；无内容增删 |
| Try It! 标记 | `callout-tip` 19 个 | 20 个 exercise、19 个 solution、20 个 end | 19 个官方解答全部对应；第 20 个有题无答（见 P3-03） |
| 译者注块 | — | 11 | 69、223、469、542、730、842、1203、1396、1529、1557、1671 行 |
| 源非正文链接 | 30（含 9 个 lightbox image href、1 个 file:///） | 候选 26 条 Markdown 链接（21 官方+5 视频）+ 11 本地图片 | 源所有外链/数据/Minitab 目标均保留；`file:///…lesson/8` 改为官方 URL 并注明；数据链接官方绝对化；图片以本地资产替代 lightbox href。19 个唯一 URL 均 HEAD 200；4 个 Minitab 锚点在 live procedures 存在 |

- 实际目视：用 `read_image` 打开并核对了 **10 张教学图**（6.1–6.10）及各自题注/正文。9 张图的题注/内容相符；**Figure 6.6 的 caption/alt 与图面/正文不符，见 §2**。
- 5 个视频只检查 URL/题注/编号并 HEAD 200，没有播放。

## 2. 首轮 P2 问题（已修复并复审）

### L06-REV-01 — Figure 6.6 的 caption/alt 错写为“Hypothesized full model”（首轮 P2；现已 verified）

- **候选定位**：L217 正文 + L221 的图片题注/alt：
  - L217：“下面的平均绩点对身高的图**包含两条估计回归线**——实线是完整模型的估计直线，虚线是简化模型的估计直线：”
  - L221：`![图 6.6：GPA 对学生身高数据的假设完整模型](assets/stat501-l06-fig-reducedandfullgpamodel-1.png)`
- **源定位**：`Lesson06.html` L853 正文（“As you can see, the estimated lines are almost identical.”）；`div#fig-reducedandfullgpamodel` 的 `alt`（L856）与 `figcaption`（L861–862）写 “Hypothesized full model of GPA vs student height data”；同一图注与 Figure 6.2（源 L767–773）完全相同，但图片是 `fig-reducedandfullgpamodel-1.png`，图面实际有两条线。
- **图面证据**（`read_image` 实际打开 `stat501-l06-fig-reducedandfullgpamodel-1.png`）：红色实线标 $\hat y_F = 3.41 - 0.066x$（完整模型）；蓝色虚线标 $\hat y_R = \bar y = 2.972$（简化模型），是两条线；并非单纯 Full model。
- **首轮问题性质**：锁定源自身的图注与 alt 误述了图 6.6（疑似沿用图 6.2 的图注）；首轮候选 L221 照译源图注/alt，且**没有译者注**。这使候选在紧邻 L217 说“两条估计回归线”后，题注又说“假设完整模型”，构成图/文自相矛盾，影响学习者理解与无障碍读者（alt 同错）。按本项目规则，源文错误不应静默照抄，须有简洁校订注。这是首轮 `failed` 的**唯一 P2**。
- **已执行的修复（lead；当前稿）**：保留源图注（未擅改题注/不换图号），在 L221 图片后加 `.remark` 译者注（现 **L223–225**）：“原图注（及替代文本）只称该图为‘假设完整模型’，但图中画有完整模型的红色实线 $\hat{y}_{F}=3.41-0.066x$ 和简化模型的蓝色虚线 $\hat{y}_{R}=\bar{y}=2.972$。上段正文对两条估计回归线的说明与图一致；图注照录原文。”；未改 L217、图片、题注或其他内容。
- **本轮复审**：逐字读取新注——位置、公式、数值与措辞均正确，与 L217 不再矛盾，图注保留；新旧哈希的 Pandoc HTML diff 仅出现一个新增 remark 块（位于图片之后），无其他变化；KaTeX 注中 2 个行内公式解析通过。**L06-REV-01 状态：`verified`（2026-12-24）**。

### 三方向状态（本报告结论）

| 方向 | 状态 | 依据 |
|---|---|---|
| fidelity | **passed_with_minor** | 首轮 P2 L06-REV-01（图 6.6 caption/alt 未加源误注）已在新哈希上 verified；覆盖、表、公式、代码、图、视频、链接完整；余 3 P3 非阻断。 |
| specialist | **passed_with_minor** | 首轮图注误述（P2）已加注并复审 verified；其余数学模型/统计量/代码独立复算通过（§5）；P3 可选。 |
| language | **passed_with_minor** | 中文叙述准确流畅、术语/逻辑/公式与中文混排、题面与解答均无 P0–P2 language 问题；P3 可选润色/alt 提示。 |

**P0=0，P1=0，open P2=0（首轮 1 项已 `verified`），P3=3（open）。** 故整体 **`passed_with_minor`**。

**除首轮已修复并 verified 的 P2 外没有发现其他 P0/P1/P2**：
- 31 表、85 行间公式、584+ 行内公式、6 代码、11 图、5 视频、19 官方解答等覆盖与逐项核验均通过（见下）。
- 4 个数值校订格与全部 TeX 写法修复都有译者注且正确（§3）。
- 未发现新增的数学/统计错误、遗漏题面/解答、错误答案或未披露数字改动。

## 3. 译者注与源文修复核验（逐条）

| 候选行 | 注/修改内容 | 本轮独立判断 |
|---|---|---|
| 223–225 | **本轮 P2 修复新增**：Figure 6.6 caption/alt 误把图说成只有 hypothesized full model；注说明红实线完整模型 $y_F=3.41-0.066x$、蓝虚线简化模型 $y_R=\\bar y=2.972$，图注照录原文 | 通过；见 §2，`verified`；新注位置在图后，与 L217 相符，保留原图注。 |
| 69–71 | 源 link `file:///…/stat501/lesson/8`（本机路径已省略）改为官方第 8 课 URL；删除源正文残留的 `{.unnumbered .unlisted}` | 通过；原 link 确是本地不可用路径（源 L676），`{.unnumbered…}` 确实出现在正文（源 L704）；官方 URL HEAD 200；注明正确、不改变论述。 |
| 469–471 | 源有上标引用标记 [1]、[2] 但无脚注说明；照留标记，不补文献 | 通过；锁定 HTML 中没有对应脚注正文；没有伪造引用。 |
| 542–550 | 多处原 `\boldsymbol{SSR}\boldsymbol{({x}_{3}}| \boldsymbol{{x}_{1})}` 等花括号失配 TeX；写成合法普通 TeX | 通过；源字符串确为失配形式；候选 `\operatorname{SSR}(x_3\mid x_1)` 等含义相同；KaTeX 全解析。此注在正文谓词与公式之后，位置恰当。 |
| 730–732 | 源此处 “more than two, but less than all”（多于两个）与其例 $H_0:\beta_2=\beta_3=0$ 及 6.4 的 “more than one” 不一致；候选按“多于一个”译并说明 | 通过；源 L1729 确为 more than two；源 6.4 处确为 more than one；被说明的是源大语言不一致，非数学改动。 |
| 842–844 | 源 6.3 第 8 题官方解答把模型写成 `SSE($X_1$,$X_2$,$X_2$)`（应快 $X_1,X_2,X_3$）；照录下标并注 | 通过；源文本确有该下标笔误；数值 16197−13322=2875 正确；未伪造/替换官方解答。 |
| 1203–1205 | 6.4 表 16：源 Area Seq MS 0.63492、X2 Seq SS 0.3143；按 SS/df 与 F 值订正为 0.62492、0.31453 | 通过；独立复算（官方 `coolhearts.txt`）Area Seq SS/MS=0.624924、X2 Seq SS=0.314534、X3=0.019814，F/相邻正文一致；源原值确为 0.63492/0.3143。两格订正正确，注披露充分。 |
| 1396–1399 | 源 D72 `\[F-statistic=...384.32$, which is...19.60^{2}\]` 分隔符写错；候选拆成行间公式并译为正文 | 通过；源确为错位 delimiter；$19.60^2=384.16$，与 384.32 的差因 t 只保留两位小数，注说明正确；公式主体数值未改。 |
| 1529–1531 | 6.4 Age T-Value 源 -.343，候选改 -3.43 并注 | 通过；官方 `peru.txt` 全模型复算 t(Age)=-3.42515，-1.121/.327=-3.428；p≈0.002 相符。只改该格。 |
| 1557–1559 | 例 6.4 两段同样文字与同一组假设在源中重复印两遍；候选保留两遍 | 通过；源文本确实连续两遍（HTML 纯文本可对）；候选未删，正确。 |
| 1671–1673 | 6.5 LeftArm Seq MS 源 590214，候选订正 590.214 并注 | 通过；官方 `Physical.txt`：LeftArm Seq SS/MS=590.214、同表 Seq SS 590.21、F=127.78（590.214/4.619），源确为 590214。只改该格。 |

- 旧数学审校里其他未注的“原表数字矛盾”？独立扫描全部 7 个 Minitab ANOVA（Adj/Seq 表）与 8 个系数表：除了上述 4 个已注订正格和已被源文/候选注说明的常规舍入（例如 Physical 表 29 `nose` Seq SS 0.43 与 Seq MS 0.427 为不同显示精度）之外，没有发现新的内部不一致。 
- 4 个“数值校订格”合计：Table 16 两格、Table 24 一格、Table 30 一格，全部**验证正确**，注都说明了源值、复算依据、只改哪格且其余照原文；符合“原源错误留简洁校订注且不静默改”的要求。
- 3 个 TeX 修复（显示/行内）均不改变数学语义，KaTeX 全解析。

## 4. 其他 P3 观察（不单独阻断；当前仍未解决）

| ID | P3 内容 | 证据与建议 |
|---|---|---|
| L06-REV-02 | 源 6 个 `Show the code` 折叠提示未保留：候选 6 段代码前无“显示代码”提示。 | 源 6 个 `<details><summary>Show the code</summary>`；候选 6 个代码块逐字一致但 details/“显示代码”计数 6→0。建议在 6 个围栏前各加一行“显示代码”（同已公开课惯例）；代码不动。 |
| L06-REV-03 | 第 20 个“有题无官方解答”的 Try It 末段被加了 exercise 标记但无 solution。 | 源 6.4 Try It 在 19 个官方 Tip/Solution 后还有一段“Note that the sequential mean square… Use Minitab output to calculate… Answer the researcher's question…”（源 L2999），候选 L1432–1435 用 `courseforge:exercise` 标成题、未伪造官方答案。该段是真正可计算的问题，不是单纯提示；本审阅认为可接受。若严格按 TEAM-CONTENT-GUIDE 的“无官方解答不用硬造 exercise 注释”，可改为普通段落；不影响数学。 |
| L06-REV-04 | 其余源图注（6.3/6.5/6.7）较泛，只写 “mortality vs latitude”；候选 alt 沿用译题注，未使用源 alt 中 “Hypothesized full model…” / “Full and reduced model…” 的说明。 | 源 caption/alt 对照（fig 6.7 alt 明确写 Full and reduced model；6.3/6.5 alt 写 Hypothesized/Reduced）。不是错述（图 6.7 图中确实两条线、正文正确），但无障碍/清晰度不如原 alt；建议若维护者可接受，可将 alt 改译源 alt，或在 6.6 的注中一并提醒。非阻断。 |

**其他核验（未发现问题）**：
- 19 个官方解答与题面对应（19 个 `courseforge:solution`；全部 `provenance=official`）；ID 唯一 `lesson-06-ex-01`…`ex-20`；每个 exercise 有对应 end；无 AI 解答。
- 5 个视频（Video 6.1–6.5）标题、URL、顺序和 `?si=` 原参数在；10 张图均有编号、R 标志无编号；图注/图号保留源编号，无编造图号。
- 源 6.7 的变量表用换行字段而非列表；候选转为 10 项列表是格式适配，非内容增删（li 220→230 即此）。
- 题面的 “$\alpha=0.05$”、各 F/t 数值、$p$ 值、结论句（poly) 均与复算一致（§5）。
- 没有发现新增 T 统计量/自由度错误、符号方向、矩阵维数表述错误；MX 等术语沿用既有四课；中文流畅、首次术语括注充分；无未译的正文句子。

## 5. 独立数值复算（官方数据；完整输出 `evidence/B1-L06/independent-recompute.txt`）

数据由 official `https://online.stat.psu.edu/stat501/Data_files/` 下载到 `evidence/B1-L06/data/`（8 个文件：coolhearts, heightgpa, skincancer, alcoholarm, allentest, sugarbeets, peru, Physical）。Python 3.14.6、numpy 2.5.5、scipy 1.18.1；本轮自写脚本，未使用作者/旧数学审校的复算结论。关键结果：

| 例/模型 | 独立复算结果与候选/源对照 |
|---|---|
| 6.1/6.4 Cool hearts（n=32） | 全模型 β=(−0.13454, 0.61265, −0.24348, −0.06566)，SE=(0.104,0.107,0.0623,0.0651)，t=(−1.29,5.72,−3.91,−1.01)，SSE=0.5449、SSTO=1.5042、MSE=0.01946、F=16.431；Area-only SSE=0.87926；partial F(X2,X3|Area)=8.59018，p=0.001233。Type I Seq SS=(Area 0.624924, X2 0.314534, X3 0.019814)。全部与候选/源（含订正 T16 两格）一致；t(Area)^2=32.7536=F。 |
| 6.2 heightgpa（n=35） | gpa~height：SSE=9.7055、SSTO=9.7331、F=0.0940、p=0.7613；与源。 |
| 6.2 skincancer（n=49） | Mort~Lat：SSE=17173.07、SSTO=53637.27、F=99.797、p≈3.3e−13；与源 F=99.8、P=0.000。 |
| 6.2 alcoholarm（n=50） | strength~alcohol：SSE=720.2749、SSTO=1224.3152、F=33.59、p≈5.1e−7；与源。 |
| 6.3 allentest（n=69） | SSTO=43.04957；Vocab-only SSE=40.359、SSR=2.6906；Vocab+SDMT SSE=31.2717；SDMT-only SSE=31.3697；full(Abstract) SSE=30.7487、SSR=12.3009；按 SDMT→Vocab→Abstract 的 Seq SS=11.67989、0.097945、0.52303（与表对）。**纵使按 Vocab→SDMT 顺序，Seq SS=2.6906 与 9.0872 也吻合**（表中 Adj 代表最后项）。 |
| 6.4 sugarbeets（n=30） | x2=1(treat1), x3=1(treat2)：β=(84.988, 1.30879, −2.42636, −2.34561)，SE=(5.778,0.0668,2.887,2.880)，t(Nit)=19.604；SSE=1078.007、SSTO=17117.5、MSE=41.4618、F=128.95。t(Nit)^2=384.3175（源近似384.32/384.16由舍入）；partial F(x2,x3|Nit)=0.45749，p=0.6379（源 .46/.636），Nit|x2,x3 F=384.318。与候选/源解答一致（数值末位差为舍入）。 |
| 6.4 peru 例 6.4（n=39） | 全模型 SSE=2172.584、SSTO=6531.4359、R²=66.737%、adj=56.413%、F=6.465；Age β=−1.12144、SE=.3274、t=−3.42515（即 −3.43）、p=.00185。仅含 Age/Years/FracLife/Weight 的简化模型 SSE=2629.708；GLF F=1.2203523、p=0.324729（源约 .325/0.32 取整可对；候选写0.325，吻合）。候选表 24 的 -3.43 正确。 |
| 6.4 Physical 例 6.5（n=55） | 全模型 SSE=238.354、SSTO=1054.7455、MSE=4.76707、F=42.814；β=(18.503, .80205, .9973, .08052, −.1474)，t≈(2.36,4.70,6.14,0.54,−0.30)。简化(LeftArm+LeftFoot) SSE=240.183、F=88.177。Seq SS (LeftArm,LeftFoot,HeadCirc,nose)=590.214、224.349、1.402、0.427（与 Table 29 及 T30 订正 590.214 对）；LeftFoot-only SSE=347.3257；full vs reduced F=0.1918253、p=0.82606；partial R²(LeftArm|LeftFoot)=0.3084802。 |
| 6.7 其余 R 帮助代码注释 | 代码内按舍入 SSE 手算的 F=0.1919446/p=.8259579、partial R²=.3084962 与全精度值的微差属舍入（对照候选/源），不是数学错误。 |

- 自动扫描 7 个 ANOVA 与 8 个系数表后，**未发现任何未解释的 SS/MS/F/T 内部不一致**。源中的 `nose` Seq SS .43 与 MS .427 只是 2 位与 3 位显示的舍入差，正确。
- 未运行 R/Minitab。与 C 类代码相关的输出仅以全精度 OLS 复算验证；未验证 R `lm`/`car::Anova` 在特定版本下的实际打印输出。R 环境不可用（无 Rscript；Windows 的 r 可能是别名等）及 Minitab 不可用，已披露。

## 6. 代码块分级（逐块）

6 个代码块全在 R Help 6（均为 R 围栏，共 107 行），与锁定源 6 个 `<pre>` **逐字相同**；无 A/B 代码块。本报告定为 **C 类软件参考**：教学对象是模型比较、一般线性 F 检验、顺序平方和与偏 R²/失拟的统计理论；这些代码是学生在 R 中照做这些步骤的软件帮助示例，不是必须实现的算法/核心实验，也不是辅助模拟。C 分类不豁免数学/数值核对：相关的 key outputs 已用 Python 按官方数据复算。

| 块 | 候选行 | 作用/说明 | 级别 | 核查方式与结论 |
|---|---|---|---|---|
| C1 | L1782–1799 | Rabbit 例：`coolhearts` load、`lm(Infarc~Area+X2+X3)`、`Anova`、`pf`、`5.723^2`、reduced model、`anova`、partial F | C | 逐字等于源；未实跑 R；beta/t/F/partial F/Seq SS 独立复算相符（§5）。 |
| C2 | L1811–1829 | Student height/GPA：gpa~height 模型与 anova | C | 逐字等于源；未实跑；SSE/F/p 复算相符。 |
| C3 | L1841–1860 | Skin cancer：Mort~Lat 模型与 anova | C | 逐字等于源；未实跑；SSE/F 复算相符。 |
| C4 | L1870–1882 | Alcoholism and muscle strength：strength~alcohol 模型与 anova | C | 逐字等于源；未实跑；SSE/F 复算相符。 |
| C5 | L1897–1919 | Allen cognitive level：ACL~SDMT+Vocab 顺序模型、`anova`、Anova、partial F | C | 逐字等于源；未实跑；Seq SS/SSE/系数复算相符。 |
| C6 | L1936–1961 | Rabbit revisited：完整/简化、Lack of Fit、`Anova`、partial F、partial R² | C | 逐字等于源；未实跑；F=8.59、partial R²等的数值关系复算相符；代码中的校正表数无影响。 |

- Minitab 帮助部分的输出行是 C 类软件操作参考，不是代码块；保留菜单路径/字段名；未实跑。 

## 7. 实际静态检查结果

1. **master 库 `courseforge check`（修订后最终态）**：exit code **0**，`ok:true`，**0 errors / 0 warnings**。首轮时库级检查仍因其他章节缺失为 exit1，本次复审时其他章已补齐，因此最终全库静态检查通过。原始 `evidence/B1-L06/indep-check.json`，stderr 空。
2. **独立 L06 隔离检查**（reviewer 工具，非 master 门禁）：候选库临时 fixture 仅保留 lesson-06 与 `stat501-l06-*` 资产，裁剪 plan.chapters 后同 CLI → exit 0、`ok:true, errors:0, warnings:0`。`indep-check-isolated.json`；fixture 已删除。仅作补充。
3. **Pandoc 3.9 结构渲染**：`pandoc -f markdown -t html5 -s --mathjax` exit 0、stderr 空；`indep-render.html` 有 11 img、31 table、6 pre、11 remark div、85 display math、600 inline math（605 regex 中包含 5 处 inline-code 中引用的 `$…$`，非数学）、230 li（源 220；差异是 6.7 的 10 个 variable list 项）。未报错。不是 CourseForge 正式构建（环境 pandoc3.9、无 pandoc-crossref，所需工具链不同）。
4. **KaTeX**：候选 85/85 display（displayMode）与 605/605 inline 全部解析成功（pandoc HTML 验证与文本核比）。`katex-parse-check.txt`。
5. **资产**：11 个 L06 asset 与锁定源/恢复档案逐字节匹配；总共 882,568 bytes。副本一一对应检查见 `indep-asset-check.json`。`stat501-l06-*`包含 10 图和 Rlogo（源 `assets/Rlogo.png` 与 `assets/college_coeffic_output_02.png` 均对）。 
6. **链接**：19 个唯一 URL HEAD 200（数据、Minitab procedures anchors、官方教案 lesson/8、5 YouTube）；4 个 Minitab 锚点在 live page 存在（`indep-links-check.txt`）。源本地 `file:///…` 已被官方 URL 取代并注明。源图片 lightbox href 转为本地 asset 引用（合理适配）。
7. **源与候选哈希**：见文首与 JSON；任何后续修改使本报告失效，需重审新哈希。本报告未写 `reviews.yaml`，未写 approval/Published/latest，未 commit/push/deploy。

## 8. 限制 / 尚未完成 / 供复审

- **结论绑定当前 sha `51ee6a5e…`**。首轮 failed 仅对旧哈希 `ce9ac4ca…` 有效；lead 修订后本复审已重新绑定新哈希。若再次改正文需再重审。
- **未运行**：R、Minitab、CourseForge 正式 PDF/A4 或最终网页构建未运行；未进行正式页面级视觉检查或整书终审。仅做锁定源对读、数据 OLS、KaTeX、Pandoc 3.9 结构、read_image 图目视。C 类代码不因未实跑而豁免数字核对；已用 OLS 独立复算；R 包/版本当前行为未测。
- **图**：10 张教学 PNG 已用 read_image 实际目视；首轮发现 6.6 图注错误，现已在 L223–225 加注说明（verified）；其他图题注/内容相符。5 个视频仅 URLs/题注/HEAD 检查，未播放。图 6.7 等图注比较泛、alt 未保留源更具体英文描述，属 P3（L06-REV-04）。 
- **文本**：6.7 变量清单由源换行段改为 10 项列表（li 220→230）是排版；未发现内容丢失。 
- **R 帮助舍入值**：源 R 代码注释中的 F=0.1919446、p=.8259579、partial R²=.3084962 与全精度 OLS 的 .1918253/.8260557/.3084802 有微差，源于代码用舍入 SSE 手算；保留源文，已披露，非错误。 
- **P3 未强改**：L06-REV-02/03/04 是可选/非阻断，仍 open；本轮复审已按新哈希完成，P3 可择机处理。 
- **背景材料**：作者自查 B1-L06.md 与本轮 evidence 中作者脚本仅作对照；作者自查不是本轮独立通过。源 `Lesson06.html` 与 live 一致；源==lock 已核对。
- **其他未做**：未执行 `courseforge build`/未产出预览；未核查整书术语/交叉引用/许可逐项（本轮只做单章三向审阅）；只验证候选全章，未做全书关联。

## 9. 证据索引（均在 `work/iterlight-2.8/evidence/B1-L06/`）

- `indep-headings.txt` — 候选真实 headings 行号。
- `source-parsed.json`、`manuscript-parsed.json`、`counts-comparison.json`、`verify-l06-run.txt`、`verify_l06.py` — 独立解析/计数/表/公式/代码/图/iframe；显示源/候选差异清单；`verify_l06.py` 可重跑。
- `source-pandoc.md`/`source-main.html`、`source-pandoc.err.txt` — 锁定 HTML 只读抽取（非教材内容）。
- `independent_recompute.py`、`independent-recompute.txt`、`data/*.txt`（8 官方数据）— 独立 OLS 复算。
- `katex-parse-check.txt`、`indep-render.html`、`indep-render.err.txt`、`indep-render-counts.json` — pandoc/KaTeX 结构检查。
- `indep-check.json`/`indep-check.err.txt`、`indep-check-isolated.json` — master 与隔离 CLI 检查（exit1 master 全为别章缺；隔离 ok）。
- `indep-asset-check.json`、`indep-urls.txt`、`indep-links-check.txt` — 资产 SHA、URL 与 HTTP 结果。
- `review-l06.json`（与 `reviews/final/lesson-06.json` 同内容，新 hash 的通过结果）— 机器可读最终审阅。
- `review-l06-failed-ce9a.json`、`B1-L06-review-failed-ce9a.md` — 首轮 `failed`（旧 hash ce9a）归档；`indep-render-before-fix.html` — 首轮渲染；与本轮 `indep-render.html` diff 仅 Figure 6.6 后新增 remark。
- `review-l06-passed-51ee.json` — 本轮通过 JSON 的留档副本（与最终 JSON 同内容）。

**最终结论：`passed_with_minor`。** 当前稿（sha `51ee6a5e…`，106,903 bytes，1,961 行）通过；首轮唯一 P2（Figure 6.6 caption/alt 误述）已按 lead 约定以 L223–225 译者注修复，本轮已在该新哈希上 verified。其余覆盖、公式、表格、代码、11 图、5 视频、19 个官方解答均经独立核对；仅有 3 项已披露 P3 open（非阻断）。无 P0/P1/open P2；无批准/发布授权。
