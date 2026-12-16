# 单变量微积分 · 课程档案

状态：2026-12-16 起按新规范重做；已完成并发布 **MIT 18.01SC Session 1** 的忠实试译，其他讲次尚未开始。旧标准读本（合并第 1–3 讲）已下架，旧课程档案归档在 `../work/课程制作/single-variable-calculus/审校/2026-12-16-旧标准课程档案-single-variable-calculus.md`；本页是现行档案。

## 范围与原课

MIT 18.01SC *Single Variable Calculus*，2010 年秋季，讲师 David Jerison；公开课程由 MIT OpenCourseWare 提供。课程面向单变量微分、积分和无穷级数，含讲义、例题、习题与考试。当前选择的官方文字主线是发布包中每一 Session 的讲义、Problem 与 Solution，而不是旧中文样本。旧 18-01SC 原始资料整理系统（`/courses/18-01sc/`）仍是原件入口和对照材料，不在此次下架的三门旧标准读本之列。

- 来源清单：[manifests/single-variable-calculus.yaml](manifests/single-variable-calculus.yaml)
- 锁定原件：MIT OCW 2010 秋季官方包 `18.01sc-fall-2010.zip`，144,257,022 字节，SHA-256 `28928d200c609168daca4f73dc3ab08483c532d4a26280bf1c18470ea0c7fc39`；2026-12-16 下载，归档内资源 `data.json` 的 `license` 字段为 CC BY-NC-SA 4.0。
- 仓库外工作区：`../work/课程制作/single-variable-calculus/`。只把经批准的正稿写入 `data/textbooks/`；未审稿、校次记录和原始 PDF 都不进公开数据。

## 作者风格与表达（原件观察）

- 讲义是课堂讲述的口吻，统一用 “we / we’re / we’ll”，把读者带入推导；有时直接向读者提问：“But what is a tangent line?”、“How do we compute the equation of the line tangent…?”，Question 之后才给计算对象或理由。译文保留第一人称复数与直接提问，不改成百科式说明。
- 论述从几何图像进入：先看到割线与切线（Session 1, Clip 2），再问如何计算斜率，再引入 Δx、Δf 并写极限（Clip 3–5）。不能把后面才出现的公式提前；也不把“先看图形”的段落改写成抽象定义。
- 强调词和口语转折（“It is NOT just…”，“That’s a tall order”）是有意的。保留其分量：用加粗或中文语气词对应，不删，也不额外加强成确定性的断言。
- 定义直接写在行内（“Definition: The derivative …”），编号列表只承担题目本身的 (a)(b)(c)。译文沿用原小标题、编号、项目层级和句间逻辑，不另造“学习目标”“要点”“小结”等栏目。
- 图注是 “Figure 1: …” 的短说明；正文在别处说明图义。图、图注、正文不交叉改写。

## 术语、符号与格式

| 原文 | 本课译法 | 备注 |
| --- | --- | --- |
| derivative | 导数 | 首次出现写“导数（derivative）”；函数在一点的导数，不是导函数这一新概念 |
| differentiation | 微分 / 求导 | 依上下文；单元名可译“微分”，动作译“求导” |
| tangent line | 切线 | |
| secant line | 割线 | |
| slope | 斜率 | |
| limit | 极限 | 原讲义的“limit of secant lines”等短语保持同一说法 |
| difference quotient | 差商 | 出现在 Clip 5 的注解式公式中 |
| Secant Approximation mathlet | Secant Approximation mathlet | 原工具专名；不擅自改名 |
| Δx、Δf、x₀、f′(x₀)、m | 沿用原符号 | 不用 h 替换 Δx；不用跨课程的统一符号改写 |
| P = (x₀, f(x₀))、Q | 沿用 | |

数学区用 Markdown 的 `$…$` / `$$…$$`，由站点 KaTeX 渲染；原文没有的编号不添加。公式与图注的原文出处用源归档中的 `parent_title` 和资源文件名定位。术语首次出现附英文只用于真正引入术语的位置，不重复堆叠。

## 章节规划（试译与后续）

官方归档含 102 个 Session 和 11 个 Problem Set；清单逐项列出并全部标为 `not_started`，除当前试译的 `session-001` 外不开始批量翻译。Session 1 的官方材料按顺序是：

1. Lecture Notes：Ses1a Welcome to 18.01；Ses1b Geometric Interpretation of Differentiation；Ses1c Geometric definition of the derivative；Ses1d Slope as Ratio；Ses1e Main Formula（五个 PDF）。
2. Problem：`e7035a3c1ce003dca5766a3746101695_MIT18_01SCF10_ex01prb.pdf`，*Secants and Tangents*。
3. Solution：`4c79fff7e6ea9fb28d9c6002995757c6_MIT18_01SCF10_ex01sol.pdf`，含复述题目的官方解答。
4. Worked Example：`68a59e6c2e777ee29a9236d54f779a64_lec1ses1ex1-secants.pdf`，*Secants and Tangents*。

