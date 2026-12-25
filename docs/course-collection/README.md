# 课程模块维护说明（schema v2，2026-12-21）

> **当前在架：`regression-analysis`（回归分析，已公开 18 / 18 个单元，ITERLIGHT 2.8 正式版）与 `time-series-analysis`（时间序列分析，13 章：STAT 510 的 12 个教学单元 + 第 14 课复习）。** 其他旧课程/读本仍按 2026-12-17 的下架决定留在归档，不在站内恢复。课程目录、读本索引、正文、来源清单与发布 PDF 是站点的课程事实来源；本文件只说明维护口径。

## 单一事实来源（schema v2）

| 文件或入口 | 角色 |
| --- | --- |
| `data/course-catalog.yaml` | 课程目录：学科、课程、资源分组与资源（schema_version 2）。公开目录只显示 `status: published` 的课程。 |
| `data/textbooks/<reader>.yaml` | 读本元数据与章节索引；不保存正文。公开页只取 `status: published` 的章节。 |
| `course-chapters/<reader>/<slug>.md` | 公开读本正文。每章文件字节哈希须与对应 manifest 的 `translation.manuscript_sha256` 一致。 |
| `docs/course-collection/manifests/<reader>.yaml` | 来源、权利、逐章翻译/审阅/发布状态与正文哈希。 |
| `docs/course-collection/course-resource-manifest.{json,md}` | `tools/course-catalog/export_manifest.py` 从目录与数据生成的快照；不要手改，改目录后重新导出。 |
| `layouts/_partials/course-progress.html` | 进度读取入口：公开章节数取读本索引，总数取 manifest，二者不一致时构建失败。 |
| `layouts/courses/{catalog,book-home,book-chapter}.html`、`layouts/_partials/course-chapter-list.html`、`content/courses/_content.gotmpl` | 目录、课程页、章节页及章节路由；模板不写死 reader id。 |
| `static/downloads/courses/<reader>-notes.pdf` | 公开读本 PDF；目录中登记为 `kind: download` 的已发布资源。 |

### 时间序列分析（STAT 510）

- 课程 ID / reader：`time-series-analysis`。唯一主来源为 Penn State STAT 510 官方在线笔记（CC BY-NC 4.0，2026-12-21 快照）；译本按 CC BY-NC-SA 4.0 共享。
- 范围：共 13 章，保留原课编号 `lesson-01`–`lesson-06`、`lesson-08`–`lesson-14`；原 Lesson 7（Exam Week）仅有一句指向 Canvas 的行政通知，无讲义，不设章节。内容、来源、权利、审阅、构建与发布由 CourseForge 课程库 `../courseforge-library/courses/time-series-analysis` 管理；Blog 正文/索引/manifest 是发布适配派生输出，**不要直接在 Blog 手改新课程正文**，后续更新回到 CourseForge 重新审阅、构建与发布。

## 页面与阅读能力

- **课程目录 `/courses/`**：紧凑的课程条目（课程名、学科、必要入口）；支持搜索与学科筛选，状态写入 URL（`?subject=…&q=…`），清除筛选不刷新页面；无 JS 仍显示完整目录；390px 单列不横向溢出。
- **课程页 `/courses/<id>/`**：内容顺序为课程名 → 学科 → 必要介绍 → 开始阅读 / PDF 下载 → 章节目录 → 可折叠的「官方资料与参考书」单卡（来源、许可、参考资料）。不在开头堆叠大学、课程编号、教师、官网、先修、创建/更新时间等元数据；这些保存在课程库/manifest/来源卡中。补充读本走 `/courses/<id>/read/<reader>/<slug>/`。
- **章节页**：公共 ITERLIGHT 壳 + 独立 `reader` 样式包（`assets/css/iterlight/31-reader.css`，在公共 token/core 之后；旧功能页样式不承载新版阅读器版式）。
  - 正文使用衬线阅读字体，结构标签/导航/代码/控件使用无衬线；统一 token 位于 `assets/css/iterlight/00-tokens.css`。字体子集由 `tools/iterlight/subset-fonts.py` 覆盖课程正文并保留空白、拉丁/数字/希腊字母/下标等字符（详见 `tools/iterlight/README.md`）。
