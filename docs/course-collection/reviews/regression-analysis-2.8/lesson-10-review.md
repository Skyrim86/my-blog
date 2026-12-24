# B1-L10 独立三方向审阅报告（最终，第四轮 image delta）· 第 10 课 模型构建

- **审阅者**：`content-l08`（第 8 课作者；未参与 Lesson10 的写作、翻译或修订）。
- **复审日期**：2026-12-24（Asia/Shanghai）；`reviewed_at=2026-12-24T10:38:00Z`。
- **最终结论：`passed_with_minor`**。绑定当前正文 sha256 `3d48dddab8994e7e685b18790043b010be65a5b2901c66e53ca9788c171e4b5e`。历史轨迹：首轮 6260… 曾以 6 项 P2 判 `failed` → lead 插入 7 条译者注 → 第二轮 adff… 判 `passed_with_minor` → lead 只改 4 条标题行以避开 XeLaTeX heading/bookmark 数学 → 第三轮 ea6c… 证实仅 4 条标题行变化 → lead 又将 L669 的 Fig 10.6 图引用从 `fig-change.svg` 改为同一图的 288 dpi PNG → 本轮第四轮独立核对：将该 PNG ref 还原成 SVG 后原始字节哈希恰为第三轮 `ea6c…`，确认**仅第 669 行参考路径变化**；正文/公式/表值/代码/标题/备注未动，PNG 与源 SVG 独立渲染 0 像素差异。**6 项 P2 均已 `verified` fixed，无未解 P0/P1/P2**；余 2 项 P3 open（可选，非阻断）。本结论不是独立批准、发布许可或整书终审。
- **归档与版本**：首轮 failed 报告/JSON 在 `reviews/history/B1-L10-review-failed-6260.md`、`reviews/history/lesson-10-failed-6260.json`；第二轮 passed_with_minor 报告/JSON 在 `reviews/history/B1-L10-review-prehead.md`、`reviews/history/lesson-10-prehead.json`；第二轮正文快照 `reviews/history/content-pre-pdf-heading-fix/lesson-10.md`（sha `adff…`）；第三轮 passed_with_minor 报告/JSON 在 `reviews/history/B1-L10-review-pre-png.md`、`reviews/history/lesson-10-pre-png.json`（sha `ea6c…`，136,076 bytes）。本报告绑定第四轮当前哈希 `3d48…`。
- **审阅对象（未改动；当前绑定）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/lesson-10/manuscript.md`
  - SHA-256：`3d48dddab8994e7e685b18790043b010be65a5b2901c66e53ca9788c171e4b5e`；**136,076 bytes**；**2,089 行**（含 CRLF 的原始字节数；文本行计数 2,089）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Lesson10.html`
  - SHA-256：`c5c4744b68f627609bd40ed82d3a571ed3aa6c2231469ddbac18d5b8cc94313c`；**401,030 bytes**；7,589 行。
  - 2026-12-24 live 副本 `work/iterlight-2.8/research/live-html-2026-12-24/Lesson10.html` 与锁定源逐字节相同、哈希相同。
- **范围**：`scope=full_chapter`；全章。任何候选后续变更都会使本报告失效，需对新哈希重新审阅。
- **独立性**：作者自查 `work/iterlight-2.8/reviews/B1-L10.md` 只作背景线索。本轮重生成 Pandoc AST/HTML，独立解析锁定 HTML 的结构/表/公式/代码/图/视频，并用 2026-12-24 从官网重新下载的 6 个数据文件做 OLS/PRESS 复算；没有引用作者自查结论代替核对。本轮只写报告、JSON 与 `evidence/B1-L10/reviewer-*`；未改 manuscript、批准、发布或提交。

## 1. 改动轨迹与第四轮 image-only delta 核查

