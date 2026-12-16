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

`rights` 的通用状态：`UNKNOWN`（待确认，不应进入公开）、`PENDING`、`ALLOWED`、`RESTRICTED`、`DENIED`。许可按用途分别记录，不因一种用途允许就推定其他用途。当前三门课程按用户 2026-12-16 确认的 **CC BY-NC-SA 4.0** 记录为 `ALLOWED`；MIT 归档中逐资源的 `license` 字段是官方证据，ML 记录用户确认。图片、代码、习题和第三方材料仍分别注明来源；授权邮件等私人证据只在过程区，不进仓库。

### `chapters[]`

`kind` 可为 `chapter`、`session`、`problem_set` 等，按原件实际组织；`chapters` 列表顺序就是原文顺序。MIT 课程以官方 Session 为最小书面单元（17–18 岁自学课程没有单一“书章”时，不人为造章），`original_number`、`original_title` 保留原编号与标题；`pdf_pages`/`printed_pages` 无法在归档级给出时写 `null`，用 `source_locator`、`lecture_url`、`recitation_title`、`recitation_url` 等定位。

| 字段 | 含义 |
| --- | --- |
| `id` | 稳定 ID；同一门课不复用、不因翻译而改名 |
| `source_id` | 指向上面的 `sources[].id` |
| `original_number`、`original_title` | 原件编号和标题；不要写成中译标题 |
| `source_locator` | PDF 文件内条目/资源标题/页码定位；必要时写连续范围 |
| `translation.status` | `not_started` → `draft` → `in_review` → `reviewed` → `approved`；下架旧稿为 `withdrawn` |
| `translation.manuscript_sha256` | 被复核的那份译稿正文的 SHA-256：对最终 `data/textbooks` 的 `body` 字符串取 UTF-8 字节哈希（YAML 读入后的换行；空值为 `null`）。修改正文后必须更新并重新复核；`check_textbooks.py` 会从公开正文重算，不一致即失败 |
| `review.fidelity`、`review.mathematics`、`review.language` | `not_reviewed`、`in_review`、`passed`、`failed`、`withdrawn`（数学中的纯文字章节可用 `not_applicable`） |
| `publication.status` | `not_published`、`published`、`withdrawn`；发布前翻译必须 `approved`，三方向复核 `passed`，且来源权利 `public_distribution == ALLOWED` |

`withdrawn` 只表示旧标准稿件已下架，**不是**通过审校；`review.*: passed` 必须是独立复核者作出并绑定 `manuscript_sha256`。页数或文件名更正不改变 id；改变原文结构的新版另开 source/edition 并保留旧映射。

## 公开教材数据的硬约束

- `data/textbooks/<course-id>.yaml` 的每一章必须带 `manifest_id`，对应 manifest 中 `approved` + 三方向复核通过 + `published` 的章节；反过来 manifest 里 `published` 的章节必须出现在公开数据里。课程名、slug、标题等沿用现有读本生成器的字段，新增字段不改变页面模板。
- 原文习题只用 `{{< reader-exercise source="…" >}}`，`source` 写原书/原课位置；不能写“本站原创”“自编”。没有 `source` 的习题会阻断。只有在用户要求并复核后另行制作的独立内容才可离开 `data/textbooks/`，不混入原文习题。
- 补充内容只能放在 `reader-block` 中，中文标签用 `证明补全`、`推导补充`、`译者注`；禁止“补充算例”“原创习题”“拓展”“另一种证法”“课堂补充”“本站补写”等旧标签。正文里出现这些旧词也会阻断。
- 公开正文不能依赖原始 HTML（站点 Goldmark 安全模式会丢弃，包括 `<sup>` 脚注和手工表格）；脚注用 Markdown `[^n]` 并在文末定义，代码用 fenced code。中文标点结尾的粗体若紧跟汉字，闭 `**` 后要留一个半角空格。`check_textbooks.py` 会拒绝公开正文中的原始 HTML 标签和这类不会解析的粗体边界，避免“源稿里有、页面上消失”。
- 已下架的旧页面路径记在 `legacy.paths`；构建后检查它们不得回到 `public/` 或主搜索索引。

## 当前范围（2026-12-16）

- `machine-learning.yaml`：CS229 2026-08-23 合订本，21 章；2026-12-16 第 1 章经三方向独立复核与统稿后 `approved` / `published`，第 2–6 章旧整理稿仍为 `withdrawn`，第 7–21 章 `not_started`。
- `single-variable-calculus.yaml`：MIT 18.01SC Fall 2010，102 个 Session + 11 个 Problem Set；2026-12-16 第 1 个 Session 经独立复核与统稿后 `approved` / `published`，其余 `not_started`。旧 18.01SC 原始资料整理系统仍是来源/对照入口，不在此次下架的三门旧读本之列。
- `data-structures-algorithms.yaml`：MIT 6.006 Spring 2020，书面讲义 20 个 Session（每讲含对应习题课）；2026-12-16 Session 1 经三方向独立复核与统稿后 `approved` / `published`，其余 19 个 `not_started`；第 21 行无书面讲义，另在 `coverage_note` 说明。旧读本为 `withdrawn`。
- `regression-analysis.yaml`：Penn State STAT 501 官方现行在线笔记，2026-12-16 锁定 19 个 HTML 快照（CC BY-NC 4.0，不是 CC BY-NC-SA）；登记 13 个 core lesson、3 个可选专题、Notation 与 Minitab Procedures 两个附录，共 18 个单元。第 1–2 课 `lesson-01`、`lesson-02` 已三方向独立复核并公开（`approved/published`，正文绑定 `data/textbooks/regression-analysis.yaml`）；其余 16 个单元 `not_started`，当前公开 2 课、无旧路径复用。

旧标准读本的归档清单和哈希见过程区 `../work/课程制作/README.md`；旧稿不在正式索引范围内。检查脚本 `tools/course-catalog/check_textbooks.py` 会读取本目录并对照 `data/textbooks/`、课程数据和公开索引；具体清单登记在 CI、`scripts/push-blog.sh` 和体检面板三处。
