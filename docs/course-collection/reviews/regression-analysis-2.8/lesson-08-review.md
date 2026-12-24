# B1-L08 独立三方向审阅报告（第 8 课 分类预测变量）

- 候选正文：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-08/manuscript.md`
- **当前正文**：106,295 bytes / 1,695 行；SHA-256 `1cdb9a5b3be2843297c1cff95eb79aa55d75ce3f2a4c9344d2509fe2b98c760f`（审阅前后均以实际文件复算）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson08.html`；284,385 bytes；SHA-256 `fa59b42fdcb501730468dc8468a9f05356e08d4311265c1342520cbad80bc960`。2026-12-24 live 副本 `research/live-html-2026-12-24/Lesson08.html` 与锁定源逐字节相同。
- **审阅者**：`evidence-privacy`（非本单元作者 `content-l08`，也非 lead）。审阅日期：2026-12-24（Asia/Shanghai）。`scope: full_chapter`。
- **方向**：fidelity / specialist / language 均**通过（passed_with_minor）**。审查基于当前完整正文、锁定源全文、官方数据独立复算、独立结构解析与逐条人工核对；**未改动 manuscript、批准、发布或 latest，未 commit/push/deploy**。

**结论：P0=0，P1=0，open P2=0，P3=7（全部 open，非阻断）。**
当前候选的原文覆盖、标题、表格、图、视频、公式、代码、Try It 题解、译者注与关键统计量均核对；没有发现未解决的 P0–P2 或错误答案。余下是可选文字/呈现/舍入说明改进。

## 1. 独立性、方法与实际运行

- 作者自查 `work/iterlight-2.8/reviews/B1-L08.md` 只作背景线索，不充当通过依据。本报告的结构计数、表格/代码/图/公式对照和数值复算均未复制作者的自查结论。
- 独立读取锁定 `Lesson08.html` 的 `main#quarto-document-content`（排除导航/侧栏/TOC），用 BeautifulSoup DOM 计数；用自写 `review_structure_audit.py` 对照候选 Markdown；用 Pandoc 3.9 另生成候选 AST（`review-pandoc-ast.json`）核对表格、公式与代码块；用 `review_math_audit.py` 做源/候选公式归一化对照。
- 独立数值复算：使用环境 `ml` 的 Python 3.10.20（numpy 2.2.6、pandas 2.3.3、scipy 1.15.3）运行自写 `review_recompute.py`；数据为官方 `Data_files` 副本，我先逐项独立 HTTP GET 比对字节与 SHA-256（`review-live-data-check.txt`），并使用 `birthsmokers.txt` 等的全部记录。另独立拟合 `Lesson8Ex1.txt`/`Lesson8Ex2.txt`。未使用作者 `recompute.py` 的结果作判断。
- 本次实际运行的报告文件均在本目录 `work/iterlight-2.8/evidence/B1-L08/`：`review-structure-audit.json`、`review-math-audit.json`、`review-recompute-output.txt`、`review-live-data-check.txt`、`review-extra-examples.txt`、`review-table-text-diff.txt`、`review-english-residue.txt`。
- **没有 Rscript、R 或 Minitab 可用**；5 个代码块均未在本次审阅实际执行（4 个 R 帮助代码 + 1 个 R 控制台输出），但代码与源逐字相同，关键统计量用 Python 独立复算。未做 CourseForge 正式构建、PDF/网页目检或人工看全部图片（图哈希/路径/编号/题注已核）。

## 2. 全章覆盖（source vs candidate）

### 2.1 结构与资源计数（独立 DOM / Markdown / AST 对照）

