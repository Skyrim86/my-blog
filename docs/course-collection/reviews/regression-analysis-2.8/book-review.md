# ITERLIGHT 2.8 · B1 全书终审（full-book final review）

- **审查者**：`blog-nav`（独立全书终审；非 `lead`，未参与任何登记单元的写作、翻译或修订）
- **审查时间**：初版 `2026-12-24T11:49:03Z`；R1 元数据及发布前 markup 复核 `2026-12-24T14:56:33Z`（Asia/Shanghai 2026-12-24 22:56:33；最终）
- **范围**：`full_book`；18/18 个登记单元
- **绑定内容指纹（最终）**：`d5cd4e998bc7624f3db595d9a9c5eec73b5fafc5a105c59a7f9600d800287c91`（初版为 `ce87…`；R1.3 →`772…`、R1.4 →`b575…` 均为已失效中间值；最终由 R1.5 更新）
- **绑定 CF book_sha256**：`3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e`（R1.5 未变；CF canonical 及全部 CF manuscript 未改，临时 CF L05 改动已回退）
- **总状态**：**`passed_with_minor`**（截至绑定点：无未解决的 P0/P1/P2；仍余已披露的 P3 和已注明的方法边界）
- **正式绑定**：[`final/book-review.json`](book-review.json)。本报告本身不是所有者批准、发布许可或 `latest` 跃迁。
- **R1 元数据更新**：正式的书名/出版元数据增补及后续 Blog-only markup 复核由 `blog-nav` 独立记录，见文末 **R1 增量元数据复核**；初版内容指纹 ce87… 经 R1.3→`772…`、R1.4→`b575…`、R1.5→`d5cd…` 更新为最终；CF 与 book_sha 3721… 未变，原章节数学/来源/审阅结论不改。

> 绑定对象是 18 个单元的最终候选 `content_fingerprint`；它覆盖 Blog 实际正文、正文引用资产的 SHA-256、题解/来源成员和来源元数据。`candidate-content-fp.json` 中的值为同一值。审查者和 `lead` 已在最终冻结点核对为同一 64 位十六进制串。任何正文、资产、来源或审阅绑定的变化都会使本结论失效。

## 1. 结论

**全书通过，状态 `passed_with_minor`。** 18 个单元均有独立的 `full_chapter` 三方向 REV 报告和最终 JSON，均绑定当前 CF manuscript 的 SHA-256；12 个不同 reviewer 均非 `lead`。18 个总体状态为 **15 个 `passed_with_minor` + 3 个 `passed`**（lesson-02、lesson-03、lesson-04）；没有任何单元为 `failed`。

- **145 条单元级 findings**：P0=3（全部 `resolved`）；P1=12（9 `resolved`、3 `verified`）；P2=57（30 `resolved`、26 `verified`、1 `not_an_issue`）；P3=73（26 `resolved`、44 `open`、1 `verified`、1 `accepted`、1 `not_an_issue`）。
- **未解决的实质性问题（P0/P1/P2）合计：0。** 所有 P0–P2 都有 resolution；本报告新发现的三项 P2 位于本章第 5 节，均已在最终冻结前由独立审阅重新绑定为 `verified`。
- **44 项 P3 open** 保留在各单元 JSON 中；它们是已披露的可选改进，不是降级隐瞒的实质错误。另有本报告自身列出的 **4 项全书级 P3 open**（第 5 节），均为跨单元编辑/源文继承观察，不改变任何数值、结论或审阅状态。

本结论只覆盖“全 18 单元这个候选书稿及其已生成预览/构建产物”，不认证所有者批准、不替代正式发布门禁，也不声称验证过 MInitab/R 的执行行为、所有页面的逐页视觉成品、无障碍审核或法律意见。

## 2. 方法与独立的绑定链

1. **登记与顺序**：以 `plan.yaml` 为准，对照候选 policy 的 `allowed_publish_units` / `registered_units`、Blog manifest 的 `chapters`、`data/textbooks/regression-analysis.yaml` 的章节顺序、CF `chapters/` 目录和 Blog `course-chapters/regression-analysis/` 目录。六处均为同一 18 项、同一顺序（13 课 → 3 专题 → 附录 A → 附录 B）。18 个 plan 标题与 Blog 课本标题逐一相等；PDF 书签也用同一顺序。
2. **内容指纹独立重算**：按 `quality_gate.candidate_bundle_sha256` 的 v2 定义，从当前 18 个 Blog 正文、`FIG_REF_RE` 引用的每个资产的实际字节、锁定 zip 的来源成员哈希、来源归档 SHA 与来源元数据重新构建 payload。初版重算值 = `ce87f12a…a845b28`；R1.3 →`772ee687…86516e`；R1.4 →`b5755b7c…c3ad978a`；R1.5 最终重算值 = `d5cd4e99…287c91`，与当前 `evidence/candidate-content-fp.json` 相等。归档实际 SHA-256 = `9497a0ffe0b25968578551dabeba6610b58d8c5e3a796195f96d4246bdbdd725`，与 manifest 的 source sha256 相等；来源成员与各审阅 JSON 的 `source_sha256` 18/18 相符。
3. **18 份审阅的绑定**：逐单元重算 CF manuscript SHA-256，对照 `reviews/final/<unit>.json.manuscript_sha256`（18/18 相等）；重算来源成员哈希对照 `source_sha256`（18/18 相等）；核对 `chapter`、`scope=full_chapter`、`status`、三方向、`reviewed_at`、`reviewer` 和每个 P0–P2 的 resolution。全部 reviewer 非 `lead`、非 producer。
4. **报告闭合**：`review-report-map.json` 18 个单元均有报告；18 份当前 CF `reviews/2.8-independent/<unit>-review.md` 与 work 源报告逐字节相等；18 个 CF `chapters/<unit>/reviews.yaml` 的 `manuscript_sha256`、`plan_sha256`、三方向 reviewer 和 `report_sha256` 均指向当前绑定。54 条 CF signoff 的 `status` 用 CF CLI 的 `passed` 枚举，`notes` 保留“passed_with_minor / open P0-P2=0”的原审阅细微差别；因此**以 work 的 18 份 JSON 记录总体与方向状态为准**，不把 CF 的 `passed` 读成无 minor。
5. **旧 2.7 四单元的复用**：独立复用审计 `evidence/reuse-audit-2.7.json` 的 verdict=passed、`fail_closed=true`、`blocking_lessons=[]`；其报告 `reviews/2.7-reuse-review.md` 的实际 SHA 与审计记录相等；四份 final JSON 的 SHA 与审计记录相等；四单元的 candidate Blog 与公共 2.7 对应正文逐字节相等，candidate CF 与审计记录的 CF SHA 相等，且 blog/cf/assets/source/content 各 `all_equal` 标志均为真。旧公开 2.7 的 policy/evidence/批准未被本审查修改。
6. **CF→Blog 转换链**：`evidence/candidate-blog-conversion.json` 有 14 条（全部新单元）。逐条验证 CF hash、Blog hash、bytes、lines、216 条图片记录及 ref 集合，14/14 相等。为了不只做 JSON 对照，我在 `evidence/` 下的临时目录中用 `scripts/convert_new_chapters_to_blog.py` 的当前适配与归一化逻辑，从当前 CF 原样重放全部 14 章（未把资产写回 candidate），**14/14 生成的 Blog 字节与当前 Blog 正文完全相等**。旧四单元不进入此转换记录，由上述 2.7 复用链覆盖；所以 18/18 都有独立绑定路径。
7. **最终只读审计脚本**：`evidence/book-review-audit.py` 重算并输出 `evidence/book-review-audit.json`；在其最后运行（`2026-12-24T2026-12-24T11:47:33Z`）时 **205/205 个检查通过、0 失败**。它只写该 evidence JSON；没有写 candidate、plan、批准、latest 或候选证据目录。
8. **最终刷新的 Blog 预览/构建检查**：`candidate-blog-browser.json`（`generatedAt=2026-12-24T11:20:34.253Z`，152/152 checks、18 个桌面页、0 failure）、`candidate-preview-hugo.log`（Hugo 0.165.0，119 pages）、`candidate-standalone-browser.json`（10/10，4883 MathML nodes、328 张图均加载）、`candidate-pdf-audit.json`（771 页、A4、21 字体、0 replacement pages）。刷新后的 scratch 18 个正文和全部引用资产与当前 candidate Blog 逐字节相等；候选 Blog 在最终 conversion 后虽然被逐字节同样地重写（mtime 更新），scratch/浏览器证据的字节绑定仍由 equality 证明，而不是只看 mtime。`evidence/book-review-audit.json` 的 `blog_preview` 段有这项核对。
9. **审查者自跑**：当前最终 Blog 18 个文件用仓库的 KaTeX 真检逐条解析：**18 个文件、4961 个数学区（去重 2114 条）全部解析通过，exit 0**，记录在 `evidence/book-review-katex.log`（旧的 `candidate-katex-*.log` 早于最后一轮 web-math/标题修改，本次不拿它们作最终证明）。另有当前 HTML 的数学残留守恒检查 `evidence/book-review-blog-html-check.json`：主文 raw-TeX = 0、新增 TOC raw 标签 = 0、2.7 旧 lesson-03 的 3 个 legacy 标签单独列出。
10. **CF 最终预览人工抽样**：对最终 `book.pdf`（`20261224T112654Z-e4623e4d/book.pdf`）读取 `pdfinfo`/PyMuPDF 结构，并实际 `read_image` 查看封面(p1)、出版说明(p17)、公共误差方差示例(p36)、5.4 矩阵(p214)、5.5 矩阵数值(p220)、13.2.1/2 Logistic 公式(p661)、稳健 M-估计公式与边界注(p688/p689)、T.2.4 原始参数估计(p710)、名义 Logistic 公式(p734)。截图在 `evidence/book-review-screenshots/pdf-pNNN.png`，观测记录在 `evidence/book-review-preview-check.json` 的 `observed_by_reviewer`。