- **第四轮 delta（当前）**：lead 只改 L669 的一处图片引用：`![图 10.6](assets/stat501-l10-fig-change.svg)` → `![图 10.6](assets/stat501-l10-fig-change.png)`。本轮把当前原始字节中唯一一处 `stat501-l10-fig-change.png` 替换回 `.svg` 后，字节长度仍 136,076，SHA-256 **恰好还原为第三轮 `ea6ccd895e677c63167ba20299ce95e7d86a1c6c72a4f8427083a964aee1496f`**；逐行 diff 只有 L669 这 1 行（原 `.svg`/新 `.png` 同为 4 字符，故字节数不变）。这证明相对第三轮只有该引用路径改变；其余行（正文/公式/表值/代码/标题/remark）逐字节相同。
- **第三轮 heading delta（仍有效）**：与第二轮快照 `reviews/history/content-pre-pdf-heading-fix/lesson-10.md` 逐行比较，**仅 4 条标题行不同**（L504、L646、L732、L753；见下），全部保留 `{.unnumbered}`；字节 136,091 → **136,076**（−15），行数仍 2,089。
  - 旧 L504 `## 10.3 最佳子集回归、调整 R-Sq 与 Mallows $C_p$ {.unnumbered}` → 新 `## 10.3 最佳子集回归、调整 R-Sq 与 Mallows C~p~ {.unnumbered}`。
  - 旧 L646 `### Mallows $C_{p}$ 统计量 {.unnumbered}` → 新 `### Mallows C~p~ 统计量 {.unnumbered}`。
  - 旧 L732 `### $C_{p}$ 作为 $\Gamma_p$ 的估计 {.unnumbered}` → 新 `### C~p~ 作为 Γ~p~ 的估计 {.unnumbered}`。
  - 旧 L753 `### 使用 $C_{p}$ 准则识别“最佳”模型 {.unnumbered}` → 新 `### 使用 C~p~ 准则识别“最佳”模型 {.unnumbered}`。
  - 新稿用 Pandoc 下标语法 `~p~` 表示 C_p/Γ_p，Pandoc AST 确认四个标题渲染为 `<sub>p</sub>`（如 `Mallows C<sub>p</sub> 统计量`），标题内不再含 `$...$`/TeX 数学；标题语义与源 “Mallows Cp”“Cp as estimate of Γp” 等一致，层级未变。
- **Fig 10.6 图像替换核验（本轮重点）**：新 `assets/stat501-l10-fig-change.png` 87,126 bytes、SHA-256 `5fe85380f784fb194bd3b1dc4aa0c4c26001a2f7c9b807957b3294aa8e17d8b0`；ImageMagick identify 为 PNG 1830×1230、288×288 resolution、sRGB。旧 `stat501-l10-fig-change.svg` 仍在 assets 目录（3,345 bytes，sha `cad060bc…`），但 markdown 中已无 SVG 引用（现存 assets 17 个：16 PNG + 1 未引用 SVG，共 3,406,648 bytes）。
- **独立视觉/像素核对**：用本机 ImageMagick 对已审核的源 SVG（与候选旧 SVG 除根属性顺序/`viewBox` 外正文逐字符相同）按 `-background white -density 288` 独立渲染为 `reviewer-svg-render-288.png`（1830×1230，87,126 bytes）；`magick compare` 与新 PNG：**AE=0、RMSE=0**（22,509,000 像素完全一致）。用 `read_image` 打开两者目检：同为左侧蓝色、右侧红色两条正态曲线，黑色 Bias 双向箭头、`Bias`/`No Bias` 标签、顶部 `B_i=E(ŷ_i)-E(y_i)`、底部 `E(ŷ_i)` 与 `E(y_i)`，字形、下标、颜色、位置和留白与源图一致；无裁切、变形、文字缺失。独立渲染与其哈希不同仅因 ImageMagick PNG 编码/metadata，像素完全相同（`reviewer-png-visual-check.txt`、`reviewer-png-identify.txt`、`reviewer-svg-vs-png-ae.txt`、`reviewer-svg-vs-png-rmse.txt`）。
- **第二轮 7 条译者注**（L325、L687、L914、L1134、L1189、L1235、L1549）在第三、四轮正文中保持逐字不变；它们仅以 remark 为新增内容（第二轮相对旧 6260 正文：133,553 → 136,091 bytes / 2,061 → 2,089 行，+28 行 = 7 个 remark × 4 行）。第三、四轮未改它们。
- 第二轮新增 reader-facing content 与首轮的差异只在以下 7 个 remark：L325、L687、L914、L1134、L1189、L1235、L1549（均为 `title="译者注"` 的 3 行正文块）。第二轮已逐块读取；它们都紧邻对应表/公式之后，未嵌入表格/代码围栏，未改变源表值、公式、代码或图。
- 全部 9 个 R 代码块仍与源 `pre` **9/9 逐字相同**；64 张表的数字 token 多重集合仍 64/64 相等（`reviewer-tables-code.txt`）；源 656 个数学段：去 remark 后候选数学节点为 **656**（631 inline + 25 display，正好与源相同）；规范化后 **599/656** 有精确文本对应，剩余 **57** 为等价改写（其中 4 个是标题中 C_p/Γ_p 以 Pandoc 下标语法 `~p~` 表示，不再算 Math 节点）。18 个图片节点全部是 PNG 引用（16 个不同 PNG URL），无 `.svg` 引用；`missing image files []`。因此可确认“标题/图片 delta 未改表/公式值”与本轮机器核对一致。