| 项目 | 源 | 候选 | 结果 |
| --- | ---: | ---: | --- |
| h2 | 12 | 12 | 12/12，顺序与内容对应；含 Overview、8.1–8.10、Software Help 8 |
| h3 | 15 | 15 | 15/15；含 Objectives、3 个 Try It 标题、两段优势及软件帮助子标题 |
| h4 | 52 | 51 | 唯一差异：Lead Moss Try It 官方解答内的 `Analysis of Variance` 在候选 L926 改为加粗 `**方差分析**`；其内容与表 29 完整。属已披露的习题结构归一，非内容遗漏 |
| GFM 表 | 39 | 39 | 每张表的行数、单元格数及数字 token 多重集相等；逐表 39/39 numbers_equal；本审阅数字正则口径源/候选各 454 个 token，完全一致 |
| 教学图 + R 标志 | 24 幅编号图 + `assets/Rlogo.png` = 25 | 25 | 25/25 路径存在；源图像目录/文件与候选资产 SHA-256 一一相同；顺序、图号 8.1–8.24 与 R 标志对应；图号错配 0 |
| YouTube/视频 | 16 | 16 | 16 个原始 embed URL 逐项相等且顺序一致；无新增/替换视频 |
| 围栏代码块/`pre` | 5 | 5 | 5/5 逐字相同（`equal_exact=True`，含尾换行与缩进；长度分别 618/1144/1755/1644/503 字符）；候选 1 个 `text`、4 个 `r` |
| “Show the code” details | 4 | 4 个“显示代码” | 4/4 保留（候选 L1484、1543、1616、1673） |
| Try It 容器/题 | 3 个 `.tryit` 容器 | 3 个“试一试！”h3 → 10 个 `exercise` 注释 | 题面与官方解答逐小问对应；源 1 个 hint + 10 个 Solution → 候选 1 个 `courseforge:hint` + 10 个 `solution`；`end` 10 个；无 `ai_reference` |
| “完整推导（文本版）” tip | 4 | 4 个 blockquote | 候选 L183、211、219、240；公式/文字逐式保留 |
| callout-caution / 旁注 | 2 | 2 个 blockquote | 候选 L1006“旁注”、L1299“软件说明” |
| 译者注（`.remark`） | — | 16 | 行号 201、268、305、385、462、521、649、685、717、806、943、1010、1175、1323、1411、1465；逐条核验见 §4 |
| 源 `<mark>` 高亮 | 23 | 0 | 仅呈现强调移除，相关文字/数值/公式均在；见 P3 L08-REV-06 |

源 `main` 共解析到 340 个 `span.math`（289 inline + 51 display）、39 tables、25 img、16 iframe、5 pre、4 details、3 tryit、15 callout-tip（4 完整推导 + 1 hint + 10 solution）、2 callout-caution、10 example、23 mark；与候选 AST 的 39 Table、25 Image、5 CodeBlock、78 Header（12 h2+15 h3+51 h4）对应。

### 2.2 h2/h3 对应

源 12 个 h2 顺序为：Overview、8.1–8.10、Software Help 8；候选行号分别为 **L1、27、128、295、468、600、653、947、1096、1256、1415、1421**，逐项对应。源 15 个 h3 与候选 **L9、90、228、278、299、416、420、433、475、537、859、949、1179、1425、1469** 顺序对应；未发现漏节、合并或重排。逐 h2 内容（含 10 个 Example、全部软件输出、Try It 与帮助）在 §5 与 §6 给出方法与核验。

### 2.3 h4 差异说明

源 h4 #51 是 Try It（Lead Moss，4 小问）官方解答中的 `Analysis of Variance`；候选为保持习题答案块结构，在 L926 改为 `**方差分析**`（非 `####`），其后的 ANOVA 表 L928–937 完整。因此源 52 h4 → 候选 51 h4。其余 51 个 h4（软件输出伪标题、两段软件帮助子标题）逐项对应；不把软件伪标题当作学习小节。该差异已在作者自查披露，且没有内容缺漏，本审阅不将其列为内容阻断。

### 2.4 表格、图、视频、链接

- 39 张表逐表的行数/单元格数全部一致；数字 token 逐表集合相等。除 17、23、24 三张说明性表/表头按原文译为中文外，其余表格文本逐格相同（仅数学 `\(...\)` 与 `$...$` 的定界符差别；见 `review-table-text-diff.txt`）。源表 21 的 `-143.100` 与表 39 的 `-3.218.` 等原样保留并在译者注说明。
- 25 个图片引用：源 `Lesson08_files/figure-html/*.png` → 候选 `assets/stat501-l08-*.png`；`assets/IE_PP_output_01.png`、`PW_PP_output_01/02.png` 与 `Rlogo.png` 同样按来源命名。我的脚本逐文件比对 SHA-256，25/25 相等（源 archive 或锁定源中的 `assets/Rlogo.png`）；所有候选路径存在。图号/顺序按源正确；图注均为对应源 Fig 8.x 的中文译注。候选 alt 使用译后图注而非源较详细 alt（审阅只记录，见 L08-REV-07）。
- 16 个视频 URL 完全相等且顺序相同；候选统一为 `[视频 8.x：中文题注](原 embed URL)`，无视频增删。
- 链接：9 个 `Data_files` 官方链接与 5 个 Minitab 流程锚点全部保留，16 个 YouTube URL 保留；相对链接改为同域官方绝对 URL，未换第三方来源。源内 2 个 `#cb2-*` 页面复制 UI 链接、2 个 breadcrumb 导航链接不属于正文内容，无需保留。2026-12-24 独立 GET 显示 8 个 Data_files 与源/本地数据哈希一致；`birthsmokers02.txt` 仍 302/重定向至 STAT 501 课程首页（82,139-byte HTML），候选 L303 保留原链接，L305 注已准确说明。

