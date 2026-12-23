# 课程质量证据门禁（course-quality-v1）

> 2026-12-23 · ITERLIGHT 2.7 · 适用于新读本、重制正文与任何与 2.6 公开基线不同的章节。
> 本文是课程清单之外的**最终证据索引契约**；不增加第二套课程系统，也不进入公开读本页面。

## 1. 它解决什么

`check_textbooks.py` 原本已能核对：manifest、三方向状态、正文哈希、来源归档哈希、许可、站点索引与数学渲染。但“三方向 passed”与 `confirm_review` 仍是可填写的状态，无法证明：

- 每个原文小节确实有覆盖记录；
- 独立审查报告存在且与当前候选绑定；
- 已发现的实质性问题已经解决；
- 技术检查真的跑过；
- 首门试点已取得所有者明确批准。

`course-quality-v1` 把这些证据收进一份轻量 YAML，由同一门禁验证。**它只能验证可确定的哈希、结构、状态与报告存在性；不能自动证明数学正确、翻译忠实或审查者的判断正确。** 独立审查/所有者签核仍是人的（或独立代理会话的）最终判断，报告必须保留方法、覆盖范围、局限与未验证项。不得把字段通过说成“自动验证了数学”。

## 2. 接入位置

| 路径 | 行为 |
| --- | --- |
| `tools/course-catalog/check_textbooks.py` | 发布静态门禁；`audit()` 对每个已发布读本调用质量门禁。CI、`scripts/push-blog.sh --validate-only`、管理页体检、CourseForge `release prepare/publish` 都复用此入口。 |
| `tools/course-studio/studio_store.py` | `publish_chapter()` 在写 `approved/published` 前先校验证据；不再仅凭 `confirm_review` 自填 passed。失败回滚且不写盘。 |
| `docs/course-collection/legacy-publication-baseline.yaml` | 2.6 已公开 17 章的原样兼容基线。只有正文哈希仍等于该条目的旧章节可以没有 `quality_evidence`。 |
| `courseforge build --preview` | 审批前的候选预览构建：要求全部章节三向审阅通过并绑定当前正文/plan；不写 `builds/latest.json`，不改变状态。仍不能替代正式 `build` 或发布批准。 |

`manifest` 新增可选字段：

```yaml
quality_evidence: docs/course-collection/reviews/<reader>-2.7.yaml
```

没有该字段时，只允许旧基线原样兼容。旧章节一旦改动，即使同步更新 `manuscript_sha256`，也会因不等于 legacy 基线而被阻断；新增章节没有基线条目，必须提供证据。**legacy 基线不是新增/改写正文的免检通道。**

## 3. 最小证据格式

`docs/course-collection/reviews/<reader>-2.7.yaml`（示例，实际字段以 `quality_gate.py` 为准）：

```yaml
schema: course-quality-v1
course_id: regression-analysis
reader_id: regression-analysis
candidate_version: 2.7.0-candidate.1
captured_at: '2026-12-23'
producer: lead
pilot: true
candidate_bundle_sha256: <sha256>
source:
  id: stat501-online-2026-12-16
  archive_sha256: <manifest.sources[].sha256>
  license: CC BY-NC 4.0
  license_url: https://creativecommons.org/licenses/by-nc/4.0/
chapters:
  lesson-01:
    candidate_sha256: <course-chapters/regression-analysis/lesson-01.md 的 SHA-256>
    source_locator: stat501/Lesson01.html
    source_sha256: <归档内官方 HTML 的 SHA-256>
    coverage_complete: true
    coverage:
      - source_locator: Lesson01.html#1.1
        candidate_locator: 1.1 什么是简单线性回归？
        status: covered
        evidence: 逐段对照；公式、图、表、练习均核对。
    reviews:
      fidelity:  {status: passed, reviewer: review-l01, reviewed_at: '...', candidate_sha256: '...', report: docs/.../lesson-01-review.md, report_sha256: '...'}
      specialist: { ... }
      language:   { ... }
    issues:
      - id: L01-01
        severity: P2
        status: resolved
        location: 1.4 第 2 段
        source_locator: Lesson01.html#1.4
        finding: ...
        evidence: ...
        resolution: ...
        verified_at: '...'
book_review:
  status: passed
  reviewer: <独立全书审查者>
  reviewed_at: '...'
  candidate_bundle_sha256: <同一候选包>
  report: docs/.../book-review.md
  report_sha256: '...'
technical_checks:
  - id: check-textbooks
    command: python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math
    status: passed
    checked_at: '...'
    evidence: docs/.../checks.txt
    sha256: '...'
pilot_approval: null   # 未获批准时必须为空或省略；不得由执行代理填写
```