**说明**：第 10 步是抽样目检，不是 771 页逐页视觉验收。PDF 的文字/书签/图片数量及本报告列举的页面由审阅者独立读取；`candidate-pdf-audit.json` 的完整字体表等属于 lead 侧技术证据，与本审阅的抽样结论一致。

## 3. 18 个单元的最终绑定与审阅结论

下表的 CF/Blog 均只显示 SHA-256 前 12 位；完整 64 位值、来源 locator、来源成员 hash、资产逐项 hash、报告 JSON/CF 副本 hash 均在 `evidence/book-review-audit.json.review_rows`。`open P3` 是该单元 JSON 自身仍为 `open` 的 P3 数（不含 resolved/verified/accepted/not_an_issue）。

| 单元 | CF manuscript（sha256 前12） | Blog body（sha256 前12） | reviewer | 单元结论 | open P3 |
| --- | --- | --- | --- | --- | ---: |
| lesson-01 | `f88635bfaab4` | `e8642374b6ed` | `evidence-privacy` | passed_with_minor | 0 |
| lesson-02 | `244683b2219c` | `51530b5ba050` | `evidence-privacy` | passed | 0 |
| lesson-03 | `5ef3969d8928` | `50d4331318e0` | `evidence-privacy` | passed | 0 |
| lesson-04 | `0ef721669648` | `c67f51a1f6c6` | `evidence-privacy` | passed | 0 |
| lesson-05 | `2a19cce364bd` | `28e24ef8149b` | `content-l07` | passed_with_minor | 5 |
| lesson-06 | `51ee6a5ebac2` | `e3eea63850bc` | `content-l07` | passed_with_minor | 3 |
| lesson-07 | `77a1df3f308e` | `95d8541641a2` | `content-l06` | passed_with_minor | 3 |
| lesson-08 | `1cdb9a5b3be2` | `89f0b109fb0e` | `evidence-privacy` | passed_with_minor | 7 |
| lesson-09 | `eec57d630c35` | `fda22e3eb9e8` | `independent-reviewer-studio-ux` | passed_with_minor | 3 |
| lesson-10 | `3d48dddab899` | `691a9f15ade2` | `content-l08` | passed_with_minor | 2 |
| lesson-11 | `a56b76bc425f` | `491f7817decd` | `pdf-scope-fix` | passed_with_minor | 2 |
| lesson-12 | `18dc73d01103` | `ca73d85bf0d9` | `independent-reviewer-content-l09` | passed_with_minor | 3 |
| lesson-13 | `2244c2431bf6` | `1b82c4691e88` | `content-l10` | passed_with_minor | 2 |
| optional-topic-01 | `d79547bf334b` | `64a5a9ebcba3` | `content-l12` | passed_with_minor | 3 |
| optional-topic-02 | `34a596ace09b` | `3971050f2951` | `source-recovery` | passed_with_minor | 5 |
| optional-topic-03 | `df9fc904e302` | `33730ea3baba` | `blog-reader` | passed_with_minor | 4 |
| appendix-notation | `dfeb9e485f7d` | `ecf34781978d` | `content-l11` | passed_with_minor | 1 |
| appendix-minitab | `1e5a23f21be3` | `19ef23900553` | `pdf-scope-fix` | passed_with_minor | 1 |

**P0–P2 关闭在各单元的性质（摘要）**：lesson-01/02/03/04 的旧问题来自 2.7 批准的完整审阅台账，全部 `resolved` 或 `not_an_issue`；新增 14 单元中的 P1/P2 都经过真实修订后的新 hash 复审（`verified`），不是把 open 实质项直接标通过。最值得注意的已关闭项包括：lesson-05/06/07/09/10/11/12/13 的图注、表值、译者注算术或位置错误；optional-topic-01 的 Huber/Tukey $\rho$–$\psi$ 标度说明；optional-topic-02 的 ACF/Q 一致性与 d 阶差分一般式校正注；optional-topic-03 的 Goodness-of-Fit Mean 排印错误注。新增的最后两轮（web-math 标记兼容、L13 `$$` 分隔/LF 恢复）分别由涉及单元的 reviewer 在当前 hash 上重新审阅，最终 JSON 仍均为 `passed_with_minor` 且 0 个 open P0–P2。

## 4. 跨单元一致性、来源/许可、练习与代码

### 4.1 章节结构与交叉引用