## 3. 公式与独立数值复算

### 3.1 公式覆盖

源 340 个数学 span（289 inline + 51 display）；候选 390 个 Math 节点（329 inline + 61 display，其中 34 个位于 16 条译者注内，正文 356 个）。本审阅独立实现归一化匹配（去空白、统一 delimiters/`\dfrac`→`\frac`、`≤/×/α`、去掉 `\left/\right` 与 TeX 间距、标签通配等）：**325/340** 个源公式有归一化对应；15 个未直接匹配项逐条人工核对均为句点/括号移到式外、把 `\text{is}`/`\text{and}`/标签改中/拆成两个数学段等形态差异，没有公式丢失或数学含义改变（详见 `review-math-audit.json` 与 `review-math-audit-console.txt`）。源 9 个 inline `align` 变为 display 等差异属于排版/呈现，内容完整。

### 3.2 官方数据独立复算（实际运行 `review_recompute.py`）

数据完整性：先独立 GET 9 个官方 Data_files URL 并与本地副本/字节哈希比对，9/9 哈希一致；`birthsmokers02` 的 302 首页重定向属实。`leadmoss.txt` 无表头，按 70 行 3 列读取；`infectionrisk` 原始 113 行，`Stay<=14` 和 `Stay<14` 均为 111 行，无 Stay==14 观测。以下均为未舍入 OLS（numpy/scipy）结果，与源/候选显示值的对应：

| 模型/核验 | 独立复算（关键值） | 与源/候选对照 |
| --- | --- | --- |
| birthsmokers 全模型 n=32 | β=(-2389.573, 143.1003, -244.5440)，SE=(349.206, 9.12812, 41.9818)，t=(-6.8429, 15.6769, -5.8250)；SSE=387069.83，SST=3735789.5，F=125.446，R²=0.89639；t(0.975,29)=2.04523；Smoke CI=(-330.406,-158.682) | 与表 1–5、8.1/8.2、L272–276 一致 |
| 全模型 Gest=38 预测 | Smoke=1：Fit 2803.69，SE Fit 30.8496，CI (2740.60,2866.79)，PI (2559.13,3048.26)；Smoke=0：3048.24，28.9051，CI (2989.12,3107.36)，PI (2804.67,3291.81) | 表 7–10、L345/370 宽度 126.2/118.2 一致 |
| 分组 n=16 | Nonsmokers：β=(-2546.138, 147.2069)，SE=(457.293, 11.9741)，t=(-5.5678, 12.2938)，Gest=38 Fit 3047.72（CI 宽 114.9）；Smokers：β=(-2474.564, 139.028749)，SE=(553.972, 14.1134)，t=(-4.46694, 9.85085)，Gest=38 Fit 2808.53（CI 宽 153.6） | 表 11–16、L360–399 一致；Split Smokers 的 T=-4.447 见 P3 L08-REV-02 |
| depression 全交互 n=36 | β=(6.21138,1.03339,41.3042,22.7068,-0.702884,-0.509707)；SSE=462.147738，df=30，MSE=15.4049246，F=64.0425，R²=0.91434；Type I SS（age,x2,x3,agex2,agex3）=(3424.4318,803.8045,1.1890,375.0025,328.4245) | 表 25/27、L735–857 一致；源 age DF=5 的校验见 §4 |
| depression 偏 F | 第一题 F(4,30)=24.47952（p=4.458e-9）；第二题 F(2,30)=22.83124（p=9.411e-7）；源按显示舍入中间量给 24.49/22.84、P<0.001 | 结论一致；见 L08-REV-03 的舍入说明 |
| leadmoss n=70 | β=(2.384866,0.00180865,3.201458,-0.00132625)；SSE=1738.0823，SST=1758.3209，F=0.25617，p=0.85667 | 表 29、L939/943–944 一致（p=0.857） |
| realestate n=521 | 截距 -3.217549（SE 30.085，t -0.10695，p 0.914871）；SqFeet 104.9021（6.6613，p 6.96e-11）；Air -78.8678（-2.4146，p 0.01610）；交互 55.8877（3.37084，p 0.0008054） | 表 39、L1292–1324 一致；`-3.218.` 句点有注 |
| infectionrisk Stay≤14 n=111 | 全模型 β=(-2.134258,0.505394,0.0175867,0.1712839,0.0954610,1.057835)；SSE=112.713908，df=105，R²=0.41980，F=15.1946（p=3.243e-11）；reduced SSE=123.56246（df108），F=3.36870（p=0.02135）；i4-only SSE=113.11340（df107），F=0.186076（p=0.83048）；I1,I2,I3 参数化 SSE 同为 112.713908 | R 输出 L1364–1376、L1386–1409 一致；p=0.021/0.831 为显示舍入 |
| shipment n=10 | β=(3.213926,0.038459924,-0.024773354)，SE=(0.17857,0.000955,0.001646)；x1=125/250/400 预测 8.02142/12.8289/14.8819；x1 无 250 观测；两段在 250 值相同 | 表 36–38、L1226–1252 一致（12.8290 为源用舍入系数计算） |
| Lesson8Ex1（8.6） | 加性 SSE=49.74329，全交互 SSE=48.06570；交互项偏 F(2,44)=0.76785，p=0.47013（不显著）；两个加性截距对比显著 | 与 L1258 “高、不显著 p 值”一致 |
| Lesson8Ex2（8.7） | 加性 SSE=73.71184，全交互 SSE=53.81661；交互项偏 F(2,44)=8.13308，p=0.000987（显著） | 与 L1262 “低、显著 p 值”一致 |