- 桌面端左侧目录独立滚动；**`ITERLIGHT 2.5` 起每门已发布课的标题整行都是原生 `<details>/<summary>` 折叠按钮**（不再跳转到别的课）：当前课默认展开并标「在读」，其他课只在点击后展开且为单开手风琴；子目录由 Hugo 构建期读取各章真实 `TableOfContents` 自动生成（不许手写名单 / 不抓整章 HTML），无小节页给「开始阅读」。只有子标题是导航链接；滚动只高亮当前课（`.is-current`）里正在读的顶层小节，不会抢回用户展开的别的课，也不改变 URL / scrollY；展开另一课不等于切课。深链、分节 `?part=`、专注与 ≤900px 原生抽屉目录保持一致；侧栏可收起/展开（`reader-sidebar` 记忆）。
  - **普通模式**版心宽度：标准 680px / 宽屏 820px / 最大化 980px；浮动右下阅读控件含目录、搜索、Aa 设置与专注入口。普通模式保留主题、节奏轻量的续读提示、上一/下一章与页脚导航。
  - **沉浸专注模式**（非浏览器 Fullscreen API，不换页、不重载）：`body.reading-focus` 隐藏全站顶栏/底部、品牌装饰、页脚、音乐播放器与其他浮动物；阅读壳覆盖约 96% 视口宽度，无卡片边框/阴影；正文版心标准 900px / 宽屏 1040px / 最大化 1200px；设置仍可调；目录变为左侧浮层（点击外部或 `Esc` 关闭），移动端保持原生抽屉。`Esc` 依次关闭目录浮层/弹窗后退出专注；`Alt+F` 切换；顶部「退出专注」与设置内按钮均可退出。退出保留滚动位置、章节、主题与设置；专注内上一/下一章仍可用。
  - **Aa 设置**：字号 90%–140%（步进 10%，可重置；`reader-font-percent`）、宽度三档（`reader-width`）、行距紧凑 1.72 / 适中 1.88 / 宽松 2.08（`reader-leading`）、整课/分节阅读切换、复制公式 LaTeX、PDF 下载与打印。设置写入本机 `localStorage`，不写服务器。长公式、宽表、图与代码块在正文版心内提供局部横向滚动，不引起整页横向滚动。
  - **搜索**：顶部控件「搜索」或 `/` 打开全书搜索（`#readerSearch`）；按关键词检索已公开章节；`Esc` 关闭并回到原阅读位置。`layouts/_partials/reader-search.html`、`assets/js/reader.js` 中搜索逻辑；构建时索引入口为 `book-search-index.html`。
  - **随堂实践**：`reader-exercise` 仍按原练习来源发布，带编号、来源、可折叠解答与「已理解 / 待回看」自评。面板只克隆当前页已渲染的原题，自评只存内存，关闭/刷新清空；Open 前不渲染克隆，无 JS 时题面/解答作为普通正文。没有练习的页面不输出练习入口/面板。原 STAT 510 在线笔记不含此类练习，因此时间序列分析章节目前不使用该短代码。
  - **续读位置**：`assets/js/reader-memory.mjs` 在 `localStorage["ais-reader-position:v1"]` 按 reader 记录章节、标题锚点、相对偏移、文本片段与时间，仅存本机。同一章无 hash 且不在已保存位置时显示一条轻量「上次读到…」条（含「回到上次位置 / 忽略 / 从头开始」）；选择后或已处于对应位置时不重复出现；`?resume=1` 可用于显式自动恢复；「从头开始」清除该读本记录。不记录完成度/时长，不上传。
  - **知识卡片**：有已确认个人知识时，概念首次合理出现位置为低干扰内联引用（无徽章/图标堆叠）；点击打开原生 `<dialog>` 卡片，显示笔记原文、公式、来源与完整笔记/词条入口；不换页、不丢阅读位置，`Esc` 关闭并恢复焦点，支持触屏、日/夜主题与专注模式。没有对应知识时正文为普通文字，不产生链接或空卡。
  - **PDF 下载**：课程页主按钮直接下载 `downloads/courses/<reader>-notes.pdf`；Aa 面板中也有下载链接。时间序列分析的 PDF 由 CourseForge 从同一规范源构建并随发布复制，含出版说明/来源与许可、目录、页码、公式、图、表与代码；在线读本与 PDF 共享同一份 CourseForge 规范稿，Blog 侧正文是适配派生产物。

## 讨论功能已移除（2026-12-21）

- 课程章节不再输出「本课讨论」侧栏入口、章节尾部讨论区、讨论按钮、`#discussion` 锚点、Giscus 容器或相关脚本/主题同步；课程章节的 `comments` 为 `false`。Blog 手记等独立模块的评论不受影响。
- 移除落点：`layouts/courses/book-chapter.html`（相关模板块与 Giscus partial）、`content/courses/_content.gotmpl`、`assets/js/reader-practice.js`（讨论锚点逻辑）、`assets/css/folio/30-courses.css`（讨论样式）、`i18n/zh.toml`（讨论文案）与 `tools/course-catalog/check_textbooks.py`（门禁改为禁止讨论残余）。课程目录/首页也不再统计或展示讨论数量。
- `check-textbooks.mjs` 现在要求正式章节页**不存在** `reader-discussion`、`giscus-wrapper`、`giscus.app/client.js` 或 `id="discussion"`；并校验练习数与公开正文一致、练习页具备面板/脚本/自评，无练习页不得输出空面板。

