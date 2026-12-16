# 数据结构与算法 · 课程档案

状态：2026-12-16 按新规范重做。已发布 MIT 6.006 Session 1（Lecture 1 与 Recitation 1）的忠实翻译（试译样章）；其余 19 个 Session 尚未开始。旧标准读本（合并第 1–2 讲及习题课 2 的编排稿）已下架（`withdrawn`），旧课程档案归档在 `../work/课程制作/data-structures-algorithms/审校/2026-12-16-旧标准课程档案-data-structures-algorithms.md`；本页是现行档案。

## 范围与原课

MIT OpenCourseWare 6.006 *Introduction to Algorithms*，2020 年春季，教师 Erik Demaine、Jason Ku、Justin Solomon；课程归档由 MIT OpenCourseWare 发布。正式书面材料是逐讲的官方 Lecture Notes 和对应 Recitation Notes；当前来源为官方归档 `6.006-spring-2020.zip` 中的 PDF。旧读本把第 1、2 讲和习题课 2 合并并补写代码/练习；新读本不再合并讲次，也不补写。

- 来源清单：[manifests/data-structures-algorithms.yaml](manifests/data-structures-algorithms.yaml)
- 锁定原件：`6.006-spring-2020.zip`，42,713,767 字节，SHA-256 `A740B5A2E4CF0AFDDD4FA3D2621DA342054379B6BD9C442430FD10160246198B`；2026-12-16 下载。归档内资源 `data.json` 的 `license` 字段为 CC BY-NC-SA 4.0，署名为 MIT OpenCourseWare / 2020 课程团队。
- 工作区：`../work/课程制作/data-structures-algorithms/`（原件、`原始资料/session-01/` 的 PDF/PNG/文本、译者 notes、审校记录）。
- 不把旧整理稿、旧样本或 AI 摘要当底本；旧稿只作历史记录，其重排、补代码与原创习题不再沿用。

## 作者风格与表达（原件观察）

- **Lecture Notes** 是课堂投影片式纲要：短句、嵌套要点、粗体强调、实例与反例，最后列出“如何解决算法问题”的三栏算法清单。Recitation Notes 则是连续的讲解式长文（问题、证明、渐近定义、代码、运行时间分析、7 道渐近练习及答案）。两种体裁都保留：不能把纲要扩写成论文，也不能把 Recitation 的长段落拆成要点摘要。
- 原文直接强调的词（correct、problem inputs、correct outputs、single、asymptotic growth、is、equal to、order n、and、log 等）沿用粗体。证明以归纳法进行；Recitation 的证明是口语化纲要，不能伪装成已经严格写出的形式证明。
- 代码是原文的一部分：两段 Python 代码（`birthday_match` 17 行；`StaticArray` 与 `birthday_match` 26 行）按原页逐字符保留，包括标识符、docstring、注释、缩进与 `# O(1)`/`# O(n)` 等标注；原页左侧的排版行号不进入代码，由站点代码高亮显示。
- 原文含公式表格（渐近复杂度/耗时表）、三栏算法清单和许多行内复杂度记号；不重新设计表格、不合并定义。渐近练习与官方答案逐题保留，不补新题。第 1 题只有题干，没有官方解答；第 2–7 题的官方解答照录。
- 本 Session 没有插图。原文页脚/OCW 条款页不作为正文；页眉页脚和页码属于版式，不用译。

## 术语、符号与格式

| 原文 | 本读本译法 | 备注 |
| --- | --- | --- |
| problem / instance | 问题 / 实例 | input、output 分别译输入、输出 |
| algorithm / deterministic | 算法 / 确定性的 | |
| correctness / induction | 正确性 / 归纳法 | |
| efficiency / polynomial time | 效率 / 多项式时间 | |
| asymptotic notation | 渐近记号 | |
| upper bound / lower bound / tight bound | 上界 / 下界 / 紧确界 | $O$、$\Omega$、$\Theta$ 符号保留 |
| Word-RAM / machine word | Word-RAM / 机器字 | 保留 Word-RAM 专名 |
| memory / processor | 内存 / 处理器 | |
| data structure / interface | 数据结构 / 接口 | |
| sequence / set | 序列 / 集合 | items 译“项” |
| static array / dynamic array | 静态数组 / 动态数组 | `StaticArray` 等标识符不改 |
| running time | 运行时间 | |
| reduction | 归约 | 三栏算法清单每栏独立 |

- 数学符号全部沿用原文：$O$、$\Omega$、$\Theta$、$o$、$\omega$、$\log$ 不擅加底数，`w` 的位宽与 $\log_2 n$ 条件、$2^w$ 个地址、$2^{1000}\approx10^{301}$ 等按原页；原文 `=>`、`Sterling`、`millenia` 等拼写/符号问题保留并明标说明，不静默改。
- 脚注 3 条，引用 4 处（脚注 1 在正文和表头各一处）与定义一一对应。用 Markdown `[^1]`–`[^3]` 语法并在文末定义；不使用原始 HTML `<sup>`（站点 Goldmark 默认安全设置会丢弃原始 HTML，且公开门禁禁止）。