- 不能独立重算：8.8 例 8.5 的水泥/混凝土数据（源未给 Data_files，截图/输出中无原始数据）；8.7 的 contrived 数据（源未给数据，仅图/输出）；8.6 中 16 名吸烟者的 T=-4.447 与后文 -4.47 的源表 discrepancy 已由实际 OLS 显示 -4.46694；8.8 的 8.160 vs 8.168 缺数据，不能判定哪个值源意，但候选已照录并说明不一致。以上均如实列为未核实边界。

## 4. 16 条译者注与源文问题逐条独立核验

| 候选行/注 | 源文问题/依据（源定位） | 独立判断 |
| --- | --- | --- |
| L201（8.2） | source-extracted L235 `\beta_1 x_{11}`；下一行是 x_{i1} | 正确；源句确为 x_{11}，候选照录并注；不影响推导 |
| L268（8.2） | 源第二个 h4 "Model Summary" 下是 Term/Coef/SE/T/P/VIF 系数表（source-extracted L320–345） | 正确；源标题确与内容不符，候选保留标题并说明 |
| L305（8.3） | source-extracted L396/L534–537 的 `birthsmokers02.txt`；独立 GET 302 到 stat501 首页 HTML 82139 bytes | 正确；当前链接仍非数据文件；未替换第三方；用 birthsmokers.txt 复核 32 条记录可行 |
| L385（8.3） | 源 L527–534：系数表 Gest_1=139.0、方程 139.2；后文方程 139.0 | 正确；16 名吸烟者 OLS 斜率 139.028749（显示 139.0）；139.2 为源笔误 |
| L462（8.3） | source-extracted L661 后一个假设写成 H0 | 正确；同句前一个 H0 及 8.2 的 H_A 可证，候选照录 |
| L521（8.4） | source-extracted L717 Gest 行 `-143.100`，但 t=15.68、SE=9.128；上方方程/另表为 +143.100 | 正确；n=32 全模型 OLS 的 Gest=+143.1003（SE 9.128，t 15.68）；负号是源表笔误 |
| L649（8.5） | source-extracted L881/L885 两次相同的一般式；未代入具体函数 | 正确；源确重复，候选保留并注 |
| L685（8.6） | source-extracted L925 第一个交互项 `x_i x_{i2}` | 正确；模型式应为 x_{i1}x_{i2}；候选保留 |
| L717（8.6） | source-extracted L955 `f_1(x_1)+f_1(x_1)+...` | 正确；第二项按 8.5 additive 定义应为 f_2(x_2)；候选保留 |
| L806（8.6） | 源 L1052–1058/L1108–1114：age 行 DF=5，但 Regression DF=5、模型有 5 项；X2/x3/agex2/agex3 的 df 和为 4 | 正确；独立 OLS: age Type I SS=3424.4318（1 df），MSE=15.40492，F=222.2946；候选注的数学依据成立（15.40 的显示舍入小问题见 L08-REV-03） |
| L943（8.6 Lead Moss） | source-extracted L1267 "since the model is statistically significant" 与同解答开头 p=0.857 及 ANOVA 表矛盾 | 正确；独立 n=70、全模型 p=0.85667（F=0.25617），不显著；译按结果加“不”并说明 |
| L1010（8.7） | source-extracted L1368：估计方程 x 系数写成 −0.009；第二句 Group=0 但用 1.015×1=6.165 | 正确；同节输出方程/系数表/ANOVA 均为 +0.009；候选照录两个矛盾并加注 |
| L1175（8.8） | 源 L1541 常数 8.160，L1581 方程 8.168；源 L1515 "comprehensive strength"（其他处 compressive） | 正确；两数值确实不一致、拼写确为源误；不能重算哪个截距为真，候选未擅自改数 |
| L1323（8.9 例 8.9） | source-extracted L1745 `-3.218.` 末尾句点 | 正确；n=521 OLS 截距 -3.217549，SE 30.085，t -0.10695，p 0.914871；其余系数同表 |
| L1411（8.9 例 8.10） | source-extracted L1869 全模型写 I1,I2,I3；前文为 I2,I3,I4 | 正确；独立复算 I1,I2,I3 参数化 SSE=112.713908、df=105 同前；按该参数 β3=β4=0 保留 I3 而非 I4，注中判断准确 |
| L1465（软件帮助） | source-extracted L1959 `Stay <` 后 14 被 HTML 编成有序列表；正文 L1792 用 ≤14、n=111 | 正确；独立 GET data 显示 Stay<14 与 ≤14 均 111 行（无 Stay=14）；候选正文保留帮助 `< 14` 并说明 |