- **登记/标题/顺序**：六处（plan、policy、manifest、textbook、CF 章目录、Blog 章目录）一致为 18 项且顺序一致；plan/Blog 的 18 个标题逐一相等。
- **PDF 结构**：最终 PDF 771 页、A4、元数据标题 `回归分析 · Regression Methods（18 单元完整候选）`、作者 `行间学社 · 中文译本（基于 Penn State STAT 501 官方笔记）`；书签 524 条，其中一级条目 19 条 = `出版说明` + 18 个 plan 标题且顺序一致；18 个单元均找到标题。
- **交叉课引用**：扫描各 CF 章的 `第 N 课` 引用，出现值均在 1–13 且无越界值；没有把不存在的课号当链接。未发现跨单元悬空题号引用；各单元内部的图、表、例编号由单元审阅逐项核对（含各章原有的非连续图号/源排版特例）。
- **章节编号**：13 课的主节号（`1.1…13.2`）与 3 个专题的主节号（`T.1.1…`、`T.2.1…`、`T.3.1…`）完整；可辨的源文不规则已在第 5 节 BRV-06/07 单列，不把它们误记为新增断号。

### 4.2 术语、符号与中文

- 中文主叙述一致使用“响应变量/预测变量/拟合值/残差/错误（误差）平方和”等课程术语；术语首现括注英文、公式、数字、表值、软件输出、代码与图注保留的完整性由各单元审阅独立核对。
- **未发现新的 P0–P2 语言或数学错误**。旧四课与附录的 `r²`/`R²` 源文记号不一致（BRV-04）以及部分译注的“本候选”制作流程语（BRV-05）是全书级 P3；它们不改变统计含义或数值。
- 全书范围的内部术语/私有路径扫描：未发现新的私有绝对路径、脚手架路径或 review 日志进入候选正文；README/plan/brief 不在发布正文内。CF `brief.yaml` 仍保留最初“只迁移 1–4 课”的 discovery scope（updated_at 2026-12-21），但 `plan.yaml`、policy、manifest、textbook 和 PDF 出版说明均是当前 18 单元范围；本审查以 `plan.yaml` 为准，把该旧 brief 列为内部元数据非阻断提醒（不进入 findings）。

### 4.3 来源、许可与署名

- **来源**：`stat501-online-2026-12-16`，官方 URL `https://online.stat.psu.edu/stat501/`；归档 SHA-256 `9497a0ffe0b25968578551dabeba6610b58d8c5e3a796195f96d4246bdbdd725`；19 份归档 HTML 中 18 个单元按 manifest `source_locator` 完整映射；2026-12-24 同版补取的官方资产按 manifest/资产 hash 绑定。来源模块、title/作者、官方 URL 与 license 元数据在 manifest 与 CF `sources.yaml` 一致。
- **署名**：封面作者行、PDF 出版说明（p17）和 Blog 读本元数据保留“行间学社 · 中文译本（基于 Penn State STAT 501 官方笔记）”；来源列 Pennsylvania State University Department of Statistics、Iain Pardoe（基于 Laura Simon、Derek Young 原稿）。PDF p17 的可视文本已目检。
- **许可**：原课 notes 为 **CC BY-NC 4.0**（原文链接 `https://creativecommons.org/licenses/by-nc/4.0/`）；中译本按 **CC BY-NC-SA 4.0** 共享（链接 `https://creativecommons.org/licenses/by-nc-sa/4.0/`）；仅限非商业使用、须署名并保留说明。PDF 出版说明、Blog `data/textbooks/regression-analysis.yaml` 的 source/credit 与 manifest `rights` 均包含相应内容。此为本项目已有权利记录及文内署名的核对，**不是法律意见**。
- **未改旧批准**：旧 2.7 公开四课及原 2.7 policy/evidence/approval/latest 未被本审查或复用链改写。当前工作区中仍不见新的 owner approval 文件；`evidence/cf-status-after-24-signoffs.json`（17:52 的快照）记有一条 `COURSE_SELECTION_APPROVAL_STALE` 拦截，且 `builds/latest.json` 仍是 2026-12-21 的旧 2.7 指针。故本候选依然只是 **Reviewing / preview / not_published**；本报告的 `passed_with_minor` 不构成发布批准，正式上线仍须所有者独立批准。
- **关键边界**：来源 archive 自身只有 19 HTML，部分图片在 2026-12-24 取自同一官方 URL 并按 SHA-256 记录（同版核对详见 B0/source-recovery 证据）；本审查不重复联网抓取全部来源，也不声称独立重做了每个资产的最初采集。

### 4.4 练习、代码与出处链

- **练习**：CF 18 章共有 **75 个 `courseforge:exercise`** 与 **72 个 `courseforge:solution`**；exercise 的 provenance 全部为 `original`（原题面），solution 的 provenance 全部为 `official`（官方解答）；无 AI 自造题/自造答案标记。3 个 exercise 后没有紧邻 solution：lesson-06-ex-20（源文最后一道无官方解答的提示，已作为 L06-REV-03 P3 披露，未被硬造答案）；lesson-09-ex-04、ex-05 是两项纯计算器操作步骤，官方结果紧随其后并入 ex-06 的解答块（不是缺答）。旧四课 69 条历史的 provenance/来源链由 2.7 复用审计覆盖。
- **代码**：18 个 JSON 的 `code_blocks` 共 **67 块，全部为 C 类（软件参考）**；它们是对应 R/Minitab Help 的静态参考块，不是本读本核心算法实现或要求执行的模拟实验。67/67 均经各单元审阅作代码/源逐字对照或独立数值复算；**Rscript/R 与 Minitab 在审查环境中不可用，未实际执行任一 C 块**；R 包版本/当前行为未验证。未冒称执行。该边界同时适用于全书：数学结论的独立复算与该软件输出的实际运行是两回事。
- **图/表/公式**：独立审阅核对的本轮范围包括 18 单元的源覆盖、表格、图号/题注、公式、Try It、译者注和链接；全书级另做了最终 PDF 的图/表/公式抽样目检、源图/资产 hash 链与 Blog 渲染 QA。**没有声称对 771 页的所有图逐张目视或对全部源文本行做逐字全量重译**。

## 5. 全书级 findings

本节的 ID 以 `BRV-` 开头，不与单元 findings 重复计数。`verified` 三项是在最终冻结前实际修复并有新 hash 复审的；四项 P3 `open` 是跨单元编辑/源文继承观察，不阻断 `passed_with_minor`。JSON 中有同内容的机器可读版本。

### BRV-01 · P2 · verified — CF standalone web preview 的 11 个 MathML 失败公式