## 个人知识库（2026-12-21 重构）

**原则：知识库以用户真实学习并明确确认的个人笔记为来源，不是课程概念的自动拆分或 AI 预生成卡片。** 课程制作不得自动写入概念；没有已确认知识时课程/知识库正常展示为空。

| 文件/入口 | 职责 |
| --- | --- |
| `tools/knowledge/kb.mjs` | 唯一收录入口。`confirm --note <相对 vault 路径> --id <slug> --title "<callout 标题>" --quote "<用户确认原话>" [--alias …] [--by …] [--vault …]` 在笔记的指定 callout 前插入不可见 `<!-- kb:<id> -->` 标记，并把稳定 id、笔记路径、别名与确认元数据写入 `data/knowledge-registry.json`；要求非空原文确认。`sync` 只从已确认的笔记块编译 `data/notebook.json` + `data/concepts.json`（正文逐字复制，不改写）；读不到笔记/标记时该条安全停用；`alias` 改稳定 id 的别名；`remove <id>` 仅卸下登记（保留笔记内标记，可重新 confirm 恢复）；`check` 校验确认字段、快照一致性、标记/正文/标题漂移与歧义。 |
| `data/knowledge-registry.json` | 确认登记（已确认条目/稳定 id/别名/笔记与确认元数据）。正式快照为空 `[]`。 |
| `data/notebook.json`、`data/concepts.json` | 由 `kb sync` 生成并随库提交的快照，供 Hugo/CI 在没有本地 vault 的机器构建。不要手改；不要将 AI 生成内容写入。 |
| `scripts/prepare-knowledge.mjs` | 构建前：若 vault 存在则 `sync` 最近的确认；否则使用已提交快照；随后生成知识引用缓存。 |
| `tools/knowledge/gen-links.mjs` | 构建期自动解析：读取已确认词条与 `course-chapters/` 原文，按标题/别名匹配，只写 `.cache/knowledge/chapters/` 派生副本（原始章节字节不变）；每章每词条至多一处，选首个有实质意义的正文位置，避开标题、学习目标、练习/解答、引用块、表格、图注、代码、数学、已有链接等；ASCII 表面需词边界，歧义词面跳过；无生效词条时清空缓存，短代码/模板自然降级为无链接。 |
| `scripts/check-knowledge.mjs` | 构建后门禁：校验 `kb check`、缓存与原文/算法一致、`/library/` 词条页与稳定锚点、正文内联链接/模板与 `placements.json` 逐一对应（每章每词条至多一）、无知识时不得有内联链接/模板。 |
| `layouts/_shortcodes/concept-ref.html`、`layouts/_partials/concept-dialog.html`、`assets/js/lookup.js`、`layouts/index.json` | 生成的内联引用为真实可访问链接（无 JS 可进 `/library/<id>/`；弹窗内容由构建期模板提供，JS 不可得时回退到词条页）；不靠运行时字符串匹配。站内搜索同时索引标题、别名、正文与理由。 |

- **来源状态（重要）**：2026-12-21 审计发现此前「知识库关联」的四张卡片/笔记为当日 13:13 由 AI 批量生成并于数秒后批量批准，无可归属的用户确认；原外部 Study 笔记亦为 AI 创建的种子文件。已按用户要求归档至 `work/iterlight-stage2-20261221/archive/unconfirmed-ai-knowledge/`，从 vault 移除该 AI 种子文件，并将 `data/knowledge-registry.json`、`data/notebook.json`、`data/concepts.json`、`data/vaultpreview.json` 重置为空。**目前站上没有已确认的个人知识卡片，`/library/` 为诚实的空状态。** 不要重新启用或把归档内容当作用户知识。
- **后续真实使用**：用户完成个人笔记后，由用户确认哪些 callout 收入知识库，再执行 `node tools/knowledge/kb.mjs confirm …`（在拥有 vault 的机器上；vault 默认位于仓库外 `D:\Workspace\01_Learning\Notes`）。确认后 `sync` + 构建会自动在相关课程首次合理位置出现引用；修改笔记/重命名标题/增删别名后重新 `sync` 即可更新（稳定 id 不变）；移除条目或删除标记后引用自动降级为普通文字。真实个人笔记内容只来自用户笔记，不由课程生产流程自动填充。
- **测试数据**：`tests/fixtures/knowledge/vault/Study/Statistics/TEST_ONLY_Time_Series_Notes.md` 明确标记为仅自动测试使用的虚构夹具，测试时复制到过程区 vault 后再 confirm；**测试结束恢复空快照，绝不把夹具内容留在正式数据中**。`node --test tools/knowledge/test/knowledge.test.mjs` 覆盖确认、缺原话、引用位置、歧义/边界、重命名稳定 id、删除/降级、篡改检测、ASCII 边界与夹具标记。
- `Course Studio` 不编辑知识库；知识入口是 `tools/knowledge/kb.mjs`（及既有管理页知识面板的笔记工作流，尚不是同一套确认流程的迁移）。如后续需要管理页支持确认操作，应直接调用同一 registry/sync 机制，避免另建事实源。