## 2. 原课结构、覆盖与计数（独立复核）

源 `main#quarto-document-content`（排除 header/nav/TOC）有 **11 h2、16 h3、119 h4、3 h5**、64 张表、17 个 `<img>` 引用（15 个不同 PNG 源）、1 个 inline SVG、3 个 YouTube iframe、9 个代码 `pre`、9 个 `details`、631 个 inline math、25 个 display math、3 个 Try It 容器。

| 源 h2 | 候选行（新哈希） | 对应 h3（候选行） |
|---|---:|---|
| Overview | 1 | Objectives（15） |
| 10.1 What if the Regression Equation Contains “Wrong” Predictors? | 27 | Unbiased estimates（40）；A goal and a strategy（112） |
| 10.2 Stepwise Regression | 123 | The procedure（153）；Try It! Stepwise regression（410，3 个编号小问） |
| 10.3 Best Subsets Regression, Adjusted R-Sq, Mallows Cp | 504 | The procedure（510）；Mallows’ Cp（646）；Bias in predicted responses（657）；Cp as estimate of Γp（732）；Using Cp criterion（753）；Try It! Best subsets regression（861） |
| 10.4 Some Examples | 891 | 源无 h3；例 10.5–10.7 及输出组织 |
| 10.5 Information Criteria and PRESS | 1279 | Try It!（1331） |
| 10.6 Cross-validation | 1400 | 无 |
| 10.7 One Model Building Strategy | 1416 | 源无 h3（7 个 h4 步骤） |
| 10.8 Another Model Building Strategy | 1486 | 源无 h3（6 个 h4 步骤） |
| 10.9 Further Examples | 1519 | Best 5-variable model results（1557）；Best 4-variable model results（1597） |
| Software Help 10 | 1717 | Minitab Help 10（1721）；R Help 10（1780） |

