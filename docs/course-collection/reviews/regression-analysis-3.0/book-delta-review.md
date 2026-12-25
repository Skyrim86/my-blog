# STAT 501 全书增量一致性 / 批次终审 · Lesson 05 单行 AB*** 标记修订

| 项目 | 内容 |
|---|---|
| 审阅者（reviewer） | `independent-subagent-r2-l05-delta`（独立子代理审阅者；非作者、非教材发布者） |
| 审阅日期 | 2026-12-25（Asia/Shanghai） |
| 审阅类型 | **增量全书一致性 / 批次终审**（`whole_book_incremental`）；**不是**对 18 章全部内容或 771 页的重新逐页审阅，**不是**人工视觉验收；依赖既定 2.8 完整审阅对未变内容的结论 |
| 变更单元（units） | `[lesson-05]`；**累计 18 个单元** |
| 批次标识（batch_id） | `batch-l05-ab-markup-20261225` |
| 基线（2.8） | `book_sha256 = 3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e`；Git `HEAD = 0685945f63bf0dacc1c203ac9e965dc7e1676c84` |
| 当前新版 | `book_content_sha256 = baace6fdc082c465a0303ff7df00a3a217929623c415a15dbb266eb0d0c10217` |
| 结论 | **passed**（fidelity `passed_with_notes`；specialist `passed`；language `passed_with_notes`；全书增量一致性 passed） |

**范围声明**：本报告只做 **2.8 基线 → 当前 L05 单行修订** 的增量一致性、审阅绑定与最终三产物核验。未变部分的实质正确性依赖 2.8 的既有完整审阅（`reviews/book-review-2.8.md`，`passed_with_minor`），不是本报告重新审出来的。所有路径均为相对路径：`courses/...` 相对课程库根，`my-blog/...` 相对含 `my-blog/` 的工作区根；课程内短路径（`chapters/...`、`reviews/...`、`builds/...` 等）相对 `courses/stat501-regression-analysis/`。

## 1. 结论摘要

- **变更范围**：相对 HEAD，工作区中唯一进入 `book_content_sha256` 的变更输入是 `chapters/lesson-05/manuscript.md` 的**第 458 行**（`2a19…d3df` → `edafa…54d7`，68,856 → 68,847 B，仅星号强调标记修复；逐字符核对见同批 `l05-delta-review.md`）。
- **基线关系可复算**：把当前状态仅将 L05 稿件换回 HEAD 的 `2a19…`，按 CourseForge `book_content_sha256` 规则重算得 `3721b771…5728e`，与 HEAD 旧 `book-review.yaml` 一致；用当前 `edafa…` 重算得 `baace6fd…c10217`。**两个全书哈希之差完全由 L05 一行解释。**
- **17 个未变章节**：17/17 与 HEAD 内容一致（Git LF 归一后；其中 13 章工作区原始字节与 HEAD blob 相同，4 章仅 CRLF 换行差异）。`plan.yaml`、`course.yaml`、`sources.yaml` 与 `assets/` 亦未变（EOL 说明见 §2.4）。
- **审阅绑定**：18/18 章 × 3 方向 = **54/54** 条 `reviews.yaml` 记录状态 `passed`，且当前手稿哈希、`plan.yaml` 哈希、引用报告存在性及报告 SHA-256 **全部匹配，0 个不一致**。L05 新签核绑定 `edafa…`；其余 17 章 `reviews.yaml` 与 HEAD 逐字节相同。
- **最终三产物**：新 PDF（771 页、19,285,655 B、`3219ce47…`）、新 HTML（32,870,439 B、`99109bb4…`）、新 source.zip（18,675,338 B、`0c396b05…`）与 `builds/latest.json` 均绑定 `baace6fd…c10217`；PDF/HTML 中 `AB***` 已消失；source.zip 的 18 篇手稿、319 个资产、3 个元数据成员与当前工作区逐字节一致。
- **公开侧**：18/18 公开 Blog 读本的 `candidate_sha256` 仍等于 2.8 证据；L05 公开读本仍为 `34787fdc…f1622`（第 458 行已与 NEW 原始稿一致）。旧公开 PDF 仍为 `e10a8c21…`。**公开正文与候选哈希未变**，本轮没有也不声称已公开新构建或新发布。
- **未解决 P0–P2：0**。非阻断观察见 §6。

## 2. 相对 HEAD 的实际变更清单

**核验时点**：2026-12-25 约 22:53 Asia/Shanghai；`git status --short --untracked-files=all` 共 **17 条**（4 个 `M` + 13 个 `??`），无删除、无其他修改。

