# 外部 Agent 指南 · 执行 Studio 课程工坊任务并回填真实结果

更新：2026-12-25。适用：CourseForge `courseforge-task-v1`（R2）。面向收到 Studio 任务包
的**外部执行 Agent**。Studio 只生成任务合同、校验并导入结果；本指南不授权你伪造结果，
也不改变既有审阅/决定/发布门禁。

## 1. 边界先说清

- **Studio 不调用你，也不调用任何模型 API。** 你是实际执行者：真实检索来源、实际写文件、
  真正审阅/构建。任务完成只是回填记录，不是所有者批准、审阅通过或发布授权。
- 读取任务完整提示词、基线、白名单与验收后，先核对当前课程库；任一基线文件与任务不符，
  停止并请 Studio 重新生成任务。不要修改基线来“迁就旧合同”。
- 只写该任务 `allowed_outputs` 匹配的课程相对路径；不得写绝对路径、盘符、反斜杠、`.`/`..`、
  隐藏路径、符号链接/junction。不要改 `reviews.yaml`、`book-review.yaml`、`decisions/`、
  `owner-authorization.yaml`、`builds/latest.json`、`releases/latest.*`；不要 commit/push。
- 不要编造来源、页码、URL、许可、数据、实验、数学结论、审阅签名或用户原话。
  未验证事项在 `summary`/报告中明确写「未验证」；`outcome` 诚实使用 `partial`/`blocked`。
- 任务结果的顶层只允许：`task_id`、`base_sha256`、`outcome`、`summary`、`changed_files`、
  `evidence`、`issue_ids`、`reviews`。任何 `approved`/`decision`/`owner`/`status` 等字段会被
  严格拒绝。`publish_allowed` 恒为 false。

## 2. 从哪里取得任务

### 2.1 从真实课程库读（推荐）

```powershell
cd <CourseForge 仓库>
$py = ".venv\Scripts\python.exe"
$lib = "<courseforge-library>"
& $py -m courseforge --library $lib task list <COURSE_ID> --json
& $py -m courseforge --library $lib task show <COURSE_ID> <TASK_ID> --json
```

- `task list` 给出任务摘要与派生 `effective_status`：只有 `ready` 的任务应开始执行；
  `stale` 不得沿用，须由 Studio/所有者重新生成。
- `task show` 返回任务完整合同与 `derived.prompt`（完整中文提示词）。请完整阅读，不要只看这份指南。
  任务 ID 形如 `task-research-…`、`task-source-…`、`task-plan-…`、`task-revision-…`。
- `task template <COURSE_ID> <TASK_ID> --json` 返回绑定当前基线的回填骨架；
  直接保存为 `result.json` 后填入真实结果即可。
- Studio 账号/浏览器不需要交给你；你在本机受控环境执行，回填可由所有者上传 JSON，
  也可用本指南第 5 节 CLI。

### 2.2 从 Studio 任务包读

Studio 每张任务卡的 **复制提示词** 给完整 `derived.prompt`；**导出任务包** 下载
`course-workshop-<task_id>.md`，含任务 ID、基线 `base_sha256`、完整提示词与 JSON 回填模板。
这不是执行结果，也不会自动执行。

## 3. 支持的任务类型与输出范围

下表是类型级白名单摘要；**具体任务以 `task show` 的 `allowed_outputs`/`acceptance` 为准**，
尤其 `revision` 与 `*_review` 的单元范围由任务决定。

| kind | 典型作用单元 | 允许写入（示例） | 最低真实产出要求 |
|---|---|---|---|
| `source_research` | 无 | `candidates.yaml`、`research.md` | 候选 YAML 通过 `Candidates` 模型；`research.md` 非空，区分已核实与未验证 |
| `source_intake` | 无 | `sources.yaml`、`originals/*/*`、`evidence/sources/*.{md,json}` | 至少一条 primary；`Sources` 模型通过；原件真实字节的 sha256/bytes 与 `sources.yaml` 一致；许可证据与审查字段完整 |
| `plan_draft` | 无 | `plan.yaml` | 通过 `TeachingPlan` 完整校验（书题、范围、学习者、映射、翻译/术语/练习/实验/图计划与章节等）；只在真实研究/选择/权利门禁满足时可由 Studio 创建 |
| `sample_chapters` | 2–4 个登记单元 | `chapters/<unit>/manuscript.md` | 每个目标单元都要有非空正文并通过 `parse_manuscript` 语义块校验 |
| `batch_manuscript` | ≥1 个登记单元 | 同上的目标正文 | 同上；不得顺手写审阅/决定/构建记录 |
| `chapter_review` | 恰好 1 个 | `reviews/chapters/<unit>/*.md` 等 | 每个目标单元至少真实非空审阅报告；`reviews` 仅任务报告引用，不自动写正式 `reviews.yaml` |
| `batch_review` | ≥1 个 | 同上 | 同上 |
| `full_book_review` | 全部单元 | `reviews/full-book/*.md` 等 | 覆盖全部单元的真实一致性审阅报告 |
| `revision` | 问题定位或指定单元 | `chapters/<unit>/manuscript.md` | 修订目标正文并解释逐项修改；不伪造批准 |
| `preview_build` | 全部单元（当前审阅需通过） | `builds/<build-id>/` 真实构建产物 | 真实运行构建工具；只回填真实 PDF/HTML/源包/日志等；不写 `builds/latest.json` |
| `publish_verify` | 无 | `releases/verification-evidence/*.{md,json}` | 当前阶段 published/verified；核对真实远端提交与部署 URL 状态/内容后写非空核验报告；不写 `releases/latest.*` |

