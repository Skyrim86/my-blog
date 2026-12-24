# 课程来源与章节清单（manifest）

每门进入生产的课程维护一份 `<course-id>.yaml`，把 **Source Manifest（来源、版本、许可）和 Chapter Manifest（原文章节、页码、翻译/复核/发布状态）** 放在同一个文件。本目录是内部可复核清单；`../authoring.md` 是内容规范，课程档案 `../<course-id>.md` 记录风格、术语和判断。清单与工作区原件、正式 `data/textbooks/<course-id>.yaml` 的关系见 `../authoring.md`。

## 文件格式：`schema: course-manifest-v1`

必需字段：

```yaml
schema: course-manifest-v1
course_id: <data/course-catalog.yaml 中的 id>
course: {title, title_zh, institution, code, term, instructors, source_authors}
edition: <锁定的原版/版次>
sources: [...]
chapters: [...]
```

### `sources[]`

| 字段 | 含义 |
| --- | --- |
| `id` | 本文件内唯一且稳定的来源 ID；章节用 `source_id` 引用 |
| `title`、`authors`、`edition`、`publication_date`、`accessed_at` | 来源原件书目信息；教师/讲义作者分开记在 `course` |
| `official_url`、`download_url`、`file_name` | 官方入口与锁定文件名；不要用网盘/转载站代替官方入口 |
| `local_archive` | 原始文件在过程区的位置（相对本仓库：`../work/课程制作/<course-id>/原始资料/…`） |
| `sha256`、`bytes` | 原文件的 SHA-256（小写十六进制）和字节数；归档后重新核对 |
| `pdf_pages`、`printed_pages`、`page_note` | PDF 页数/印刷页码，或说明归档内多份 PDF 的定位方式；两者不混用 |
| `rights` | `license`、`license_url`、`evidence_url`、`evidence_note`、`private_use`、`translation`、`public_distribution`、`reviewed_by`、`reviewed_at` |

`rights` 的通用状态：`UNKNOWN`（待确认，不应进入公开）、`PENDING`、`ALLOWED`、`RESTRICTED`、`DENIED`。许可按用途分别记录，不因一种用途允许就推定其他用途。当前在架课程按来源记录 **CC BY-NC 4.0**（原文）与 **CC BY-NC-SA 4.0**（译本）；其他课程已下架，其清单随 2026-12-17 归档保留在过程区。图片、代码、习题和第三方材料仍分别注明来源；授权邮件等私人证据只在过程区，不进仓库。

### `chapters[]`

`kind` 可为 `chapter`、`session`、`problem_set` 等，按原件实际组织；`chapters` 列表顺序就是原文顺序。MIT 课程以官方 Session 为最小书面单元（17–18 岁自学课程没有单一“书章”时，不人为造章），`original_number`、`original_title` 保留原编号与标题；`pdf_pages`/`printed_pages` 无法在归档级给出时写 `null`，用 `source_locator`、`lecture_url`、`recitation_title`、`recitation_url` 等定位。

| 字段 | 含义 |
| --- | --- |
| `id` | 稳定 ID；同一门课不复用、不因翻译而改名 |
| `source_id` | 指向上面的 `sources[].id` |
| `original_number`、`original_title` | 原件编号和标题；不要写成中译标题 |
| `source_locator` | PDF 文件内条目/资源标题/页码定位；必要时写连续范围 |
| `translation.status` | `not_started` → `draft` → `in_review` → `reviewed` → `approved`；下架旧稿为 `withdrawn` |
| `translation.manuscript_sha256` | 被复核的那份译稿正文的 SHA-256：对 `course-chapters/<reader>/<slug>.md` 文件字节取哈希（空值为 `null`）。修改正文后必须更新并重新复核；`check_textbooks.py` 会从公开正文重算，不一致即失败 |
| `review.fidelity`、`review.mathematics`、`review.language` | `not_reviewed`、`in_review`、`passed`、`failed`、`withdrawn`（数学中的纯文字章节可用 `not_applicable`） |
| `publication.status` | `not_published`、`published`、`withdrawn`；发布前翻译必须 `approved`，三方向复核 `passed`，且来源权利 `public_distribution == ALLOWED` |

`withdrawn` 只表示旧标准稿件已下架，**不是**通过审校；`review.*: passed` 必须是独立复核者作出并绑定 `manuscript_sha256`。页数或文件名更正不改变 id；改变原文结构的新版另开 source/edition 并保留旧映射。

## 公开教材数据的硬约束