- 源 5 个 **Solution** h4 以 `courseforge:solution` 注释承载；源 66 个 `minitab_output` 伪 h4 在候选中译为粗体输出标签；源 48 个结构性 h4 中 45 个是候选 `####`，另 3 个（例 10.4/10.6/10.7 的 “Best Subsets output…”）在官方解答块内译为粗体。源 119 个 h4 全部有对应，无额外教学小节。候选 11 h2 /16 h3 /45 h4 /3 h5 与源的 h2/h3/h5 逐项对应（源正文无 h3 的 10.4、10.7、10.8 未新增 h3）。
- 源 9 个例 10.1–10.9 的题名、顺序均对应；站点 chrome（breadcrumb 中 `Lesson01.html`、`Lesson10.html` 两项，导航/TOC、页眉）未收入；正文数据/Minitab/视频链接均保留。源 `main` 中全部源段落都有候选对应，未做摘要式删节。
- 源 64 张表 / 候选 64 张表：逐表数字 token 多重集合全部相等（`reviewer-tables-code.txt`；旧轮同样）。13 张表把源的两行表头压成一行（如 `Terms + —Step 1— Coef/P`、`x + 1..4 → x1..x4`、`Brain Height Weight + 1 2 3 → Brain 1 / Height 2 / Weight 3`）；数据行全部保留。这是既有四课式的 GFM 适配，未当作 P0–P2。
- 图片（第四轮）：源 17 个 `<img>` 引用（15 个不同 PNG 源）+1 个 inline SVG；候选 **18 个 image 节点全部指向 PNG**（16 个不同 PNG URL；FIG 10.6 现在用的是新 `stat501-l10-fig-change.png`，不再引用 SVG）。assets 目录现有 17 个 `stat501-l10-*` 文件：16 PNG + 1 保留但未引用的 SVG（3,406,648 bytes）。全部被引用文件存在；原有的 15 个 PNG 资产中 14 个与 archive 同名文件/SHA-256 相同，Rlogo 与锁定源相同；新 PNG 通过源 SVG 独立渲染视觉/像素核对（见 §1/§5）。旧 SVG 302? no: 3,345 bytes 仍在但 unreferenced；重复图片引用保留。
- 视频 3/3：源 iframe URL、题注、顺序对应；未播放。
- 代码块 9/9、9 个 `details` → 9 个“显示代码”位置（1791、1825、1857、1883、1918、1966、1993、2024、2067）；9 个代码围栏在 1793–1817、1827–1849、1859–1875、1885–1907、1920–1958、1968–1985、1995–2014、2026–2058、2069–2089。
- Try It / 官方解答：3 个 `.tryit`（10.2、10.3、10.5），源 5 个 “Solution” → 候选 `exercises` 5（416、444、474、863、1333）；`solutions` 5、`end` 5；无 hint；`provenance=original/official`。10.2 的 3 个小问成 ex-01–03，10.3 的 1 题 ex-04，10.5 的 1 题 ex-05。
- `callout`：源 3 个（2 个 `callout-caution` “Note!” + 1 个 `callout-warning` “Warning Cautions!”）；候选有 2 个 `> **注意！**` blockquote（L13、L151）与 1 个 `>` blockquote（L347–361）涵盖 warning 的 6 条列表与结语。源 warning 标题文字未单独保留，内容在；列为 P3 呈现观察。
- 源 `<mark>` 高亮 8 处（2.45/0.019/0.001/−2.75/0.009/0.998/0.001/0.009）以粗体保留在对应表中，未丢数据。

### 数学语料比对（`reviewer-math-audit.txt`，本轮新哈希）

源 631 inline + 25 display = 656；候选 **692**（667 inline + 25 display；其中 36 个在 14 条译者注内；**去译者注后为 656 = 631 inline + 25 display**，与源相同）。规范化后 **599/656** 源数学段有精确文本对应；其余 **57** 个逐条核看为等价改写（承接第二轮的 53 个：11 个斜体 `$y$`→*y*、36 个 `$R^{2}\text{-value}$`→`$R^2$ 值`、6 个 `\hat{y}_i` 并入 `E(\hat{y}_i)`；另 4 个为第三轮四个标题中的 C_p/Γ_p 改为 Pandoc 下标 `~p~`）。没有源公式缺失/替换。新增注释及标题中的数学（公式、$n$、$R^2$ 等）均属已核对内容。25 个 display 公式全部有对应。

## 3. 首轮 6 项 P2 的修复核验（全部 `verified`）