- **旧问题**：初版 `20261224T105531Z-26a60c11-2/web/index.html` 的 build.log 有 11 条 `Could not convert TeX math`；HTML 有 11 个 `<span class="math display">$$...$$</span>`，不是 MathML。集中在 lesson-05 的 4 个矩阵/数值公式、lesson-13 的 1 个二元 Logistic 公式、optional-topic-01 的 4 个稳健估计公式、optional-topic-02 的 1 个原始参数估计公式、optional-topic-03 的 1 个名义 Logistic 公式。若把该预览直接当 HTML 交付物，学习者会看到原始 TeX；因此不是普通 P3 润色。
- **修复与复核**：lead 只在 TeX 标记层调整（L05 的 `\vphantom` 包裹移除/`\hphantom`→`\phantom`；T1 的 `\hbox{if …}`→`\text{if …}`；T2 两行公式包成 `aligned`；L13 移除未被引用的 `\label`/`\notag`；T3 去 label、`\hbox` 分支标签→`\text`），未改数值、文字或公式含义。5 个单元的独立审阅者在**新 hash** 上复核并与其余单元一样仍为 `passed_with_minor`/无 open P0–P2。最终 `20261224T112654Z-e4623e4d-2` 的 web build.log 中 `Could not convert` = **0**、raw TeX span = **0**、MathML = **4883**；`candidate-standalone-browser.json` 10/10 checks，328 张图全部加载，无 replacement/`??` 文本。`evidence/book-review-preview-check.json` 记录最终计数；`evidence/book-review-audit.json` 已重绑 18 个单元当前地址。
- **限制**：最终 web build.log 仍有 3 条非渲染性 Pandoc 警告（`--mathml` deprecated、zh-CN translations 未提供、shell `Abstract` 无 translation）；本审阅不把这 3 条说成“0 warnings”，但它们不影响公式/正文，也不构成 P0–P2。

### BRV-02 · P2 · verified — lesson-13 主文两处未成为数学块的 `$$`

- **旧问题**：修前 CF/Blog 在 lesson-13 的 13.2「优势、对数优势与优势比」两处 display math 中把 `$$` 单独成行，且公式行与闭合 `$$` 之间留空行。Hugo 因此没有生成数学节点，最终版前的 Blog HTML 主文实际是 `<p>$$ \dfrac{…},</p><p>$$</p>` 两处；PDF 由 XeLaTeX 照常排版，所以 CF PDF 步骤没有此症状。旧的 KaTeX 汇总没有报错，是因为这两块未被识别为数学区（不是被成功渲染）。
- **修复与复核**：lead 只去掉这两处闭合前的空行；lesson-13 reviewer 的 delta 记录明确确认中间稿曾出现 `DisplayMath 34/36` 与 literal `$$`，修后为 `DisplayMath 36/36` 并在当前 `2244c2431bf6…` 绑定。最终独立 HTML 检查（`evidence/book-review-blog-html-check.json`）在 18 页主文 raw math = 0；`candidate-blog-browser.json` 的 `rawDoubleDollarInText=0`（18/18）；最终 conversion 14/14 重放 byte-equal。此项关闭。

### BRV-03 · P2 · verified — Blog 新增标题数学在共享 TOC 中显示为 `$...$`

- **旧问题**：修前的 Blog 输出把新增的 7 个数学标题（lesson-07 的 3 个 h3、lesson-10 的 4 个 h2/h3）转换成 `$...$` 供 KaTeX，但侧栏 TOC 是纯文本。19:01 的 `screenshots/candidate-blog-lesson-10.png` 清楚显示目录项“10.3 … Mallows `$C_{p}$`”；共享 TOC 还会出现在其他页面的导航中。主文数学本身可渲染，所以旧浏览器 QA（只数 katexErrors）未捕获。
- **修复与复核**：lead 将新增标题的 Blog-only 输出改为 TOC-safe 的纯文本/下标写法，不改 CF 内容；最终候选 Blog 只剩旧 2.7 lesson-03 的 3 个 math-bearing 标题（见 BRV-07）。`candidate-blog-browser.json` 18/18 页 `newDollarAnchors=[]`（总 checks 152/152），最终截图 19:20:59 更新；我的独立 HTML 检查同样 `new raw TOC labels=0`、每页现有 TOC raw labels 恰为那 3 个 legacy 标签。当前 19 页视觉截图也确认 lesson-10 项不再出现 `$C_{p}$`。此项关闭（旧 legacy 另列）。

### BRV-04 · P3 · open — `r²` / `R²` 的源文记号跨章不一致

`appendix-notation` L11–12 区分“`r²` = 简单线性回归的决定系数、`R²` = 多元线性回归的决定系数”；但 lesson-01 的 SLR 正文从 L17/L475/L519 起主要用 `$R^2$`，L543/L632 又在同一 SLR 语境用 `r²`，L699 的说明本身同时说“lowercase r and uppercase R distinguish”并继续用 `R²`；lesson-02 L290–291 用 `r²` 而 L390 用 `$R^2$`；lesson-04 L294 等也用 `r²`。源 HTML 已如此，不是翻译新增，公式 `SSR/SSTO` 相同、数值与结论不受影响。建议若后续维护允许，可在附录或首次出现处加短注，统一读者理解；不需为此改动已复用 2.7 正文或重开旧批准。这是公开 P3。

### BRV-05 · P3 · open — 译注中“本候选”等制作流程语

排除代码、数学和链接后的正文统计：`本候选` 在 lesson-01 10 次、lesson-02 11 次、lesson-03 1 次、lesson-09 8 次，共 30 次；lesson-09 的 8 次已由 L09-REV-04 作为 P3 披露。它们不改变数值/论证，但面向学习者的成品语体不一致（同稿有时用“本译本”）。旧四课的部分措辞继承自已批准的 2.7 文本；本审阅只登记为跨书编辑观察，不要求为通过而改旧正文。建议后续统一用时保持“本译本”，如改需重新绑定相应单元审阅。公开 P3。

### BRV-06 · P3 · open — 源文继承的 numbering / anchor 小瑕疵

- optional-topic-01 的 h3 写 `T1.1.1`（源文如此，旁边 h2 用 `T.1.1` 带点），不是候选新造；optional-topic-02 的 h3 顺序是 `T.2.5.1 → T.2.5.4 → T.2.5.2 → T.2.5.3`（源 HTML 同样顺序），层级未丢但编号顺序易让读者困惑。
- PDF 的 LaTeX build.log 有两条 `Hyper reference ... undefined`，恰对应：lesson-09 `#create-fitted-line-plot` 和 lesson-11 `#create-basic-a-scatter-plot` 两个源页内坏自锚点。两份候选正文均保留原锚点并已有译者注/可用 Minitab help 链接说明；PDF 文本抽取无可见 `??`。这不是新的 source 错误，而是源笔误的忠实保留与 PDF 超链接警告。以上均 P3，不阻断。

### BRV-07 · P3 · open — 旧 2.7 复用文本的遗留展示小项

