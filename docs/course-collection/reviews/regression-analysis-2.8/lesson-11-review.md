# B1-L11 独立三方向审阅报告 · 第 11 课 影响点

- **审阅者**：`pdf-scope-fix`（本轮独立审阅者；未参与 Lesson11 写作/修订，非 `lead`）。
- **审阅日期**：2026-12-24（Asia/Shanghai）；复审 `reviewed_at=2026-12-24T07:04:08Z`（初审 2026-12-24T06:55:36Z）。
- **复审结论：`passed_with_minor`**（绑定新哈希 `a56b…`）。P2 **L11-REV-01 已 verified**（仅新增一条译者注修复）；没有未解 P0/P1/P2；保留 2 项 P3 open（非阻断，REVIEWER-GUIDE 允许 `passed_with_minor`）。旧哈希 `4fbe…` 的初审 `failed` 报告与 JSON 已归档在 `evidence/B1-L11/B1-L11-review-failed-4fbe.md` 与 `evidence/B1-L11/review-l11-failed-4fbe.json`，不覆盖历史。
- **审阅对象**：`candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-11/manuscript.md`
  - **当前复审 SHA-256 `a56b76bc425f247be09b9df65761ead55790488118113ea1e5a1d929169a0f9b`**；78,872 bytes；1,393 行。
  - 初审旧哈希 `4fbe7097c0b0c4c17378874a2964e854f47aee9d11932b0ffe6bf7dfcee6dff8`；78,523 bytes；1,389 行（failed 记录见上）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson11.html`
  - **SHA-256 `6229ca1803f9d152028893131b323ac3ebdff7b49733518cc14a77a87200dbb9`**；234,393 bytes。
- **当前计划**：`candidate/courseforge-library/courses/stat501-regression-analysis/plan.yaml`
  - sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`；lesson-11 `goals` 为「识别离群点、杠杆点与强影响点，理解 Leverage、学生化/删除残差、DFFITS、Cook's distance 等诊断与处理。」；**全 plan 无 `DFBETAS` 字样**，不再声称 DFBETAS。源 Lesson11 本身也不教 DFBETAS（只教 DFFITS 与 Cook），候选未引入 DFBETAS 正确。记录：`evidence/B1-L11/reviewer-plan-check.txt`。
- **范围**：`scope=full_chapter`，全章（Overview 至 R Help 11）。任何后续稿件改动都会使本哈希绑定失效，须重新审阅。
- **复审变更核对**：新稿只在 L1043–1046 增加一条译者注（`evidence/B1-L11/reviewer-rereview-new-hash.txt`）；在内存中删除新 L1043–1046 后，字节长度恢复为 78,523、SHA-256 恢复为 `4fbe7097…`（逐字节相同证明无其它变化）。新稿增量 349 bytes / 4 行全部为该 remark。`reviewer-audit.txt` 已对新稿重跑：标题 10/14/13、32 表、43 display、源 112 inline 全部在、代码 6/6 逐字、图 33/33 哈希、示例 22 均不变；候选 inline 125（新增一条注中的 `$x_i=84$`）、remarks 13（新增 L1043）。

**独立性与写入范围**：作者自查 `reviews/B1-L11.md` 与作者的 evidence 脚本只作背景定位，不作为通过依据。本轮独立编写并运行 `evidence/B1-L11/reviewer_audit.py`（锁定 HTML 与候选的结构/公式/表/代码/图/哈希对比）、`reviewer_source_text.py`（把源正文抽成只读纯文本）、`reviewer_recompute.py`（用官方数据与 numpy OLS 复算），并另做链接与来源行核查。没有修改候选稿件、计划、锁定源、真实库、批准、发布或 latest；只写了本报告、`reviews/final/lesson-11.json` 与 `evidence/B1-L11/` 的本轮证据。

## 1. 原文忠实：结构与覆盖