## 课程生产与发布（CourseForge）

- 新课程从课程名称到 PDF/Web/Blog：`../courseforge/` + `../courseforge-library/`。课程选择、研究、来源归档/权利、教学计划、逐章规范稿、三向独立审阅（fidelity / specialist / language）、逐章交付决定与全书审阅、构建、发布批准、发布与线上验证均记录在课程库 `courses/<id>/`，流程与命令以 CourseForge 的 `skills/courseforge/SKILL.md`、`docs/` 为准。
- **R2 起（2026-12-25）**：Studio 的「课程 → 课程工坊」已接入真实 CourseForge：需求 Brief、来源调研/原件归档权利任务、主来源与计划原话决定、代表样章、阶段任务提示词/任务包、真实结果回填、问题台账（含反馈转问题/关闭/重开/修订任务）、制作批次与发布入口。所有者请按 [R2-WORKSHOP-USER-GUIDE](R2-WORKSHOP-USER-GUIDE.md) 操作；交给外部 Agent 的任务与回填格式见 [R2-WORKSHOP-AGENT-GUIDE](R2-WORKSHOP-AGENT-GUIDE.md)。Studio 不调用 AI、不自动写正文，也不替所有者选真实 ML 来源或填写确认原话。
- R2 的政策 v4 为 `regression-analysis` 试点显式启用 `allow_scoped_batches` 与 `allow_delta_batch_reviews`；批次/累计范围证据、standing authorization、真实来源归档复算与 delta 审阅规则见 [quality-gate.md](quality-gate.md) §8。批次终审不冒充整书终审；既有 2.8 全量证据原样保留。
- 2026-12-21 本轮真实生产中补齐了：`blog_adapter` 输出与 `check_textbooks.py` 对齐的完整 manifest/来源权利/章节哈希与下载资源；`release.py` 默认验证会跑 Blog 的 `prepare-knowledge`（若存在）、`export_manifest --check`、`check_textbooks --no-site --no-math` 与 Hugo；PDF 随发布复制到 `static/downloads/courses/<id>-notes.pdf` 并登记；`source add-local` 可归档本地快照。本轮 `time-series-analysis` 的完整发布链以这些门禁为准。
- **维护已有课程**：可直接改 `course-chapters/` 的派生正文并更新 `data/textbooks` 与 manifest（经 Course Studio/门禁）用于非 CourseForge 管理的旧课程；但 CourseForge 管理的课程（时间序列分析）应修改课程库规范源 → 重新审阅/批准 → 重新构建发布，避免两套正文。`regression-analysis` 在 ITERLIGHT 2.8 正式版公开全部 18 / 18 个单元（2.7 的四课历史记录原样保留）。
- **加新资源/章节**：按 `docs/course-collection/content-model.md` 更新目录、textbook、manifest 与正文，再跑：
  ```bash
  node scripts/prepare-knowledge.mjs
  hugo --minify --gc --cleanDestinationDir
  python tools/course-catalog/export_manifest.py
  node scripts/check-course-catalog.mjs
  node scripts/check-textbooks.mjs
  node scripts/check-knowledge.mjs
  node scripts/check-search.mjs
  node scripts/check-links.mjs
  node scripts/check-css-split.mjs
  node scripts/check-consistency.mjs
  ```
  CI 的唯一定义仍是 `.github/actions/validate/action.yml`；`check-knowledge.mjs`、`prepare-knowledge.mjs` 已同步进 CI、`push-blog.sh` 与体检面板（以 `check-consistency.mjs` 对账为准）。
- **旧读本/归档**：2026-12-17 下架的其他课程/读本源文件在 `../work/备份/withdrawn-courses-2026-12-17/`；不要直接恢复入口，需重新核对来源与权利。回归分析旧 `produce.py` 稿件制作链只作历史/旧课程维护参考，不用于新课程。