### 2.1 已跟踪文件的 4 处修改（均为预期绑定更新）

| 文件（相对课程目录） | 实测变化 | 说明 |
|---|---|---|
| `chapters/lesson-05/manuscript.md` | 68,856 B `2a19cce3…d3df` → 68,847 B `edafa6c7…54d7` | **唯一内容变更**：第 458 行，`AB***` 破损强调修复为 `C = AB` 粗体 |
| `chapters/lesson-05/reviews.yaml` | HEAD 旧档 `dd4838ec…` → 当前 `c5d39b5b…`（1,595 B） | 三方向改绑 `edafa…`、新报告，版本：`independent-subagent-l05-delta`，`updated_at: 2026-12-25T14:34:31Z` |
| `book-review.yaml` | `book_sha256: 3721…` → `baace6fd…`；报告改指 `reviews/3.0-delta/book-delta-independent-review.md` | 新全书增量签核：`independent-subagent-l05-delta`，`status: passed`，`reviewed_at: 2026-12-25T14:34:34Z`，`report_sha256: 13aa33f9…c567`（实测 13,261 B，匹配） |
| `builds/latest.json` | `book_sha256` 与新目标/新 build_id：`20261225T143505Z-baace6fd{,-2,-3}`；`built_at: 2026-12-25T14:35:05+00:00` | 当前文件 504 B，SHA-256 `6f38cd0f933b9f3e1663e0d36c522f2db557eebc0946927038b0cb36266d83f9` |

### 2.2 13 个未跟踪条目（新增，均为预期证据/产物/元数据）

| 类别 | 条目 | 字节数 / 实测 SHA-256 |
|---|---|---|
| 批次记录 | `batches.yaml` | 1,038 B；`89842f0a4a821728d66a8314227cdaf6da9daf9dd3e11047e7e630e6fb188bd4` |
| 发布身份映射（新增元数据） | `publication-identity.yaml` | 801 B；`9eb1b342a501ab08a8ac2143c3e67d30088aa44852023915d2b38de386236cda` |
| 第一轮 L05 delta 审阅报告 | `reviews/3.0-delta/lesson-05-delta-independent-review.md` | 15,426 B；`5f3c3d45154862abcf9c1ef20d52628ff60d67a051c13281fd4838a2bb6522fa` |
| 第一轮全书 delta 审阅报告 | `reviews/3.0-delta/book-delta-independent-review.md` | 13,261 B；`13aa33f92350f329577cc14eb06f29b1baea6c2a7f95cb78e34f98b6ea62c567` |
| PDF 构建目录 `builds/20261225T143505Z-baace6fd/` | `book.pdf`、`build.json`、`build.log` | 19,285,655 B；994 B；1,210 B |
| Web 构建目录 `builds/20261225T143505Z-baace6fd-2/` | `web/index.html`、`web/course.css`、`build.json`、`build.log` | 32,870,439 B；5,095 B；463 B；1,066 B |
| Source 构建目录 `builds/20261225T143505Z-baace6fd-3/` | `source.zip`、`build.json` | 18,675,338 B；249 B |

- 3 个构建目录共 9 个文件；两份 `reviews/3.0-delta/` 报告 + `batches.yaml` + `publication-identity.yaml` 共 4 个条目，合计 13 个 `??`。没有其他未跟踪文件。
- 两个 `reviews/3.0-delta/` 报告是库内**已记录的第一次**增量审阅证据（审阅者 `independent-subagent-l05-delta`）；本报告作者是 `independent-subagent-r2-l05-delta`，是对这些绑定与最终产物的**第二次独立复核**，未替换或改写库内记录。
- `publication-identity.yaml` 的 `established_at` 为 `2026-12-25T14:34:50Z`；映射 `stat501-regression-analysis` ↔ 公开课程 `regression-analysis`，`primary_sources[0].sha256 = 9497a0ff…`，并载明既有公开 URL 保留、**不是对新内容的批准**。它不进入 `book_content_sha256`。
- `batches.yaml` 的 `updated_at` 为 `2026-12-25T14:50:53Z`；其内容核验见 §4.3。

### 2.3 未变的跟踪输入

