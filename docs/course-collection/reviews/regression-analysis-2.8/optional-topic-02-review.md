# ITERLIGHT 2.8 B1 · optional-topic-02 独立三方向审阅（第五轮，最终）

**审阅对象（当前正文）**：`work/iterlight-2.8/candidate/courseforge-library/courses/stat501-regression-analysis/chapters/optional-topic-02/manuscript.md`

- 当前正文：**62,542 bytes，927 行，SHA-256 `34a596ace09b6363206416c8b92c98022b54fa1fdc0c4e4b0b72098c1f2e9aa7`**（UTF-8、LF）。
- 锁定源：`work/课程制作/regression-analysis/原始资料/stat501/Topic2TSandAutocorr.html`，**179,922 bytes，SHA-256 `a99585a7ca08839fe0a380e5bbc2e5b566c9f8d6f3d77bcb415c3e9e2250aa24`**。
- 审阅者：`source-recovery`（独立，不是本单元作者；作者为 `content-topic2`）。第五轮时间：2026-12-24（UTC `2026-12-24T11:21:02Z`）。
- 范围：**full_chapter**。审阅对象是上述 hash 的当前候选稿；**任何再改正文都会使本报告/hash 绑定失效，必须重算 hash 并重新审阅**。
- **结论：passed_with_minor（无 open P0/P1/P2；2 个 P2 已 verified；5 个可选 P3 open；T2-REV-08 P3 已 verified）**。

**五轮绑定**：

1. 第一轮 hash `e6bd6e9127d2fbbf64fc4cb0376457162c918a6f8ed9491b03a40f6d085bbc9e`（61,463 B / 919 行，LF）为 `failed`（2 个 P2 open）。
2. lead 只加入两条译者注（L198–200、L548–550）→ 第二轮 `28b50d3b741828c408e0a8e3238549d8e6b886db29c6ad2344a0189d29d59f91`（62,512 B / 927 行，LF），审阅为 `passed_with_minor`；删掉这两段后重算哈希精确等于 `e6bd…bbc9e`（`reviewer-rereview.json`）。
3. lead 为解决 XeLaTeX 对单帧 GIF 的尺寸识别失败，只把 **L410/L427** `.gif`→`.png`（Pillow 无损单帧 PNG）→ 第三轮 `8426068d631c960a97585850a33c5246870538316499bee0db54ad90ffb56871`（62,512 B / 927 行，LF），审阅为 `passed_with_minor`；把这两处 `.png` 换回 `.gif` 后重算哈希精确等于 `28b50d…f91`（`reviewer-rereview-r3.json`）。
4. 第四轮（历史）：lead 把 **L459** 原以裸 `\\` 分隔的两条方程包成 `\begin{aligned}...\end{aligned}` 并以 `&=` 对齐 → `d45041ac37a7db1c200bec19b19447f0106b29e4d361816b1d459c285ac6ba3e`（63,469 B / 927 行）。**归一化换行后的文本 diff 只有 L459 这一行**；去掉 `aligned` 包裹与 `&` 对齐符后，显示内容与上一轮完全逐字相同（`1.08073`、`-1.412/(1-0.829)=-8.2573` 均未变；`reviewer-rereview-r4.json`）。**当轮发现**：第四轮文件把全部 927 个行尾从 LF 改成 CRLF（+927 bytes），与 alignment 改动 +30 bytes 相加正好是 63,469−62,512=957 bytes；这不改变数学/文字，但不符合 `library-format.md` 的 LF 文本约定，列为非阻断 P3 T2-REV-08 供 lead/format owner 决定。
5. lead 接受 P3 T2-REV-08，仅把 927 个 CRLF 行尾恢复为 LF（不改任何文本/公式）→ 当前第五轮 `34a596ace09b6363206416c8b92c98022b54fa1fdc0c4e4b0b72098c1f2e9aa7`（62,542 B / 927 行，UTF-8 LF）。把第四轮 raw bytes 的 `\r\n`→`\n` 后**逐字节等于当前稿**（`reviewer-rereview-r5.json`）；L459 aligned 公式仍在，文本与第 3 轮相比仍只有 L459 一行不同。T2-REV-08 **verified**。

五轮都未改 manuscript，没有任何批准/发布/latest 写入，也没有 commit/push/deploy。

> 证据来源：本报告的表格/代码/数学计数与图片 hash 来自审阅者自己的脚本
> `evidence/B1-Topic2/reviewer_checks.py`（结果 `reviewer-checks.json`，旧轮已另存 `reviewer-checks-round1.json`、
> `reviewer-checks-round2.json`、`reviewer-checks-round3.json`、`reviewer-checks-round4.json`）；图片像素核对使用 Pillow 与 `read_image`（见 §2）；
> 数值来自 `reviewer_recompute.py`（`reviewer-recompute.json`，官方数据 + numpy/scipy）。
> 作者自查报告 `reviews/B1-Topic2.md` 与作者证据只作交叉参考，不替代本审阅。

