# B1-L07 独立三方向审阅报告（第三轮 · 标题 PDF 书签兼容性增量复审）· 第 7 课 多元线性回归的估计、预测与模型假设

- **审阅者：** `content-l06`（L07 作者为 `content-l07`；本审阅者不是作者，也不是 `lead`）
- **复审时间（UTC）：** 2026-12-24T10:27:25Z（Asia/Shanghai 2026-12-24 18:27:25）
- **审阅范围：** `full_chapter`（本轮增量：3 个 h3 标题的纯 Unicode 写法；前两轮全章审阅继续有效，所有细节证据已归档）
- **当前绑定正文：** `work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-07/manuscript.md`
  - **42,073 bytes；559 个 LF / 559 行（末尾换行）；SHA-256 `77a1df3f308ee738924cd2c26bceff94544e834d78226a32c140bbf19fe4c800`**
  - 本轮审阅期间未改。此哈希与 lead 报的 42,073 bytes / `77a1df3f…c800` 相同。行数仍为 559（第二轮为 559；本轮只替换 3 行内容，不增删行）。
- **前两轮哈希（历史，不用于当前判定）：** 第二轮 `13727376e24def1b9e2193412312b517b5cb2bda3cbcb1ece8993b3fa3c3c495`（42,099 B，passed_with_minor）；第一轮 `0b3781e527b516770335e9ebe079cf2586275a101ce43e93e715071f4583eea0`（41,036 B，failed）。
- **锁定源：** `work/课程制作/regression-analysis/原始资料/stat501/Lesson07.html`，139,990 bytes，SHA-256 `09f3e2de7b3b61cea327370053b219eb5c6b2d0981e0aca094fdd92178c2c631`（未改）。
- **最终结论：`passed_with_minor`。** P0=0，P1=0，**P2=0 open**（第一轮 2 项 P2 在第二轮已 `verified`，本轮证明其文字未被改动）；3 项 P3 仍 open（非阻断）。本轮未发现新的 P0–P2。不是审批、发布许可或整书结论。

## 0. 本轮改了什么，以及如何证明只有这些

**只有 3 行变化：** lead 将 3 个含行内数学的 h3 标题替换为 2.7 已批准的纯 Unicode 写法，仍保留 `###` 与 `{.unnumbered}`：

| 行 | 第二轮（旧）标题 | 第三轮（当前）标题 |
|---:|---|---|
| 71 | `### 影响平均响应 $\left(\mu_{Y}\right)$ 的 *t* 区间宽度的因素 {.unnumbered}` | `### 影响平均响应 μ~Y~ 的 t 区间宽度的因素 {.unnumbered}` |
| 96 | `### 什么时候可以使用 $\mu_{Y}$ 的置信区间公式？ {.unnumbered}` | `### 什么时候可以使用 μ~Y~ 的置信区间公式？ {.unnumbered}` |
| 133 | `### 什么时候可以使用 $y_{new}$ 的预测区间公式？ {.unnumbered}` | `### 什么时候可以使用 y~new~ 的预测区间公式？ {.unnumbered}` |

**字节级证明**（`evidence/B1-L07/review-round3-diff.py` → `review-round3-diff.txt`）：

- 当前文件 SHA-256 实测 `77a1df3f308ee738924cd2c26bceff94544e834d78226a32c140bbf19fe4c800`，42,073 bytes、559 行；与 lead 报告一致。
- 只把当前 L71、L96、L133 三行换回第二轮的 3 行旧标题，重建文本为 **42,099 bytes、559 行、SHA-256 `13727376e24def1b9e2193412312b517b5cb2bda3cbcb1ece8993b3fa3c3c495`**，与第二轮被审正文**逐字节相同**（重建件保存在 `evidence/B1-L07/round2-13727376/manuscript-reconstructed-before-heading-change.md`）。因此除这 3 行外没有任何字符（正文、公式、表格、代码、数字、图注、译者注）改变。
- `review-verify.py` 在两轮快照上的结构化 diff 也只出现 3 个 `candidate_heading_lines[].title`、`manuscript_bytes`、`manuscript_sha256` 的变化；行数/标题数/其余结构完全相同（旧快照在 `round2-13727376/review-verify.json`）。

## 1. 3 个标题的覆盖、层级、语义与排版兼容

- **覆盖/层级不变：** 当前仍为 9 h2、15 h3、12 h4、0 h5（候选 `review-verify.json`）。被替换的 3 个仍分别是 7.1、7.1、7.2 的 h3，标题内容为：
  1. L71：7.1 第三个 h3 “影响平均响应 μ~Y~ 的 *t* 区间宽度的因素” ↔ 源 “Factors affecting the width of the t-interval for the mean response \(\left(\mu_{Y}\right)\)”。
  2. L96：7.1 第四个 h3 “什么时候可以使用 μ~Y~ 的置信区间公式？” ↔ 源 “When is it okay to use the formula for the confidence interval for \(\mu_{Y}\) ?”。
  3. L133：7.2 第二个 h3 “什么时候可以使用 y~new~ 的预测区间公式？” ↔ 源 “When is it okay to use the prediction interval for \(y_{new}\) formula?”。