- 3 个旧 lesson-03 数学标题（`$\mu_{Y}$` 两个、`$y_{new}$` 一个）来自**字节未变的已批准 2.7 正文**，仍在全站共享 TOC 中以 `$...$` 纯文本出现；最终确认浏览器 QA 的 `dollarAnchors` 恰好是这组 3 个，`newDollarAnchors=[]`。lead 与我都将其视为既有 legacy，而不是 2.8 新增标题的问题。
- 旧 lesson-01 L529 的句末在 Markdown 中有一个尾随反斜杠（原 2.7 正文如此），在刷新后的 Blog HTML 主文的一个 `<li>` 文本节点中以字面 `\` 出现；PDF 中它是换行/不可见排版符号。它是已保护旧文本的极轻微成品噪点，不是数学内容错误。两项都建议仅作为后续旧稿再编辑时的可选清理；本次不要求为通过而改旧稿。P3 open。

## 6. 最终 CF 构建与 Blog 预览边界（实际核对记录）

### 6.1 初版（pre-R1）CF `courseforge build --preview --target all` 构建

> 本节记录 R1 正式元数据之前的 e462… 构建与预览；R1 最终重建的 3721… / 正式 title 及 README 见文末 R1 附录。R1 元数据前后为 ce87…；R1.3 →772…；R1.4 →b575…；R1.5 →d5cd…；CF 内容与 book_sha 3721… 未变。

来源：`evidence/courseforge-preview-build.log`（19:30:29 最终）、`evidence/book-review-preview-check.json`、`candidate-pdf-audit.json` 及各 build 目录的 `build.json` / `build.log`。

| 对象 | 结果 |
| --- | --- |
| `book_sha256` | `e4623e4d238041563006d20aa14b824368398ff54d552a2a1e8f5afe04aa3dbd` |
| PDF | `builds/20261224T112654Z-e4623e4d/book.pdf`；19,285,273 B；SHA-256 `8bf8767c07a08edde1cb0b17d3cea67c89c8e6e845e0bd2a54b8efc5f79a8fe6`；**771 页**、A4（595.28×841.89 pt）；524 书签（19 个一级 = 出版说明 + 18 标题）；21 embedded fonts、文本无 `??`、`replacement_char_pages=[]`（lead `candidate-pdf-audit.json`；我复核页数/一级书签/标题顺序/元数据及抽样 10 页）。 |
| Web standalone | `builds/20261224T112654Z-e4623e4d-2/web/index.html`；32,870,255 B；SHA-256 `0e58983d9e06482081d69556c75d11a7b766ae311f274b32479a77d460dae139`；20 个 `<h1>`（书封面/出版说明 + 18 章）、4883 MathML、**0 literal TeX spans**、`Could not convert TeX math` = 0。剩余 3 条非数学 Pandoc 警告见 BRV-01。 |
| Source ZIP | `builds/20261224T112654Z-e4623e4d-3/source.zip`；18,675,399 B；SHA-256 `3629d77e5f2391197eb64fe576fb814158ebfc31a415094d570f778048c4e0f3`；341 entries，含 18 个 `chapters/<unit>/manuscript.md`、319 个 `assets/` 文件、README、plan、sources。 |

**PDF 最终机器返修后**：早期 p710/p694 的 $\hat\beta_1=1.08073$、$\hat\beta_0=…$ 挤在一行，以及其他 11 个 web fallback 涉及的公式，在最终 PDF 的目检页上均显示为正确的多行/矩阵/分支公式。最终 PDF build.log 仍只有那两条源坏 hyperref 警告（及一行汇总），已归入 BRV-06；不声称 PDF 是“0 warnings”。

### 6.2 刷新后的 Blog 预览

- `scratch/blog-preview-repo/public/courses/regression-analysis/<unit>/index.html` 18/18 生成；scratch 的 18 个正文与当前 candidate Blog 字节相等，scratch 引用资产与 candidate 对应资产字节相等。截图 19:20:45–19:21:14 已刷新。
- `candidate-blog-browser.json`（`generatedAt` 2026-12-24T11:20:34Z）：18 桌面页、**152/152 checks 通过**、0 failure；18 页 `katexErrors=0`、`brokenImages=0`、无 console/page/network errors；4 个 mobile 页及 desktop overflow 检查通过；已新增 `newDollarAnchors` 与 `rawDoubleDollarInText` 断言。`candidate-preview-hugo.log`：Hugo v0.165.0，119 pages，exit 0。
- **审查者自跑最终 Blog KaTeX 真检**：18 文件、4961 个数学区（去重 2114 条）全部通过，exit 0（`evidence/book-review-katex.log`）。**独立 HTML 残留扫描**：18 页主文无 raw `$`/raw `$$` 数学；新增 TOC 无 raw `$` 标签；只有 3 个 legacy 2.7 label（BRV-07）。**独立最终 PDF 目检**：见第 2 节、`evidence/book-review-preview-check.json`、`evidence/book-review-screenshots/`。
- 这些实际运行的检查与前述 18 份单元审阅、`candidate-content-fp.json`、`candidate-blog-conversion.json`、`reuse-audit-2.7.json` 共同构成最终绑定；没有修改任何 candidate 正文、plan、policy、review、证据目录、批准或 latest。

## 7. 限制与未验证边界（不构成通过声明的一部分）

1. **环境**：本机无可用的 Rscript/R 与 Minitab；67 个 C 类参考代码块未执行，R 包版本/现代 API 行为、Minitab 菜单实际响应未验证。独立数值复算用了 Python/numpy/scipy 与官方数据，不等于运行原软件。
2. **数值 / 编辑覆盖**：单元审阅报告分别记录了未复算的细项（如全部 VIF、每个中间 p 值、Hosmer-Lemeshow 的 Minitab 分组算法、部分 R-sq(adj)/pred、个别舍入值）；本全书审查没有重新做全部原始数据的统计复算，也没有逐字重译或逐页逐图目检 771 页 PDF。
3. **PDF / HTML**：PDF 结构由 PyMuPDF/pdfinfo 与 10 个抽样页图片核对；未做打印装订/纸张裁切、屏幕阅读器、全部浏览器版本、移动端全 18 页或全部超链接逐一外网 HTTP 验证。HTML 预览的 152 项浏览器检查来自 lead 的最终 QA，本审阅独立核对了其生成后的字节一致性与关键断言。上述页面观察只代表实际打开的那些页。
4. **未运行的交互/媒体**：原课的 H5P/Plotly/YouTube 等嵌入未在本全书审阅中交互或观看；各单元审阅记录只做了 URL/题注/位置和可核查的 HEAD 等范围（各单元限制为准）。
5. **来源/许可**：来源为本地锁定归档 + 同版补取资产的既存证据；本审查未重新联网抓取全部 19 HTML 做逐字节对照，也未就第三方商标/截图做法律意见；许可证和署名仅按项目记录与文内呈现核对。
6. **时间/状态**：本审查期间候选经历多轮小型修订（内容 hash 从 19918… → 98262… → 9e549… → ce87… → 772… → b575… → d5cd…）；所有被绑定结论只对最后 `d5cd…` 有效（初版/ R1 metadata 的 `ce87…`、R1.3 `772…`、R1.4 `b575…` 均已失效）。最终 18 个单元的更早 hash、失败稿/中间 delta 保留在各自 history/evidence，不能与最终值混用。
7. **批准/发布状态（R1 已更新）**：初版审查时未见所有者批准文件、`builds/latest.json` 仍为旧 2.7；这些是 11:49Z 初版快照（正式发布前的候选状态）。R1 已加入 owner 的 `standing_publication` 授权记录（`candidate/courseforge-library/owner-authorization.yaml`、`my-blog/docs/course-collection/owner-standing-authorization.yaml`），其 `per_version_approval_required: false`，不要求逐版本批准文件；本审查不认证发布门禁，也没有写 approval/latest/published 或部署。
8. **初始 brief（R1 已更新）**：初版审查时 CF `brief.yaml` 仍是 2026-12-21 初期的 4 章迁移描述；R1 已把 brief/candidates/research 更新为 18 单元正式版元数据（见 R1 附录），故该项已由 R1 关闭；此前没有把该旧 brief 当内容错误。
9. **审阅输出职责**：本报告是独立 book review 的最终证据，不是对每章节的替代；18 个原审阅者及其报告的法律/技术判定仍受各自 limitations 约束。书级 `passed_with_minor` 不等于“无 P3”、也不等于“所有数学/软件行为零错误”；它表示在声明的边界与检查范围内没有未解决 P0–P2，且遗留事项已公开披露。

## 8. 证据索引（均为相对 workspace 根）

- `work/iterlight-2.8/reviews/final/book-review.md`（本报告）、`.../book-review.json`（机器可读汇总）
- `work/iterlight-2.8/evidence/book-review-audit.py` / `book-review-audit.json`、`book-review-audit.log`（若适用）
- `work/iterlight-2.8/evidence/book-review-preview-check.py` / `book-review-preview-check.json`
- `work/iterlight-2.8/evidence/book-review-blog-html-check.py` / `book-review-blog-html-check.json`
- `work/iterlight-2.8/evidence/book-review-katex.log`
- `work/iterlight-2.8/evidence/book-review-screenshots/pdf-p{001,017,036,214,220,661,688,689,710,734}.png`
- 被核对的现有绑定：`evidence/candidate-content-fp.json`、`candidate-blog-conversion.json`、`reuse-audit-2.7.json`、`courseforge-preview-build.log`、`candidate-blog-browser.json`、`candidate-preview-hugo.log`、`candidate-pdf-audit.json`、`candidate-standalone-browser.json`、`reviews/final/<unit>.json`（18）。
- 初版（pre-R1）预览构建产物：`candidate/courseforge-library/courses/stat501-regression-analysis/builds/20261224T112654Z-e4623e4d{,-2,-3}/`；旧构建 `20261224T105531Z-26a60c11{,-2,-3}` 仅作 BRV-01 的修复前历史证据。**R1 最终正式元数据构建**为 `builds/20261224T132708Z-3721b771{,-2,-3}/`，见文末 R1 附录。

**最终结论：`passed_with_minor`。** 18 个注册单元、来源/许可/归属、独立审阅数量和闭合哈希均满足全 18 单元的质量证据链；没有未解决 P0–P2。保留 P3（单元级 44 项 + 本报告 4 项 + R1 的 EOL P3，后者已在正式构建前修复）和已披露边界、旧 2.7 复用限制。R1 载入 owner `standing_publication` 授权，不再要求逐版本批准文件；本报告仍只是独立审阅，不是平台发布门禁的放行或部署记录。

---

## R1 增量元数据复核（formal title / publication metadata）

- **复核者**：`blog-nav`（与初版同一位独立全书审阅者）
- **复核时间**：`2026-12-24T14:52:33Z`（Asia/Shanghai 22:24:33；最终）
- **范围**：仅 **R1 正式书名/出版元数据**与对应重建产物（及 R1.3/R1.4/R1.5 的 Blog-only 渲染/标记修正）；**不是**重新审章、重新审数学、批准或发布验收。初版绑定 ce87…；R1.3 →`772…`、R1.4 →`b575…`、R1.5 →`d5cd…`；当前 CF book_sha256 仍为 `3721…`（R1.5 未改 CF）。原数学/来源/审阅实质不变。
- **R1 结论**：**`passed_with_minor` 维持；无新增 P0–P2**。发现 1 项 R1 中间态的 **P3**（plan/course 被写成 CRLF，违 library-format 的 UTF-8 LF 约定），已由 lead 在正式重建前修正；`BRV-R1-01` 记 `verified`。其余为已验证的元数据/构建边界。

### R1.1 已核对的元数据 diff（以快照为准）

| 对象 | pre-R1 / 中间态 | R1 最终 | 结论 |
| --- | --- | --- | --- |
| `plan.yaml` | 快照 `reviews/history/content-pre-r1/plan-2.8-candidate.yaml`：`e82c0686…`，11,179 B，LF | `b300cb90…`，11,339 B，**0 CRLF** | 合法 LF；下方 7 个 top-level key 发生变化，chapters 语义全等 |
| `course.yaml` | 快照 `course-2.8-candidate.yaml`：`54ebace0…`，157 B，`title: 回归分析（Regression Methods）` | `831d9a6b…`，150 B，LF | **仅 title** 改为 `回归分析 · Regression Methods`；schema/id/language/created_at 不变 |
| R1 中间态（未采用） | `plan` 11,507 B `fa2b0f52…` CRLF×168；`course` 155 B `56796f1b…` CRLF×5；由本轮 PyYAML 写回意外产生 | 归一化为上表 LF 终值 | 我在成品构建前发现并报告；lead 改为 UTF-8 LF，**`BRV-R1-01` P3 verified**；`abc083d9`/超时 `130309` 构建均未采用 |
| `plan` top keys | 旧：`updated_at/book_title/front_matter/scope/design_notes/content_mapping/special_issues` | `updated_at=2026-12-24T12:39:08Z`；`book_title=回归分析 · Regression Methods`；正式版 `front_matter`/scope/special_issues/design_notes；content_mapping 仅“候选→可信”措辞 | 7 个 key 定向更新；author/figure_numbering/learner_profile/三条规则/exercise/lab/figure_plan 原样；**chapters（18）parsed deep-equal**（源码文本 diff 只有 lesson-07 一个 goal 的 YAML 折行，值不变） |
| 发现/说明 metadata | 快照 `reviews/history/content-pre-r3-metadata/`：`brief e6d855a7…`（4 章 scope）、`candidates 02ce2ce2…`（4 章）、`research 6e3c1dce…`（4 章） | `brief a04c2066…`、`candidates 69de658b…`、`research 3ff2315a…` | brief 的 goal/scope 改为正式 18 单元；candidates 的 materials/coverage/quality_evidence/assessment 改 18 单元正式版；research 全篇改 18 单元正式版；**owner/schema/权利核心字段未改**（见 `book-review-r1-metadata-audit.json`）；旧的“brief仍为4章”限制关闭 |
| `source/license/attribution/limitations` | R1 前 front matter/special_issues | 新 `front_matter` 与 `special_issues` | **保留** CC BY-NC 4.0 + URL、CC BY-NC-SA 4.0 + URL、非商业/署名/保留说明；Penn State Department of Statistics、Iain Pardoe 基于 Laura Simon/Derek Young 原稿、2026-12-16 快照、2026-12-24 同版补取说明、范围 13+3+2、未新增 AI 题/未改写数学；新增“审阅与复核”和 R/Minitab 未运行边界 |
| 正式版新增 | 旧“状态=独立审阅候选/不是最终版/公开仍为2.7” | 新“版本=ITERLIGHT 2.8 正式版（2026-12-24）”、在线版 URL `https://skyrim86.github.io/my-blog/courses/regression-analysis/`（与 `hugo.toml baseURL` + 读本路径一致）；special_issues 改 2.8 正式版、18 单元；原 2.7 四课并入且旧批准/证据留档 | 正式发布元数据更新；不改变数学/来源/正文，不把“正式版”写进章节正文或审阅证据 |