## 1. 覆盖与结构核对

第五轮再次从锁定源 main 与当前候选稿解析（当前 UTF-8 LF）；下列计数来源同上（源 HTML main，不含导航/侧栏）：

| 项目 | 源 | 当前候选 | 结论 |
|---|---:|---:|---|
| h1 页面题名 | 1 | 0（由 plan chapter.title 承担） | 符合内容约定 |
| h2 / h3 / h4 / h5 实际标题 | 6 / 15 / 25 / 3 | 7 / 15 / 9 / 3 | 17/17 覆盖项全部覆盖 |
| 覆盖项 T02-01…T02-17 | 17 | 17 个范围分别落稿 | 全部映射见下表 |
| 表格 | 14 | 14 | **14/14** 全部行、表头、表体单元格与源一致（空白规范化；各轮均 true） |
| 教学 `<img>` 图 | 10 | 10 | **10/10** 目标存在并验证：8 张与源/锁定文件字节 SHA-256 相同；Fig 8/9 为单帧 GIF 的无损 PNG（首帧像素完全相同，见 §2） |
| 非 img 图 / iframe / video / SVG | 0 | 0 | 无；没有可下载的嵌入媒体 |
| 源 `pre.sourceCode` R 代码块 | 4（18/16/66/34 行） | 4（同） | **4/4** 与源文本逐行相同（各轮均 true；行尾换行规范化） |
| display / inline TeX | 42 / 173（215） | 44 / 194（238） | 见 §4；把 L459 的 aligned 壳去归一后，源 215 串 214 个逐字出现，唯一缺失是已注明的 `\sum\_` 修正项；新增 2 条注带入数学引用 |
| 源脚注 | 2 | 2 refs + 2 defs | 完整，保留 `2π/f` 波长和 stochastic process 注 |
| Try It!/官方解答 | 0 | 0 | 未造题，`courseforge:exercise/solution` 0 |
| 正文链接实例 / 唯一 URL | 18 / 10 | 18 / 10 | 10 个唯一 URL 均能对应锁定源 `href`；未另换来源 |
| 译者注 | — | **11** | 旧 9 条 + 新增 2 条；逐条复核见 §6 |
| 源 `/` 分隔线 | 6 内容 + 1 callout 装饰 | 6 `---` | 装饰线省略不影响内容 |

候选标题口径：源 `Overview` 是 h3，按约定改为 `## 概述`；源 `Objectives` 是 callout，按约定成为 `### 学习目标`；
源 16 个软件输出 h4 伪标题改为 16 个粗体输出标签（模型摘要 2、系数 8、回归方程 3、自相关函数：RESI1 1、
方差分析 1、Durbin-Watson 统计量 1）；源 9 个真实 h4、3 个 h5 原层级/原顺序保留。因此候选
`h2=7, h3=15, h4=9, h5=3` 与源 `h2=6, h3=15, h4=25, h5=3` 的差异**不是漏节**。

### 17 个覆盖项到当前候选位置的独立映射

| 覆盖项（B0 T02） | 当前候选行范围 | 核对内容 |
|---|---|---|
| T02-01 Overview | L1–23 | 概述 4 条问题；学习目标 7 条 |
| T02-02 T.2.1 Autoregressive Models | L24–106 | AR 定义、ACF/PACF、例 1/例 2、Fig 1–5、2 表 |
| T02-03 T.2.2 Regression with Autoregressive Errors | L107–138 | 误差 AR(1)、方差/协方差/相关公式 |
| T02-04 T.2.3 Tests and Remedial Measures | L139–352 | DW、Ljung-Box（含新注 L198–200）、CO、HL、一阶差分、预测 |
| T02-05 T.2.4 Examples | L353–501 | 例 3 员工数据、例 4 石油数据、Fig 6–9、表 10–14 |
| T02-06 T.2.5 Advanced Methods | L502–671 | T.2.5.1 ARIMA（含新注 L548–550）、T.2.5.4 GLS、T.2.5.2 指数平滑、T.2.5.3 谱分析（保留源顺序） |
| T02-07 Software Help h2 | L672–679 | 软件帮助导语与标题词序注 |
| T02-08 Minitab Help h3 | L680–681 | Minitab 帮助小标题 |
| T02-09 Google stock（Minitab） | L682–689 | 5 条操作 |
| T02-10 Earthquakes（Minitab） | L690–696 | 4 条操作 |
| T02-11 Blaisdell（Minitab） | L697–721 | 原始回归、CO、HL、FD、预测操作 |
| T02-12 Metal fabricator（Minitab） | L722–731 | 5 条操作 |
| T02-13 R Help h3 + R logo | L732–735 | R 帮助标题、R 标志图（无伪造图号） |
| T02-14 Google stock（R） | L736–772 | 9 条操作 + C01 代码（L752–771） |
| T02-15 Earthquakes（R） | L773–801 | 7 条操作 + C02 代码（L783–800） |
| T02-16 Blaisdell（R） | L802–881 | 8 条操作 + C03 代码（L813–880） |
| T02-17 Metal fabricator（R） | L882–927 | 7 条操作 + C04 代码（L892–927） |