- **语义不变：** 三处只是把 `$...$` 数学改为普通 Unicode 字符加 Pandoc 的 `~下标~` 标记；`μ_Y`、`y_new` 的变量含义、疑问/标题内容、次序均未变。L71 的 *t* 从 `*t*` 斜体改为普通 `t` 只属标题字体样式，不是数学/语义改动（纯 Unicode 修订的预期效果）。标题仍 `{.unnumbered}`，不变的正文公式、表格、数字未触碰（字节级证明）。
- **Pandoc HTML 冒烟（exit 0）**：3 个 h3 均渲染为 `μ<sub>Y</sub>`、`μ<sub>Y</sub>`、`y<sub>new</sub>`；仍然是 15 个 h3，无新标题、无丢失标题。例子：
  - `影响平均响应 μ<sub>Y</sub> 的 t 区间宽度的因素`
  - `什么时候可以使用 μ<sub>Y</sub> 的置信区间公式？`
  - `什么时候可以使用 y<sub>new</sub> 的预测区间公式？`
- **PDF 书签口径冒烟（Pandoc 3.9 → LaTeX，exit 0；`review-round3-latex-check.tex`）**：这三处标题生成为 `\texorpdfstring{…\textsubscript{Y}…}{…μY…}` / `\texorpdfstring{…}{…ynew…}`（PDF 书签分支为纯 Unicode 文本，不含行内数学），其他正文数学与之前一致。本轮**没有**实跑 XeLaTeX/CourseForge PDF 构建；lead 报的 PDF 构建障碍与修订方向与此输出相容。`courseforge check` 的结果见 §4。
- 文档级 `review-verify.py`：20/20 display math、6/6 tables、3/3 R code、8/8 images、4/4 videos、6/6 links、122 li、0 Try It 与第二轮一致（只有 3 个标题字符串/字节哈希变化）。第一轮已实际查看 7 张图；图片字节/引用未变。

## 2. 前两轮 P2 与现有 7 条译者注（本轮复核结论）

- 第一轮 P2-01（AD/K-S “临界值来自正态分布”口径）→ 第二轮由新注 **L265–267（AD）、L313–315（K-S）** 修复，已 `verified`；第一轮 P2-02（F 检验双侧备择 vs 上尾拒绝域）→ 第二轮由 **L337–339** 修复，已 `verified`。三注文字、原 4 条注（L154–156、L201–203、L285–287、L368–370）及原句/公式在本轮哈希中**全部逐字未变**（仅 3 个标题行替换，见 §0）。因此当前 P2=0 open。
- 四条旧注依旧准确、必要：7.2 比较公式 t 下标漏 “1−”；7.4 英文行文笔误；Shapiro-Wilk “i-th largest” 与通行升序定义；“28.40534 vs 28.45034”的笔误及复算。新三条注准确区分 AD 专用临界值、Lilliefors 专用临界值/软件 p 值与标准正态分位数，并说明 F 检验双侧口径。无内部工作语句、私有路径或候选状态。
- 第一轮独立数值复算（`review-recompute.txt`、`review-gof-mc.txt`；数据 `review-iqsize.txt`、`review-toluca.txt`）继续有效：数字/公式/表未在本轮改动，字节级逆变换已经证明。摘要：IQ n=38 p=3、MSE=380.6232；(90,70) Fit 105.6391、SE Fit 3.6461、CI (98.24, 113.04)、PI (65.35, 145.93)；(79,62) 104.8114、6.5974、(91.42, 118.20)、(63.00, 146.62)；AD 统计量 0.26206、Shapiro W=0.975996 p=0.576449、K-S D=0.096962、Ryan-Joiner-like 0.988283；Toluca n1=13/n2=12、sL=31.05178、L=1.31648、L²=1.7331、t23 左侧 .8995094、双侧 p=.200981；BP X²*=.820919、p=.364912。AD p=.686 与 Lilliefors p=.490 仍仅有近似 Monte Carlo 旁证（约 .705/.478），不声称精确复现 Minitab 算法。
- 三个 R Help 7 代码块仍在当前行 477–492、511–535、548–559，**全部 C 软件参考**，与源 `<pre>` 字节相同，未运行（R/Minitab 不在环境）。C 分类接受与不因分类豁免核心数学事实的边界均同第二轮。

## 3. 仍然 open 的 3 项 P3（非阻断；位置未因标题修订改变）

- **L07-REV-03** L343 / L359（源 L1139 / L1149）：源建议每组至少 25 个观测，而 Toluca 示例为 n1=13、n2=12；’typically recommended’ 不是硬假定，数值复算正确。建议补非阻断说明。
- **L07-REV-04** L465 与 `assets/stat501-l07-Rlogo.png`：保留大写 R；`TEAM-CONTENT-GUIDE.md` 的候选资产命名要求小写、既有 `stat501-l01-rlogo.png` 为小写。建议重命名为 `stat501-l07-rlogo.png` 并更新唯一引用，或记录 waiver。内容/哈希正确。
- **L07-REV-05** L283：Shapiro-Wilk 段 “tabulated values” 译作 “列表值” 较生硬；建议“表列值/临界值表”。纯措辞。