- 17 个其他章节手稿：见 §3 表；`git diff --name-only` 没有它们。
- `plan.yaml`：11,339 B，SHA-256 `b300cb902a629f3a9acda7c716208f36b819c93da2e9e77ea66cb4e9555030a2`，与 HEAD 原始字节相同。
- `course.yaml`：150 B，`831d9a6b518009e90a7f06cc0c9c18a32469c705aa5d567de8d30cef2e4bc554`，与 HEAD 原始字节相同。
- `sources.yaml`：1,976 B，`bab812c8fa47ee2cd4e2046f72e7344b6a1b0f441bf21632cbe15b3f3b8fc5c1`；与 HEAD 仅 CRLF 差异，LF 归一后逐字节相同（见 §2.4）。
- `assets/`：**319 个文件，合计 21,726,374 B**；相对 HEAD 无增删，318 个原始字节相同、1 个 SVG 仅 CRLF 差异，归一后 319/319 相同。
- 其余已跟踪文件无实际内容变化；`git diff --name-only` 仅显示 §2.1 的 4 个文件。

### 2.4 换行口径说明（既有状态，不是本次内容变化）

仓库 `core.autocrlf=true`。将工作区原始字节直接与 `git show HEAD:` 的 blob 比较 SHA-256，另有 **33 个**已跟踪文件仅因 CRLF/LF 不同而字节不等（`git status` 不把它们列为修改）：

- 与正文/哈希输入有关：`chapters/lesson-08/manuscript.md`、`lesson-09/manuscript.md`、`lesson-10/manuscript.md`、`lesson-12/manuscript.md`（4 章，仅 EOL）、`sources.yaml`（37 个 CRLF；HEAD blob 1,939 B LF，工作区 1,976 B）、`assets/stat501-topic1-regression-depth.svg`（1 个 CRLF）；
- 其余 27 个既有文本：`chapters/lesson-01..04/reviews/migration.md` 4 个、`decisions/*` 6 个、旧 `builds/*` 文本产物 8 个、既有 `reviews/*` 文档 9 个。

全部 **33/33 LF 归一后与 HEAD 逐字节相同**。并且用当前工作区字节（仅将 L05 换回 HEAD 的 `2a19…`）重算 2.8 书哈希得到 `3721…5728e`，与旧绑定一致——说明这些工作区换行形态已被 2.8 基线哈希吸收，**不是本次新增变更**。`git status` 的 4 个 `M` 不含这些文件，故它们不改变本报告“17 章未变、assets 未变”的结论。

## 3. 17 个未变章节、plan、sources、assets 的计数与哈希

**复算方法**：按 CourseForge `reviews.py::book_content_sha256` 的 payload 规则，在内存中构造 `{plan_sha256, chapters:[{id,sha256}…按 plan 顺序], supporting_files:{course.yaml,sources.yaml}, assets:{相对路径:sha256}}`（无 `glossary.yaml`），以 `json.dumps(ensure_ascii=False, sort_keys=True, separators=(",", ":"))` 的 UTF-8 字节计算 SHA-256；`assets/` 递归排序取所有文件。未运行或修改 CourseForge 状态。

- 新书哈希 = **`baace6fdc082c465a0303ff7df00a3a217929623c415a15dbb266eb0d0c10217`**（18 章、319 资产、3 个支持文件：`plan.yaml`、`course.yaml`、`sources.yaml`）。
- 基线复算 = 把当前 payload 中 `lesson-05` 的哈希替换为 HEAD 旧值 `2a19…` = **`3721b77140a5e2b8e4243bc198cba1a5d1201766ae149f91436c413d7025728e`**，等于 HEAD `book-review.yaml` 的旧绑定。除 L05 外全部输入与 HEAD 一致。

