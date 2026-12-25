# STAT 501 Lesson 05 单行标记修订 · 独立增量审阅（delta）

| 项目 | 内容 |
|---|---|
| 审阅者（reviewer） | `independent-subagent-r2-l05-delta`（独立子代理审阅者；非作者、非教材发布者） |
| 审阅日期 | 2026-12-25（Asia/Shanghai） |
| 范围（scope） | `delta` —— 仅 `stat501-regression-analysis` 的 `chapters/lesson-05/manuscript.md` 第 458 行强调标记（emphasis/markup）修复，以及该行与官方来源、已公开 Blog 读本的对照 |
| 对照基线 | 真实库 Git `HEAD` = `0685945f63bf0dacc1c203ac9e965dc7e1676c84`；旧 L05 原始稿 68,856 B，SHA-256 `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df` |
| 新版对象 | 当前工作区 L05 原始稿 68,847 B，SHA-256 `edafa6c76d2c30567b1d61edc1a9b8fe46393dddb4d207fe89d3f59fea8544d7` |
| 结论 | **fidelity `passed_with_notes`；specialist `passed`；language `passed_with_notes`**；未解决 P0–P2 = **0** |

> **范围声明**：这是对**一行标记变化**的增量审阅。它不是对 lesson-05 整章、全书 18 章或 771 页的重新审阅，不是人工视觉验收，也不是构建/发布批准。本文所有结论仅绑定上表新旧两个哈希；路径均为相对路径。

路径口径：`courses/...` 相对课程库根，`my-blog/...` 相对含 `my-blog/` 的工作区根；`chapters/...`、`reviews/...`、`originals/...` 等课程内路径相对 `courses/stat501-regression-analysis/`。

## 1. 唯一改动：第 458 行，净减 9 字节

| 状态 | 取法 | 字节 | SHA-256（实测） |
|---|---|---:|---|
| OLD | `git show HEAD:courses/stat501-regression-analysis/chapters/lesson-05/manuscript.md` | 68,856 | `2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df` |
| NEW | 当前工作区 `courses/stat501-regression-analysis/chapters/lesson-05/manuscript.md` | 68,847 | `edafa6c76d2c30567b1d61edc1a9b8fe46393dddb4d207fe89d3f59fea8544d7` |

实测事实：

- 两版均 **1,434 个 LF、0 个 CRLF、0 个 CR、无 UTF-8 BOM**，末尾有 LF；按 `\n` 切分为 1,435 段（末段为空），即 **1,434 行正文**。
- 逐行比较（`split(b"\n")`）**只有第 458 行不同**；`git diff --numstat` 为 `1  1`，其余 1,433 行（以及末尾空段）逐字节相同。
- 字节级公共前缀 **28,769 B**、公共后缀 **40,059 B**；OLD 差异段 28 B、NEW 差异段 19 B（`28769 + 28 + 40059 = 68856`；`28769 + 19 + 40059 = 68847`）。净减 9 B 全部来自该行星号标记变化。
- 没有换行符、编码、BOM、缩进或相邻行变化。

**OLD 第 458 行**

```text
好了，既然知道了何时可以将两个矩阵相乘，那么怎样相乘呢？下面是用 **A** 乘以 ***B*** 得到 **C =** **A**B*** 的基本规则：
```

**NEW 第 458 行**

```text
好了，既然知道了何时可以将两个矩阵相乘，那么怎样相乘呢？下面是用 **A** 乘以 **B** 得到 **C = AB** 的基本规则：
```

逐字符辅助核验：

- 把两行的全部 `*` 删除后，两行**逐字符相同**：`好了，既然知道了何时可以将两个矩阵相乘，那么怎样相乘呢？下面是用 A 乘以 B 得到 C = AB 的基本规则：`。
- OLD 有 21 个 `*`，连续段长度 `2,2,3,3,2,2,2,2,3`；NEW 有 12 个 `*`，连续段长度 `2,2,2,2,2,2`，即 6 对 `**…**`、三处强调（A、B、C = AB），无孤立星号、无跨行结构。
- 文字、数字、变量、括号、标点全部保留；变化仅限强调标记的分组。

## 2. 官方来源证据：破损 emphasis 不是数学记号

- 官方快照：`originals/stat501-online-2026-12-16/stat501-2026-12-16.zip`，1,076,034 B，SHA-256 `9497a0ffe0b25968578551dabeba6610b58d8c5e3a796195f96d4246bdbdd725`，共 19 个成员。
- 成员：`stat501/Lesson05.html`，解压后 **221,341 B**，SHA-256 `c7eb1ac675fffa3493ca7644a47f8a36e96fa53d301d2f8191c7ac4ca82edec6`，3,867 个 LF、0 个 CRLF、无 BOM。
- 该 HTML 第 **1313** 行原文：