## 章节规划与 Session 1 范围

官方书面材料为 20 个 Session（第 21 行的文字仅列日程、无书面讲义，清单在 `coverage_note` 说明）；当前只完成 `session-01`，其余 19 个 Session 为 `not_started`。作业集、测验和练习页尚未纳入本读本清单，后续如制作将按原件单独登记，不能把习题课中的官方练习冒充作业集。

**Session 1 来源与覆盖：**

- Lecture 1: Introduction，PDF 第 1–4 页（实质正文；第 5 页为 OCW 条款页）：Problem、Algorithm、Correctness、Efficiency（含复杂度/耗时表）、Model of Computation、Data Structure、Example Running Time Analysis、How to Solve an Algorithms Problem。含 1 段 Python 代码、1 张渐近复杂度/耗时表、1 张算法清单表、2 条脚注。
- Recitation 1: Algorithms，PDF 第 1–6 页（实质正文；第 7 页为 OCW 条款页）：算法、生日问题、Correctness、Efficiency、Asymptotic Notation（含 $O$/$\Omega$/$\Theta$ 定义）、RAM、StaticArray 代码、Running Time Analysis、Asymptotic Exercises（7 题，第 2–7 题各有官方解答）。含 1 段 Python 代码、1 张渐近类别表、1 条脚注。
- 两段代码共 17+26 = 43 行，内容与原页逐行一致（除三引号字形统一为标准 `'''`）。原文页眉、页脚、页码和 OCW 条款页属版式/引用说明，不译；没有其他遗漏。
- 本 Session 有 5 条明标 `译者注`：`=>` 疑为 `>=`；Recitation 归纳证明的读法；$n=1000$ 时 $2^n\approx10^{300}$ 的数值差异；原文行号 8/9/11 与同页 26 行代码实际 18/19/21 的对应；练习 7 的 “larger” 倍数关系、充分大 $n$ 与 Sterling/Stirling 拼写。所有源文疑点都保留原句/原代码/原值并透明说明，未改算法或题解结论。

## 复核与发布

- 译者：独立翻译代理只写工作区，交付 `译稿/session-01-draft.md` 与 `session-01-notes.md`；初稿 SHA-256 `E67BC618…81CA3CF`。
- 独立复核：忠实度、算法/代码/数学、中文三方向由独立子代理分别完成。首轮发现 P2 后，主代理补入 5 条明标译者注、修正练习 7 的倍数措辞、补回源文粗体并做局部术语润色。所有修订经三方向按最终稿小签 PASS；随后技术 QA 发现原 `<sup>` 脚注被 Goldmark 丢弃，主代理只把脚注改为 Markdown `[^n]` 并复验、三方向再次签核。最终稿 `5A10D7E351FB7A3144BAD9EF0F76595882B368740BEF11B855CDC494FE76014E`，24,895 bytes / 324 行；open P0/P1/P2=0，可接受 P3 记录在 `../work/课程制作/data-structures-algorithms/审校/session-01-issue-log.md`。最后技术 QA 发现 13 处闭 `**` 紧跟中文导致字面输出，只在闭标记后加 13 个空格（无文字改动），三方向完成最终排版签核 PASS，构建实测字面 `**` 为 0。
- 发布数据：`data/textbooks/data-structures-algorithms.yaml`，章节 `manifest_id: session-01`、`slug: session-01`、标题「第 1 讲 · 引论与习题课」。YAML 载入后的 `body`（LF）SHA-256 与 manifest 绑定值一致：`5A10D7E351FB7A3144BAD9EF0F76595882B368740BEF11B855CDC494FE76014E`。manifest 该章 `translation.status: approved`、三方向 `passed`、`publication.status: published`。
- 技术/视觉：两段 Python 代码通过 `ast.parse`；所有数学区通过站点 KaTeX 真检；Hugo 正常渲染 4 个脚注引用、3 条脚注，无 Raw HTML 警告；搜索索引收录。视觉、窄屏代码横向阅读、打印记录见 `../work/课程制作/data-structures-algorithms/审校/session-01-visual-qa.md`。
- 用户 2026-12-16 明确委托完成方案、确认版权并授权自主推进；发布依据该授权，不声称为用户逐项人工验收。

## 进度与下一步

- Session 1 已完成并公开；其余 19 个 Session 为 `not_started`，不得把旧读本恢复。
- 后续按官方 Session 顺序逐讲翻译 Lecture + Recitation，继续把代码/复杂度/官方练习与答案作为跨学科验证重点； Homework、Quiz 等后续单独登记。