| 章节 | 当前 `manuscript.md` 字节 | 当前 SHA-256（实测完整值） | 相对 HEAD（LF 归一后） |
|---|---:|---|---|
| lesson-01 | 101,412 | `f88635bfaab4ad2463c00559e1ef059bf2bb1568641c3369e2a4b2430d55e761` | 未变（原始字节同） |
| lesson-02 | 101,722 | `244683b2219cfb7305dafe0205fb508772bfa04a4b4ab71975cd17311dc8a6e3` | 未变（原始字节同） |
| lesson-03 | 34,822 | `5ef3969d8928d693e327bdc3cb3ff9dddef3ea0613ef214d1451a6abafceecaa` | 未变（原始字节同） |
| lesson-04 | 80,657 | `0ef721669648f6ea045a5a3b2f60f3c0fce45e458cc64f8a77881ed373ac8192` | 未变（原始字节同） |
| **lesson-05** | **68,847** | **`edafa6c76d2c30567b1d61edc1a9b8fe46393dddb4d207fe89d3f59fea8544d7`** | **变化：仅第 458 行**（旧 `2a19…`） |
| lesson-06 | 106,903 | `51ee6a5ebac2c26bed6ac6c009a6b0954d08d00d2d814e6c62db2c710208ba3a` | 未变（原始字节同） |
| lesson-07 | 42,073 | `77a1df3f308ee738924cd2c26bceff94544e834d78226a32c140bbf19fe4c800` | 未变（原始字节同） |
| lesson-08 | 106,295 | `1cdb9a5b3be2843297c1cff95eb79aa55d75ce3f2a4c9344d2509fe2b98c760f` | 未变（仅 EOL） |
| lesson-09 | 113,924 | `eec57d630c357cb598a89b9ad0b0d15ac607155ad8506e687478437ff0fc0e25` | 未变（仅 EOL） |
| lesson-10 | 136,076 | `3d48dddab8994e7e685b18790043b010be65a5b2901c66e53ca9788c171e4b5e` | 未变（仅 EOL） |
| lesson-11 | 78,872 | `a56b76bc425f247be09b9df65761ead55790488118113ea1e5a1d929169a0f9b` | 未变（原始字节同） |
| lesson-12 | 124,295 | `18dc73d01103dc6f9e148255aad78c197047a6fa900625fe7b7cef9de03b4415` | 未变（仅 EOL） |
| lesson-13 | 66,170 | `2244c2431bf66d47af29ec014f69cebbdf917084000f26baad8755a69e3348c7` | 未变（原始字节同） |
| optional-topic-01 | 17,351 | `d79547bf334b41cebd3ff0460a53e012c11738e907734b310b6deaa1fc76ed5e` | 未变（原始字节同） |
| optional-topic-02 | 62,542 | `34a596ace09b6363206416c8b92c98022b54fa1fdc0c4e4b0b72098c1f2e9aa7` | 未变（原始字节同） |
| optional-topic-03 | 42,827 | `df9fc904e3025ea55ab471772689184e1b0013f6b5c05e357a23dbc242bbcb29` | 未变（原始字节同） |
| appendix-notation | 2,512 | `dfeb9e485f7db026fd306ec9d519eb0fcc072ff69fbc51127ae5034e7ca5398f` | 未变（原始字节同） |
| appendix-minitab | 42,900 | `1e5a23f21be326278476d3f19b1a47b184ba39c3df3f14e805e1def1bac48da9` | 未变（原始字节同） |

**计数**：共 18 章 = 1 个变化章 + **17 个未变章**；17 个中 13 个与 HEAD blob 原始字节相同，4 个仅 CRLF 差异，LF 归一后 **17/17 一致**。`plan.yaml` 的 18 章顺序与上表一致。

**`plan.yaml`**：11,339 B；`b300cb90…55030a2`；18 个 `chapters[*].id` 顺序 = `lesson-01`…`lesson-13`、`optional-topic-01`…`03`、`appendix-notation`、`appendix-minitab`；与 HEAD 相同。

**`sources.yaml`**：1,976 B；`bab812c8…f3b8fc5c1`；与 HEAD 经 LF 归一后相同（见 §2.4）。
**`course.yaml`**：150 B；`831d9a6b…c554`；与 HEAD 相同。
**`assets/`**：**319 个文件 / 21,726,374 B**，相对 HEAD 无增删；318 个原始字节相同、1 个仅 EOL，归一后 **319/319** 一致。其路径→SHA-256 映射进入上述两个全书哈希；本次映射未变。

## 4. 18 章三方向审阅与批次记录

### 4.1 当前 54 条签核逐条可验证

逐章解析 `chapters/<id>/reviews.yaml` 并重新计算当前文件哈希：

| 检查项 | 结果 |
|---|---|
| 18 章 × (`fidelity`, `specialist`, `language`) 记录数 | **54/54** 存在 |
| 状态为 `passed` | **54/54** |
| `manuscript_sha256` 等于当前手稿 SHA-256 | **18/18** |
| `plan_sha256` 等于当前 `plan.yaml` SHA-256 | **18/18** |
| 引用报告文件存在且 `report_sha256` 等于报告文件实际 SHA-256 | **54/54** |
| 不一致/缺失数 | **0** |

本库没有 `reviews/latest` 聚合文件，因此以上以 18 个 `chapters/<id>/reviews.yaml` 逐章核验为准。