所有源 h2/h3/h4/h5（包括 T.2.5 乱序小节、源伪输出 h4）都在候选对应范围内；没有发现漏段/漏题/新造题。
`T.2.5.4` 在 `T.2.5.2` 前、`T.2.5.1→T.2.5.4→T.2.5.2→T.2.5.3` 的源顺序在候选 L502–671 得到保持，L508–510 有说明。
源两处“Try It”不存在；候选无 exercise 注释。

## 2. 图片资产核对（8 张字节相同 + 2 张无损像素等价；10/10）

审阅时另读 `assets/` 与 `reviewer-checks.json`：8 张候选文件与源 main teaching `<img>`/锁定 R logo **字节 SHA-256 相同**；
Fig 8/9 的源 `figure9_06.gif`/`figure9_08.gif` 是**单帧** GIF，当前候选用 Pillow 无损转换的
`stat501-topic2-figure9-06.png` / `-08.png` 代替引用。经 Pillow 复开，GIF 均 `n_frames=1`，PNG 与原 GIF 的
首帧转 RGBA 后 `ImageChops.difference(...).getbbox() is None`（像素差为 0），尺寸分别 400×248、406×298；
原 GIF 仍在 `assets/`（未被引用）且 bytes 与 source-archive 原 GIF 相同（`sha256 fa8e0deb…570509`、
`d299b44f…b247`）。PNG 的 SHA-256 是 `97a8b01102d8fa3288c1ae38a663a22c22960f4036418894068c5e6a2853c413`
（28,342 B）与 `20fe30196fcbf4d54dc964ce77fcb7cbcd6b4f4fead1b83366ba3580412dfbfa`（63,510 B）。
**无重画、无外站替代图**。

| 图 | 源相对路径 | 候选资产 | bytes | 当前候选位置 |
|---|---|---|---:|---|
| Fig 1 | `assets/google_plot_01.png` | `stat501-topic2-google-plot-01.png` | 110332 | L56 |
| Fig 2 | `assets/Partial_Autocorrelation_for_price.png` | `stat501-topic2-partial-autocorrelation-for-price.png` | 9419 | L60 |
| Fig 3 | `assets/Scatterplot of price vs lag1price.png` | `stat501-topic2-scatterplot-price-vs-lag1price.png` | 8300 | L68 |
| Fig 4 | `assets/Time Series Plot of Quakes.png` | `stat501-topic2-time-series-plot-of-quakes.png` | 8450 | L78 |
| Fig 5 | `assets/Partial Autocorrelation for quakes.png` | `stat501-topic2-partial-autocorrelation-for-quakes.png` | 9572 | L82 |
| Fig 6 | `assets/15.4_plot_02.png` | `stat501-topic2-15.4-plot-02.png` | 24837 | L363 |
| Fig 7 | `assets/Partial Autocorrelation for RESI.png` | `stat501-topic2-partial-autocorrelation-for-resi.png` | 9512 | L386 |
| Fig 8 | `assets/figure9_06.gif`（单帧） | `stat501-topic2-figure9-06.png`（无损） | 28342 | L410（原 GIF 11633 B 未引用保留） |
| Fig 9 | `assets/figure9_08.gif`（单帧） | `stat501-topic2-figure9-08.png`（无损） | 63510 | L427（原 GIF 26942 B 未引用保留） |
| R logo | `assets/Rlogo.png`（锁定） | `stat501-topic2-rlogo.png` | 48148 | L734 |

10/10 全部存在并验证：8 张字节 SHA-256 相同，2 张 PNG 与对应源 GIF 首帧像素完全相等（`reviewer-checks.json` 的
`images_byte_exact_others=true`、`images_pixel_equivalent_special=true`；完整 64 位 SHA 与 GIF/PNG 证据在
`reviewer-checks.json`、`reviewer-rereview-r3.json`）。本轮另用 `read_image` 实际打开两张 PNG：Fig 8 是
“Scatterplot of Gas vs Oil”（400×248，散点与直线关系），Fig 9 是“Residuals Versus the Order of the Data
(response is Gas)”（406×298，残差时序、底部 Pearson RESI1/reslag1=0.829）；与图注/正文角色一致。
图号/题注：源图 caption 只有 `Fig 1`…`Fig 9`（R logo 无 caption）；候选题注保留 1–9，没有章号前缀/伪造图号。
位置顺序与源一致（Fig 1–5 在 T.2.1；Fig 6–7 在 T.2.4 例 3；Fig 8–9 在例 4；R logo 在 R Help）。
未发现新增/删去的图片，也没有图旁文字或图注的改动（第二轮仅新增两条 remark；第三轮仅替换 L410/L427 的
文件引用后缀）。