除上述源问题外，我还核对：**16 条译者注均面向学习者、没有内部返工/Agent 日志/私有路径/候选状态或凭据**；它们引用的 More/Less 关系、公式/label 改动不改变数值或结论。没有发现译者注中的错误数值或未标明的新增定理/例子。未单独加注但按中文句法正常处理的小行文（例如源 "A scatter plot … suggest" 的语法）不构成数学/结论变化。

## 5. 代码块 A/B/C 审查（逐块）

本课代码仅出现在软件输出与软件帮助；数学/统计理论是教学对象，代码本身不是核心实现对象。按 `review.md` 与既有 lesson-05 先例，5 块均为 **C（软件参考/输出）**；没有 A/B 块。C 分类不豁免数学、来源与图/表审查。无 Rscript/R/Minitab 可执行环境，本次没有伪称已运行。

| 候选行 | 作用/证据 | 等级 | 独立 verification/result |
| --- | --- | --- | --- |
| L1363–1376 | `text` 围栏，8.9 例 8.10 的 R `summary()` 控制台输出（12 行左右） | C | 与源 `pre` 逐字符相同；未重跑 R；其中系数、SE、t/P、SSE/df、F 用独立 OLS 复算一致（`review-recompute-output.txt`） |
| L1486–1531 | R Help 8 出生体重：pairs、lm、summary/confint/predict、分组重拟合、(1,-1) 编码 | C | 代码与源逐字相同；未运行 R；全模型/分组模型的系数、SE、CI、PI、t/F 用 Python 复算一致（见 §3.2） |
| L1545–1604 | R Help 8 抑郁：交互变量、lm、残差/QQ、nortest、anova | C | 代码逐字相同；未运行 R/nortest；模型系数、Type I SS、偏 F 用 Python 复算；Anderson-Darling 的 0.4057/0.3345 未独立重跑（限制） |
| L1618–1663 | R Help 8 房地产：交互/对数模型、plot、anova | C | 代码逐字相同；未运行 R；原模型系数/p 与 SSE 用 Python 复算；对数模型、画图/图面未运行 |
| L1675–1695 | R Help 8 感染风险：Stay≤14、指示变量、lm、anova | C | 代码逐字相同；未运行 R；n=111、全/简化 SSE、F/p 用 Python 复算一致 |