- **其他 17 章**：`chapters/<id>/reviews.yaml` 与 HEAD **逐字节相同**；它们原先的审阅者、报告与 `passed` 状态继续绑定各自未变的手稿与 `plan.yaml`，**51/51** 条继续有效。其结论的细微差别（2.8 旧报告中的 `passed_with_minor` 等）仍以既有 2.8 报告/证据为准；CF 的 `passed` 枚举不表示本次重新做了三方向内容审阅。
- **L05（本次）**：当前 `chapters/lesson-05/reviews.yaml`（1,595 B；SHA-256 `c5d39b5bc4f44cb15741773915f86b806973fcceda0672ded72ee07f20e6e077`）绑定 `edafa6c7…54d7` 与 `plan.yaml`；三方向均 `status: passed`，审阅者 `independent-subagent-l05-delta`，`reviewed_at` 为 `2026-12-25T14:34:29Z`/`:30Z`/`:31Z`，均引用 `reviews/3.0-delta/lesson-05-delta-independent-review.md`（15,426 B；SHA-256 `5f3c3d45…b6522fa`，与记录一致）。其 notes 明示：`fidelity`/`language` 为 `passed_with_notes`、`specialist` 为 `passed`，不是完整重审或 PDF 视觉核验。
- **旧 L05 记录已被替换**：HEAD 的 `chapters/lesson-05/reviews.yaml`（SHA-256 `dd4838ec83ed6d5a33e4567da3419c9c6a087edfe4bd9cf701ff4529e3a5198b`）绑定旧稿 `2a19…`、旧审阅者 `content-l07` 与 `reviews/2.8-independent/lesson-05-review.md`（40,055 B，`9567245d…e476`，`passed_with_minor`，5 项 P3 open）。该旧报告只能解释旧绑定，不能自动覆盖新稿；新记录针对 `edafa…` 重新签核。

### 4.2 全书审阅绑定

`book-review.yaml` 当前 526 B，SHA-256 `3466412f68b6d765128e97cdbb9ed19a15b757c066a2da2010c0a96f34197b91`：

- `book_sha256: baace6fdc082c465a0303ff7df00a3a217929623c415a15dbb266eb0d0c10217`（与独立复算一致）
- `reviewer: independent-subagent-l05-delta`；`status: passed`；`reviewed_at: 2026-12-25T14:34:34Z`
- `report: reviews/3.0-delta/book-delta-independent-review.md`；`report_sha256: 13aa33f92350f329577cc14eb06f29b1baea6c2a7f95cb78e34f98b6ea62c567`，文件实测 13,261 B 且哈希一致
- `notes` 明示：仅 L05 第 458 行 delta 的增量全书一致性签核，未变内容依赖 2.8；不是完整重审或 771 页视觉核验。

**依赖的 2.8 基线审阅**：`reviews/book-review-2.8.md`，50,706 B，SHA-256 `ee95906f…4e62c4a`，`reviewer: blog-nav`，结论 `passed_with_minor`（18/18 单元，无未解决 P0–P2，保留 P3；其视觉部分为抽样目检，不是 771 页逐页）。HEAD 的旧 `book-review.yaml` 绑定 `3721…` 与该报告；旧绑定仍可复算，但不再匹配当前 `book_content_sha256`，故由本增量签核替代。**未改写 2.8 报告或历史结论。**

### 4.3 批次级签核记录（`batches.yaml`）

实测 `batches.yaml` 1,038 B，SHA-256 `89842f0a4a821728d66a8314227cdaf6da9daf9dd3e11047e7e630e6fb188bd4`，`schema: courseforge-batches-v1`，`updated_at: 2026-12-25T14:50:53Z`。记录内容与本次核验确认的批次口径一致：

```yaml
batch_id: batch-l05-ab-markup-20261225
title: 3.0 L05 AB*** 标记修订增量批次
created_by: lead-r2-safe-update
plan_sha256: b300cb902a629f3a9acda7c716208f36b819c93da2e9e77ea66cb4e9555030a2
units: [lesson-05]
cumulative_units: [lesson-01 ... lesson-13, optional-topic-01, optional-topic-02, optional-topic-03, appendix-notation, appendix-minitab]   # 实测 18 项
baseline_batch_id: null
baseline_content_fingerprint: d5cd4e998bc7624f3db595d9a9c5eec73b5fafc5a105c59a7f9600d800287c91
note: Incremental 3.0 revision of lesson-05 only (source-damaged emphasis markup; C = AB), cumulative public scope remains all 18 units from 2.8. Existing 17 public bodies/assets and all other courses stay unchanged.
```

其中 `plan_sha256` 等于当前 `plan.yaml`；`units` 只有 `lesson-05`；`cumulative_units` 按 plan 顺序恰为 18 个 id（实测）；`baseline_content_fingerprint` 与 2.8 全书报告 R1.5 的最终公开内容指纹 `d5cd4e99…287c91` 一致。**批次级签核口径：`batch-l05-ab-markup-20261225`，变更单元 `[lesson-05]`，累计 18 单元，状态 passed。**