```html
<p>Okay, now that we know when we can multiply two matrices together, how do we do it? Here’s the basic rule for multiplying <strong>A</strong> by <strong><em>B</em></strong> to get <strong>C =</strong> <strong>A</strong>B***:</p>
```

来源的原始形态与含义：

- 原文意思是“既然知道何时可乘，怎样相乘？下面是用 A 乘以 B 得到 `C = AB` 的基本规则”。
- 在 “by B” 处，**B** 是 `<strong><em>B</em></strong>`（粗斜体）；**A** 是 `<strong>A</strong>`（粗体）。
- 句尾 `to get <strong>C =</strong> <strong>A</strong>B***` 中，`<strong>` 在 `C =` 后提前闭合，`A` 仅单独加粗，`B` 位于标签之外并紧跟三个未配对星号；即来源自身的强调标记失衡。原始 HTML 源码里并没有连续的 `AB***` 字面串（`A` 与 `B` 之间隔着 `</strong>`）；直接统计原始 HTML：`AB***` 0 次、`B***` 1 次、`<strong>C =</strong>` 1 次、`<strong><em>B</em></strong>` 1 次。去标签后的可见文本才呈现 `AB***`。
- 因此 `AB***` 是**来源标记缺陷的残留**，不是乘号、不是上标/星号数学记号，也不改变来源命题 `C = AB`。
- NEW 把该句的强调整理为 `**A**`、`**B**`、`**C = AB**`：移除了游离星号并把 `C = AB` 完整置于粗体内；A、B、C、等号和 `AB` 的数学指称均未改。

**非阻断备注（排印归一）**：源文 B 为粗斜体；NEW 的 `**B**` 为粗体（只保留粗体、不加斜体）。这是一处同一行内的强调样式归一，不影响数学语义、文字或句读；它与已公开 Blog 读本第 458 行的写法一致。若要求逐字形复刻来源的 `<strong><em>B</em></strong>`，可另议保留斜体，但不构成本次修订的阻断项。

## 3. 与已公开 Blog 读本对照

- 公开读本：`my-blog/course-chapters/regression-analysis/lesson-05.md`，**68,170 B**，SHA-256 `34787fdcae3b4ab526145c6470ea222ab3c90dfb0737bfa15d5f8a556ebf1622`，1,434 个 LF、0 个 CRLF、无 BOM，1,434 行正文。
- 实测该文件第 **458** 行与 NEW 第 458 行**逐字符相同**（逐字节相等），与 OLD 第 458 行不同。
- 旧 2.8 证据 `my-blog/docs/course-collection/reviews/regression-analysis-2.8/regression-analysis-2.8.yaml` 的 `chapters.lesson-05`（第 2068–2070 行）：
  - `candidate_sha256: 34787fdcae3b4ab526145c6470ea222ab3c90dfb0737bfa15d5f8a556ebf1622`
  - `reviewed_cf_manuscript_sha256: 2a19cce364bd6357fe5c56c833cfa53022a45d4fa2843b7bbe52c74cbbe2d3df`
- 旧 2.8 公开清单 `my-blog/docs/course-collection/manifests/regression-analysis.yaml` 第 128 行：lesson-05 的 `manuscript_sha256` 仍为 `34787fdc…f1622`。

**为什么修的是 CF 原始稿而公开 Blog 正文无需变化：** 2.8 公开侧的该行在更早的 R1.5 已做过同样修复（旧 2.8 全书报告 `reviews/book-review-2.8.md` 的 R1.5 节明确记载 Blog 侧把 L05 第 458 行改为 `**A**`、`**B**`、`**C = AB**`，而 CF canonical 未改）。于是出现“公开正文已正确、CF 原始稿仍带旧标记”的绑定差。本次只把 CF `chapters/lesson-05/manuscript.md` 第 458 行对齐该公开行，因此：

- 公开正文候选哈希 `34787fdc…f1622`（及文件本身）**不需要且没有变化**；
- 在 `book_content_sha256` 包含 CF 手稿的前提下，CF 全书指纹随这一行变化，需由新的全书增量审阅重新绑定（详见同批 `book-delta-review.md`）。

**旧 2.8 审阅记录与独立性**：旧 L05 独立报告 `reviews/2.8-independent/lesson-05-review.md`（40,055 B；SHA-256 `9567245d44ed2df48de30afe93e2ef97eae093fbb6e40fe879bb637ea923e476`）绑定旧稿 `2a19cce3…`，结论为 `passed_with_minor`、5 项 P3 open、无 open P0–P2。对该报告全文检索未见 `AB***`、`458`（作为行号）或 `基本规则` 的记录，即旧 L05 报告未把这一行残留列为 finding；本次是针对该行的新增加核验，不以旧结论代替。旧全书报告 R1.5 的 Blog 侧记录与本次实测的 Blog 行一致。

