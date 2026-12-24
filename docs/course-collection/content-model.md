# 课程内容模型（schema v2）

> 2026-12-21 起生效。机器可读的校验在 `tools/course-catalog/export_manifest.py` 与 `tools/course-catalog/check_textbooks.py`；本文说明它们的契约与取舍。作者级 Markdown 语法、学术语义块与 Crossref 规则见外部工具仓库的 `docs/content-spec.md`（CourseForge）。

## 1. 分层与事实来源

```text
data/course-catalog.yaml                         课程目录：学科 / 课程 / 资源分组 / 资源
data/textbooks/<reader>.yaml                     读本元数据与章节索引（不含正文）
course-chapters/<reader>/<slug>.md               章节正文（UTF-8、LF；引用与展开后的 Markdown）
docs/course-collection/manifests/<reader>.yaml   范围、来源、权利、章节状态与审校绑定（内部）
content/courses/regression-analysis/_index.md    仅作宿主页：别名为 SEO 保留
content/courses/_content.gotmpl                  Hugo Content Adapter：按状态生成页面
```

一个课程**可以有多个读本**；一个读本恰好属于一门课程。课程通过 `resources` 中的 `kind: reader` 引用读本；读本目录名与 `reader` 字段相同。不同读者只读彼此不共享设置：阅读位置、字号与格式偏好均按 reader id 分开。

- **唯一公开正文来源**：`course-chapters/`。Hugo 不把 `data/` 中的旧正文当正文；`data/textbooks/yaml` 只有索引与元数据。
- **不要在 `data/` 下放新的 Markdown 正文**：Hugo 会把 `data/**/*.md` 当数据加载；正文目录固定在仓库根 `course-chapters/`。
- `docs/course-collection/course-resource-manifest.{json,md}` 是 `export_manifest.py` 的**生成快照**，供人和外部工具读，不要手改；改 `data/course-catalog.yaml` 或资源后重新运行生成器。

## 2. `data/course-catalog.yaml`（schema_version 2）

```yaml
schema_version: 2
meta:
  title: 课程
  intro: 目录页导语
  updated: '2026-12-21'          # 保存目录时由 Course Studio 更新；也接受手写
subjects:
  - {id: statistics, name: 统计学}
courses:
  - id: regression-analysis      # URL 与文件目录使用；建立后不改
    title: 回归分析
    subject: statistics           # 必须在 subjects 中声明
    intro: 课程介绍
    status: published            # draft | reviewing | published
    updated: '2026-12-24'         # 可选；本课程目录条目的最近更新日，缺省回退 meta.updated
    resource_groups:              # 顺序即页面顺序；空分组不展示
      - {id: main, title: 主要学习资源}
      - {id: reference, title: 官方资料与参考书}
    resources:
      - id: regression-analysis-notes
        group: main
        kind: reader             # reader | link | download | video
        title: 回归分析中文读本
        description: 说明
        status: published         # draft | reviewing | published
        reader: regression-analysis
        primary: true             # 有且只有一个；只允许 reader
      - id: stat501-official
        group: reference
        kind: link
        title: STAT 501 · Regression Methods
        description: 官方在线课程
        status: published
        url: https://online.stat.psu.edu/stat501/
        official: true
```

规则（门禁在 `export_manifest.py`，失败时 `check-course-catalog.mjs` 非零退出）：

1. `schema_version` 必须是 `2`；每门课必须有 `id/title/subject/intro/status`；`subject` 必须存在。
2. 已发布课程必须有 `resources`；每个资源的 `group` 必须已在 `resource_groups` 声明；`id`、组 id、学科 id 在各自集合内唯一；`kind` 与 `status` 只允许上面列出的值。
3. 已发布课程必须有且只有一个 `primary: true` 的 `reader` 资源；该资源必须 `status: published`，且对应 `reader` 必须有已发布读本元数据与 `course-chapters/<reader>/`。其他 published reader 是补充读本。
4. 非 reader 资源使用 `url`；`kind: download` 的站内路径（以 `/` 开头）必须在 `static/` 存在对应文件，外链只校验非空。
5. 草稿课程可以是 `resources: []`（Course Studio 新建课程就是这个状态）；`draft`/`reviewing` 的课程、资源、章节和读本都不进入公开页面、搜索或索引。
6. `primary`、`official` 为可选布尔值；其他未知字段不应依赖——需要新字段时同步改校验器与快照格式。
7. `resource_groups` 的顺序决定课程页分组顺序；组内资源顺序由 `resources` 中的出现顺序决定。
8. `courses[].updated` 为可选 ISO 日期：存在时该课程的主页日期取它，缺省时回退共享 `meta.updated`，所以旧数据无需迁移。`meta.updated` 是目录级共享日期，不因单门课程的新建、保存或 PDF 登记而刷新；单课程有内容变化时只写目标课程的 `updated`，重复保存/登记同一内容是无写入的 no-op（仍走只读门禁，不刷新任何日期）。`export_manifest.py` 校验该字段并把可选值带入 JSON 快照（Markdown 在已发布课程下显示「更新」）。