| 首轮 ID | 首轮问题（旧哈希 L） | 修复/核验 |
|---|---|---|
| **L10-REV-01** | 10.4 BP~Age+Weight ANOVA 表 Regression Adj SS 55.176（应 555.176）、Total 590.000（应 560.000），无注 | 新注 **L1235–1237**（紧接表 Total 行后）：明确原表 Regression Adj SS 55.176→555.176、Total 590.000→560.000，给出 OLS `SST=560.000, SSR=555.176, SSE=4.824, MSE=0.28376, F=978.25`，并说 Age/Weight Adj SS 49.704/311.910 与摘要 R²99.14%/adj99.04%一致。独立 OLS 复核全部数字正确；原表值保留。**verified**。 |
| **L10-REV-02** | Step 4 R-sq 97.44% 与 adj 97.44% 重复，应97.87%；候选两处表（旧 L320、L901）未注 | 新注 **L325–327**（Step 4 表后）和 **L914–916**（重复表后）：说明两值均印作97.44%，按 cement n=13 最终 `y~x1+x2` 复算 R²=97.87%、adj=97.44%，R-sq 应为97.87%。独立 OLS: 97.8678/97.4414。正文/模型摘要的97.87与注一致。**verified**。 |
| **L10-REV-03** | PIQ 回归方程截距 11.3，应为111.3（旧 L1120） | 新注 **L1134–1136**（紧接方程 L1132）：说明源方程 11.3、同表 Constant 111.3，iqsize n=38 OLS 得111.276（Brain 2.06065，Height −2.72993），故应为111.3；原方程照录。独立 OLS 一致。**verified**。 |
| **L10-REV-04** | 10.3 height-only 斜率 0.2889，应为0.3889（旧 L681） | 新注 **L687–689**（紧接方程 L685）：源印0.2889；martian n=12 OLS 截距 −4.14335、斜率0.388933；10.1 及后文同模型也作0.3889，故应为0.3889；原式照录。独立 OLS 一致。**verified**。 |
| **L10-REV-05** | 10.4 BP 逐步表 R-sq 99.455 / R-sq(adj) 99.045 无 % 的印误；**首轮我误把 99.045 当作 Step3 adj 的 99.35** | 已按源表列对齐重读：该表 stat 行为 `Step1 | Step2 | Step3`；R-sq 为 90.26/99.14/**99.455**，R-sq(adj) 为 89.72/**99.045**/99.35。因此 **99.455 是 Step3 R-sq，99.045 是 Step2 adj，99.35 是 Step3 adj 且正确**。独立 OLS：Step2 BP~Age+Weight R²=99.1386%、adj=99.0372%；Step3 +BSA R²=99.4543%、adj=99.3519%。新注 **L1189–1191** 写“99.455 应为99.45%、99.045 应为99.04%；Step3 R²=99.454%、adj=99.352%；10.2同表99.45%/99.35%”——全部正确，原表值照录。**verified**。首轮该 finding 的 expected 99.35 属审阅者列读取错误，lead 指正后我独立回读列对齐确认。 |
| **L10-REV-06** | 10.9 peru 最佳子集表两格漏首位：adj R² 4.7→44.7（旧 L1514）；R²pred 3.3→43.3（旧 L1519） | 新注 **L1549–1551**（表后）：说明 3 变量行（Years, fraclife, Weight）adj 4.7→44.7；6 变量行（Age, Years, fraclife, Weight, Chin, Forearm）pred 3.3→43.3；peru n=39 全255非空子集 OLS/PRESS：前者 R²49.05%、adj44.68%、pred34.21%；后者 R²64.88%、adj58.30%、pred43.31%。本轮复核与全子集结果一致；原表值保留。**verified**。 |

- 以上 6 项均在**新哈希的 7 条新 remark 中**有对应、可复核的解释；没有静默篡改源表/公式；修复无需改动其他正文。6 项均 `verified`，不再 open。
- **首轮 L10-REV-05 的更正声明**：旧报告/JSON（`reviews/history/...6260...`）中把 99.045 视为 Step3 adj 并写“应99.35”有误；按 lead 指出的列对齐重读及 OLS 复算，正确读法是 Step2 adj（99.04）/Step3 R-sq（99.45），与新增 L1189 注一致。旧报告保留不可改；本轮报告取代它作为当前结论。