## 4. 三方向结论

| 方向 | 结论 | 依据与备注 |
|---|---|---|
| **fidelity（忠实性）** | **`passed_with_notes`** | 官方句义为 `C = AB` 的乘法规则；NEW 复原完整 `C = AB`，去掉的是来源破损的 `***` 残留，不删除或添加任何数学对象。备注：源 B 的粗斜体在 NEW 中归一为粗体。 |
| **specialist（数学/专业）** | **`passed`** | 第 458 行只声明“用 A 乘以 B 得到 C = AB 的基本规则”。与未改动的局部上下文一致：第 454 行说明 A 为 2×3、B 为 3×5 时 AB 可行且 C = AB 为 2×5；第 460 行定义 C 的 (i,j) 元素为 A 第 i 行与 B 第 j 列的内积。没有公式、符号、维度、证明、数字或结论变化；去星号后逐字符相同。**本结论仅是本行的局部一致性与无变更核对，未重新复算整章或全书数学。** |
| **language（语言/排版）** | **`passed_with_notes`** | 去星号后中文用词、语序、全角冒号、空格与句末标点均未变；NEW 的 12 个 `*` 成 6 对平衡标记、无 `***` 残留。备注同 fidelity：B 由粗斜体变粗体；未改措辞，不产生新歧义。**未做人工视觉验收**；既有最终产物的文本抽取佐证见第 5 节。 |

## 5. 实际检查、最终产物对应位置与边界

只读检查已实际执行：

- Git `show`/`diff --numstat`、SHA-256、字节/逐行比较（新旧、旧 Blog、官方 HTML）。
- Python `zipfile` 只读流式读取官方 zip 成员；`hashlib` 复算大小/哈希。
- 对既有最终产物做机器文本检索（不是人工目检）：
  - 新构建 PDF `builds/20261225T143505Z-baace6fd/book.pdf`：**771 页**；全部 771 页抽取文本中 `AB***` 命中 **0** 次（去空白后仍 0 次）；`C = AB` 命中 2 次，均在第 **216** 页；该页文本 span 显示 `C =`、`A` 与新的 `AB` 为 `LMRoman10-Bold`（旧公开 PDF 第 216 页的 `B***` 为 regular、`B` 为 BoldItalic），说明生成结果在文字与字重上确已修复。此处的完整产物核验见同批 `book-delta-review.md`。
  - 新构建 HTML `builds/20261225T143505Z-baace6fd-2/web/index.html`：`AB***` 0 次，恰有 1 处 `<strong>C = AB</strong>`。
- 旧公开 PDF `my-blog/static/downloads/courses/regression-analysis-notes.pdf`：771 页，第 216 页含 1 次字面 `AB***`（实测旧公开 PDF 19,285,801 B，SHA-256 `e10a8c21680f9ef7048cb55218463c041b2a9ef7f55026a4bc24a6056cd62df0`）。
- 读取旧 2.8 的 L05 报告、全书报告相应段落，以及 `chapters/lesson-05/reviews.yaml`、`book-review.yaml` 的当前绑定。

**未执行 / 不声称：**

1. 未重审 lesson-05 其余行、其他 17 章或全书的全部内容；不是整章重审、不是 771 页逐页视觉重审，也不是新的完整三方向验收。
2. 未做 PDF 页面截图/像素级视觉检查；第 5 节的 PDF 核验是文本与字体 span 抽取结果，不能替代人工视觉验收。
3. 未运行历史软件 R、Minitab 或重新计算本章统计例子；只核验该行文本与局部数学指称。
4. 未重新运行构建器或修改任何审阅状态；只读核对已存在的构建与记录。
5. 官方来源 HTML 的破损标记仍在源快照中（未改上游）；本次只修 CF 译文手稿该行。

## 6. P0–P2、非阻断观察与最终判定

- **未解决 P0 = 0，P1 = 0，P2 = 0**；未发现本次修订引入的新实质性问题。
- 非阻断观察：
  1. B 的强调由粗斜体归一为粗体（与公开 Blog 和上下文矩阵字母粗体一致；纯排版）。
  2. 新构建 PDF/HTML 的出版说明仍沿用 `ITERLIGHT 2.8 正式版（2026-12-24）` 字样（属未改动的既有出版说明，不改变该行数学修订事实；详见 `book-delta-review.md`）。
- 最终判定：**fidelity `passed_with_notes`；specialist `passed`；language `passed_with_notes`；本次单行增量复核通过，无阻断性缺陷。**

**公开可移植声明**：本报告只含相对仓库路径、哈希与实测结果；不含本机绝对路径、用户名、邮箱、凭据或私有工作目录信息。审阅者未参与该课程的写作、翻译或出版；本次仅写出两份审阅报告，未修改任何被审的库、Blog、代码、证据或产物，未 commit。