**状态含义**：`draft` 草稿（未进入审阅）；`reviewing` 已提交审阅但不可公开；`published` 已通过门禁、可公开。课程与资源的公开状态还要求其 `reader` 与章节一致。`published` 并不意味着内容永久冻结：任何正文保存都会把该章撤回 `reviewing` 并使其旧审校绑定失效。

## 3. 读本与章节

`data/textbooks/<reader>.yaml`：

```yaml
name: Regression Methods
published: '2026-12-18'           # 读本首次公开日
byline: [author...]
credit: 来源简述
intro: 读本介绍
source: 许可与来源长句
links:
  - {name: 官方主页, url: https://…}
chapters:
  - slug: lesson-01              # 正文文件 course-chapters/<reader>/lesson-01.md
    manifest_id: lesson-01       # 对应清单 chapters[].id
    status: published            # draft | reviewing | published
    published: '2026-12-16'
    title: 第 1 课 · 简单线性回归
    description: 一句话摘要
```

正文文件由 `layouts/courses/book-chapter.html` 读取（`os.ReadFile`），不经过模板转义；因此正文里可以正常使用 Hugo shortcodes、Markdown 与 LaTeX。**改正文只改 `course-chapters/<reader>/<slug>.md`**；改标题/摘要改 `data/textbooks/<reader>.yaml`。每个已发布章节必须有：

- `status`、`slug`、`manifest_id`、`title`、`description`、`published`（页面使用 `lastmod` / `published` 日期）；
- manifest 中同名单元：`translation.status: approved`、`translation.manuscript_sha256 == sha256(正文文件字节)`、`review.fidelity/mathematics/language == passed`、`publication.status: published`；
- manifest `sources[].rights` 对 private_use / translation / adaptation / public_distribution 均为 `ALLOWED`；
- 公开的正文文件中不得含未通过门禁的隐私信息，不得出现被禁止的占位符。**未发布章节（draft/reviewing）可保留在清单和 `course-chapters/`，但不进入构建、页面、搜索、索引；正文被公开校验器跳过（仍可被审阅者阅读）。**

读本元数据 `intro` 可能被旧字段 `description` 等兼容；以 `export_manifest.py` 与 `check_textbooks.py` 的实际字段要求为准。缺少正文文件或公开/清单状态不一致都会让门禁失败。

## 4. 路由

| 内容 | 路由 |
| --- | --- |
| 课程目录 | `/courses/` |
| 课程门页（资源分组） | `/courses/<course>/` |
| 主读本（`primary`）首章 | `/courses/<course>/<slug>/` |
| 主读本章节 | `/courses/<course>/<slug>/`；目录、列表与旧链接保持 |
| 补充读本首页 | `/courses/<course>/read/<reader>/` |
| 补充读本章节 | `/courses/<course>/read/<reader>/<slug>/` |
| 旧材料页 | `/courses/<course>/materials/` → 302 到课程门页 |
| 读本搜索 | 读本页内搜索按钮；索引在构建时生成，只收录 published 章节 |

`content/courses/_content.gotmpl` 会为每门已发布课程、每个已发布 reader/章节生成页面；正文不存在或状态非 published 的条目不生成。`data/course-catalog.yaml` 中资源 `url` 若指向站内路径，必须是上述实际生成的路由（如 `/courses/regression-analysis/`）。

## 5. 章节内容语法（Blog 渲染层）

正文以普通 Markdown + Hugo 短代码书写；公式使用 `$…$` / `$$…$$`，Hugo 构建期转 KaTeX。课程作者在 CourseForge 中可写学术 fenced-div；导出到 Blog 时，适配器转换为：

```markdown
{{< reader-block kind="Theorem" label="定理 1.1" id="thm:foo" title="可选标题" >}}
正文……
{{< /reader-block >}}
```

