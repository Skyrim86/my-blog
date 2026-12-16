# 机器学习 · 课程档案

状态：2026-12-16 按新规范重做。已发布第 1 章「线性回归」的忠实翻译（试译样章）；第 2–6 章旧标准整理稿已下架（`withdrawn`），待逐章重做；第 7–21 章尚未开始。旧标准课程档案归档在 `../work/课程制作/machine-learning/审校/2026-12-16-旧标准课程档案-machine-learning.md`；本页是现行档案。

## 范围与原课

Stanford CS229 *Machine Learning*。主来源为官方合订本 [CS229 Lecture Notes](https://cs229.stanford.edu/main_notes.pdf)，2026-08-23 版，作者 Tengyu Ma、Andrew Ng；2026 暑期课程官网列出的教师为 Jehangir Amjad、Anand Avati。课程教师与讲义作者分开记在清单的 `course.instructors` 和 `course.source_authors`，不把授课学期与合订本逐讲直接等同。预备知识为多元微分、线性代数与概率。

- 来源清单：[manifests/machine-learning.yaml](manifests/machine-learning.yaml)
- 锁定原件：`cs229-main-notes-2026-08-23.pdf`，5,355,993 字节，SHA-256 `87176D102DBEB431DC61F99F8E13A39B02209A01298EEAFCCF7ED69F7D69E1F8`，278 个 PDF 页；2026-12-16 锁定。
- 授权：用户 2026-12-16 确认本课程适用 CC BY-NC-SA 4.0。公开仓库只记许可证、证据摘要和核验日期；私人依据留在工作区。
- 工作区：`../work/课程制作/machine-learning/`（原件、逐页渲染 `原始资料/ch01/`、译者 notes 与审校记录）。
- 不使用旧标准整理稿、旧样本或第三方 AI 摘要作底本；旧中文译本只作历史与术语对照，不充当源文。

## 作者风格与表达（原件观察）

- 讲义是课堂讲述式长文：第一人称复数、直接提问、箴言式提醒句与脚注并用。概率解释、局部加权回归等节明确区分假设与结论，并保留 “assuming”“may”“often”“by no means”等限定；译文不把这些语气改成定理或摘要。
- 第 1 章从扩展房价数据表开始，先引入假设、代价函数与 LMS 更新，再依次推导矩阵导数、正规方程、概率解释和局部加权回归。不能把后续节的结论提前，也不能省略任何顿号内的疑问句或括号说明。
- 第 1 章有 3 处无题注的图（梯度下降等高线、住房价格散点拟合、欠拟合/拟合曲线/过拟合三联图）。原图无图注，不编造图号或文字题注；沿用原图，`alt` 只作无障碍说明。开头数据集表格逐格保留，包括 5 个数据行与省略行。
- 第 1 章含 4 条原文脚注与 2 条编号公式 (1.1)/(1.2)。脚注原文有差异化的限定语（如 $X^TX$ 可逆性、学习率递减），全部保留并作为 Markdown 脚注排在文末。

## 术语、符号与格式

| 原文 | 本读本译法 | 备注 |
| --- | --- | --- |
| linear regression | 线性回归 | 章题 |
| supervised learning / hypothesis | 监督学习 / 假设 | 首次出现附英文 |
| cost function / least-squares cost function | 代价函数 / 最小二乘代价函数 | |
| ordinary least squares | 普通最小二乘 | OLS |
| gradient descent | 梯度下降 | |
| learning rate | 学习率 | $\alpha$ |
| LMS / Widrow-Hoff | LMS 更新规则 / Widrow-Hoff 学习规则 | 保留缩写 |
| batch / stochastic / incremental gradient descent | 批量 / 随机 / 增量梯度下降 | |
| normal equations | 正规方程 | |
| design matrix | 设计矩阵 | $X$ |
| matrix derivatives | 矩阵导数 | $\nabla_Af(A)$ 按原文记号 |
| maximum likelihood / log-likelihood | 最大似然 / 对数似然 | 两侧条件保留 |
| locally weighted linear regression (LWR) | 局部加权线性回归（LWR） | 首次给缩写 |
| bandwidth parameter | 带宽参数 | $\tau$ |
| parametric / non-parametric | 参数化 / 非参数 | |
| underfitting / overfitting | 欠拟合 / 过拟合 | |

- 符号沿用 $h_\theta(x)$、$J(\theta)$、$\theta_j$、$x_0=1$、$d$、$x_j^{(i)}$、$X\in\mathbb{R}^{n\times(d+1)}$、$\vec y$、$\mathcal N(0,\sigma^2)$、$\tau$；不跨课程统一记号。
- 正文用 `$…$` / `$$…$$`，编号公式保留 `\tag{1.1}`、`\tag{1.2}`，引用 `(1.1)`/`(1.2)` 不变。原代码/算法关键字（`Loop`、`for`、`until`、`for every j`）作为原公式保留。

## 章节规划与第 1 章范围

清单按官方 21 章逐章登记、顺序即原书顺序。第 1 章 **Linear regression** 对应 PDF 第 10–21 页（印刷第 9–20 页；PDF = 印刷 + 1），从开篇房价表到脚注 4，共 4 个带编号的小节和 2 个子节：1.1 LMS algorithm、1.2 The normal equations（1.2.1 Matrix derivatives、1.2.2 Least squares revisited）、1.3 Probabilistic interpretation、1.4 Locally weighted linear regression。原章没有习题，自然结束，未补题、未补例、未新增推导或总结；除 3 条明标 `译者注` 外，没有其他 `reader-block` 补充。

**原文疑点与处理（均保留原句或公式并由独立复核确认）：**

- 1.1 向量化更新后，原文称式 (1.1) 求和号内的量是 $\partial J(\theta)/\partial\theta_j$，但按本章 $J$ 定义它实际等于 $-\partial J(\theta)/\partial\theta_j$。原句与式 (1.1) 都保留，并在段后加明标 `译者注`（原句、式与负号的关系）。这是唯一阻断级源文问题，数学复核独立验证后关闭。
- 1.2.2 设计矩阵处原文说 “$n$-by-$d$ + 1”；按 $x_0=1$ 与 $d$ 不计 $x_0$，计入截距时 $X$ 为 $n\times(d+1)$。正文写 $n\times(d+1)$，括注保留原文写法，并用 `译者注` 说明维度，未静默改公式。
- 1.4 权重依赖段原文重复写 “we’re trying to evaluate $x$”。正文按上下文写“计算预测值 $h(x)$”，并以 `译者注` 记录原文 $x$ 的写法，避免误解为对 $x$ 本身求值。
- 原文小疵（p14 “of if”“is replace”、p18 “principal” 等）按语义翻译，记录在译者 notes 与审校报告，不另加注。其余“略去 $y^Ty$”“梯度下降总收敛（若学习率不过大）”等原文条件均保留，不加强为无条件定理。

## 复核与发布

- 译者：独立翻译代理只写工作区，交付 `译稿/ch01-draft.md` 与 `ch01-notes.md`；初稿 SHA-256 `54CD1EAF…17F98516`。
- 独立复核：忠实度、数学/专业、中文三方向分别由独立子代理完成。首轮发现问题后，主代理做最小修订（3 条 `译者注`；把 procedure 改“做法”、两处 alt 润色），修订稿哈希 `A5223F04142C22EE7B7756BD7F2221E3B26E60AF70760FC41DC3EE972DA64890`，24,441 bytes / 343 行。三方向随后均签核 PASS：open P0/P1/P2=0；可接受 P3 记录见 `../work/课程制作/machine-learning/审校/ch01-issue-log.md` 及各报告 addendum。技术 QA 另发现 7 处闭 `**` 紧跟中文导致 Goldmark 字面输出，只在闭标记后加 7 个空格（无文字/公式改动），最终稿 `78858C1EA0FF1B009CDA62A23450725A3AB9FD26CE4495EB564E4B5562B57537`（24,448 bytes / 343 行），三方向均完成最终排版签核 PASS，构建实测字面 `**` 为 0。
- 发布数据：`data/textbooks/machine-learning.yaml`，章节 `manifest_id: ch01`、`slug: ch01`、标题「第 1 章 · 线性回归」。YAML 载入后的 `body`（LF）SHA-256 与 manifest 绑定值一致：`78858c1ea0ff1b009cda62a23450725a3ab9fd26ce4495eb564e4b5562b57537`。manifest 该章 `translation.status: approved`、三方向 `passed`、`publication.status: published`。
- 图片：3 张原图由官方 PDF 对应页按原始矢量区域裁出，保存在 `assets/images/course-reader/cs229-ch1-{contours,housing-fit,fit-comparison}.png`；只作裁去页边，未重绘、未改数据、未加图号。alt 为无障碍自述，不是原文图注。
- 技术/视觉：公式、脚注、图、搜索索引、窄屏/暗色、打印检查记录见工作区 `../work/课程制作/machine-learning/审校/ch01-visual-qa.md` 与发布报告。
- 用户 2026-12-16 明确委托完成方案并确认版权后授权自主推进；本轮发布依据该授权，不声称为用户逐项人工验收。

## 进度与下一步

- 第 1 章已完成并公开；第 2–6 章旧整理稿仍 withdrawn，不得把旧稿当作现行译文；第 7–21 章为 not_started。
- 后续按章翻译官方 21 章，先完成第 2–6 章替换，再进入第 7 章及以后；参数、概率与矩阵公式继续按同一规范独立复核。