## 4. 已有作者译者注与 P3 状态

- 首轮已认可的 7 条作者注（新行号）：**L147**（Sor、6.3 5）、**L252**（β1应为β4）、**L500**（坏锚点+“PIG”）、**L638**（R-Sq a(adj)）、**L1275**（例10.6/10.7 等行文）、**L1390**（x<sub> 漏 x）、**L1578**（表57/58 边界值）。本轮再次核对：均有源依据、内容完整、面向学习者，无内部日志/状态语言；不改为 finding。
- 新增 7 条注（§3）均准确。特别：L1235 的 `SST 560/SSR555.176/SSE4.824/MSE.28376/F978.25` 与 L1189 的 `99.14/99.04/99.454/99.352` 与我独立 OLS 舍入一致；L1549 的 255 子集与 OLS/PRESS 数字一致（3变量 pred34.21、6变量 adj58.30 等）。
- **L10-REV-07 · P3 open**：候选 L1711（10.9 prose，行号比首轮 +28：旧 L1683 → 新 L1711）说“在默认的 0.10 水平下”，而同例输出 L1693 显示 α移出=0.15；源 L6205 也如此。内容为源文术语/默认值不一致，最终模型不受影响；可选加一句澄清。
- **L10-REV-08 · P3 open**：候选 L298 的数学内英文连接词 `x_1 \text{ and } x_2`（源式照录）等极少数可选润色；中文叙述其余流畅。非 P0–P2。
- **非 finding 呈现观察**：13 张源两行表头压成单行 GFM 表头（如 `Brain 1`、`x1..x4`）；数值/数据行全部保留，属已披露的格式适配。源 `callout-warning` 的标题 “Warning Cautions!” 未单独保留，但其 6 条列表与结语完整在 L347–361 blockquote 中。两项均不改变数学内容、不阻断；可供后续排版优化。

## 5. 代码块 A/B/C、独立数值复算与链接/资产（复核）

**9 个代码块全部为 C（R Help 10 软件参考）**；没有 A 或 B 类。分类依据：它们均为 `R Help 10` 中 `lm`/`add1`/`drop1`/`regsubsets` 等参考命令，不是本课核心实现/辅助模拟教学对象。分类不豁免数学/来源核查；代码块与源 `pre` 9/9 逐字相同（本轮新哈希复核），但均未实跑（Rscript 不存在、Minitab 不可用），R 包版本未验证。块行号：**1793–1817、1827–1849、1859–1875、1885–1907、1920–1958、1968–1985、1995–2014、2026–2058、2069–2089**；分别对应火星人、水泥逐步、IQ逐步、BP逐步、水泥最佳子集、IQ最佳子集、BP最佳子集、peru最佳子集/MASS stepAIC、Physical逐步/backward/forward。未运行范围与首轮相同。

**独立 OLS/PRESS**（Python 3.10.20；numpy 2.2.6/pandas 2.3.3/scipy 1.15.3；6 个官方数据于 2026-12-24 重新下载并记录 SHA-256，`reviewer-data-provenance.json`）：