**重复材料决定（独立复核确认）**：逐行对照并按页图像比对后，Worked Example 与 Solution 除换行、∆/Δ 字形和页脚外基本是同一题解，没有独有内容；译稿不单列 Worked Example，保留原件链接、notes 和 manifest 记录。官方 Solution 文件开头重复的题面则照原样补回 `### 官方解答 → #### 题面复本`，随后用 `#### 解答` 回到 Solution 正文；不删任何一版。证据在工作区 `审校/`。

**原图**：Session 1 有两张不同的原图——`secant-tangent.webp`（Ses1b 与 Ses1c 各出现一次）和 `rise-run.webp`（Ses1d 与 Ses1e 各出现一次）。两图来自原 PDF 的许可材料，放在现有 `assets/images/course-reader/`；正文四处的出现位置和图注都保留，即使相邻两节重复。图注译自原注，不把教材图改写成新示意图。

**原文待核疑点（不静默修正）**：

- Problem 4(b) 写 “when Δx was 0.5”；Solution 对同一题的复述写 “when Δx was 0.25”；两个原件如此。先保持各自原文，不合并成一个“正确”版本。待独立复核与可能的官方勘误核对后在审校记录中处理。
- Solution 的 “Any non-zero value of Δx with … is correct” 区间来自 Mathlet 的近似读数，与严格到两位小数的误差界可能有出入；旧样本自行补的误差推导不属于原文，不能带进新译稿。数学复核独立计算后再决定是否需要克制的译者注。
- Ses1b 的定义句在原件中缺一个右括号；Ses1e 有 “the the graph” 的重复词。属明显排版/文字笔误，翻译按明显正确的语义处理但在审校记录留痕；不把原文改成另一套公式。
- Problem 原文依赖 Secant Approximation mathlet。新译稿保留所有与 Mathlet 相关的题目说明和数值答案，不引入旧标准的自建交互工具；`### 题目` 中已用明标 `译者注` 说明“本页未嵌入该 Mathlet”，给出官方入口（2026-12-16 可达）：<https://live.ocw.mit.edu/ans7870/18/18.01SC/f10/mathlets/secantApproximation.html>。没有复制 Mathlet 页面的代码或内容。

## 试译进度与审阅

- 2026-12-16：旧标准合并读本下架；新规范、清单、唯一 Skill 与发布门禁落地（提交 `e5b5d10`）。
- 2026-12-16：Session 1 翻译代理只写工作区；首轮独立复核（忠实度、数学、语言）共提出 P2 问题，主代理统稿后三位复核者在最终哈希上复验并签核 PASS。最终稿无 P0/P1/P2 open；不影响含义的可选 P3 保留原处理并记录在 `审校/session-01-issue-log.md`。
- 最终发布正文：`data/textbooks/single-variable-calculus.yaml` 的 `session-01`（`manifest_id: session-001`），YAML 载入后的 LF `body` SHA-256 为 `6cd45ef8a469d7e6b730bbf8b2b964c50ea7858a8b853ce186112b310912db09`；manifest 中 `translation.status: approved`、三方向 `passed`、`publication.status: published`。
- 已落实的源文处理：Ses1b 缺右括号补足并加 `译者注`；4(b) 的 0.5/0.25 并存并加 `译者注`；三处 Δx 范围保留原数并加 `译者注` 说明显示读数口径、精确严格近似范围和 2(c) 的 0.46 例外；Mathlet 用链接的译者注。未把旧样本的“补充推导”或自写算例放进正文。
- 用户 2026-12-16 明确委托“完成这个计划”“自主推进”并确认版权不是问题（CC BY-NC-SA 4.0）；试译发布依据该授权，不声称为用户逐条人工验收。
- 对照旧样本：旧 `data/reader-1801sc-derivatives.yaml` 把五节改为“曲线在一点的斜率”等标题，删去了 mathlet 操作说明，压缩了 Problem 4(b) 的提问并加入“补充推导/步长误差”等新内容；它是旧标准，不作为新译文的忠实度基准，只在术语和错漏对照时参考。

## 工作区与入口

- 原件与页面：`../work/课程制作/single-variable-calculus/原始资料/session-01/`（PDF、渲染 PNG 和文本辅助）。
- 试译稿：`../work/课程制作/single-variable-calculus/译稿/session-01-draft.md`（只写工作区）。
- 来源映射、疑问和审校：`../work/课程制作/single-variable-calculus/审校/`。
- 旧标准档案与样本：`../work/课程制作/single-variable-calculus/审校/2026-12-16-旧标准课程档案-single-variable-calculus.md`；仓库旧样本仍在 `data/reader-1801sc-derivatives.yaml`（原始资料门户，不是新读本）。
- 其他：`manifests/single-variable-calculus.yaml` 记录 102 个 Session、11 个 Problem Set 与来源；根目录 [README](README.md) 记录站点生成与 18-01SC 旧资料系统。