代码围栏与源 HTML `<pre>` 的逐字比较结果：5/5 `equal_exact=True`（包括空行、缩进、引号、大小写、注释、尾换行）；R 代码内相对 `Data_files/` 路径未替换；4 处“显示代码”均保留。没有把模型生成的“输出”替代原输出。

## 6. P3 发现（全部 open；不影响 passed_with_minor）

以下问题均不改变数值、答案或统计判断，也不阻断 Reviewing/后续审批；可在下一次自然修订时处理。

### L08-REV-01 — 8.1 的潜在预测变量编号 X1/X2 与模型 x_i1/x_i2 不一致，无译者注

- 位置：candidate L32–33（X1=Smoking，X2=Gest）、L45/L49–51（x_i1=Gest，x_i2=Smoking）；8.2 又以 L140–142/L161–163 使用 X1=Gest、X2=Smoking。源 `source-extracted.md` L38–39、L57–58 有同样不一致。
- 判断：数学公式自带的 `where` 明确重定义 x_i1/x_i2，因此计算和结论不受影响；但初读会困惑，且该源不一致未被译者注说明。建议在 L33 或 L51 后加一句简短译者注，说明本课后续以模型中的 x_i1=孕周、x_i2=吸烟编码为准；不改 X1/X2 源标签与公式。P3，可选。

### L08-REV-02 — 8.3 吸烟者分组输出表的常数项 T-Value -4.447 与后文 -4.47 及复算 -4.4669 不一致，未注

- 位置：candidate L378（第一处 Smokers 表）vs L439（第二处同表）；源 `source-extracted.md` L527 vs L624。
- 判断：16 名吸烟者 OLS 的常数项 = -2474.5641，SE = 553.9725，t = -4.46694，p = 0.0005318；-4.47 与复算一致，-4.447 疑为源 Table 的笔误（或手工 T 取位错误）。候选忠实照录两处并无可修改，但未加译者注；如果作者愿意，可与已注的 139.2 一并加一条注，说明这是源输出的自身不一致，不改变系数的结论。P3，可选。

### L08-REV-03 — 8.6 译者注把显示舍入 MSE 15.40 写成精确等式

- 位置：candidate L807 译者注 `F-Value 222.29 = 3424.43/15.40`；源表 L1052–1058。
- 判断：源表 age Seq SS=3424.43、Error Seq MS 显示 15.40；未舍入 SSE=462.147738，df=30，MSE=15.4049246，F=222.2946，四舍五入为 222.29。用显示 15.40 直接除得 222.3656（≈222.37），所以该等差式字面不精确；建议改为“≈”或说明用未舍入 MSE 15.4049。同理源/候选部分 F 用显示值 24.49/22.84，未舍入复算为 24.4795/22.8312，显示末位差约 0.01；统计结论与 p 值不变。P3，可选文字/精度说明。

### L08-REV-04 — 8.8 x_i2 在节点 x_i1=250 处没有定义；Minitab recode 的 0–250/250–500 范围重叠

- 位置：candidate L1200（x_i2 的 `0 if x_i1 < 250` / `1 if x_i1 > 250`）、L1222（Minitab recode 的 0–250 与 250–500 两段）；源 `source-extracted.md` L1619/L1639。
- 判断：这是源文自身对边界值 x1=250 未给规则（正文用 `<250`/`>250`，Minitab recode 用 0–250 与 250–500）；因模型只在 `(x1−250)x2` 中出现该指示变量，x1=250 时该项为 0，任何 x2 值都给出同一预测；官方 shipment 数据 x1=125…400，无 250；两段函数在 250 均为 12.8289。因此无计算错误，但可选加一句口径注，避免学生对边界取值产生疑问。P3，可选（不是必须改公式或数据）。

### L08-REV-05 — 8.8 “回归方程”小标题下实际是系数表（源标题与内容不符），候选未加说明

- 位置：candidate L1137–1143（h4 `回归方程` 后是 Term/Coef/SE Coef/T-Value/P-Value 表）；源 `source-extracted.md` L1535–1544 的同名 h4。
- 判断：与 8.2 已注的重复 `Model Summary` 标题同类的源输出标签瑕疵；候选照录文本，但未像 L268 那样加注。实际方程在 L1165。可加一句可选注，或保持原文；不影响表值。P3，可选。

### L08-REV-06 — 源 23 处 `<mark>` 高亮被移除