- cement n=13：`y~x1+x2` R²=97.8678%、adj=97.4414%、S=2.40634、SSE=57.9045；`y~x1+x2+x4` R²=98.2335%/97.6447%；全模型 SSE=47.8636、MSE=5.98295。支持 L325/L914 注与首轮检查。
- martian n=12：weight~height 截距 −4.14335、斜率 **0.388933**；weight~height+water 系数 −1.22019/0.283436/0.111212，MSE=0.0170291、0.652793。支持 L687 注。
- bloodpress n=20：BP~Age+Weight SSE=4.82393、SST=560.000、SSR=555.176、MSE=.283760、F=978.248、R²=99.1386%、adj=99.0372%；Age/Weight Adj SS=49.7041/311.9101。BP~Age+Weight+BSA R²=99.4543%、adj=99.3519%、S=.437046。支持 L1235、L1189 注。
- iqsize n=38：PIQ~Brain+Height 截距 **111.276**、Brain 2.06065、Height −2.72993、R²=29.4939%、adj=25.465%。支持 L1134 注。
- peru n=39：5变量 SSE=2360.228、R²=63.8636%、adj=58.3883%、AIC=172.01513、BIC=181.99650；4变量 SSE=2629.708、R²=59.7377%、adj=55.0009%、AIC=174.23159、BIC=182.54940；全 255 子集 OLS/PRESS 逐行核对：3工作变量行 adj=44.6827%、pred=34.2105%；6变量行 adj=58.2976%、pred=43.3127%，与 L1549 注一致。其余 peru 行及水泥/IQ/BP 最佳子集表逐行 OLS/PRESS 都吻合。
- 64 表 ANOVA 自动检查仍只有 **TABLE 50** 的源算术不一致（已由 L1235 注解释）。F tail 等另见 `reviewer-recompute.txt`。未逐项重算所有 VIF、每个逐步中间 p、所有图中的统计量；这些保持与源静态一致，不冒称全部复算。

**链接/资产/SVG**：
- 3 处源坏锚点（2×#perform-basic-regression-analysis、1×#perform-linear-regression-analysis）在锁定 `Minitab_procedures.html` 不存在；候选改到同一官方页上存在的 `perform-a-basic-regression-analysis`/`perform-a-linear-regression-analysis` 并已在 L500 注中说明；可接受，非 finding。
- 6 个数据链接重新下载成功、哈希记录在 `reviewer-data-provenance.json`；assets 目录共 17 个文件：原 16 个 PNG/SVG 哈希路径仍在，另加新 288dpi PNG；当前被 markdown 引用的 16 个不同 PNG 均存在（`reviewer-tables-code.txt`）。新 PNG 文件哈希 `5fe85380…`、1830×1230、87,126 bytes，符合 lead 记录。
- **Fig 10.6 SVG→PNG（第四轮）**：旧候选 SVG 与源 inline SVG 同为 3343 chars、除根 `<svg>` 属性次序与 `viewbox`→`viewBox` 外正文逐字符相同（`reviewer-svg-check.txt`）。新 PNG 由源 SVG 的 288dpi 光栅化得到；独立 ImageMagick 重建与候选 PNG 像素完全一致（AE=0/RMSE=0），见 §1。Lead 报告这是为移除 CourseForge svg 包/PDF 对 rsvg 或 inkscape 的依赖；**L10 当前不再引用 SVG，PDF 依赖冲突已从源头绕开**。本轮未重跑正式 XeLaTeX PDF，构建结果以 lead 的构建日志为准；仍然没有 rsvg-convert/pandoc-crossref（`reviewer-toolchain.txt` 为上一轮记录），此限制已不影响当前 L10 的图片路径。

## 6. 静态检查（当前新哈希）

- `courseforge.exe --library work/iterlight-2.8/candidate/courseforge-library check stat501-regression-analysis --json` → **exit 0，`ok:true`，0 errors / 0 warnings**（本轮重跑，`reviewer-courseforge-check.json`）；这是静态检查，不替代独立审阅。
- Pandoc 3.9：AST 解析 exit 0/stderr 0；`--mathjax -s` HTML exit 0/stderr 0（`reviewer-pandoc.err.txt`、`reviewer-pandoc-preview.err.txt` 均 0 行）。AST 新计数：11 h2、16 h3、45 h4、3 h5、64 Table、18 Image、9 CodeBlock、25 DisplayMath、667 InlineMath（math total 692）、14 remark、3 BlockQuote；四个改后标题渲染为 `<sub>p</sub>` 下标且不含 TeX 数学。没有运行正式 CourseForge PDF/HTML 构建；本机 Pandoc 3.9（非文档的 3.15），`pandoc-crossref` 未安装。
- 工具链：Rscript 未找到；rsvg-convert 未找到；xelatex 存在但未用于全构建；ImageMagick 7.1.2 本机可用（第四轮已用于独立渲染/像素对比；`reviewer-toolchain.txt` 为 heading 轮记录）。
- 第四轮按 lead 所指，用 `read_image` 目检了新 PNG 与独立 SVG 渲染，并做像素级比对；其余 15 个原有图片未逐一重做视觉内容检查（沿用源 archive 哈希/旧轮核对）。未做正式 PDF 页面级视觉审阅；未播放 3 个视频。无 PDF/页面 build 复跑；这些边界不冒称已验证。