说明：

- `source_research` 只作候选与研究，不登记正式 sources；正式来源由 `source_intake` 归档与登记。
- `source_intake` 的 primary 来源字段要求：`original_file` 在 `originals/<source_id>/` 内、
  `sha256` 与 `bytes` 必须与实际写入的原件字节一致；`rights` 至少有非空的 `license`、
  `evidence_url`、`evidence_note`、`reviewed_by`、`reviewed_at`。四项权利状态
  （`private_use`/`translation`/`adaptation`/`public_distribution`）如实填；未核清不要写 `ALLOWED`。
  二进制可放 `content_base64`，较大的原件用可信 `--staged-dir` + `file`。
- 审阅类任务只提交报告文件与可选的 `reviews` 引用；**正式审阅记录另由实际审阅者运行**：
  `courseforge review record <COURSE> <UNIT> --direction fidelity|specialist|language --reviewer "<id>" --status passed|... --report <path> --json`；
  全书审阅用 `courseforge review book ...`。任务完成本身绝不算审阅通过。
- 真实构建仍由 `courseforge build`（预览用 `--preview`）等现有工具产生；
  `preview_build` 任务只接受新 `builds/<build-id>/` 产物，不更新 `latest`。
- `publish_verify` 是任务；正式绑定发布状态仍由 `courseforge release verify` 记录。

## 4. 结果 JSON 合同

```json
{
  "task_id": "task-…",
  "base_sha256": "<task show 的 derived.base_sha256；可省略但强烈建议绑定>",
  "outcome": "completed | partial | blocked",
  "summary": "真实做了什么、证据在哪里、仍未验证什么（至少 1 字符）",
  "changed_files": [
    {"path": "课程相对路径", "content": "UTF-8 文本"},
    {"path": "原件路径", "content_base64": "标准 Base64 字节"},
    {"path": "大文件路径", "file": "相对可信 staged_dir 的文件名"}
  ],
  "evidence": [
    {"path": "已写入或已存在的允许文件", "kind": "report | review | verification | test | diff | artifact | command | other", "content": "可选，若提供必须与最终文件一致"},
    {"path": "已有真实证据文件", "kind": "test"}
  ],
  "issue_ids": [],
  "reviews": []
}
```

- `changed_files` 每项**恰好一个**内容来源：`content`、`content_base64` 或 `file`。
  二进制/图片/zip 必须用后两者。`file` 只能引用调用方提供的可信 `--staged-dir` 内的相对文件，
  不是任意本机路径。建议大附件（>8MB）直接走 CLI `--staged-dir`，不要塞进 Studio 网页文本框。
- `evidence` 每项至多一个内容来源，可只引用 `path`；`path` 必须匹配该任务白名单，且最终真实存在。
  若提供内容，必须与最终文件字节完全一致；服务器会重算哈希。
- `issue_ids` 只填当前课程台账真实存在的 issue；`reviews` 每项形如
  `{"direction": "fidelity|specialist|language|full_book", "report_path": "已写入的报告路径"}`。
- `outcome=completed` 时：所有必需输出必须齐全且通过校验；
  `partial`/`blocked` 可无完整输出但 `summary` 必须诚实说明阻塞，任务记录相应状态。
- 相同结果重试幂等；同 `task_id` 已完成后提交不同结果会被 `TASK_ALREADY_COMPLETED` 拒绝。
  这不是覆盖旧合同的入口；需要新任务时由 Studio 重新生成（可带 `supersedes`）。

### 4.1 两个最小真实示例

`source_research`（片段；`research.md` 也要写入）：

```json
{
  "task_id": "task-research-…",
  "base_sha256": "…",
  "outcome": "completed",
  "summary": "已核对官方课程页、完整 PDF 与许可页面；两个候选的许可和材料范围见 research.md。",
  "changed_files": [
    {"path": "candidates.yaml", "content": "schema_version: 1\ncandidates:\n  - id: official-main\n    title: …\n"},
    {"path": "research.md", "content": "# 来源调研\n\n已核对…\n"}
  ],
  "evidence": [{"path": "research.md", "kind": "report"}]
}
```

`source_intake`（两个文件；zip 用 base64 或 `file`）：