- **完整性与旧绑定**：R1 元数据冻结点时，18 个 CF manuscript 与 18 个 Blog body 都与 R1 前 `book-review-audit.json` 的 `review_rows` 18/18 相等，`candidate-content-fp.json` 曾为 `ce87…`。R1.3 改 Topic1 Blog，R1.4 改 L05/T3 Blog 行断空白；R1.5 仅改 9 个新单元 Blog 正文（详见 R1.5）。**18/18 CF manuscript 始终未变，CF book_sha256 始终为 `3721…`；当前相对 R1 前变化只在 Blog**，最终 content fingerprint=`d5cd…`。18 份单元三向审阅的数学/来源实质、旧 2.7 复用审计及 R1 元数据构建的正文/资产绑定仍成立；`goals`/`source_refs` 对旧值 deep-equal。
- **发布状态/授权**：R1 有 owner `standing_publication` 记录（candidate `courseforge-library/owner-authorization.yaml` 与 my-blog `docs/course-collection/owner-standing-authorization.yaml`），status active、quote“以后直接发布就行了，不要请求什么许可。”、`per_version_approval_required: false`。因此旧“缺逐版本 owner approval”不再是 R1 的阻断，也不应生成逐版本批准文件。本审阅没有验证发布门禁或部署本身。记录时 manifest 已显示 18/18 `translation=approved`、`publication=published`（`manifest sha256 7d817145…`）；`candidate-state.json` 仍是早先 19:54Z 的 `Reviewing / not_published`，lead 已说明将在本报告之后重建 quality evidence/状态；该下游状态不是元数据 diff 的 P0–P2，本报告也不声称发布完成。
- **EOL P3（`BRV-R1-01`，verified）**：R1 首次写回时 `plan.yaml` 11507 B、sha `fa2b0f52…`、168 CRLF；`course.yaml` 155 B、sha `56796f1b…`、5 CRLF。`courseforge/skills/courseforge/references/library-format.md` 第 3 行要求所有库文本 UTF-8、LF。我在构建前报告，lead 按 LF 归一化回到 `plan b300cb90…`/11339 B、`course 831d9a6b…`/150 B（0 CRLF），对应关系为纯 CRLF→LF，无文本内容改变。之后只有 LF 的 `20261224T132708Z-3721b771` 构建被采用。