### 2.7 质量证据与旧版兼容（2026-12-23）

- 新读本、重制正文或任何与 2.6 公开基线不同的章节，manifest 须增加
  `quality_evidence: docs/course-collection/reviews/<reader>-2.7.yaml`，并采用
  **`course-quality-v2`**。可信政策 `quality-policy.yaml` 决定首门试点身份、允许单元、必需覆盖/技术检查/交付物；内容指纹覆盖实际正文、引用公开资产和来源成员，发布指纹覆盖整份证据及最终 PDF/HTML/源包；所有者授权由可信政策选择：当前 standing 模式校验独立的长期记录 `../owner-standing-authorization.yaml`（不绑定指纹，不是逐版本批准，机器生成验证/候选 evidence 不能替代），旧逐版本模式才要求 `approval_file` 指定的独立批准记录；授权均不嵌入 evidence。格式与人工/身份边界见
  [课程质量证据门禁](../quality-gate.md)；由 `tools/course-catalog/quality_gate.py` 与
  `check_textbooks.py` 校验，Course Studio `publish_chapter()` 同样调用。旧的 `course-quality-v1` / 自填 `pilot_approval` 已不再接受。
- 2.6 已公开的 17 章登记在 `../legacy-publication-baseline.yaml`，仅原样兼容。旧正文一旦改动，
  即使更新 `translation.manuscript_sha256` 也会被阻断；不得把 legacy 基线当新稿免检通道。
- `translation.status: approved` / `review.*: passed` 仍保留；v2 证据另要求报告哈希与章节内容指纹（正文+资产+来源）绑定，不能仅凭 `confirm_review` 自填。批准后任何正文、资产、来源成员、证据、报告或最终交付物改动都会使旧批准失效。

- `data/textbooks/<reader>.yaml` 的每一章必须带 `manifest_id` 与 `status`；`status: published` 的章节必须对应 manifest 中 `approved` + 三方向复核通过 + `published` 且正文哈希一致；反过来 manifest 里 `published` 的章节必须出现在公开读本索引与 `course-chapters/<reader>/` 中。`draft`/`reviewing` 章节只留在清单与章节文件中，不进入公开页面或搜索。读本正文现为独立文件 `course-chapters/<reader>/<slug>.md`，不再内联在 `data/textbooks` 的 `body` 里。
- 原文习题只用 `{{< reader-exercise source="…" >}}`，`source` 写原书/原课位置；不能写“本站原创”“自编”。没有 `source` 的习题会阻断。只有在用户要求并复核后另行制作的独立内容才可离开 `data/textbooks/`，不混入原文习题。
- 补充内容只能放在 `reader-block` 中，中文标签用 `证明补全`、`推导补充`、`译者注`；禁止“补充算例”“原创习题”“拓展”“另一种证法”“课堂补充”“本站补写”等旧标签。正文里出现这些旧词也会阻断。
- 公开正文不能依赖原始 HTML（站点 Goldmark 安全模式会丢弃，包括 `<sup>` 脚注和手工表格）；脚注用 Markdown `[^n]` 并在文末定义，代码用 fenced code。中文标点结尾的粗体若紧跟汉字，闭 `**` 后要留一个半角空格。`check_textbooks.py` 会拒绝公开正文中的原始 HTML 标签和这类不会解析的粗体边界，避免“源稿里有、页面上消失”。
- 已下架的旧页面路径记在 `legacy.paths`；构建后检查它们不得回到 `public/` 或主搜索索引。

## 当前范围（2026-12-21）

课程模块按用户决定只保留回归分析。Penn State STAT 501 官方现行在线笔记，2026-12-16 锁定 19 个 HTML 快照（CC BY-NC 4.0，不是 CC BY-NC-SA）；登记 13 个 core lesson、3 个可选专题、Notation 与 Minitab Procedures 两个附录，共 18 个单元。全部 18 个单元已公开（`approved/published`，正文分别绑定 `course-chapters/regression-analysis/` 下的 18 个章节文件）；ITERLIGHT 2.8 正式版 18/18 上线。

机器学习、单变量微积分、数据结构与算法的 manifest 以及旧 6.042J / 18.01SC 材料已随 2026-12-17 下架归档到过程区，不再是现行范围。检查脚本 `tools/course-catalog/check_textbooks.py` 读取本目录并对照 `data/textbooks/`、课程数据和公开索引；具体清单登记在 CI、`scripts/push-blog.sh` 和体检面板三处。