```json
{
  "task_id": "task-source-…",
  "outcome": "completed",
  "summary": "已归档官方原件快照，核对了许可页与四项权利范围。",
  "changed_files": [
    {"path": "sources.yaml", "content": "schema_version: 1\nsources:\n  - id: official-main-source\n    role: primary\n    original_file: originals/official-main-source/snapshot.zip\n    sha256: <sha>\n    bytes: <n>\n    rights:\n      license: CC BY 4.0\n      …"},
    {"path": "originals/official-main-source/snapshot.zip", "file": "snapshot.zip"},
    {"path": "evidence/sources/license-evidence.md", "content": "# 许可核验\n\n…"}
  ],
  "evidence": [{"path": "evidence/sources/license-evidence.md", "kind": "report"}]
}
```

`sources.yaml` 必须包含完整 `SourceRights`、`reviewed_by`、`reviewed_at` 等；片段不能直接提交，
请以任务模板和 `Sources` 模型为准。

## 5. 提交与验证（CLI）

```powershell
cd <CourseForge 仓库>
$py = ".venv\Scripts\python.exe"
$lib = "<courseforge-library>"
$course = "<course_id>"
$task = "<task_id>"

# 1) 读合同；只有 ready 才执行
& $py -m courseforge --library $lib task show $course $task --json

# 2) 取绑定基线的回填骨架
& $py -m courseforge --library $lib task template $course $task --json > result.json

# 3) 实际执行并真实写入 result.json（不是只改摘要）

# 4) 全部小文件内联时：
& $py -m courseforge --library $lib task submit $course $task --result-file result.json --submitted-by <你的真实标识> --json

# 4') 大附件：把原件放进只给本次任务使用的隔离暂存目录，changed_files 里用 "file": "<相对名>"
& $py -m courseforge --library $lib task submit $course $task --result-file result.json --staged-dir "<trusted_staging_dir>" --json

# 5) 确认结果并读派生状态
& $py -m courseforge --library $lib task show $course $task --json
& $py -m courseforge --library $lib workshop overview $course --json
```

回填后检查：`derived.effective_status` 为 `completed`/`partial`/`blocked` 符合事实；
`completion.changed_files[].after_sha256` 与真实文件一致；`status` 仍是课程真实流程阶段，
不能仅凭任务完成宣称审阅/发布通过。若提交后课程又有其他变化，任务可能变为 `stale`，
这是保护，不是错误；请求新任务并重新执行。

常见拒绝码与处理：

| 错误码 | 含义 | 正确处理 |
|---|---|---|
| `TASK_STALE` | 任务基线文件已变 | 停止；告知 Studio/所有者重新生成任务；不要改回基线或复用旧合同 |
| `TASK_ALREADY_COMPLETED` | 已用不同结果完成 | 保留既有完成记录；确需变更请新任务（由 Studio 创建） |
| `TASK_OUTPUT_NOT_ALLOWED` / `TASK_OUTPUTS_INCOMPLETE` | 路径越权/缺少必需输出 | 修正为任务白名单与完整真实输出 |
| `TASK_FILE_INVALID` | 候选/方案/正文/来源等未过真实模型 | 修正实际内容，不绕过校验 |
| `TASK_SOURCE_ARCHIVE_MISSING` / `TASK_SOURCE_ARCHIVE_MISMATCH` | 原件不在最终课程或哈希/字节不符 | 归档真实原件并让 `sources.yaml` 与实际字节一致 |
| `TASK_SCOPE_REQUIRED` / `TASK_UNKNOWN_UNIT` | 修订/审阅无范围或单元不存在 | 请 Studio 在作用单元或章节目标中明确范围 |
| `TASK_BRIEF_INCOMPLETE` / `TASK_SOURCE_CANDIDATES_REQUIRED` | 上游 brief/候选未就绪 | 请所有者补真实 brief/先回填来源调研 |
| `TASK_PLAN_REQUIRED` / `TASK_PLAN_NOT_CONFIRMED` | 尚无完整 plan 或尚未由所有者确认 | 先完成并确认真实方案，不从任务里伪造决定 |

不要尝试用 `Outcome=completed`、假报告、改任务或改基线骗过校验；服务端按真实字节和模型拒绝。

## 6. 一次完整外部执行应交付什么

1. 所用任务 ID、基线、实际执行环境/版本与你实际运行的命令；
2. 真实写入的文件（`changed_files`）与证据路径；
3. 对未能验证、许可受限或仍开放的事项如实写入 `summary`/报告；
4. 回填后的 `effective_status` 与任何错误码；
5. 若涉及审阅：提醒所有者/正式审阅者另跑 `review record`/`review book`；
   若涉及构建：提供真实构建日志/产物；若涉及发布核验：只提交真实 URL 检查证据，
   正式发布与 `release verify` 仍由所有者按现有授权流程执行。

完成回填后，所有者可在 Studio 课程工坊 ③ 看到完成文件、摘要与 `查看正文`/真实产物预览；
接下来选/确认计划、样章与发布仍由所有者在界面显式操作。