**实际读数**（`reviewer-audit.txt`）：源 `main#quarto-document-content` 有 h2 10、h3 14、h4 43、h5 0；其中 h4 的 30 个是软件输出伪标题，13 个是真正小节（1 个 “An important distinction!” + 6 个 Minitab 帮助子节 + 6 个 R 帮助子节）。候选 Markdown 标题为 h2 10、h3 14、h4 13，顺序与源真实标题逐项对应；30 个伪标题为粗体标签，未误当可学习章节。

| 源 h2 | 候选行 |
|---|---:|
| Overview | 1（概述；学习目标 h3 行 13） |
| 11.1 Distinction Between Outliers & High Leverage Observations | 22 |
| 11.2 Using Leverages to Help Identify Extreme x Values | 237 |
| 11.3 Identifying Outliers (Unusual y Values) | 461 |
| 11.4 Deleted Residuals | 603 |
| 11.5 Identifying Influential Data Points | 713 |
| 11.6 Further Examples | 1023 |
| 11.7 A Strategy for Dealing with Problematic Data Points | 1089 |
| 11.8 Summary | 1116 |
| Software Help 11 | 1130 |

- h3 顺序/含义全部对应（候选行）：学习目标(13)、小结(231)、杠杆值的定义与性质(241)、识别 x 值极端的数据点(385)、残差(470)、学生化残差（或内学生化残差）(491)、为什么我们要关注离群值？(547)、（未标准化的）删除残差(607)、学生化删除残差（或外学生化残差）(648)、拟合值之差（DFFITS）(722)、Cook 距离度量(870)、使用 Cook 距离度量(915)、11.8.1 Minitab 帮助(1134)、R 帮助(1189)。
- 真实 h4：L453 一个重要区别！、Minitab L1140/1144/1154/1164/1178/1184、R L1193/1207/1255/1297/1339/1369；与源 13 个真实 h4 一一对应。软件输出伪标题 30 个也全部有对应粗体标签：**模型摘要**12、**回归方程**8、**异常观测值的拟合与诊断**4、**方差分析**2、**Modal Summary**2、**HI1**2（计数独立复核）。
- **Examples**：源文本 Example 11.1–11.22 共 22 个，候选粗体「例 11.x」也 22 个（1–22 无缺号）。源 **Try It! / Solution 0 个**，候选 `courseforge:exercise/solution` 0 个；没有自造题或答案。
- 我逐段读了从锁定源抽出的 449 个正文块（prose/heading/list，`reviewer-source.txt`，约 66 KB）并对照候选 1,393 行全文：10 个 h2、14 h3、13 真实 h4、22 个例子、各节段落与列表、策略与总结均无漏段、无摘要式改写、无 AI 增补内容。

### 覆盖计数（本轮独立结果）