`reader-block` 支持 `kind`（Definition / Theorem / Lemma / Proposition / Corollary / Proof / Example / Remark / Algorithm）、中文/编号 `label`、可选 `id`、`title`、`en`。兼容旧式位置参数 `{{< reader-block "Note" "译者注" >}}`。PDF 与网页的块编号由 CourseForge 的 Lua 过滤器生成；Blog 适配器按“每章每类计数、Proof 不编号”同样生成 `label`，并保留显式 `id` 作为锚点。

- `reader-block` 内可放段落、列表、公式、表格；Proof 不编号且样式更轻；未给 `title` 时不生成术语弹卡锚点。
- 旧版 `{{< reader-figure …>}}` / `reader-exercise` / `reader-block` 语法仍可用；CourseForge 适配器当前会把学术块内的练习标记转换为 `reader-exercise` 短代码（若需在学术块内嵌练习，请先在构建产物里抽查嵌套渲染）。
- 交叉引用：Blog 适配器把章内 `@thm:<id>` 转成 `[定理 1.1](#<id>)`；`@eq:/@fig:/@tbl:/@sec:` 仍依赖 pandoc-crossref，**当前不会为 Hugo 改写**。若译本要写入这些引用，发布前须人工改写成普通 Markdown 链接或在渲染层补齐支持；静态检查 `check` 只核对源稿，不代替实际网页验收。
- 术语弹卡使用既有 `data-term` /  glossary 机制；不给全文所有概念自动建卡；`reader-block` 可继续用 `title` 触发概念卡。

## 6. CourseForge 接口

外部 [CourseForge](../../../courseforge)（相邻独立仓库）负责需求访谈、来源登记、教学计划、逐章翻译与审稿、全书审稿、PDF/Web 构建与 release。Blog 不包含 AI 生成流程。适配器在 `courseforge/blog_adapter.py`：

- `to_blog_body(text, chapter_number=…)` 将练习标记与学术 fenced div 转成 Blog 短代码，编号与 PDF 对齐（Proof 除外不编号规则一致）。
- `prepare_blog_change` 输出 schema v2 `data/course-catalog.yaml`、每 reader 的 `data/textbooks/<reader>.yaml` 与文件化 `course-chapters/<reader>/<slug>.md`；已存在课程不得被覆盖。
- 适配器的 Blog 输出不会自动创建 PDF 资源条目：完整教材由 CourseForge 的 `build` 产出 PDF 后，把文件放到 `static/downloads/courses/`，在 `resources` 增加 `kind: download`、`status: published`、`url: /downloads/courses/…pdf` 并 `export_manifest.py` 更新快照；Aa 面板与课程门页会自动显示下载入口。当前 `regression-analysis-notes.pdf` 为 ITERLIGHT 2.8 正式版全书，含全部 18 / 18 单元（771 页，A4，封面/出版说明/目录/页码）。
- CourseForge 构建仍要求自己的批准链（`build` / `release_approval` / `release_ready`）。Blog 的审核状态是网站展示与发布门禁，两者不可互相冒名；迁移既有内容时要保留真实审阅证据。

### 6.1 2.7 质量证据门禁

从 2026-12-23 返工起，新读本、重制正文或任何不同于 2.6 旧基线的章节须在 manifest 中提供 `quality_evidence`（`course-quality-v2`）。可信政策 `quality-policy.yaml` 决定首门试点身份、允许范围、必需覆盖/技术检查；内容指纹覆盖实际正文、引用资产和来源成员，发布清单指纹覆盖证据与最终 PDF/HTML/源包哈希；2026-12-24 起所有者授权由可信政策选择：当前 standing 模式校验独立的长期记录 `owner-standing-authorization.yaml`（不绑定指纹，不是逐版本批准，机器生成验证/候选 evidence 不能替代），旧逐版本模式才把所有者批准独立存放在政策指定的 `approvals/` 文件；授权均不嵌入 evidence。旧 `course-quality-v1` 与自声明 `pilot_approval` 不再接受。格式、机器/人工边界与身份局限见[课程质量证据门禁](quality-gate.md)。2.6 已公开 17 章按 `legacy-publication-baseline.yaml` 原样兼容；旧正文改动不再享有兼容例外。

## 7. 本地管理（Course Studio）

`tools/course-studio/` 是本地维护工作台（见 [课程工作台](../course-studio.md)）：直接读写上述文件，保存前备份、写后过同一套门禁，失败回滚；只有显式发布章节/课程后才改公开状态。**它不是公开站点的运行时服务**，只监听 `127.0.0.1`，不进入 Hugo 构建和 GitHub Pages。