## 3. 表格、代码与公式（第五轮复测）

- **表格**：`reviewer-checks.json` 中 `tables_rows_equal` 为 14/14 个 `true`，各轮均 true；14 个 Markdown 表都含
  全部表头、表体、空单元格/`Incorrect Estimate` 中间行及负号（空白规范化后逐项相等）。没有重排/删列/改数字。
- **代码**：4 个 R 代码块（C01 L752–771 18 行，C02 L783–800 16 行，C03 L813–880 66 行，C04 L892–927 34 行）
  与源 `<pre>` 文本 4/4 精确相同（各轮均 true；仅去掉最终换行；保留空行、缩进、注释、大小写）；
  **没有运行 R 或 Minitab**。代码块所在的小节、导语和 “R Help” 位置与源一致。
- **数学**：源 `span.math` = **215**（173 inline + 42 display）；当前候选提取 = **238**
  （194 inline + 44 display；较第一轮 224 多出的 14 个 inline 来自新增两条译者注）。
  去代码/行内代码后直接按原始串比较，源 215 串缺 2 个：`\sum\_` 与 L459 的旧 display；把 L459 的
  `\begin{aligned}` 去壳并删掉对齐 `&` 后，它与源/上一轮该 display 逐字相等
  （`reviewer-checks.json.math.aligned_unwrapped_each_in_source=[true]`；内容为
  `\hat{\beta}_1=1.08073\\ \hat{\beta}_0=\dfrac{-1.412}{1-0.829}=-8.2573`），归一化后唯一缺失就是源
  `\sum\_{i=1}^{p}`（多写反斜杠），候选改成有效的 `\sum_{i=1}^{p}`，有译者注；候选多出的数学串共 24 个出现
  （23 种，含重复 `d=2`）：1 条修正串 + 旧 9 条注引用 + 新 2 条注带入 13 个引用。2 个源内嵌
  `equation*` 的行内环境被排成 display（候选 L222–224 注），所以 display 42→44 的差可解释。
  **没有未经说明的源公式修改**；新增两条注中的数学已在 §6/§7 复核。
- **Pandoc MathML 快速复核（第五轮）**：实际运行 `pandoc 3.9 -f markdown+fenced_divs+tex_math_dollars
  -t html5 --mathml --standalone`；exit 0，stderr 日志 0 bytes（无 warning），输出
  `reviewer-r5-render.html`（第四轮 `reviewer-r4-render.html` 也保留）192,129 bytes，含 **238 个 `<math>` 元素、44 个 `display="block"`**；原 L459 的两个方程
  现在作为同一 display 的 aligned 行输出（与数学提取/表达式核对一致）。这是 MathML 语法复核，不等同于完整网页/PDF 视觉。
- 源 `\Sigma(1)`、`s \Lambda`、`\Phi(P)(B^s)`、`X_fd}`、`\sum\_` 等原样/修正与注均逐项读源核对，见 §6。
- **非 img 图/媒体**：源 main 中 iframe=0、video=0、svg=0；候选 0；没有外部视频须保留为链接。源 `<details>`
  代码折叠 4 个确实存在，但候选无对应“显示代码”提示，列为 P3（§7）。

## 4. 独立数值复算（复核旧结果，未因新注改变）

使用官方数据链接下载到 `evidence/B1-Topic2/reviewer_data/`（2026-12-24，HTTP 200；SHA-256：
`blaisdell.txt 4c8698fbe788…c1792b`、`earthquakes.txt 2f0f863701fa…f204`、`employee.txt 6ba2d553a7fb…52b33a`、
`google_stock.txt e457c8ddadd7…fb34`），用 **Python 3.14 + numpy 2.3.5 + scipy 1.18.1** 独立跑 OLS/t/df/χ²；
脚本 `reviewer_recompute.py`、输出 `reviewer_recompute.json`。**未重跑 Minitab**（各轮均如是；本轮仅 L459 的 TeX 对齐与换行，不影响数值）。