| 项目 | 源 | 候选 | 结论 |
|---|---:|---:|---|
| 真实标题 h2/h3/h4 | 10/14/13（另 30 个输出伪 h4） | 10/14/13 + 30 个粗体标签 | 全部对应；无多/少真实小节 |
| 表格 | 32（32 张，行/列数见下） | 32（行/列数逐张相同） | **32/32** 行数、列数完全相同；每张表数字 token 多重集相同（不存在漏行/改数/少列） |
| 行间公式 display | 43 | 43 | Unicode `−`→`-` 规范化后 **43/43 逐字相同，且顺序相同** |
| 行内数学 span | 112 | 125 | 源 112 个 token 全部出现（missing 0）；多出的 13 个出现全部落在 13 条 remark 内（已逐位置验证） |
| R 代码块 | 6 `<pre>`，133 行 | 6 个 ```` ```r ````，133 行 | **6/6 与源逐行逐字符相同**（6/36/30/30/19/12） |
| 教学图 `<img>` | 33 个唯一 src（32 图 + Rlogo） | 33 个引用、33 个唯一目标 | 目标全部存在；**33/33 资产 SHA-256 与源原件一致**（含 `CooksD.png` 来自恢复档案、`Rlogo.png` 来自锁定快照） |
| 视频 | 1 个 YouTube embed | L1087 一个 Markdown 链接 | URL 逐字相同、保留；未观看内容 |
| Examples | 22（1–22） | 22（1–22） | 22/22 对应（未新增、未漏） |
| Try It!/官方解答 | 0 / 0 | 0 / 0 标记 | 未自造练习/解答 |
| 译者注 remark | — | 13（L134/198/377/597/778/820/866/893/909/**1043**/1136/1174/1376） | 逐条复核见 §3；原 12 条准确，新增 L1043–1046 针对源错 0.2344，已验证；§4 |

- 表格行数逐张（源=候选）：`[2,3,2,3,2,3,2,3,2,3,2,3,3,3,2,2,5,5,2,5,2,5,2,5,8,22,22,22,22,22,22,8]`；列数：`[4,6,4,6,4,6,4,6,4,6,4,6,8,8,6,7,4,6,6,6,4,6,4,4,6,4,4,4,4,4,4,11]`。每张表数字 token 多重集 32/32 相同（`TABLE NUM MISMATCH` 0 条）。这说明源 32 张输出表所有数字都完整保留；不是逐格重算全部 Minitab 输出，重算范围见 §2。
- 行内多出的 13 个 token 是译注中的源错式/复算值（如 `4927` 公式、`0.078121`、`0.110048`、`0.2344` 等；新增 L1043–1046 注带来 `$x_i=84$`；实际见 audit 的 13 条 EXTRA accounting，全部 `inside_remarks=1`）。
- 链接：候选 10 个唯一 HTTP(S) URL，本轮 HEAD 均 200（`reviewer-links.txt`）；7 个官方 `Data_files` 文件 live 重新获取，字节与本地证据一致（§2）。L1166 的源坏锚点 `#create-basic-a-scatter-plot` 保留并已加 L1174–1176 注；`Minitab_procedures.html` 确有 `id="create-a-basic-scatter-plot"`（源文件 L1133）。

## 2. 专业正确：公式、数值与代码分级

### 2.1 公式与推导检查