## 7. 未解决/未核实（只余 P3 与边界）

- **未解决（非阻断）**：P3 L10-REV-07（10.9 prose 0.10 vs输出0.15），P3 L10-REV-08（数学内英文连接词等可选润色）；以及非 finding 的表头压缩/警告标题文字观察。按 REVIEWER-GUIDE，P3 不阻断；本结论 `passed_with_minor`。
- **未核实**：R/Minitab 未运行；9 个 C 块未执行；R 包版本/当前行为未验证。未运行正式 CourseForge/LaTeX PDF 构建或整章页面视觉检查（Fig 10.6 的画面只做了 PNG/SVG 独立渲染像素与目检）；未逐个复算所有 VIF/中间 p/图点。没有做全书终审、不能替代整书终审或其他单元审阅。
- 本结论仅绑定 `manuscript_sha256=3d48dddab8994e7e685b18790043b010be65a5b2901c66e53ca9788c171e4b5e`；后续任何正文变更（含加 P3 注）都会使本报告失效，需对新哈希重审。

## 8. 证据索引（`work/iterlight-2.8/evidence/B1-L10/`，均相对路径）

- `reviewer-counts.txt`、`reviewer_counts.py`、`reviewer-pandoc-ast.json`、`reviewer-pandoc-preview.html` — 新哈希独立结构计数；`reviewer-math-audit.txt`/`reviewer_math.py` — 数学对照（599/656 + 57，含 4 个标题下标）。
- `reviewer-tables-code.txt`、`reviewer_tables_code.py`、`reviewer-table-rows.txt` — 64 表/代码/图片核对；`reviewer-recompute.txt`、`reviewer_recompute.py`、`reviewer-peru-table-audit.txt`、`reviewer-bestsub-audit.txt`、`reviewer-anova-consistency.txt` — OLS/PRESS/ANOVA 复算。
- `reviewer-source-lines.txt`、`reviewer-source-keys.txt`、`reviewer-suspicious-source.txt` — 源定位；`reviewer-svg-check.txt`、`reviewer-toolchain.txt`、`reviewer-data-provenance.json`、`data/` — SVG/工具链/6 官网数据。第四轮新增：`reviewer-png-visual-check.txt`、`reviewer-png-identify.txt`、`reviewer-svg-render-288.png`、`reviewer-svg-vs-png-ae.txt`、`reviewer-svg-vs-png-rmse.txt`（新 PNG 与独立 SVG 渲染的视觉/像素证据）。
- `reviewer-courseforge-check.json`、`reviewer-courseforge-check.err.txt` — 本轮 `ok:true/0/0`。
- 首轮失败报告/JSON 在 `reviews/history/B1-L10-review-failed-6260.md`、`reviews/history/lesson-10-failed-6260.json`；本报告与 `reviews/final/lesson-10.json` 绑定新哈希。作者自查 `reviews/B1-L10.md` 仅作为背景线索。

**最终建议（供 lead）：** 接受 `passed_with_minor`：第四轮仅 L669 图片引用 SVG→PNG 的 delta 已核对（还原旧哈希证毕），新 PNG 与源 SVG 独立渲染像素完全一致且目检通过；6 项 P2 的译者注按当前哈希仍验证修复，无未解 P0/P1/P2；2 项 P3 可选，不阻断。下一步可按流程继续独立审查记录与构建；本报告不是批准或发布许可，任何后续正文变更（包括可选 P3 注）须再次重绑新哈希。