- **例 2（Quakes，AR(3)，n=100 → 97 个可用滞后行）**：独立 OLS 得
  `Constant 6.44916, lag1 0.164238, lag2 0.071252, lag3 0.269282`，SE ≈ `1.78646, 0.10063, 0.10128, 0.09783`，
  `S=3.85068, R²=13.8825%, adj R²=11.1046%`，lag3 t=2.7526 p=0.00711、lag1 p=0.1060、lag2 p=0.4835；
  与候选/源表 6.45、0.164、0.071、0.2693、3.85068、13.88%、11.10%、p=0.106/0.484/0.007 在显示位数内一致
  （第二轮这些表格未改，`reviewer-recompute.json` 与第一轮相同）。
- **Blaisdell 原始模型（n=20）**：`Constant -1.4547500, indsales 0.17628281`（源表 -1.455/0.17628），
  `DW=0.7347256`（源 0.734726），残差滞后无截距斜率 `r=0.63116356`（源 0.631164）。
  CO 变换：`Constant -0.3941105, X_co 0.1737583`，SE `0.16723 / 0.0029567`，DW `1.6502475`；原尺度截距
  `-1.06852`、SE `0.4534`，与候选/源 -1.068 / 0.453 在显示位数内一致。
  Hildreth-Lu：`rho=.96` 的 SSE 在 0.10…0.99 网格中最小；变换回归 `0.0711732`、`0.1604536`，SE
  `0.0579749/0.0068401`，DW `1.725439`，原截距 1.7793、SE 1.4494，均与源一致。
  一阶差分：无截距斜率 `0.1684878`、SE `0.0050960`；带截距 DW `1.7488339`；均值 24.569/147.625（显示 147.62），
  `24.569−0.16849×147.62≈−0.3035`，与源 -0.303 一致。预测用源显示数 `28.767`、残差 `0.013`、`29.392`、`29.40`
  复算皆在显示精度内。
- **员工模型（n=60）**：`Constant 2.847911, vendor 0.12244172`、SE `3.29996/0.00942322`、DW 0.3592396，
  `S=1.58979, R²=74.4306%, adj=73.9898%`；残差滞后无截距斜率 `0.83138498`。
  CO 变换得 `Constant 4.87560, slope 0.04794979`，SE `0.786553/0.0130001`；原尺度截距 28.9156、SE 4.6648
  （源表用已舍入的 4.876、0.787 得 28.918、4.667；差异只是显示舍入，未发现实质错误）。
- **Ljung-Box（旧 P2 的复算依据，第二轮保持不变）**：从官方 `blaisdell.txt` 的 OLS 残差按标准样本 ACF 计算得
  `r1=0.62600462`，`Q1=20×22×r1²/19=9.075157`，χ²₁ p=0.002591，故源/候选显示的 **Q=9.08、p=0.0026 与官方数据相符**。
  但若只按源表印出的 `ACF=0.624005` 代入，Q=9.01727（9.02），p=0.00267。**源表 ACF 值 0.624005 与 Q 9.08 不相容**，
  独立数据支持 Q 值，指向 ACF 的源表转录/排印误差。第一轮未披露记为 P2；第二轮已新增 L198–200 译者注并 **verified**
  （详见 §6、§7）。源表/Q 未被修改。
- **其他理论**：AR(1) 平稳误差的 `E=0, Var=σ²/(1−ρ²), Cov=ρσ²/(1−ρ²), Corr=ρ` 逐式核对正确；
  DW 统计量、Ljung-Box 的 `Q=n(n+2)Σr_j²/(n−j)`、Cochrane-Orcutt 截距/SE 缩放、差分回归截距恢复、
  单/双/Holt-Winters 平滑递推和谱分解中的 ACF/PACF 说明与标准公式一致。**GARCH 不在源 Topic2 中**
  （源没有 GARCH 段落或公式），候选没有 GARCH 不是漏译；没有来源可复算 GARCH。
- **旧 P2 的数学问题**：T.2.5.1 的 `W_t−Σ_{k=1}^d W_{t−k}=(1−B)^dY_t` 是源的错误一般化
  （d=2 时按此式会多减 `W_{t−2}`，且 d=1 也不等于一阶差分）；第一轮记为 P2。第二轮在 L548–550 已加
  精确校订注并保留源式；**verified**（详见 §7）。

## 5. 代码块 A/B/C 分级（独立判定，第五轮未变）

| 块 | 当前候选位置 | 行数 | 独立等级 | 依据与验证 |
|---|---|---:|---|---|
| C01 R Help Google | L752–771 | 18 | **C 软件参考** | 位于可选 R Help，非课程核心实现/作业；代码与源 pre 逐字一致；未运行 R。Google n=105 已核；无核心计算结果依赖该块。 |
| C02 R Help Earthquakes | L783–800 | 16 | **C 软件参考** | 同上；源代码仅 read.table/ts/pacf/lag/lm；未运行。Quakes AR(3) 已用官方数据独立 OLS 复算。 |
| C03 R Help Blaisdell | L813–880 | 66 | **C 软件参考** | 可选软件帮助，展示 Durbin-Watson、Ljung-Box、CO/HL/FD 的 `car::dwt`、`Box.test`、`lm` 等；不是必做实验。代码 66 行逐字同源；关键结果用独立 numpy/scipy 从官方数据复算相符。 |
| C04 R Help Metal/Vendor | L892–927 | 34 | **C 软件参考** | 同 C03 的员工数据软件帮助；C 级，34 行逐字同源；关键系数/DW/CO 结果已独立复算；未运行。 |