- 杠杆/帽子矩阵：源与候选 display 完全一致：$H=X(X'X)^{-1}X'$，$\hat y=Hy$，$h_{ii}$ 是第 i 个响应在 $\hat y_i$ 中的权重；$0\le h_{ii}\le1$、$\sum h_{ii}=p$ 正确，官方数据每套 $\sum h=2.000000000$ 印证。Minitab 阈值 $3(p/n)$（n=21 时 0.285714→0.286）与 $2(p/n)$ 的解释正确。
- 内学生化残差 $r_i=e_i/\sqrt{MSE(1-h_{ii})}$；删除残差 $d_i=y_i-\hat y_{(i)}$；外学生化残差 $t_i=d_i/s(d_i)=e_i/\sqrt{MSE_{(i)}(1-h_{ii})}$ 及只凭全样本的等价式 $t_i=r_i\sqrt{(n-p-1)/(n-p-r_i^2)}$，自由度 $(n-1)-p$；均与源 display 逐字相同，代公式数值复算一致。
- DFFITS $DFFITS_i=(\hat y_i-\hat y_{(i)})/\sqrt{MSE_{(i)}h_{ii}}$ 及客观准则 $2\sqrt{(p+1)/(n-p-1)}$（p=2,n=21 时 0.8164966→0.82；n=20 时 0.840168）正确。
- Cook 距离 $D_i=(y_i-\hat y_i)^2/(p\,MSE)\cdot h_{ii}/(1-h_{ii})^2$、0.5/1 的解读准则及 $F(p,n-p)$ 百分位解释正确。
- 3 个全模型无错误；例 11.16 “未标准化的 DFFITS” 指的是两预测值之差 $\hat y_i-\hat y_{(i)}=30.5447-32.5093=-1.9646$，不是标准化 DFFITS；候选译文保留源表述，数值复算一致（注意不要把它当成 R 的 `dffits(model.1)`，后者官方数据复算约 -3.2002；源正文/L1049 明确称 unstandardized difference，未混淆）。

### 2.2 官方数据复算（实际运行）

`reviewer_recompute.py` 用 bundled Python 3.14（numpy 2.3.5、pandas 3.0.1）从官方数据独立做 OLS 与诊断；`reviewer-recompute.txt` 是原始输出。7 个数据文件本地 SHA-256 与 `data-sha256.txt` 一致，且本轮从 `https://online.stat.psu.edu/stat501/Data_files/` 重新 GET 的字节完全相同（7/7 live_refetch_same=True）。

| 复算对象 | 本轮实际结果 | 对应源/候选 |
|---|---|---|
| influence1 全样本 | b=(1.732178, 5.116869)，S=2.591988，MSE=6.7184 | 表/正文一致 |
| influence1 删第 1 行 | b=(2.252595, 5.037719) | 证明例 11.16 源写 1.732/5.1169 是错误；L893–895 注正确 |
| influence2 全样本 / 删第 21 行 | b=(2.957638,5.037345) / (1.732178,5.116869)；删后 adj R²=0.971677 | 97.17% 注正确（非 91.17%） |
| influence2 杠杆 | row16=0.109616,row20=0.163492,row21=0.050974；排序表 h 值干净 | 表值一致 |
| influence2 DFFITS | row14=-0.340354,row16=0.100168,row21=1.550500；r21=3.68110,t21=6.69013,Cook21=0.363914 | 表值及 L778–780 注正确 |
| influence3 全样本 | b=(2.467879,4.927221)；h16=0.078121,h20=0.110048,h21=0.357535 | L134–136 与 L377–379 注正确 |
| influence3 红点 | DFFITS=-1.238416,Cook=0.701965；官方 y18=50.0568、y14=30.9228、x16=7.97943 | L820–822 注正确；row18 表值 50.5068 为源错 |
| influence4 全样本 | b=(8.504550,3.319798)；t(b1)=4.837950；h21=0.311532；外学生化 t21=-17.046707；DFFITS=-11.467011；Cook=4.048013 | 表格与 L198–200/L866–868/L909–911 注正确 |
| height_foot | n=33；全样本 b=(10.935770,0.233440)，x=84 预测 30.544704；删第28行 b=(0.253126,0.384002)，预测 32.509271，删除残差 -5.509271；row28 standardized DFFITS=-3.200223,Cook=3.274466 | 源印 0.2344 得 30.6256；新译注 L1043–1046 已准确说明并验证（§4 L11-REV-01 verified）；删点方程/删除残差/未标准化差 -1.9646 正确 |
| hospital_infct_03 | n=112；复算 Obs 2/40/47/53/54/93/111 的 h、r、t、DFFITS 均与 Unusual Observations 表一致；|r|>2 恰为 2,40,53,54,93 五个（R 标记一致）；h>3p/n 为 ID47、ID112（表中 Obs47、Obs111） | 表与正文一致 |
| 4 点与 n=4 例 | 4 点 b=(3.82,-0.13)，h=(0.43,0.33,0.27,0.97)，t=(-1.7431,0.1217,1.6361,-19.7990)；n=4 小例 b=(0,2.2),MSE=0.4,h=(0.7,0.3,0.3,0.7),r=(-.57735,1.13389,-1.13389,.57735) | 表值/正文一致 |
| 11.x 阈值 | 3p/n=0.285714,2p/n=0.190476；DFFITS cutoff 0.816497 | 候选用 0.286 与 0.82 是正常舍入，无错 |

**复算范围限制**：我复算了以上关键量（含四套 influence 表的杠杆/DFFITS/Cook 关键列、医院 unusual 表、height_foot 与两个小例子），并对 32 张表做了行列数与数字 token 多重集比对；并未把全部 32 张 Minitab 表里的每个 R-sq(pred)、VIF、95% CI 等逐格重新从官方数据算一遍。源值均照录，未发现表值被改。

### 2.3 代码块 A/B/C 分级（独立判定）

6 个代码块全部位于 **R Help 11** 的折叠节（源 `<details>Show the code</details>`），是 R 帮助参考代码；本课教学对象是回归诊断概念和度量，不是 R 算法实现或独立实验。**6/6 均判 C**，无 A、无 B；未发现把核心实现降为 B/C 的情况。Rscript 与 Minitab 本环境不可用/未执行；C 级按规范做静态逐字与关键结果复算。逐块表：

| 候选行 | R Help 内容 | 等级 | 静态/数值核查 | 结果 |
|---|---|---|---|---:|
| 1198–1205 | Influence1：read/attach/plot | C | 与源 `<pre>` 6/6 逐行相同；未执行 | C，不阻断 |
| 1216–1253 | Influence2：lm/subset/hatvalues/rstudent/dffits/cooks | C | 36 行逐字相同；numpy 复算关键诊断一致 | C，不阻断 |
| 1264–1295 | Influence3：lm/subset/hatvalues/dffits/cooks | C | 30 行逐字相同；复算一致 | C，不阻断 |
| 1306–1337 | Influence4：lm/subset/hatvalues/dffits/cooks | C | 30 行逐字相同；复算一致 | C，不阻断 |
| 1347–1367 | height_foot：lm/删28/dffits/cooks | C | 19 行逐字相同；复算一致 | C，不阻断 |
| 1380–1393 | 医院感染：infectionrisk/ lm / influence.measures | C | 12 行逐字相同；文件行数差异已注，未执行 | C，不阻断 |

`plan.yaml` 的 `lab_plan` 要求按教学作用逐块分级；本轮独立结果与作者初分一致（全部 C），没有以代码等级豁免数学或来源核查。R 未执行，`reproduce` 结论不宣称 R 输出；候选也未附任何伪造 R 运行结果。

## 3. 13 条译者注逐条复核（原 12 条 + 复审新增 1 条；全部准确、必要）

| 候选行 | 源位置/问题 | 本轮核对结论 |
|---|---|---|
| 134–136 | 源 L920：$\hat y=2.47+4927x$ | influence3 官方复算 b=(2.467879,4.927221)，同输出 Coef(源 L908)=4.927；`4927` 应为 `4.927` 排印错，注准确必要 |
| 198–200 | 源 L1076 T-Value=`4.484`；源 L1157 正文 `4.84` | influence4 b=(8.504550,3.319798),SE(b1)=0.686199，t=4.837950→4.84；P 值/结论不受影响；注准确 |
| 377–379 | 源 L1352=`0.07821`、L1358=`0110048` | influence3 复算 h16=0.078121、h20=0.110048，sum h=2；注准确必要（表值照源） |
| 597–599 | 源 L1718/L1797 `Modal Summary`、L1732 `91.17%`、L1741 `1.3` | influence2 删21复算 b0=1.732178、adj R²=.971677→97.17%；注准确，Modal Summary 两处也正确 |
| 778–780 | 源 L2182 row14 y=`30.9402`（官方 30.9228）、L2193 row16 x=`7.9943`（官方 7.97943） | 复算 row14/16 的 DFFITS 为 -0.340354/0.100168，表值与该值一致；注准确 |
| 820–822 | 源 L2367 row18 y=`50.5068`（官方 50.0568）；L2393 正文 `1.23841`，表为 -1.23842 | influence3 红点 DFFITS=-1.238416→-1.23842；官方 row18 y=50.0568；注准确 |
| 866–868 | 源 L2506 influence4 DFFIT 表 row14 y=`30.9402`（官方 30.9228） | 复算官方行 row14 DFFITS=0.0072297→0.0072，与表一致；注准确 |
| 893–895 | 源 L2586：删首点后仍写 b0=1.732,b1=5.1169 | 全样本 b=(1.732178,5.116869)；删首点复算 b=(2.252595,5.037719)；注准确，“原文疑误”成立 |
| 909–911 | 源 L2619 全样本 b0=8.51；同拟合输出 L1086 为 8.50 | influence4 复算 b0=8.504550→0.50；8.51 只是源文四舍五入/转写问题；注准确 |
| 1136–1138 | 源 `## Software Help 11` 下 Minitab h3 带 `11.8.1`（L3371–3372），位于 11.8 Summary 后；R Help 无编号 | 候选结构与源顺序完全一致；结构注必要准确 |
| 1174–1176 | 源 L3406 `href="#create-basic-a-scatter-plot"` | Lesson11 无此 id；锁定 `Minitab_procedures.html` L1133 确有 id `create-a-basic-scatter-plot`；注准确，候选保留坏锚点正确 |
| 1376–1378 | 源 L3673 R 代码读 `infectionrisk.txt`；例 11.22 用 `hospital_infct_03.txt` | 官方数据实测 hospital=112 行、infectionrisk=113 行；注准确必要 |
| **1043–1046**（复审新增） | 源 L3148：全样本式 0.2344、同句预测 30.5447 | 官方复算 b0=10.935770、b1=0.23343969→30.544704；0.2344→30.6256；注准确说明源式保留、30.5447 为准，无私有路径/内部日志；修复 L11-REV-01 |

**译者注结论**：原 12 条 + 复审新增 L1043–1046 共 13 条均准确、有必要，未发现内部返工/私有路径/Agent 日志语句，也没有互相矛盾。原漏注的 0.2344 已由 L1043–1046 的译者注准确说明，P2 L11-REV-01 已修复；无其他注释需降级为 P3 或删除。

## 4. 复审后的状态与未解事项（结论 `passed_with_minor`）

### L11-REV-01 · P2 verified（初审 P2 已修复；fidelity + specialist）

- **候选定位**：`manuscript.md` L1041（例 11.21；完整数据拟合方程与 x=84 预测）；**源定位**：`Lesson11.html` L3148。
- **原问题（初审绑定 4fbe…）**：候选照源保留全样本方程 $\hat y_i = 10.936 + 0.2344x_i$，但同段立即给出的 x=84 预测值是 30.5447。按官方 `height_foot.txt` 复算，全样本 b0=10.935770、b1=**0.23343969**，x=84 拟合=**30.544704**；用 0.2344 会得 **30.6256**（相差约 0.081），与同句的 30.5447 矛盾。源文此处 0.2344 疑为排印错；候选对其余同类源数值错（4927、4.484、8.51 等）都加了译注，此处未加，属于**未标注的源错误/未处理的公式数值不一致**。作者自查 §5 已记录 0.23344 复算，但初审候选的 12 条 remark 中没有对应说明（初审全稿仅 L1041 出现 `0.2344`/`0.23344`）。
- **已做的精确修复（Lead 执行，未改其他内容）**：在 L1041 段后插入唯一一条 `.remark`（新稿 L1043–1046）：「原式把全样本斜率印作 0.2344。按官方 `height_foot.txt` 数据独立复算，截距约为 10.93577，斜率为 0.23343969，故 $x_i=84$ 时拟合值为 30.5447（若代入 0.2344 会得到 30.6256，与本段下文不一致）。源式保留，后续数值计算以文中印出的 30.5447 为准。」我独立重算确认 10.93577027、0.23343969、30.54470417、30.6256 全部准确；源式 $\hat y_i=10.936+0.2344x_i$、30.5447、-3.5447、-1.9646 均未改，未引入私有路径/内部工作语言。新稿删除 L1043–1046 后逐字节恢复为旧稿 78,523 bytes / `4fbe7097…`，证明只有这一块变化（`reviewer-rereview-new-hash.txt`）；新稿 SHA-256 `a56b76bc…`，78,872 bytes / 1,393 行。
- **复审证据**：`reviewer-audit.txt` 按新哈希重跑：标题 10/14/13、32 表行列与数字多重集、43 display 逐字、112 源 inline 全在、6/6 代码逐字、33/33 图片哈希、22 Examples、0 TryIt 不变；inline 125（新增 `$x_i=84$`）、remarks 13 全部在注内；`reviewer-recompute.txt` 的官方 `height_foot.txt`（266 bytes, sha256 `33a9cccc…`，live 重取字节相同）输出 `b0=10.935770 b1=0.233440`、`all fit at 84=30.544704; ...0.2344...=30.625600`。该注准确说明并解决原问题，其余 12 条注不变、仍准确。
- **状态/处置**：L11-REV-01 **verified**（2026-12-24；原 open P2 已解）。本复审只绑定新 SHA `a56b…`；无未解 P0/P1/P2。

### L11-REV-02 · P3 open（可选，非阻断）

- **候选** L339、L365（"排序后的杠杆值列表"）；**源** L1234、L1318（"sorted list..."）。
- 源/候选的两张 HI1 表实际是**原始观测行顺序**的 h_ii（influence2 从 0.176297 开始；influence3 从 0.153481 开始），不是按杠杆值大小排序（`sorted(h)` 开头分别为 0.048147、0.047632）。源文自身用了 "sorted list" 这一不准确措辞；候选照译忠实。**可选**：将两处改为中性的“Minitab 得到的杠杆值列表”或加一句“表中按观测顺序”；不动表值。因是源文自身的措辞，若保留也可接受。

### L11-REV-03 · P3 open（语言润色，非阻断）

- 候选 L1063 “感染风险并不相应的大” 可改 “并不相应地大/并没有相应地升高”（源 L3183 `not correspondingly large`）；候选 L1374 “显示强影响点的影响度量” 可改 “显示用于识别强影响点的度量”（源 L3665 `Display influence measures for influential points`）。意义均已正确，仅润色。

**P0/P1：未发现；P2：L11-REV-01 已 verified。** 本轮复审结论为 `passed_with_minor`（REVIEWER-GUIDE 允许仅 P3 open）；P3 可随作者/维护者决定。不是批准、不是发布许可。

## 5. 本轮实际验证、限制与未做

- 实际跑：`reviewer_audit.py`（exit 0；新稿 `reviewer-audit.txt`，旧稿 audit 留存为 `reviewer-audit-failed-4fbe.txt`）、`reviewer_source_text.py`（449 blocks）、`reviewer_recompute.py`（exit 0；官方 7 文件 live 复取+OLS 复算；`reviewer-recompute.txt`）、10 个候选 HTTP(S) URL HEAD 200（`reviewer-links.txt`）。另用 source HTML 行号逐条查了 13 条注、P2 原问题与新注；`reviewer-rereview-new-hash.txt` 记录删除新 L1043–1046 后逐字节恢复旧哈希，证明仅新增该 note 无其他变化。旧 failed 报告与 JSON 已归档在 `evidence/B1-L11/B1-L11-review-failed-4fbe.md` 与 `review-l11-failed-4fbe.json`。
- 没有跑 R（环境无 `Rscript`）或 Minitab（不是本环境软件）；6 个 R 块均为 C 软件参考，按规范做静态逐行和关键数值复算，没有把模型生成的“输出”当运行结果。没有运行/构建 CourseForge check、PDF/A4、Hugo/KaTeX 渲染或视觉检查；这些不是本审阅方向。视频 URL 只做 HEAD 200，未观看内容。
- 没有逐格复算全部 32 张软件输出表的每个单元格（如 R-sq(pred)、VIF、每个 CI 边界）；实际做的是 32/32 行列数与数字 token 多重集对比及关键模型诊断复算。此为已披露限制，不是 finding。
- 作者自审 `reviews/B1-L11.md` 与作者 evidence 脚本仅作定位背景；本轮审计脚本独立重算，未用作者结论替代核对。未修改稿件、真实库、批准、发布、latest，未 commit/push/deploy。
- 结论不是批准、不是发布许可、不是全书终审，也不是对其他单元的独立审阅。复审绑定新哈希 `a56b76bc…` 的 JSON 状态：`passed_with_minor`（仅 P3 open；L11-REV-01 verified）；如稿件随后修改，本报告对新哈希失效。