### 3.1 哈希绑定

- `candidate_bundle_sha256` = 对 `[{"id": 章 id, "candidate_sha256": 正文哈希}, …]` 按 id 排序后的规范 JSON 取 SHA-256；`quality_gate.candidate_bundle_sha256()` 计算。
- 每章正文、`manifest.translation.manuscript_sha256`、三个方向的 `candidate_sha256` 必须相同；`source_sha256` 在本机有原始归档时由 zip 成员复算，无归档的 CI 记录警告并跳过该成员复算。
- 审查报告、全书报告、每条技术检查证据文件的 SHA-256 必须与登记一致。任何候选改动都会使正文哈希、候选包、审查绑定失效；必须重新审阅、重新记录，不得只改日期。
- `producer` 是生成/统稿者标识；三方向审阅者与全书审阅者不得等于 `producer`。`reviewer` 只写标识，不代表已经验证了现实身份；独立会话的实际方法要写进报告。

### 3.2 覆盖与问题

- `coverage_complete: true` 是**独立审查者对覆盖完整性的最终签核**，不是自动覆盖证明；`coverage` 仍须逐节登记 `source_locator`、`candidate_locator`、`status`、`evidence`，至少一条 `covered`。不适用项必须 `not_applicable` 并给 `reason`。
- 问题分级 P0 致命 / P1 重要 / P2 一般 / P3 表达。P0–P2 的 `status` 必须为 `resolved`、`verified` 或 `closed`，且必须有 `resolution`；否则阻断。P3 可留 `open`，但须在报告中说明。
- `accepted` 只用于非实质性的 P3 接受项；不得用于 P0–P2。

### 3.3 技术检查与试点批准

- `technical_checks` 至少一条；每条须有 `id`、`command`、`status: passed`、`checked_at`、`evidence` 路径与 `sha256`。证据文件应是实际运行日志/摘要/产物；本机执行命令与结果写入最终验收报告。自动门禁检查的是文件存在与哈希绑定，不是重新执行这些命令。
- `pilot: true` 的课程在发布前必须有 `pilot_approval`：`approved_by`（所有者，不得为 `agent`/`lead`/`system`）、`approved_at`、`quote`（用户明确批准的原话）与 `candidate_bundle_sha256`。执行代理不得自填、不得把本轮目标当批准。非试点课程 `pilot: false` 不需要该字段；但所有其他证据仍必需。
- 首门 STAT 501 在获得批准前，证据里 `pilot_approval` 必须缺省/为空；`check_textbooks` 在隔离候选副本若把正文设为 `published` 会因缺少批准而阻断。正式预览用 `courseforge build --preview` 与隔离网页副本，不绕过真实发布门禁。

## 4. 复跑与红绿验证

```powershell
cd my-blog
python -X utf8 tools/course-catalog/check_textbooks.py --self-test
python -X utf8 tools/course-catalog/test_quality_gate.py
python -X utf8 tools/course-studio/test_store.py
python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math
```

`test_quality_gate.py` 用临时目录验证：旧基线原样通过；旧正文改动即使更新哈希也阻断；缺覆盖/缺报告/报告篡改/审阅者等于生成者/未解决 P1/技术证据缺失或篡改/试点无批准/批准未绑定候选包均阻断；合格证据在绑定批准后通过。`test_store.py` 验证真实 Course Studio 写盘路径：`confirm_review` 不再能把旧正文或新章节直接标成通过，完整证据+绑定批准才可发布。

## 5. 兼容与迁移边界

- 2.6 已公开的 17 章登记在 `legacy-publication-baseline.yaml`，只保护**原样**兼容；这不表示旧稿通过 2.7 学术质量审查。
- 任何重制候选必须有自己的 `quality_evidence`；不得把旧 `translation.status: approved` 或旧三方向 `passed` 当作新稿证据。
- 批准后若要修改候选：正文/证据/报告任一哈希变化都会使 `candidate_bundle_sha256`、审阅绑定或 `pilot_approval` 失配；必须重新审查并重新取得所有者批准。回滚到已批准原样候选或旧公开基线是唯一不需要新批准的情形。
- 证据与报告放仓库内 `docs/course-collection/reviews/` 时才会被 CI 与远端复跑；过程区详细日志可留在 `work/`，由最终报告索引。不要将未批准候选正文或内部审查材料写进公开读本页面。