**结论**：4 块均为 **C**；没有把核心实现/必做实验降为 C 的理由（源课是统计概念课，R Help 是可选软件参考）。
本审阅未安装 R/Minitab，未执行任何一块；C 级的未实跑不阻断，已披露为限制。若项目把软件帮助视为必做实验，
应改判 B 并执行/记录相应运行，但当前证据与既有 STAT 501 软件帮助做法支持 C。

## 6. 11 条译者注逐条复核（旧 9 条 + 新 2 条）

| 当前候选行 | 来源问题 | 复核 |
|---|---|---|
| L198–200（**新**） | Minitab 表 `ACF=0.624005` 与同表 `LBQ=9.08` 不能按通常公式互证 | **已复核并接受**：官方 `blaisdell.txt` 独立 OLS 残差 `r1≈0.626005`，`Q1=20×22×r1²/19≈9.075→9.08`，`p≈0.00259→0.0026`，与表的 Q/p 一致；用 `0.624005` 算得≈9.02；源表 ACF 疑为转录/排印错；Q/p 与结论保留。公式/数据/推导正确，精确定位在 L196 之后。第一轮 P2 T2-REV-01 **verified**。 |
| L222–224（旧 L218–220） | 源 L905/L906 把 `equation*` display 环境包在行内 `\(...\)` | 两处原文确实如此；改为列表项下 display 块仅排版修复，TeX 内容逐字保留，必要且准确。 |
| L302–304（旧 L298–300） | 源 L1075 `predictor X_fd}` 多 `}` | 源确为 `X_fd}`；候选 L300 保留并加注“疑为排版残留”；可以，非阻断。 |
| L484–486（旧 L480–482） | 源 L1461 `Overestimation of the standard errors…` 与前文低估矛盾 | 源确为 Overestimation；上下文核对支持疑为 Underestimation 笔误；候选正文照译“高估”并注，必要、依据准确。 |
| L508–510（旧 L504–506） | 源 T.2.5 小节顺序 2.5.1→2.5.4→2.5.2→2.5.3 | 源标题行 L1494/L1525/L1534/L1568 证实；候选保留顺序并注，不重排。 |
| L526–528（旧 L522–524） | 源 L1498 `\sum\_{i=1}^{p}` | 源串确有多余反斜杠；候选改为 `\sum_{i=1}^{p}` 有效 TeX，数学未变，是 215 中唯一缺失源串；注准确。 |
| L548–550（**新**） | 源 T.2.5.1 d 阶差分一般式 `W_t−Σ W_{t−k}=(1−B)^dY_t` 有数学错误 | **已复核并接受**：d=2 按通式多减 `W_{t−2}`，d=1 也非一阶差分；注中正确递推 `Δ^dY_t=Δ^{d−1}Y_t−Δ^{d−1}Y_{t−1}` 与二项式展开正确；指出 ARIMA `(1−B)^dY_t` 定义本身正确并保留源式。第一轮 P2 T2-REV-02 **verified**。 |
| L564–566（旧 L556–558） | 源 L1512 公式 `\Phi(P)(B^s)` vs L1513 定义 `\Phi_P(B)` | 原式确用 `\Phi(P)(B^s)` 而定义为 `\Phi_P(B)`；注准确，但仍只提 Φ，源同式亦写 `\Theta_Q(B^s)` 而定义 `\Theta_Q(B)`；建议补充（P3 T2-REV-03）。 |
| L588–590（旧 L580–582） | 源 L1528 `s\Lambda=\sigma\Omega^{1/2}`；L1529 末项 `X^T Ω Y` | 原式确如此；GLS 常规末项 `X^T Ω^{-1}Y`、常用 Λ∝Ω^{-1/2} 的说明正确；候选未改源式，仅提示核对。 |
| L674–676（旧 L666–668） | 源 L1587 “Time & Series Autocorrelation” 与页题词序不同 | 源 HTML 标题确为 `Time &amp; Series`；候选按语义译并注，准确。 |
| L748–750（旧 L740–742） | 源 L1667 文字 `read-table`，R 代码 L1686 使用 `read.table` | 源确为两者不同；候选保留文字并注指代码，准确。 |