## 5. 最终三产物核验

以下三个路径均相对课程目录 `courses/stat501-regression-analysis/`；大小与 SHA-256 均为本次实测。

| 目标 | 路径 | 字节 | SHA-256（实测） |
|---|---|---:|---|
| PDF | `builds/20261225T143505Z-baace6fd/book.pdf` | 19,285,655 | `3219ce474026fa3e6b9003973770d97e853a3b255ab485acf0dc46e76e9d7f7b` |
| Web（单文件 HTML） | `builds/20261225T143505Z-baace6fd-2/web/index.html` | 32,870,439 | `99109bb435da903a06885e1c7e708a24deb584d559e7baaa0a40dce05f6aaa46` |
| Source zip | `builds/20261225T143505Z-baace6fd-3/source.zip` | 18,675,338 | `0c396b057c869fd869462186ac079783c3cb2a99c9907b0d926a5fd9a1410daa8` |

三个 `build.json` 的 `book_sha256` 均为 `baace6fd…c10217`；`builds/latest.json` 的 `book_sha256`、三个 target 与三个 `build_ids` 分别指向以上三个文件与 `20261225T143505Z-baace6fd{,-2,-3}`。`builds/latest.json` 的 `built_at` 为 `2026-12-25T14:35:05+00:00`；三个构建完成时间（`finished_at`）为 `14:38:33Z`、`14:38:41Z`、`14:38:42Z`。构建日志未见 error：PDF 日志保留 2 条源内断超链的未定义引用警告及 1 条汇总（与 2.8 既有 warnings 同类）；Web 日志有 3 条非数学提示（`--mathml` 弃用、zh-CN 翻译缺失、`Abstract` 术语未译）。没有新的 `Could not convert` 或 LaTeX 数学错误。

### 5.1 PDF：771 页，旧版有 `AB***`，新版为 0

- 新 PDF：**页数 771**（`pymupdf` 的 `page_count` 与 `pdfinfo` 一致），A4（595.28 × 841.89 pt）；封面日期为 `2026-12-25`。创建日期 `2026-12-25T22:38:32+08:00`。
- 旧公开 PDF `my-blog/static/downloads/courses/regression-analysis-notes.pdf`：**771 页**，19,285,801 B，SHA-256 `e10a8c21680f9ef7048cb55218463c041b2a9ef7f55026a4bc24a6056cd62df0`（未被本次改动/覆盖）。
- **逐页文本抽取（新 771 页、旧 771 页）**：
  - `AB***`：旧 PDF 共 **1** 次，仅第 **216** 页；新 PDF 共 **0** 次（去空白后仍 0 次；`B***` 同样 0 次）。用 `pdftotext -f 216 -l 216` 独立复核：旧 1 次、新 0 次。
  - `C = AB`：旧、新各 **2** 次，均在第 216 页；新 PDF 第 216 页含完整 `C = AB`，第 216 页文本 span 中 `C`、`=`、`A`、`AB` 均为 `LMRoman10-Bold`；旧的 `B***` 对应 span 为 regular，旧的 “乘以 B” 处 B 为 `LMRoman10-BoldItalic`，新为 `LMRoman10-Bold`（与 §4 备注的 B 强调归一一致）。
  - 旧/新全部 771 页抽取文本逐页比较：**只有第 1 页**（封面期号 `2026-12-24` → `2026-12-25`）与**第 216 页**（目标行）不同；其余 769 页文本相同。第 216 页差异即旧的 `…得到 C = AB*** 的 / 基本规则：` 变为新的 `…得到 C = AB 的基 / 本规则：`（换行重排随该行文字变化）。
- **非阻断观察（既有出版说明）**：新 PDF 第 17 页仍写 `版本：ITERLIGHT 2.8 正式版（2026-12-24）`；新 HTML 出版说明与 source.zip 的 README 也沿用相同 2.8 版次/日期。它们是未改动的既有出版说明（`plan.yaml` 等未改），不改变 `C = AB` 的数学修订事实；本报告不将其视为阻断缺陷，也不表示已完成版本号升级。

### 5.2 HTML：`AB***` 为 0，目标处为 `<strong>C = AB</strong>`

- 新 HTML 32,870,439 B，`99109bb4…aaa46`；`<title>` 与首个 `<h1>` 均为 `回归分析 · Regression Methods`。
- 全文实测：`AB***` **0** 次、`B***` **0** 次、`C = AB` **1** 次，该处为 `<strong>C = AB</strong>`（`<strong>C =</strong>` 0 次）；目标句为：