这 3 项为第一轮以来已披露的 P3 open，按 `REVIEWER-GUIDE.md` 可用 `passed_with_minor`。本轮未新增 P3。

## 4. 本轮实际检查

- **`courseforge check stat501-regression-analysis --json`**（`COURSEFORGE_LIBRARY` = 当前隔离候选库）：**exit 0，`ok:true`，errors=0，warnings=0**（`review-courseforge-check.json`）。本课无 issue；不是整书批准/发布门禁结论。
- **Pandoc 3.9 结构冒烟**：`pandoc -f markdown -t html --mathjax --standalone` exit 0；`li 122、table 6、img 8、h2 9、h3 15、h4 12、figure 8、div.remark 7`（`review-pandoc.html`、`review-pandoc.err.txt` 为空）。
- **Pandoc 3.9 LaTeX 冒烟**：`-t latex` exit 0；3 个新标题以 `\texorpdfstring` 输出纯 Unicode 书签文字（`review-round3-latex-check.tex`）；未跑 XeLaTeX/整书 PDF 构建。
- `review-verify.py` 已在新哈希重跑（`review-verify.json` 为当前 77a1… 版本）；旧 1372… 快照保存在 `round2-13727376/review-verify.json`，结构化 diff 仅 3 个标题/字节/哈希变化。
- **未运行** R/Minitab；**未构建** PDF/独立网页/源包；**未做** 视觉版式检查；**未观看** 视频内容；**未重做** 法务级许可审计/全站 HTML 对比。上述与第二轮相同，仍为公开披露的边界。

## 5. 限制与绑定

- 本报告与 `reviews/final/lesson-07.json` 只绑定当前正文 SHA-256 `77a1df3f…c800`（42,073 B、559 行）和锁定源 `09f3e2de…c631`。任何后续正文变动（哪怕标题标点）都需新哈希复审；第二轮/第一轮结论仅属于各自归档哈希。
- 本轮复审由独立审阅者执行，没有编辑 manuscript；三个标题行是 lead 按 2.7 批准格式所作的修订，本轮仅验证差异、覆盖率/语义/结构兼容性，不声称审阅者原创。
- 完整全章独立审阅方法与第一轮全部数值/结构/图片/链接证据在 `evidence/B1-L07/round2-13727376/B1-L07-review.md` 及 `round1-0b3781e5/` 中保留；当前 JSON `findings` 仍有 2 项 P2 `verified`（resolution/verified_at）与 3 项 P3 `open`。
- 未运行 XeLaTeX；PDF 书签是否实构建通过由 lead/实际构建确认；本轮只证明 Pandoc LaTeX 输出的书签分支不含行内数学、HTML 下标正确、结构/计数未变。

## 6. 当前证据索引（`work/iterlight-2.8/evidence/B1-L07/`）

- 本轮：`review-round3-diff.py` / `review-round3-diff.txt`（仅 3 个标题行变化的字节级证明）；`review-round3-latex-check.tex`（Pandoc LaTeX 输出）；`review-verify.py` / `review-verify.json`（新 77a1 哈希）；`review-pandoc.html` / `.err.txt`；`review-courseforge-check.json` / `.err.txt`。
- 归档：`round2-13727376/`（第二轮报告/JSON、`review-verify.json` 旧快照、`manuscript-reconstructed-before-heading-change.md`、旧 Pandoc/check 证据）；`round1-0b3781e5/`（第一轮失败报告/JSON 和证据快照）。流程侧旧版另在 `reviews/history/B1-L07-review-failed-0b37.md` / `lesson-07-failed-0b37.json`。
- 数值独立复算仍见 `review-recompute.py/.txt`、`review-gof-mc.py/.txt`、`review-iqsize.txt`、`review-toluca.txt`；第一轮图/链接/音频检查证据不变。
- 第一轮已实际看图 7 张；媒体/链接及图片哈希未因本轮标题修订改变（review-verify diff 已证明）。

## 7. 最终结论

**`passed_with_minor`**，绑定当前正文 **`77a1df3f308ee738924cd2c26bceff94544e834d78226a32c140bbf19fe4c800`**（42,073 bytes、559 行）。

- 本轮 **P0=0，P1=0，P2=0 open**：第二轮 2 项 P2 仍 `verified`；仅 3 个 h3 标题以纯 Unicode 下标写法替换行内数学，层级/覆盖/语义保持，其余全文逐字节未变（逆变换精确重现第二轮哈希）。
- **P3=3 open**（25-vs-13/12 可选说明、Rlogo 大写命名、L283 “列表值”措辞）；按指南不阻断。
- **三方向均为 `passed_with_minor`**（fidelity / specialist / language）。不是独立审批、发布许可或全书终审；未改 manuscript/审批/发布记录。