除此之外，源脚注、粗体输出标签、重复 h3 标题等原文特征保留；未发现新增 AI 题/解答/来源。源中无 Try It。
第二轮只新增 L198–200 与 L548–550 两条 remark，未改其他注或任何正文（旧 hash 重建证明）。

## 7. 问题台账（第五轮）

- **P0/P1**：无。
- **P2**：T2-REV-01、T2-REV-02 均 **verified**，无 open P2。
- **P3**：T2-REV-03…07 open（可选，非阻断）；T2-REV-08 已 verified。

### T2-REV-01 · P2 · **verified** — Ljung-Box 表的 ACF/Q 不一致

- 位置：当前候选 **L190–196**（表行 L194，正文 L196）；新增解释 **L198–200**；源 `Topic2TSandAutocorr.html` **L889–L891、L896**。
- 第二轮核验：L198–200 新注已按第一轮 required_fix 写明“表 ACF 0.624005 与 LBQ 9.08 不能按通常公式互相核对；
  官方 blaisdell.txt（n=20）独立复算 r1≈0.626005、Q1=20×22×r1²/19≈9.075、p≈0.00259→0.0026，与表中 Q/p 相符；
  若用 0.624005 仅得 Q≈9.02；源表 ACF 疑为转录/排印错误；Q=9.08 与 p=.0026 保留，结论不变”。与独立复算数值一致，
  位于表/段后，保持源表值与 Q/p 未改。**verified**（2026-12-24）。
- 保留证据：`reviewer-recompute.json → blaisdell_ljung_box`；`reviewer-rereview.json` 证明仅新增注、其余正文 hash 不变。

### T2-REV-02 · P2 · **verified** — ARIMA d 阶差分一般公式错误

- 位置：当前候选 **L546**（T.2.5.1 的 `align*` 最后一行）；新增解释 **L548–550**；后续 ARIMA 定义 **L552–554**；源 **L1507–1509**。
- 第二轮核验：L548–550 已写明源式 `W_t−Σ_{k=1}^d W_{t−k}=(1−B)^dY_t` 与 d=2 展开冲突（多减 W_{t−2}）、d=1 也不对；
  正确递推 `Δ^dY_t=Δ^{d−1}Y_t−Δ^{d−1}Y_{t−1}` 及二项式展开正确；`(1−B)^dY_t` 的 ARIMA 定义正确；原式照录。
  公式与注的数学逐项核对正确，未改源 display；**verified**（2026-12-24）。

### 仍 open 的 P3（可选；非阻断）

- **T2-REV-03 · P3 · open**：L564–566 的“季节算子”注只指出 `\Phi(P)(B^s)` vs `\Phi_P(B)`，但源 L1512 同一式还有
  `\Theta_Q(B^s)`，而 L1513 把 `\Theta_Q(B)` 定义为 `1−\sum \Theta_j B^{s×j}`；建议在注中一并说明 M-A 季节算子
  的记号差异（只是记号说明，勿改源公式）。
- **T2-REV-04 · P3 · open**：L342、L344 的 `\hat y_{20}=-1.068+0.17376(171.7)) =28.767` 与 `\hat y_{21}=…(175.3))=29.392`
  有源 L1186/L1188 多出的右括号；候选逐字保留但未加注。结果与显示精度正确；可选补一句源括号残留说明。
- **T2-REV-05 · P3 · open**：L580 的 `\Sigma(1)`（源 L1526）“given earlier for AR(1) model”在锁定 19 页仅出现这一次；
  未见其定义。可加一句提示它指 AR(1) 误差的协方差矩阵；不改公式。
- **T2-REV-06 · P3 · open**：源 R Help 的 4 个 `<details class="code-fold">` / `Show the code` 未保留为 `显示代码`
  提示（当前候选 count 0；源 details 4）；代码本身 4/4 精确。可在 L752/783/813/892 的 R 围栏前各加“显示代码”，
  与已发布 lesson-01..04 惯例一致；非阻断。
- **T2-REV-07 · P3 · open（language）**：少量可读性润色可选：L248 “当这种偏差严重时，它会严重削弱…” 重复“严重”；
  L612 “权重指数式递减”可作“权重按指数递减”；L504 “第 T2.5.1–T2.5.4 节”可统一“T.2.5.1–T.2.5.4”。均不改变含义。
- **T2-REV-08 · P3 · verified（format/byte，第四轮发现，第五轮修复）**：第四轮曾把 927 个行尾全部转成 CRLF
  （+927 B；加上 L459 aligned wrapper +30 B 解释 62,512→63,469）。第五轮 lead 只做 `\r\n`→`\n`：当前文件
  927 LF、0 CRLF，62,542 B，hash `34a596…e9aa7`；把第四轮 raw bytes CRLF→LF 后精确等于当前。aligned L459
  公式和其余文本未变；与第 3 轮相比仍仅 L459 一行不同。`library-format.md` LF 约定恢复，**verified**。