```html
<p>好了，既然知道了何时可以将两个矩阵相乘，那么怎样相乘呢？下面是用
<strong>A</strong> 乘以 <strong>B</strong> 得到 <strong>C = AB</strong>
的基本规则：</p>
```

- 新 HTML 的出版说明仍有 `ITERLIGHT 2.8 正式版（2026-12-24）` 字样（非阻断观察同上）。未在浏览器中实际打开/目检，只做文件文本检索。

### 5.3 Source zip：341 个条目，18 篇手稿与当前库逐字节一致

- `source.zip` 18,675,338 B，`0c396b05…10daa8`；ZIP 条目 **341** 个，解压后合计 **23,070,777 B**：18 个 `chapters/<id>/manuscript.md`、319 个 `assets/<name>`、3 个元数据（`course.yaml`、`plan.yaml`、`sources.yaml`）、1 个 `README.md`。
- 逐成员读取并与当前课程目录文件比对：**340/340** 个非 README 成员（18 手稿 + 319 资产 + 3 元数据）**逐字节相同**，无缺失/多余/哈希不符；`README.md` 为 738 B、SHA-256 `4572db64366ef0230fd9c58542b4c6e83c7ace6b2c7d57e267584745a61dfa78`。
- 包内 `chapters/lesson-05/manuscript.md` = **68,847 B / `edafa6c76d2c30567b1d61edc1a9b8fe46393dddb4d207fe89d3f59fea8544d7`**，与当前库 L05 相同；包内其余 17 章/319 资产为未变内容；包内 `plan.yaml` 与当前 `plan.yaml` 相同。README 仍写 “ITERLIGHT 2.8 正式版 … 2026-12-24 正式发布”（非阻断的既有说明）。

## 6. 绑定链、公开侧与发布边界

**绑定链（实测字段/哈希互相吻合）**：

```text
L05 manuscript edafa6c76d2c30567b1d61edc1a9b8fe46393dddb4d207fe89d3f59fea8544d7 (68,847 B)
  ├─ chapters/lesson-05/reviews.yaml: manuscript_sha256 = edafa…；三方向 passed；报告 5f3c…
  └─ book_content_sha256 baace6fdc082c465a0303ff7df00a3a217929623c415a15dbb266eb0d0c10217
       ├─ book-review.yaml: book_sha256 = baace…；报告 13aa…；status passed
       ├─ 三个 build.json / builds/latest.json: book_sha256 = baace…
       ├─ source.zip 内 L05 = edafa…；18 手稿/319 资产/3 元数据 340/340 与当前库相同
       └─ batches.yaml: plan_sha256 = b300…；units [lesson-05]；cumulative_units 18
```

**公开侧未变**：

- 18/18 公开课程正文 `my-blog/course-chapters/regression-analysis/*.md` 的实测 SHA-256 与 2.8 证据的 `candidate_sha256` 全等；L05 仍为 `34787fdc…f1622`（68,170 B，1,434 LF），其第 458 行与 NEW CF 原始稿逐字符相同。故“公开正文 candidate hash 不变”成立。
- 2.8 证据与 `batches.yaml`/2.8 全书报告记录公开内容最终指纹 `d5cd4e99…287c91`；本轮未改公开正文/资产，未重新实现该跨仓指纹算法，仅核验其记录与 18 章候选哈希未变。
- 旧公开 PDF 仍为 `e10a8c21…62df0`（771 页，含旧 `AB***` 1 处）；没有被新构建覆盖。
- `releases/latest.result.json` 仍为 `release_id: iterlight-2.8-3b131e3c`、`book_sha256: 3721…`、`published_at: 2026-12-24T15:03:23+00:00`，`latest.verification.json` 仍为 2.8 的验证记录。**本轮是库内新构建/批次签核，不是公开部署或新版本发布；本报告不宣称已上线。**
- `publication-identity.yaml`（801 B，`9eb1b342…`）只是把课程与既有公开课程身份、来源归档 `9497…`、既有 URL 对应起来，明确不是新内容批准；不改变上述公开未变事实。

## 7. P0–P2、非阻断观察与限制

**未解决 P0–P2：0**（本轮未发现需阻断的实质问题）。非阻断观察/边界：