### R1.2 正式重建产物的独立核对

- **构建**：`evidence/r1-preview-build.log`（21:30:15）记录成功；`book_sha256` = `3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e`。目录：`builds/20261224T132708Z-3721b771`（PDF）、`…-2`（web）、`…-3`（source）。旧 `20261224T125821Z-abc083d9{,-2,-3}` 是 LF 归一化前的 CRLF 版，已由 lead 否决；`20261224T130309Z-3721b771` 轮次只留下空目录（并发负载超时），未采用，二者都不进绑定。
- **PDF**：771 页；metadata title `回归分析 · Regression Methods`（旧 e462… 为带“（18 单元完整候选）”）；author 不变（`行间学社 · 中文译本（基于 Penn State STAT 501 官方笔记）`）；书签 524 项、一级 19 项（`出版说明` + 18 单元，与 plan 标题/顺序相等）。**逐页文字对比 pre-R1 PDF：仅 p1（封面）与 p17（出版说明）改变，其余 769 页文字完全相同**——章节正文未动且无重排。目检 `evidence/book-review-r1-screenshots/pdf-p001.png`、`pdf-p017.png`：新封面为正式书名，正式出版说明含版本/在线 URL/原文/双许可/审阅与复核/排版；旧 candidate/“公开仍为2.7”字样消失。PDF build.log 仍只有那两条已披露的 source-bad hyperref 警告 + summary（非新问题）。
- **Web standalone**：`…-2/web/index.html` 32,870,468 B；`<title>` 与首个 h1 均为 `回归分析 · Regression Methods`；h1=20（title + 出版说明 + 18 章）；4,883 个 MathML、**0 个 literal TeX span**；旧候选状态短语 `完整候选/Reviewing/未发布/不是已获所有者批准/2.8 候选模板` 出现 0 次；CC BY-NC 4.0、CC BY-NC-SA 4.0、非商业、Penn State 署名作者、官方 source URL、在线版 URL 均存在。build.log 仍为 **0 条 `Could not convert`**，仅余与初版相同的 3 条非数学 Pandoc 警告（--mathml deprecated、zh-CN translations、Abstract translation）。
- **Source ZIP**：341 entries、18 个 manuscript、319 个 assets 与 pre-R1 ZIP 的成员**逐字节相同**；相对 pre-R1 只改 `README.md`、`course.yaml`、`plan.yaml` 三个 metadata 成员（`immutable_chapter_or_asset_members_differing=[]`）。ZIP 内 plan 字节 SHA=`b300cb90…`、course=`831d9a6b…`，等于当前文件。生成 README 标题 `# 回归分析 · Regression Methods`，范围行改为 `ITERLIGHT 2.8 正式版… 2026-12-24 正式发布`；候选状态短语 0 次、来源（online.stat.psu.edu/stat501）及 CC BY-NC 4.0 说明保留。旧 README 的 `（18 单元完整候选）` 和 `Reviewing / 未发布` 已消失。
- **独立检查记录**：`evidence/book-review-r1-metadata-audit.{py,json}`、`evidence/book-review-r1-build-check.{py,json}`、`evidence/book-review-r1-screenshots/pdf-p{001,002,017}.png`。本复核没有修改任何 candidate 文件、批准、latest 或公开仓库；没有 commit/push/deploy。需要由 lead 在重建后运行真实 quality evidence/发布门禁；本附录只确认 R1 元数据与构建产物本身。

### R1.3 Post-R1 Topic1 Blog-only token fix（该步中间内容指纹 772ee…）

- **触发与改动**：发布 gate 发现 `optional-topic-01` Blog 正文 L122 的 `$0<P\leq 1$` 中原始 `<` 被 Hugo/Goldmark 当作 raw HTML。lead 只在 Blog 输出层将其改成 `$0\lt P\leq 1$`；CF manuscript（`d79547bf…`，17,351 B）不变。独立字符级 diff 证明当前 Blog 相对 pre-R1 scratch 只有 L122 一处：`<` → `\lt `（+3 B），没有数值、变量、方向、段落、来源或术语变化；`optional-topic-01` Blog body `64a5a9eb…` → `9e1375fa…`，其余 17 个 Blog body 与 R1 元数据冻结点相同，18/18 CF manuscript 全部相同。
- **该步绑定**：中间内容指纹 = `772ee687b7ef7464c709e76be23ebebeedab81325fd07b7172b51ac63886516e`（旧 ce87… 失效；独立按 v2 定义重算，记录 `evidence/book-review-post-r1-topic1-delta.json`）。原审阅者 `content-l12` 的增量附录已追加进 `reviews/B1-Topic1-review.md`（21:47Z），确认两种 TeX token 的 KaTeX normalized MathML 相同、无新 finding、`passed_with_minor`；`<`→`\lt ` 只是 Blog 渲染层等价改写。对数学/来源/审阅 substance 无新增问题，**无新增 P0–P2**；最终状态仍 `passed_with_minor`。
- **构建/边界**：CF 构建 `20261224T132708Z-3721b771*` 未受这次 Blog-only 改动影响，仍为正式元数据构建（其 `book_sha256=3721…`、PDF/HTML/source SHA 见 R1.2）；旧 CF 构建 e462 仍只是 pre-R1 历史。lead 将在此报告之后重建 quality evidence，并把 reviewer 增量附录同步进 CF copy/signoff；本次独立检查把该状态视为 R1.3 的中间快照；后续 R1.4 再次改变 Blog-only 空白并更新最终 fingerprint 到 `b575…`。旧浏览器/KaTeX 日志只适合作历史参考，最终 evidence 由 lead 在当前 fp 重建。