## 8. 未核实与限制

- 本轮**没有运行 R 或 Minitab**：4 个 R 块按 C 级静态逐字核对；数值核对是用官方数据 + numpy/scipy 独立 OLS/χ²。
  不把任何模型输出说成重跑软件所得。
- **没有做整书构建、PDF/A4、Hugo/独立 HTML 渲染或 KaTeX 实渲染**；只做静态/文本/数学代数与数值核查。
  lead 报告 XeLaTeX 因两张 GIF 的图形尺寸识别失败；本轮用 Pillow 核对 PNG 与源 GIF 首帧像素相等、用
  `read_image` 实际打开两张 PNG，但**没有在审阅中重编译 PDF/XeLaTeX**。排版与视觉属后续技术检查。
  lead 另行进行的 Blog 输出 TeX 规范化（`mbox→mathrm` 等）不是本 CF 候选变更；
  本报告只绑定并复核 CF manuscript hash `34a596ace09b6363206416c8b92c98022b54fa1fdc0c4e4b0b72098c1f2e9aa7`。
- 官方石油数据源 L1298 明示 `dataset no longer available`；未取得其原始 82 个月数据，因此只核对了算术恒等式
  （-1.412/(1-.829)、2.529/(1-.829)、截距/标准误等）和公式，不独立拟合石油数据。
- 未重新 live 请求 10 个唯一 URL；已核对它们全部与锁定源 `href` 相同、实例 18 个；作者证据 `links-check.txt`
  另有 2026-12-24 HTTP 200 记录，但本审阅未把它当自己的实测。未下载/打包数据到候选。
- 第四轮/第五轮改动范围已由 reviewer 独立重建：当前 LF 稿相对第 3 轮 `reviews/history/content-pre-webmath-fix/optional-topic-02.md`
  （`8426…b56871`）**只有 L459 一行**不同（旧 `$$\hat{\beta}_1=1.08073\\ \hat{\beta}_0=...$$` → 新
  `$$\begin{aligned}\hat{\beta}_1&=1.08073\\ \hat{\beta}_0&=...\end{aligned}$$`）；去 aligned 壳/`&` 后逐字相同，
  数字 token `1.08073`、`-1.412`、`-0.829`、`-8.2573` 完全相同。第四轮 raw bytes 曾把 927 个行尾全部
  LF→CRLF（+927 B；加上对齐 wrapper +30 B 使 62,512→63,469 B，hash d450…）；第五轮 lead 仅 `\r\n`→`\n`，
  当前 62,542 B、927 LF、0 CRLF、hash `34a596…e9aa7`；把第四轮 raw bytes CRLF→LF 后**逐字节等于当前稿**
  （`reviewer-rereview-r5.json`）。T2-REV-08 因此 verified。作者自查报告与作者 QA 仅作交叉对照；本审阅的
  检查由 reviewer 脚本独立重跑。
- 本审阅为 `full_chapter` 范围，绑定当前 hash `34a596ace09b6363206416c8b92c98022b54fa1fdc0c4e4b0b72098c1f2e9aa7`；若后续再改正文，需按新 hash 重审并重新记录
  reviews/批准状态。本报告不是批准、不是发布授权，也不是整书终审。

## 9. 审阅产物索引

- 本报告：`work/iterlight-2.8/reviews/B1-Topic2-review.md`
- 结构化结论：`work/iterlight-2.8/reviews/final/optional-topic-02.json`
- reviewer 独立检查（当前/旧轮）：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-checks.json`、
  `reviewer-checks-round1.json`、`reviewer-checks-round2.json`、`reviewer-checks-round3.json`、
  `reviewer-checks-round4.json`、`reviewer_checks.py`、`reviewer-checks-rereview.log`、
  `reviewer-checks-r3.log`、`reviewer-checks-r4.log`、`reviewer-checks-r5.log`
- 第二轮重建证明：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-rereview.json`
- 第三轮重建/像素证明：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-rereview-r3.json`
- 第四轮 aligned/换行证明：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-rereview-r4.json`
- 第五轮 CRLF→LF 归一等价证明：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-rereview-r5.json`
- Pandoc MathML 输出/日志：`reviewer-r4-render.html`、`reviewer-r5-render.html`、
  `reviewer-r4-pandoc.log`、`reviewer-r5-pandoc.log`（均 exit 0，stderr 0 bytes）
- reviewer 数值复算：`work/iterlight-2.8/evidence/B1-Topic2/reviewer-recompute.json`、
  `reviewer_recompute.py`、`reviewer-recompute.log`、`reviewer_data/*.txt`（官方数据，下载于 2026-12-24）