- 位置：源 `Lesson08.html` 的 `<mark>` 23 处（含 Smoke、0.000、9.13、12.0、14.1、若干回归方程与 CI、0.857 等），主要在表/段落中；候选没有对应 `<mark>`/粗体/斜体强调（除“蓝色文字”用粗体外）。
- 判断：文字、数值和公式本身都保留且数字 token 全匹配；这是呈现保真损失，不影响数学/来源语义（同既有多课做法）。若维护者希望保留教学强调，可恢复加粗/`mark` 样式；需在改后重新绑定正文 hash。P3，可选。

### L08-REV-07 — 源 alt 富说明未保留；候选 alt 为翻译图注

- 位置：源 25 个 `<img alt>`（如 Fig 8.1 说明 “Matrix plot of Weight (Wgt) as the response, Smoking and Gestation as the predictors”，Fig 6.7 等处还有更详细图表说明）；候选图片 alt 为中文图注（如 L39）。
- 判断：图号、图源、像素内容与正文引用无误，候选 alt 仍能识别图；源 alt 的额外说明对无障碍/清晰度有价值（同 lesson-06 审阅曾记为 P3）。可选将源 alt 译回，或在受限时说明；不改图片/图号。P3，可选。

## 7. 未验证/限制

1. R/Rscript、Minitab 不可用；5 个 C 类代码块没有实际执行，nortest/car/画图命令和包版本、R 的 Anderson-Darling p 值未验证；仅做代码逐字比对与 Python 数值复算。C 非核心执行失败不机械阻断，但已如实披露。
2. 8.8 例 8.5 的水泥数据与 8.7 contrived 合成数据没有官方数据文件，无法独立重算相应的 Minitab 表/图；8.8 的 8.160 vs 8.168 哪个是源意截距无法判定；候选只照录并说明不一致。8.7 的合成图/输出仅作源忠实核对（文本逐字/结构）。
3. 未做 CourseForge 正式构建、PDF/HTML 分页裁切目检或网页可访问性实跑；未逐张打开 25 张图做视觉语义核对（已按源文件 SHA-256 相同、图号/题注/顺序/图片引用正确，作者报告未声称更多视觉检查）。这属于 `REVIEWER-GUIDE` 允许的未做边界。
4. 3.1 的 15 个未归一化匹配公式已人工确认只是拆分/句点迁移/标签改中文；若是 KaTeX 层面的渲染，未由本审阅另行做全站渲染测试。Pandoc 3.9 AST 与 MathJax HTML 可解析（作者先前演练）；未使用 3.15/pandoc-crossref 正式构建。
5. 作者自查中已经披露的呈现差异 (`<mark>`、51 vs 52 h4、alt) 已列 P3；不把它们伪装成内容缺失，也不认为它们已获独立通过以外的事实。
6. 本报告绑定当前正文 hash `1cdb…60f` 与源 hash `fa59…c960`；若正文随后任何字符改动，三方向结论与复查均失效，须重新审阅/绑定。

## 8. 证据索引

- 结构/资源/逐表/代码/图/视频/链接核对：`evidence/B1-L08/review-structure-audit.json`（stdout 保存 `review-structure-audit-console.txt`）、`review_structure_audit.py`。
- Pandoc AST：`evidence/B1-L08/review-pandoc-ast.json`（Pandoc 3.9；Table 39、Image 25、CodeBlock 5、Header 78、Math 390）。
- 公式：`evidence/B1-L08/review-math-audit.json`、`review-math-audit-console.txt`、`review_math_audit.py`。
- 数值复算：`evidence/B1-L08/review-recompute-output.txt`、`review_extra-examples.txt`、`review_recompute.py`。
- 官方数据独立 GET：`evidence/B1-L08/review-live-data-check.txt`；数据 provenance 也由本次 GET 复核。
- 表格文本/英文残留检查：`review-table-text-diff.txt`、`review-english-residue.txt`。
- 机器可读审阅结果：`work/iterlight-2.8/reviews/final/lesson-08.json`（与 `REVIEWER-GUIDE.md` schema 对应：chapter、reviewer、reviewed_at、scope、manuscript_sha256、source_sha256、status、directions、findings、limitations、code_blocks）。

**最终结论：三方向 `passed_with_minor`；P0=0，P1=0，open P2=0，P3=7 open（全部为可选改进）；没有未解决的实质错误。**