### R1.4 Post-R1 L05/T3 Blog-only TeX row-break whitespace fix（该阶段内容指纹 b575…）

- **触发与改动**：发布前 `check-math-syntax` 发现 lesson-05 与 optional-topic-03 的 Blog 正文有若干 `\\` 行断紧接命令/符号无 ASCII 空格，需在 Blog 输出层加空白满足 Hugo 预检。lead 只在 Blog body 的 6 行加空格：lesson-05 L350（1 处）、L358（3 处）；optional-topic-03 L252（2 处）、L372（2 处）、L538（1 处）、L546（1 处）。CF manuscript（L05 `2a19cce3…`、T3 `df9fc904…`）字节不变，未改任何数字/文字/命令。
- **独立字节证明**：把当前 L05/T3 Blog 中上述行的 `\\ `（TeX 行断后的外加空格）删掉可精确重建上一版 body 哈希：L05 `9cc579f1…`→`28e24ef8…`，T3 `87d11e02…`→`33730ea3…`；逐字符 diff 只有 ASCII 空格插入。实测 6 行共 **10 处**模板空格（L05 4 + T3 6；审阅者按位置分组计 9 spots（T3 L252 的 2 个空格算 1 个位置），逐字符实际为 10 个 ASCII 空格）。当前 Blog → CF 层面仍保持源公式等价；未改 `goals`/数字/文本。R1.3 的 Topic1 修改仍在且未变。
- **该阶段绑定**：中间 content fingerprint = `b5755b7cf1a569a3106228004d7dc0936eb99b9f87af61204eae0c50c3ad978a`（旧 `772…`/`ce87…` 当时失效；独立按 v2 定义重算与当时 `evidence/candidate-content-fp.json` 相等）。记录 `evidence/book-review-r1.4-blog-whitespace.json`。该阶段 18/18 CF 未变；R1.5 之后本 fingerprint 亦失效，见 R1.5。
- **审阅附录（已落地）**：`content-l07` 已把 lesson-05 targeted equivalence 追加进 `reviews/B1-L05-review.md`（22:26:56，40,055 B，SHA-256 `9567245d44ed…`）；`blog-reader` 已把 optional-topic-03 targeted equivalence 追加进 `reviews/B1-Topic3-review.md`（22:27:51，41,805 B，SHA-256 `1465a744bc16…`）。L05 核对 4 个 ASCII 空格、旧/新 KaTeX 视觉输出相同、check-math-syntax 旧失败/新通过；T3 核对 4 行/5 个位置/6 个空格、旧/新 MathML+HTML 剥去 annotation 后相同、KaTeX 真检 199 区通过。两者均无新 P0–P2，保持 passed_with_minor。审阅者按位置分组计 9 spots（L05 4 + T3 5），逐字符实际为 10 个 ASCII 空格（T3 L252 含 2 个）；无实质分歧。CF copy/signoff 的同步由 lead 在最终 evidence 前完成；本审阅的可逆字节 diff 已确认只有空格。**无新增 P0–P2；状态仍 `passed_with_minor`**。
- **构建/边界**：CF 构建 `132708Z-3721b771*` 对 R1.4/R1.5 的 CF 内容有效（R1.5 未改 CF，`book_sha256=3721…`；PDF/HTML/source hashes 见 R1.2）；R1.5 的 Blog 批次不改 CF。新 fp 的 scratch 浏览器 QA 已按当日 22:47Z 结果由 R1.5 记录；最终 evidence 由 lead 重建。

### R1.5 Post-R1 publish-only Blog markup batch（最终内容指纹 d5cd…；CF 不变）

- **触发与范围**：official validate 暴露 Goldmark 字面 `**` 泄漏；lead 仅规范 **14 个新 Blog 正文**（旧 b575 原文归档在 `work/iterlight-2.8/archive/pre-emphasis-strip/`）。**CF canonical 未改；全部 18 个 CF manuscript 与 book_sha256 `3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e` 保持不变。** 因此本节最终结论只绑定 Blog-side batch，不重开任何 CF 审阅。
- **Blog 独立核对**：archive 14 个新单元 vs 当前——**9 个变化**（appendix-minitab 3 行、lesson-05 10、lesson-06 2、lesson-08 6、lesson-09 4、lesson-10 2、lesson-11 3、lesson-13 2、optional-topic-02 1），**5 个新单元完全不变**（appendix-notation、lesson-07、lesson-12、optional-topic-01、optional-topic-03）。把所有空白、Markdown `*` 与反引号去掉后，9 个修改单元全部与 archive 旧文逐字节相同，文字/数字/变量/公式/来源均未变。具体：29 行 trim `**` 内侧空格；L05 L458 旧损坏 `***B***` / `**C =**` / `**A**B***` → `**A**`、`**B**`、`**C = AB**`（同一 A/B/C=AB 字词）；L10/L11/T2 为 punctuation-flanking 空白；L08 两个显著性标记 `6.96e-11***` / `0.000805***` 包成 inline code，当前 scratch HTML 确认 `<code>6.96e-11***</code>` 与 `<code>0.000805***</code>`，数字/星号不变。
- **新绑定**：最终 content fingerprint = `d5cd4e998bc7624f3db595d9a9c5eec73b5fafc5a105c59a7f9600d800287c91`；独立 v2 重算与当前 `evidence/candidate-content-fp.json` 相等；以 archive 的旧 14 个 Blog 正文+当前旧四课重建的 baseline 为 `b575…`。CF 18/18 SHA 与 `book_sha256=3721…` 未变。记录 `evidence/book-review-r1.5-blog-prose-batch.json`。
- **QA 与边界**：`evidence/r2-check-prose-2.log` 通过（无字面 `**`）；`candidate-blog-browser.json` generatedAt `2026-12-24T14:47:26Z` 的当前 18 页 R1.5 scratch 检查为 152/152 通过、18 页 0 katex error/0 broken image/0 raw `$$`、0 new dollar anchors；scratch 18 个正文与当前 candidate Blog 相等。`builds/latest.json` 仍为 `135028Z-3721b771`（book 3721），与 R1.5 Blog-only batch 不冲突；最终发布 evidence/manifest 仍由 lead 完成。
- **无新增/未解决 P0–P2；`passed_with_minor` 不变**。R1.5 只做 Blog-side markup/whitespace；18 个单元审阅（包括 L05 绑定未变 CF `2a19…` 的 `passed_with_minor`）继续有效；CF PDF/HTML/source 沿用未变 CF 的 3721… 构建，无需 CF 复审 delta。

**R1.5 最终判断：`passed_with_minor`（无新增或未解决 P0–P2；当前最终 content_fingerprint = `d5cd4e998bc7624f3db595d9a9c5eec73b5fafc5a105c59a7f9600d800287c91`；CF book_sha256 = `3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e`）。** 初版/中间指纹 ce87… → 772… → b575… 已失效；R1.5 为最终 binding。R1 正式元数据与 R1.3–R1.5 Blog-only markup 修复均为 presentation-only，不改变数学、来源或章节审阅实质。
