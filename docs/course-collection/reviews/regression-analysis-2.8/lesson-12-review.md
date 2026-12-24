# B1-L12 独立三方向审阅报告（第三轮 / 通过）：第 12 课 Multicollinearity & Other Regression Pitfalls

- 审阅者：`independent-reviewer-content-l09`（不是 Lesson 12 作者，也不是 `lead`；三方向均独立签字，见 §5）。
- 日期：2026-12-24（Asia/Shanghai）。范围：`full_chapter`（当前 manuscript；不含 PDF/网页视觉验收或整书终审）。
- **当前审阅对象（V3）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-12/manuscript.md` — **124,295 bytes，2,126 行，SHA-256 `18dc73d01103dc6f9e148255aad78c197047a6fa900625fe7b7cef9de03b4415`**。
- 锁定源（三轮相同）：`work/课程制作/regression-analysis/原始资料/stat501/Lesson12.html` — 356,544 bytes，7,164 行，SHA-256 `b1402efb2bf355263f31b07450699ab05e538cb2b3a61e393fe190212a824314`（与 B0 locator 一致）。
- **最终结论：`passed_with_minor`（P0=0，P1=0，open P2=0，open P3=3）。** 三个方向均为 `passed_with_minor`；仅有 3 项已披露、非阻断的可选 P3。
- 本结论不是批准、发布许可或整书审查；本审阅未修改候选正文、批准记录或 `latest`。

## 1. 三轮复核链（只修改了约定内容）

| 轮次 | 候选 SHA-256 | 字节/行 | 结论 | 关键事项 |
|---|---|---:|---|---|
| V1（首轮） | `501e20b3f2cf221398540b2a7c68111020cca50c620bd6a7e5c04d2b97fd1f3d` | 123,338 / 2,114 | `failed` | open P2：L12-REV-01（3 处相关矩阵表头错位）、L12-REV-02（BP~Weight R-sq 90.23→90.26）；P3 3 项 |
| V2（第二轮） | `67b7291e6a88d518ed713870a63497cb36aa2bc5afa3771cb7067414edbc9167` | 124,295 / 2,126 | `failed` | REV-01/02 已 verified；但 12.1 的 remark 插在 Pulse 与 Stress 两表行之间，截断表格 → 新 open P2 L12-REV-06 |
| **V3（本轮，最终）** | **`18dc73d01103dc6f9e148255aad78c197047a6fa900625fe7b7cef9de03b4415`** | **124,295 / 2,126** | **`passed_with_minor`** | **L12-REV-06 已按评审精确搬移并 verified（表 1 恢复 7 行、全页 `<tr>`=356）；REV-01/02 仍 verified；P3 3 项 open** |

- 前两轮的完整报告和 JSON 存档在 `work/iterlight-2.8/evidence/B1-L12/independent-review/`：`B1-L12-review-v1-failed-501e.md`、`lesson-12-v1-failed-501e.json`、`B1-L12-review-v2-failed-67b.md`、`lesson-12-v2-failed-67b.json`；V1 预修稿副本：`work/iterlight-2.8/reviews/history/content-pre-render-fix/lesson-12.md`。
- **V2→V3 差异仅为 remark 块搬移**：V3 与 V2 同为 124,295 bytes / 2,126 行。从 V3 的当前行序列取 blank + remark 三行（V3 L80–83）移回 `Stress` 行（V3 L79）之前，重构文本的 SHA-256 恰为 V2 的 `67b7291e6a88d518ed713870a63497cb36aa2bc5afa3771cb7067414edbc9167`（`rerun3-reconstruct-v2.txt`、`reconstruct_v2_check.py`）。故 V2→V3 逐字节只有该块搬移，无其它字词、数值、公式、代码或标题变动；V1→V2 的 17 insertions/5 deletions 及 4 hunks 已在上轮 diff 证明只在约定位置。V3 的总换行 2126、CRLF 一致，无字节丢失。
- 该复核同时确认 V2 已修的两处 P2 文本完整保留：V3 L72/L991/L1092 仍为 `|  | BP | Age | Weight | BSA | Dur | Pulse |`，V3 L535 仍为 `90.26%` 并保留 L537–539 的注；其余 13 条注（含 V2 新增）原样。

## 2. 本轮的精确状态核验

### 2.1 L12-REV-06（P2，V3 **verified / resolved**）— 12.1 表格恢复 7 行

- V3 12.1 结构（`manuscript.md` L70–85）：
  - L70 `**相关性：BP, Age, Weight, BSA, Dur, Pulse, Stress**`
  - L72 表头 `|  | BP | Age | Weight | BSA | Dur | Pulse |`；L73 分隔行；
  - L74–L78：Age / Weight / BSA / Dur / Pulse 五个数据行；
  - **L79：`| Stress | 0.164 | 0.368 | 0.034 | 0.018 | 0.312 | 0.506 |`**（回到表内，紧接 Pulse）；
  - L80 空行；**L81–83**：`::: {.remark title="译者注"}` / 注文 / `:::`；L84 空行；L85 正文。
- 独立证据（均为 V3 当前）：
  - `rerun3-compare-tables.txt`：表 1 的 `DIM` 不再存在；77 个表维度全部一致。V3 的 8 个差异表只是 `1,14,27,47,51,54,69,71` 的已披露源校订，**无维度差异**。
  - `rerun3-counts2.txt`：源 `<tr>` 356，候选 **356**（V2 曾为 355）；`cand_counts`：Table 77、Header 53、Math 611=592 inline +19 display、remark 13、image 26、code 8、exercise/solution/end=18/18/18。
  - 第 1 个表格 7 行、末行 Stress：`rerun_render_probe.py`（GFM）输出 `table1 rows 7`，末行 cells `['Stress','0.164','0.368','0.034','0.018','0.312','0.506']`；`rerun_render_probe_markdown.py` 与 `rerun3_table_render_check.py` 在 `-f markdown+fenced_divs`（对应 CourseForge fenced div 语义）也得到 `tables 77 / table1 rows 7`，末行相同；remark 正常成为表后的 div。`rerun3-render-probe.txt` 保存。
  - `summary_consistency.py` V3：`model summaries checked 15 mismatches 0`；`anova_consistency.py` 真实 ANOVA 表内部一致（脚本显示的三条 “no Error row?” 是它误抓 3 个 `Seq SS` 汇总表，不是 ANOVA 真错误）；`coef_consistency.py`：69/69 系数行 `T=Coef/SE` 相容。
- **结论**：V3 已按评审精确修复：remark 块在完整表后，表头/分隔/Age–Stress 连续；V3 L81–83 注文和全部数值未改。`verified_at: 2026-12-24`。

### 2.2 L12-REV-01 / L12-REV-02（V1 的 P2，V3 仍 `verified`）

- **L12-REV-01（P2 verified）**：V3 L72/L991/L1092 三处表头均为 `|  | BP | Age | Weight | BSA | Dur | Pulse |`（源同一表在 `Lesson12.html` L711–717、L3558–3564、L4008–4014 的前两 `<th>` 错位，另两张正确的源矩阵是 L1452–1458/L2237–2243）；V3 L81–83、L1002–1004（Due→Dur 与首两格一起）、L1101–1103 有注；表体数值未动。`compare_tables` V3 表 1/47/54 的差异只是表头已订正（47 另含 Due→Dur）；与已披露的校订一致。
- **L12-REV-02（P2 verified）**：V3 L533–535 的 BP~Weight Model Summary 为 `S 1.74050, R-sq 90.26%, R-sq(adj) 89.72%, R-sq(pred) 88.53%`；V3 L537–539 注给出源 L2380 的 90.23% 笔误、505.472/560.000=90.26%、adj-R² 一致，并说明按官方 `bloodpress.txt` 复算 R²≈90.26%。`summary_consistency` V3 15/15、0 mismatch。其余 14 个 Model Summary 不变。
- 因此 **open P0/P1/P2 = 0**。

## 3. 仍 open 的 P3（可选，非阻断；行号为 V3）

| ID | 位置 | 内容 | 建议/状态 |
|---|---|---|---|
| L12-REV-03 | V3 L1159–1170、L1174–1178 | cement 12.4 Try It 中 `R²=3350.10/3362.00=0.99646`、`VIF_4=1/(1−0.99646)=282.51` 的字面代入与舍入显示略不一致：字面值 282.4859≈282.49，未舍入 R²=0.996460338 给 282.5129≈282.51（官方答案 282.51 正确）。 | P3 open；可选加一短注说明用的是未舍入 R²；非阻断（不改变答案/公式）。 |
| L12-REV-04 | V3 围栏起始 L1810、1833、1877、1918、1961、1993、2024、2073 | 8 个 R Help 代码块保留完整，但无源 `<details><summary>Show the code</summary>` 对应的“显示代码”折叠提示。 | P3 open；可选加 `显示代码` 或模板折叠；代码本身完整（7 块逐字一致，第 6 块仅源 L6008 的括号订正 —— V3 L2005，注 L1989）。 |
| L12-REV-05 | V3 L912、L1673 | 两处中文润色：L912 “各个别斜率的 *t* 检验…”建议“每个斜率的单独 *t* 检验…”；L1673 “**外推**…超出**模型范围**…，是指当有人…”建议“所谓超出‘模型范围’的外推，是指……”。 | P3 open；不改语义/数据。 |

- P3 不影响 `passed_with_minor`（REVIEWER-GUIDE 明确允许 open P3）；V1 报告中的 P3 位置 L98 系笔误，已在 V2 更正为 V1 L904 / V3 L912。P3 只在 V3 复核中重新定位，原条目内容未受 V2→V3 搬移影响。

## 4. 覆盖、计数与 V1/V2 结果不变性

- **覆盖**（源结构未变；V3 行号）：29 个 required-coverage 项的候选区间：L12-01 1–28；L12-02 29–88；L12-03 89–490；L12-04 491–904；L12-05 905–1197；L12-06 1198–1308；L12-07 1309–1610；L12-08 1611–1670；L12-09 1671–1684；L12-10 1685–1719；L12-11 1720–1723；L12-12 1724–1729；L12-13 1730–1734；L12-14 1735–1744；L12-15 1745–1753；L12-16 1754–1763；L12-17 1764–1771；L12-18 1772–1777；L12-19 1778–1784；L12-20 1785–1799；L12-21 1800–1803；L12-22 1804–1821；L12-23 1822–1866；L12-24 1867–1906；L12-25 1907–1952；L12-26 1953–1979；L12-27 1980–2014；L12-28 2015–2053；L12-29 2054–2126。真实标题行号见 `candidate-headings-v2.txt`（仍适用 V3：h2 第 29/89/491/905/1198/1309/1611/1671/1685 行；软件帮助 1720；Minitab Help 1724；R Help 1800；其余真实 h3/h4 与 V2 相同）。
- **计数**（V3 与 V2 相同，除表行修复）：h2 11、真实 h3 14、真实 h4 23+5 Effect、h5 0（均为输出标签）；89 个输出加粗标签逐类型与源一致（Coefficients 22、ANOVA 19、Regression Equation 19、Model Summary 15、Correlation 5、Descriptive 2、Regression Analysis 7）；77 个表、**源/候选总 `<tr>` 356/356**、1 个 `<table>` 不再有行维差异；26 个图片引用/24 个唯一资产，SHA 与源归档/锁定源一致；8 个 R 块（7 个逐字一致，第 6 块仅已披露括号修正）；19 display、592 inline（含 13 条 remark 的 29 inline）、`mathcheck` 的 22 vs 15 差异与 V1 相同（等价记号/标点 + 已披露 Q5 重复段）；13 条译者注；18 个 exercise + 18 个 official solution + 18 个 end，0 hint/0 ai_reference；`<li>` 226（源 228，2 个源空项）；68 个候选链接（源 51 个非图片 href 全部保留）；源/候选数字 token 无缺失（V1 的 `numcheck` 全量核验仍成立，本轮 diff 只改说明文字与表头）。`rerun3-cand-counts.txt`、`rerun3-counts2.txt`、`rerun3-compare-tables.txt`、`rerun3-summary-consistency.txt`、`rerun3-render-probe.txt`。
- **表差异**：V3 `compare_tables` 的 8 个差异表 = 1、14、27、47、51、54、69、71。全部是已由译注说明并有源依据的校订/等价记号（1 表头；14 41.125→45.125 及 `|`→`\vert`；27 90.23→90.26；47 表头+Due→Dur；51 Weight 的 Age/Stress 两行；54 表头；69/71 oxygen→oxcent/oxycentsq）。其余 69 个表逐格一致；**没有 V2 的 DIM 1**。源表/候选 V3 总 `<tr>` 相等 356。
- **数学/代码/链接/资产**：V3 `mathcheck` 与 V2 相同（候选 592 inline/19 display，remark 29 inline；源差异 22 vs 15，等价变换与 V1 已披露重复段，无新数学）；`rerun3` 的 `cand_counts` 得 Math 611/592/19。V2→V3 只搬移块，数学、代码、链接、图片无改动。V1/V2 的所有独立 OLS 复算结果继续成立（官方数据/模型未变）：`recompute_uncorr_bp.py`、`recompute_other.py` 在 V2 重跑仍输出相同数值（SSR(x2|x1)=45.125、VIFs 1.763/8.417/5.329/1.237/4.414/1.835、exerimmun 99.94→1.05、Allen 49.29/50.60→2.09/2.17、cement 282.51 等）；`rerun-recompute_*.txt` 已存。
- **`courseforge check`（V3 重新运行）**：`courseforge.exe --library work/iterlight-2.8/candidate/courseforge-library check stat501-regression-analysis --json` → exit **0**，`ok:true`，errors 0，warnings 0，issues []（`rerun3-courseforge-check.json`，stderr 空）。这是静态格式/结构检查，不等于数学或独立审阅；本次 V3 的表结构另有 `compare/render/tr` 直接证据。上一轮 `rerun-courseforge-check.json` 的 ok:true 因不检查表截断而是该轮 P2 的假绿；本轮两者一致（表已修复）。
- **作者 10 条旧注 + 3 条新注**：V1 报告 §5 已逐条核过 10 条（行号 V3：L256、L901、L919、L1002、L1078、L1470、L1577、L1989、L1726、L662）；V2 报告 §5.2 核过 3 条新注（V3：L81–83、L537–539、L1101–1103）及 L1002 的 Due 注扩展。V3 中内容与数值均未变，本轮重新确认 V3 582–539 等位置仍正确（L538 的 `R²=505.472/560.000=90.26%` 与 `summary_consistency` 0 mismatch）。无内部日志/候选状态进入正文。
- **代码 A/B/C（V3）**：8 块全在 R Help 12，均为 **C 软件参考**；无 A/B。代码行区间 V3：1810–1820、1833–1865、1877–1905、1918–1951、1961–1978、1993–2013、2024–2052、2073–2126；7 块逐字一致，块 6 仅 L2005 的括号修正有注。关键数值用 Python 独立复算；未运行 R/Minitab。

## 5. 方向签名（V3 当前）

| 方向 | 审阅者签名 | 日期 | 状态 | 依据 |
|---|---|---|---|---|
| fidelity | `independent-reviewer-content-l09` | 2026-12-24 | **passed_with_minor** | 97 个源标题/89 个输出标签可对；77 表（69 逐格一致 + 8 个已披露/verified 校订）、26 图/24 资产、8 代码、19 display、18 题/答案；L12-REV-06 已 verified（表 1 7 行、tr 356）；无 open P2；P3 REV-04 可选。 |
| specialist | `independent-reviewer-content-l09` | 2026-12-24 | **passed_with_minor** | L12-REV-02 verified；summary_consistency 15/15，ANOVA/系数内部算术全过；独立 OLS 复算一致；V3 改动未触及数值；仅 P3 REV-03 舍入说明。 |
| language | `independent-reviewer-content-l09` | 2026-12-24 | **passed_with_minor** | 主叙述/题面/解答/13 条注中文准确连贯；无 P0–P2；P3 REV-05 两处润色可选。 |

**最终计数：P0=0，P1=0，open P2=0（REV-01/02/06 均 `verified`），open P3=3（REV-03/04/05）。总体 `passed_with_minor`。**

## 6. 未做与限制

- 没有运行 R（无 Rscript）或 Minitab；8 个 R Help 块为 C 类，仅静态比对与 Python 独立复算，不是代码实跑。
- 未做 CourseForge PDF/A4 或独立网页版构建、逐页视觉检查；V3 表格修复由 Markdown 行结构、`compare_tables`、`<tr>` 计数和 Pandoc 两种解析（GFM、markdown+fenced_divs）证明；正式 CF 渲染仍属后续构建/视觉阶段。未观看 3 YouTube / 2 H5P，未做 live HTML 同版重抓/在线链接检查（锁定源 hash 与 B0 一致）。
- 未逐表从原始数据重估 77 表；已做全部表逐格源/候选对照、全部 19 ANOVA 表内部算术、69 系数行、15 Model Summary、关键模型/ VIF/预测独立复算。`R-sq(pred)`、部分 F-CDF p 值、个别显示小数未独立复算。未做整书/跨章审阅；未写批准/发布/`latest`/`reviews.yaml`。
- 结论只绑定 V3 `18dc73d01103dc6f9e148255aad78c197047a6fa900625fe7b7cef9de03b4415`；作者任何后续改动需重新绑定哈希并复审。

## 7. 证据索引（均在 `work/iterlight-2.8/evidence/B1-L12/independent-review/`）

- 本轮：`rerun3-reconstruct-v2.txt`、`reconstruct_v2_check.py`、`rerun3-cand-counts.txt`、`rerun3-counts2.txt`、`rerun3-compare-tables.txt`、`rerun3-summary-consistency.txt`、`rerun3-render-probe.txt`、`rerun3_table_render_check.py`、`rerun_render_probe.py`、`rerun_render_probe_markdown.py`、`rerun3-courseforge-check.json`/`.err.txt`；`rerun-67b7291e.diff`（V1→V2）。
- 前轮 / 基础：`B1-L12-review-v1-failed-501e.md`、`lesson-12-v1-failed-501e.json`、`B1-L12-review-v2-failed-67b.md`、`lesson-12-v2-failed-67b.json`、`source-main.html`，以及 `recompute_*.py`、`recompute*.txt`、`data/`、`assetscheck.py`、`compare_tables.py`、`mathcheck.py`、`linkcheck.py`、`candidate-headings-v2.txt`。
- 最终报告/JSON：`work/iterlight-2.8/reviews/B1-L12-review.md`、`work/iterlight-2.8/reviews/final/lesson-12.json`（status `passed_with_minor`，绑定 V3 hash；binding findings：REV-01/02/06 `verified`，REV-03/04/05 open P3）。