1. **B 的强调样式归一**：`***B***` → `**B**`（源为 `<strong><em>B</em></strong>`），属于同一行的排版强调归一（与既有公开 Blog 一致），不改变数学/语言内容。详见 `l05-delta-review.md`。
2. **新产物的版本标注仍为 2.8**：PDF 第 17 页、HTML 出版说明和 source.zip README 仍写 `ITERLIGHT 2.8 正式版（2026-12-24）`；这是未改动的既有出版说明，非内容/哈希不一致；若后续要正式升版，由发布流程另行处理。
3. **公开发布记录未更新**：`releases/` 与 `my-blog` 仍为 2.8；本次 `passed` 只覆盖库内增量审阅/一致性/构建产物核验，不包含发布授权、部署或上线验证。
4. **工作区既有 EOL 混合**：§2.4 的 33 个 EOL-only 文件已纳入口径；不是本次新增，也不改变 Git 内容状态或两个书哈希之间的可解释关系。
5. **不重审未变内容**：本报告依赖 2.8 完整审阅及其 `passed_with_minor`；不重新背书 17 章之外未查的每一条数理、来源或翻译细节。
6. **第一轮 delta 报告与本轮**：库内现有 `reviews/3.0-delta/` 两份报告（`5f3c…`、`13aa…`）由 `independent-subagent-l05-delta` 登记；本报告是独立第二轮的增量复核（`independent-subagent-r2-l05-delta`），未改库内任何记录，亦未把第一轮报告的作者身份当作本报告署名。

**明确限制（不声称）**：

- **不是整书重审**：未对 18 章、771 页全部正文做逐行/逐页内容重审；不是 771 页视觉重审，未做截图/像素级目检或人工视觉验收。对 PDF 只做了全 771 页的机器文本检索、第 216 页文本/字体 span 抽查及页级文本对比；对 HTML 只做文本检索。
- **未运行历史软件**：未运行 R、Minitab 或任何统计复算；未重新证明本章数值/例子；对 `C = AB` 仅做局部数学指称与上下文一致性核对，且未重审其他章节的数学。
- **未重新执行构建/门禁**：仅读取既有最终产物与记录（PDF 文本工具、zip/hash 为只读）；未重跑 CourseForge build、Web 浏览器渲染或发布门禁；因此不把既有构建日志未报错外推为所有页面渲染均无缺陷。
- **时点性**：本次只读实测约在 2026-12-25 22:43–22:53 Asia/Shanghai 完成（状态快照为 22:53，报告整理随后完成）；后续库或公开站再变更时，本报告绑定仅对上述哈希有效。

## 8. 最终审阅结论表与声明

| 审阅项 | 结论 | 摘要 |
|---|---|---|
| fidelity（L05 delta） | **`passed_with_notes`** | 官方句义 `C = AB`；NEW 复原完整粗体 `C = AB`、清除源破损 `***`；备注 B 由粗斜体归为粗体 |
| specialist（L05 delta） | **`passed`** | 仅第 458 行强调标记变化，去星号后文字逐字符相同；与第 454/460 行局部矩阵陈述一致；未复算整章 |
| language（L05 delta） | **`passed_with_notes`** | 中文措辞/标点未变；12 个 `*` 成 6 对平衡标记；备注 B 强调归一，未做人工视觉验收 |
| **whole-book incremental（批次终审）** | **`passed`** | 17/17 未变章、plan/sources/assets 一致（EOL 归一）；18/18 章×3 方向 54/54 有效；新书哈希 `baace…` 绑定书审、三构建、source 包与批次记录；无未解决 P0–P2 |
| 三产物/构建一致性 | **`passed`** | 771 页新 PDF 无 `AB***`、`C = AB` 保留；HTML 0 个 `AB***`；source.zip 340/340 成员逐字节一致；`builds/latest.json` 指向三产物 |

**批次级签核**：`batch_id = batch-l05-ab-markup-20261225`；`units = [lesson-05]`；`cumulative_units = 18`；公开正文 candidate 哈希未变（18/18 与 2.8 证据相同；L05 为 `34787fdc…f1622`）；新构建/最终产物与 `book-review.yaml`/L05 `reviews.yaml` 绑定新原始稿 `edafa…` 与新审阅报告（`5f3c…`、`13aa…`）。**本次增量全书一致性/批次终审结论：`passed`。**

**公开可移植声明**：本报告只使用相对仓库路径、SHA-256 哈希与可复核的实测值；不含本机绝对路径、用户名、邮箱、访问令牌或私有工作目录信息。审阅者 `independent-subagent-r2-l05-delta` 未参与该课程写作、翻译或出版；本次仅写出两份审阅报告，未修改真实课程库、公开 Blog、代码、既有证据或构建产物，未 commit，未发布。
