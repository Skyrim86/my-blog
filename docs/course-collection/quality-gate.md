# 课程质量证据门禁（course-quality-v2；2026-12-24 起含所有者 standing 发布授权）

> 2026-12-23 返工。取代首轮的 `course-quality-v1`（v1 已撤销：`pilot:false` 可取消试点、候选指纹只含正文、批准记录嵌在 evidence 内，均不能满足独立验收）。旧课程只继续按 legacy 基线原样兼容。
> **2026-12-24**：所有者直接指示「以后直接发布就行了，不要请求什么许可。」项目把该指示落档为长期文件 [`owner-standing-authorization.yaml`](owner-standing-authorization.yaml)。可信政策升为 live 18 单元政策（v3），`owner_authorization_mode: standing` 使**已确认任务范围内的阶段计划**在实现、独立质量验收和全部预发布检查通过后可 commit/push/deploy，不再逐版本请求许可。该长期记录不绑定内容/发布指纹，不是逐版本批准，不得伪造或生成逐版本批准文件；旧 2.7 批准文件和旧证据保持原样、仅作历史。候选 evidence、技术检查日志、机器生成的发布验证/放行结论都是被检查对象，**不是所有者授权**；全部门禁一项也不放宽。
>
> **2026-12-25（R2）**：可信政策升为 v4，为 `regression-analysis` 试点显式开启 `allow_scoped_batches: true` 与 `allow_delta_batch_reviews: true`。证据可选声明 `publication_scope` 来记录**本批范围/累计范围**；批次终审不再冒充全书终审。旧 v2 证据（无 `publication_scope`）仍按 18 单元全量语义校验；详见 §8。
> 本文是人工签核边界与机器门的唯一契约。机器检查哈希、结构、范围、绑定和证据完整性；**不自动证明数学/翻译正确，也不认证现实世界中是谁亲自作出批准**。

## 1. 分工与证据文件

| 文件 | 角色 | 谁可提供 |
| --- | --- | --- |
| `docs/course-collection/quality-policy.yaml` | **可信政策**：首门试点身份、18 单元范围、432 项必需覆盖、必需技术检查/交付物类型、授权模式（当前 `owner_authorization_mode: standing`；旧模式才指定 `approval_file`） | 项目维护者/所有者；普通候选证据不能改它来降低要求 |
| `manifest.quality_evidence` 指向 `docs/course-collection/reviews/<reader>-2.7.yaml` | 候选证据：内容/来源/资产/审查/覆盖/问题/技术检查/交付物/指纹 | 生产/统稿者（`producer`）；不是批准 |
| `docs/course-collection/owner-standing-authorization.yaml`（由可信政策 `standing_authorization_file` 指定） | 所有者 2026-12-24 直接指示的**长期 standing 发布授权**（`standing_publication`）；不绑定指纹，不是逐版本批准 | 项目按所有者直接指示落档；候选、执行代理或机器生成验证不得伪造/替代 |
| `docs/course-collection/approvals/regression-analysis-pilot.yaml` | 旧 2.7 逐版本批准记录，**仅作历史**（旧逐版本模式的夹具仍用同形状记录） | 保持字节不变；standing 模式下不是活动的 `approval_file`，不能替代 standing 记录 |
| `legacy-publication-baseline.yaml` | 2.6 公开 17 章原样兼容文件 | 项目基线；不是新稿免检通道 |

真实写作/签核边界：`producer` 负责自荐稿与证据；三方向独立审查者（可同一报告但不得等于 producer）作语义判断；所有者通过直接指示给出 standing 发布授权（已确认任务范围），或按旧的逐版本方式明确批准。CI/本地门禁只能校验政策结构、独立授权记录的字段/版本指纹；无法验证 http 认证身份，因此不宣称“已证明是所有者本人”。**standing 模式不要求逐版本批准文件，当前 live 政策未设置活动 `approval_file`；旧的 2.7 批准文件存在但只是历史，不能替代 standing 记录。**

## 2. `course-quality-v2` 证据结构（关键字段）

```yaml
schema: course-quality-v2
course_id: demo
reader_id: demo
candidate_version: 2.7.0-rework.1
captured_at: '2026-12-23'
producer: lead
pilot: true                 # 必须与可信政策的首门登记一致；改 false 仍阻断
source:
  id: demo-src
  archive_sha256: <manifest.sources[].sha256>
  license: CC BY-NC 4.0
  license_url: https://creativecommons.org/licenses/by-nc/4.0/
chapters:
  lesson-01:
    candidate_sha256: <course-chapters/...md 的实际 SHA-256>
    source_locator: stat501/Lesson01.html
    source_sha256: <本机有归档时从 zip 成员实际复算/比对>
    assets:                   # 每个被正文 reader-figure 引用的公开资产，逐项路径+实际 hash
      - {ref: stat501-l01-positive_slope1.svg, path: assets/images/course-reader/stat501-l01-positive_slope1.svg, sha256: '...'}
    chapter_content_sha256: <正文+来源成员+assets 的规范指纹>
    coverage_complete: true
    coverage:                # section_id 必须与可信政策 required_coverage 一一对应；不得重/漏
      - {section_id: L01-01, source_locator: '...', candidate_locator: '概述', status: covered, evidence: '逐节核对...'}
    reviews:
      fidelity:
        status: passed
        scope: full_chapter  # 或 delta（见 §3）
        reviewer: review-l01-rework
        reviewed_at: '2026-12-23T...'
        candidate_sha256: <当前正文 hash>
        candidate_content_sha256: <当前章节内容指纹>
        report: docs/course-collection/reviews/...md
        report_sha256: <实际报告文件 hash>
      specialist: { ... }
      language: { ... }
    issues:
      - {id: C1, severity: P2, status: resolved, location: '...', source_locator: '...', finding: '...', evidence: '...', resolution: '...', verified_at: '...'}
      # P0–P2：resolved/verified/closed/not_an_issue 须有 resolution；真实外部限制用 blocked + blocker，或 accepted + acceptance_basis（见 §2.2）；P3 可 open 并在报告说明
book_review:
  status: passed
  reviewer: <独立全书终审者≠producer>
  reviewed_at: '...'
  content_fingerprint: <当前正文+资产+来源的总体内容指纹>
  report: ...md
  report_sha256: <...>
content_fingerprint: <实际 content fingerprint>
technical_checks:
  - {id: static-gate, command: ..., status: passed, checked_at: '...', evidence: ..., sha256: ...}
  # id 集合必须包含可信政策 required_technical_checks；每个证据文件 hash 实际复算
deliverables:
  - {kind: pdf, path: ..., sha256: <实际文件>, bytes: <实际 bytes>}
  - {kind: html, ...}
  - {kind: source, ...}
release_fingerprint: <对 evidence 全文(除本字段)+已校验 deliverables 的规范 SHA-256>
```

### 2.1 两层指纹（无循环依赖）

1. **内容指纹 `content_fingerprint`**：由 *实际* 已固定章节集合（政策 allowed_publish_units 必须恰好覆盖）、正文实际哈希、每个章节被引用的**所有公开资产实际哈希**、每章 source locator/成员哈希、来源归档版本/许可计算。`assets` 必须列出正文 `reader-figure` 引用的每个文件；遗漏/多列/路径越界/实际 hash 变 → 门禁失败；已有审查绑定 `candidate_content_sha256`、`candidate_sha256`，图像修补而不复审即失败。来源归档在本机存在时实际计算归档 sha256 与成员；CI 无过程区归档时明确警告“未验证归档实际字节，仅验证 evidence 登记字段，不作实际复算”，绝不声称已复算。本地真实发布须先满足必需技术检查（含本机归档核对）。
2. **发布清单指纹 `release_fingerprint`**：对整个 evidence（除 `release_fingerprint` 本身）做规范 JSON 排序哈希；其中含所有审查/覆盖/问题/技术检查及 `deliverables` 声明的 PDF/HTML/源包实际 SHA-256。声明哈希先与实际文件比对；实际交付物任一字节变化先报哈希不符；若同时改 evidence 声明而不更新发布指纹/所有者批准，则发布指纹或批准失配。原文/报告/证据的任何字段变化都会改变发布指纹；`approval` 不在此 payload 内，故无自引用循环。
3. **独立批准（仅旧逐版本模式；standing 模式见 §2.3）**：`approval_file` 必须 `schema: course-owner-approval-v1`、`approval_kind` 与政策一致、reader/course 匹配、`approved_by/approved_at/quote` 非空、`content_fingerprint`=当前内容指纹、`release_fingerprint`=当前发布清单指纹、`scope.chapters`=政策允许范围、`scope.deliverables`=政策要求类型。证据中出现 `pilot_approval` 直接报错。内容、引用资产、来源成员、审查/报告、问题台账、技术证据或最终交付物任一实质变化 → 旧批准绑定失配。批准记录必须 **Fail Closed**：文件缺失、不可读、YAML 解析失败、空白、`null`、空映射 `{}`、序列、标量 `false`/字符串/数字、必填字段缺失或类型错误（包括 `scope.chapters`/`scope.deliverables`/`accepted_issues` 非字符串列表）一律以受控错误拒绝发布，不能跳过批准校验或抛出未捕获异常。批准的环境（人/所有者）不能由普通生产自动写入；本门禁只验证授权记录结构与版本绑定，不证明现实签名。standing 模式不再逐版本请求人工许可，但仍须通过 §2.3 的长期授权校验及全部质量门禁。

### 2.2 真实阻断与所有者接受（不得把未解决写成已解决）

- `P0–P2 open`：未处理，Reviewing 与发布都失败；必须先实质处理。
- `blocked`：已调查并具 `blocker` 证据的真实外部限制（如官方原数据不可得）。它**不藏着过绿**：Reviewing 可在 warnings 中列明并交付给评审者；发布门禁永远报错，除非来源补齐或经所有者决定将其转为 `accepted`。不得把核心资料缺失写成 `resolved` 或降成 P3。
- `accepted`：候选可如实标为已知限制并必须写 `acceptance_basis`；仅 Reviewing 可带警告。旧逐版本模式下，发布前独立所有者批准记录必须包含 `accepted_issues: [该 issue id,...]`，且与证据中全部 accepted 实质限制集合**精确一致**；否则发布阻断。standing 模式**不是**对实质限制的明确接受，任何实质 `accepted` 在发布时仍阻断，须另行取得明确接受。不得靠候选自标 accepted 过关。

### 2.3 所有者长期授权模式（standing，2026-12-24）

- **选择权只在可信政策**：顶层同时声明 `owner_authorization_mode: standing`、`standing_authorization_kind: standing_publication`、`standing_authorization_file: docs/course-collection/owner-standing-authorization.yaml` 才启用；`require_owner_approval` 仍为 `true`（授权仍必需，只是不再逐版本询问）。没有 `owner_authorization_mode` 的旧夹具/旧政策保持逐版本模式，显式 `per_version` 等价。未知/非字符串模式、standing 字段与模式不一致、standing 配置缺失或 `require_owner_approval` 不是 true：Fail Closed、受控拒绝。候选 evidence 不能设置或取消模式，也不能内嵌 `standing_authorization`/`owner_authorization`/`owner_approval` 等授权记录。
- **长期记录必须到位并有效**：standing 文件必须是非空映射，且 `schema: course-owner-standing-authorization-v1`、`authorization_kind: standing_publication`、`status: active`、`authorized_by: owner`、`recorded_by: lead`、`recorded_at`/`effective_from` 为真实 `YYYY-MM-DD` 且 `effective_from <= recorded_at`、`quote` 为所有者 2026-12-24 的逐字指示「以后直接发布就行了，不要请求什么许可。」、`scope` 为 `confirmed stage plans in task scope after implementation, quality acceptance and pre-publish checks; may commit/push/deploy without per-version human approval`、`per_version_approval_required: false`、`conditions` 为非空字符串列表。文件缺失、空白/`null`/序列/标量、坏 YAML/编码、字段缺失或类型错误、未知字段、逐版本批准字段和任何 `*fingerprint*` 字段一律以受控错误阻断。
- **不要求也不接受逐版本捷径**：standing 模式不读取 `approval_file`，不要求内容/发布指纹绑定，也不得生成逐版本批准文件。把旧逐版本批准、候选 evidence 里的自述或机器生成的 release verification/技术检查摘要放在 standing 位置仍按 schema/kind/字段校验拒绝；长期记录是项目对直接指示的落档，与旧模式一样不认证现实身份。
- **其余门禁全部保留**：18 单元范围、432 项必需覆盖、三方向全篇审阅与正文/资产/来源内容指纹、公开证据可移植性扫描、必需技术检查、交付物实际哈希、`release_fingerprint`、`accepted_issues` 语义全部照常执行。standing 只免逐版本许可，不能豁免任何检查、审查、交付物、指纹、覆盖或实质限制的明确接受要求；缺失/无效 standing 授权时仍须阻断。

## 3. 可信政策、完整复审与基线+增量复核

- **G1 首门不能自声明取消，授权模式由可信政策选定**：政策 `pilots` 明确登记 `regression-analysis` 为首门试点，`require_owner_approval: true` 仍表示“必须获得所有者授权”；当前 live v3 以 `owner_authorization_mode: standing`、`standing_authorization_kind: standing_publication`、`standing_authorization_file: docs/course-collection/owner-standing-authorization.yaml` 生效（见 §2.3），不再有活动 `approval_file` 或逐版本指纹绑定。没有新模式的旧夹具/旧政策才回落逐版本：`approval_kind: pilot_publication` + 政策指定 `approval_file`，原行为不变。证据 `pilot` 必须为 true；改 false 失败；所有候选证据还必须在该政策登记，未登记不通过；授权不在 candidate evidence 内。
- **范围**：当前 live 政策 `allowed_publish_units` 为 18 单元（lesson-01..lesson-13、optional-topic-01..03、appendix-notation、appendix-minitab）；候选证据 chapters 必须恰好等于此集合（缺/多均失败）。`registered_units: 18` 记录课程登记总数，这里与允许发布范围相同。旧 2.7 证据只覆盖 4 单元，不是当前 18 单元证据。
- **覆盖清单**：政策 `required_coverage.<chapter>` 是经项目审查的必需小节 ID/label 清单（当前 18 单元共 432 项：L01 31、L02 31、L03 16、L04 68、L05 27、L06 23、L07 17、L08 22、L09 26、L10 31、L11 24、L12 29、L13 20、optional-topic-01 4、optional-topic-02 17、optional-topic-03 16、appendix-notation 1、appendix-minitab 29）；evidence `coverage[].section_id` 必须每个必需 ID 恰出现一次、字段完整、状态合法。必需项标 `not_applicable` 默认失败；只有政策显式 `allow_not_applicable:true` 且给出 `basis`/`reason` 才可依据例外（当前 432 项均不允许）。额外可选项不替代必需项。覆盖完整性仍由独立审查者语义负责 `coverage_complete:true`；机器只保证清单对账。
- **三向审阅范围**：`scope: full_chapter` 表示审查者针对当前 content fingerprint 做完整该章该方向复审；`scope: delta` 须有 `baseline_content_sha256`（≠当前）、`baseline_report`+hash、`changed_scope` 非空且复核报告不能是基线同一文件。可信政策 `require_full_reviews: true` 的最终发布要求每章三方向都 `scope: full_chapter`；增量报告只能在 Reviewing 证据接受，**不能冒作全篇最终三向通过**。2.7 返工最终稿按指令对 L01 全章三方向重审，其余变更章对应重审，整书再终审。
- `status: passed_with_minor` 表示三方向判断为通过，但仍有在报告和问题台账中明确披露的非阻断 P3/源精度限制；门禁把它与 `passed` 一样视为语义审查通过，绝不接受把 P0–P2 实质问题改标 P3 或藏在 `unresolved`。真实外部 `blocked` 继续由发布门禁拦截。
- **必需技术检查**：政策 `required_technical_checks` 为 `static-gate, courseforge-check, courseforge-preview-build, pdf-audit, candidate-blog-browser, candidate-standalone-browser, candidate-studio-api, source-archive-integrity`；证据必须对每项恰有一个 id/status/时间/命令/证据文件与 hash；`status: not_applicable` 不能用于必需项。必需交付物类型 `pdf/html/source`，每项实际存在并 hash/bytes 匹配。

## 4. 状态含义与调用路径

- `draft` 草稿：未进入审阅；`reviewing` 已提交审阅但不可公开；`published` 已过门禁且可公开。`published` 不是永久冻结：任何正文保存撤回为审阅中并使旧审校失效。现在实际 STAT 501 四章在隔离候选内均为 reviewing/not_published。
- `tools/course-catalog/check_textbooks.py`：真实公开仓库入口（CI、`push-blog.sh --validate-only`、管理页体检、CourseForge 发布校验）。有 published 章节时调用 `validate_publication_gate(...require_publish_ready=True)`；全为草稿/审阅中时只校验 evidence 结构/内容绑定/独立审阅（不要求所有批准）；无 `quality_evidence` 的旧章节只按 legacy baseline 原样兼容，改旧正文即失败。
- `tools/course-studio/studio_store.py::publish_chapter()`：真实发布路径前置调用 `validate_publication_gate(require_publish_ready=True,target_chapter=...)`；`confirm_review` 单独不够。真实负向：带 confirm_review 的 API 请求在缺独立批准时阻断且无候选变更（旧逐版本模式返回 `422 PILOT_APPROVAL_REQUIRED`；standing 模式缺/坏 standing 授权返回 `QUALITY_GATE_FAILED`）。
- `courseforge build --preview`：审批前候选 PDF/网页/源包构建；要求全部章节三向审阅绑定当前 manuscript，但不要求所有者授权、不写 latest、不进入 release。正式 `build/release` 仍要求完整授权链：生效且校验通过的 standing 授权，或旧逐版本模式的独立批准（CourseForge 本身本轮未改）。

## 5. 旧基线兼容（17 章）

`legacy-publication-baseline.yaml` 列出 2.6 已公开的 `regression-analysis` 4 章 + `time-series-analysis` 13 章原样 sha256。未改旧正文可无 `quality_evidence`。旧章改动（即使同步更新 manifest hash）或新增章没有旧条形目即阻断，必须提供当前 `course-quality-v2` 证据。legacy 不是新内容批准，也不代表旧 17 章本轮重审。

## 6. 测试与复跑

```powershell
cd my-blog
python -X utf8 tools/course-catalog/test_quality_gate.py   # 51 项：旧 v2 夹具 + 可移植性 + standing/legacy
python -X utf8 tools/course-catalog/check_textbooks.py --self-test
python -X utf8 tools/course-studio/test_store.py
python -X utf8 tools/course-studio/test_ui.py
& 'D:\DevEnv\toolchains\Git\bin\bash.exe' scripts/push-blog.sh --validate-only
```

`test_quality_gate.py` 实际在临时目录验证：Reviewing 证据无批准可过、完整绑定的所有者批准夹具可发布；pilot=false 无效；嵌在 evidence 的批准拒绝；缺批准/批准指纹不符阻断；**批准文件存在但为空白/`null`/`{}`/`[]`/`false`/字符串/数字/坏 YAML/不可读编码，或字段缺失、类型错误（如 scope 非映射、chapters/deliverables/accepted_issues 非字符串列表、数组内混入映射）时均受控阻断，不抛未捕获异常**；错误 reader/course/scope/内容或发布指纹也拒绝；改引用资产、来源成员、报告、证据、交付物均阻断旧审查/指纹/批准；delta 复核仅可 Reviewing、最终发布要求 full；缺必需技术检查/把必需项标不适用、缺/重覆盖小节、无依据 NA、producer 自审、未解决 P1、旧基线改文均阻断；旧基线原样通过。2026-12-24 新增 11 项 standing/legacy 用例：合法 standing 记录可发布且无逐版本批准；缺失、空白/坏 YAML/坏编码、字段缺失/类型错误、错误日期/quote/scope/条件、`per_version_approval_required:true`、未知字段或指纹字段、非法模式均受控阻断；旧 per-version 批准、候选内嵌记录、机器 release verification 不能代替 standing 记录；standing 不免必需技术检查、覆盖、审阅绑定、交付物、发布指纹；实质 `accepted` 仍阻断；没有新模式的旧夹具保持逐版本行为。`test_store.py` 验证真实临时副本保存/回滚与发布入口；其 2.7 历史证据夹具在临时副本中钉回旧逐版本模式（不改旧证据/批准），另以真实 standing 文件验证 standing 发布与缺 standing 阻断。**测试夹具中的 owner 记录仅属临时文件，绝不写入真实候选/公开仓库。**

### 6.1 返工段红→绿记录（真实命令输出）

- 初次改版时旧 20 项测试发现：夹具使用旧 v1、manifest 字段写成 specialist 而非 mathematics、legacy 未设置 published、delta 调用误用 tuple；逐项修正后 20/20 OK；`test_store.py` 14/14 OK。
- 负向项在最终候选对应实现后由同一测试实跑；与真实候选的对照：Reviewing 候选过（无批准），模拟 published 仅缺独立批准等具体失败，详见验收报告 §G。
- 最终收尾 F1：先新增批准记录 Fail Closed 回归用例并观察到 10 项失败（空白/`null`/空映射/序列/标量被漏过，非法 scope/accepted_issues 类型触发未捕获 `TypeError`），随后把批准校验集中为 `_validate_owner_approval()` 的受控拒绝；质量门禁测试 **27/27 OK**。隔离临时批准夹具只在 `tempfile.TemporaryDirectory` 内有效；真实候选的独立批准文件仍不存在。
- 真实 `check_textbooks` / `check_textbooks --self-test` / `validate-only` / `push-blog` 日志均在返工证据区，不以测试夹具代替真实运行。

### 6.2 2026-12-24 standing 授权红→绿记录（真实命令输出）

- 先写 11 项 standing/legacy 回归用例，实现前实跑：`Ran 51 tests ... FAILED (failures=70)`；失败均为旧门禁仍只查 `approval_file`（缺/坏 standing 记录未被识别，也无长期授权校验）。
- 实现可信政策选模式与 standing 记录校验后：`python -X utf8 tools/course-catalog/test_quality_gate.py` **51/51 OK**。`test_store.py` 的旧 2.7 证据夹具在临时副本显式钉回旧逐版本模式，另增 standing 发布/缺授权阻断用例，**22/22 OK**；旧 2.7 证据与批准文件未改一字节。
- live 18 单元政策同时启用 `require_portable_public_evidence: true`。在只改政策/门禁、尚未切到 2.8 evidence/manifest 的中间态，live `check_textbooks` 会因旧 2.7 证据只覆盖 4 单元且含本机路径而红；该中间态不是通过，不修改旧证据/旧批准，须在最终切换后重跑并另记。

## 7. ITERLIGHT 2.8 新候选：公开证据可移植性与 Git 字节保真（C2b）

> 本节机制只在可信政策声明 `require_portable_public_evidence` 时生效。2026-12-24 起 live v3 政策（18 单元、standing 授权）已声明 `require_portable_public_evidence: true`，因此仅覆盖 4 单元且含本机绝对路径的旧 2.7 证据在新政策下会按范围/可移植性 Fail Closed 规则阻断；旧 2.7 证据与批准保持字节不变，不追改、不清洗、不重算哈希，待 2.8 evidence/manifest 完成切换后重验。历史 2.7 政策（未声明该键）的兼容行为仍作为回归保留。C2b 的具体审计与实测见过程区 `work/iterlight-2.8/reviews/C2b-evidence-portability.md`。

### 7.1 门禁标志与 Fail Closed 扫描

- 可信政策可在**顶层**或 `pilots.<reader>` 声明布尔 `require_portable_public_evidence`。任一可信范围为 `true` 即启用；显式 `false` 只在没有任何范围为 `true` 时生效；存在非布尔值（如 `"true"`、`1`）直接报错阻断，不静默视为未启用。候选 evidence 不能设置/取消这个标志。
- 启用后，`validate_quality` 扫描：质量证据 YAML **原文（含注释）**、解析后的全部字符串值，以及被证据引用的审阅/基线审阅/全书终审报告（`.md`）与技术检查证据文件（`.json`/`.txt`/`.log` 等）。任一命中即报错拒绝；错误只写“类别 + JSON 路径/文件:行”，不回显命中值。引用文件不是可扫描的 UTF-8 文本（解码失败或含 NUL）、读取失败或扫描抛出异常，同样阻断（Fail Closed）。
- 拒绝类别：Windows 绝对盘符（含 JSON 转义的 `\\`；小写盘符仅当紧跟常见根目录时判定，避免把 LaTeX `i:\ \mu_i` 误报为盘符）、UNC 绝对路径、`C:\Users\...`/`/home/...`/`/Users/...`/`/root`/`$HOME`/`%USERPROFILE%`/`~/` 等用户或主目录路径、邮箱、私钥块、常见令牌前缀（如 `ghp_`、`github_pat_`、`sk-`、`xox?-`、`AKIA...`）、JWT、`Authorization`/`Bearer`、URL 内嵌口令，以及 `password|token|secret|api_key` 等带值赋值。
- 定向扫描是启发式，不替代独立隐私审查：它**不扫描最终 deliverables（PDF/HTML/source ZIP）正文**，不能保证识别无标签的自由文本用户名或未知格式的凭据。`scan_public_evidence_document()` 返回空列表只表示本次命中的模式集合为空，不能宣称现实身份或隐私绝对安全。

### 7.2 新候选生成器的净化辅助（`tools/course-catalog/evidence_privacy.py`）

| 函数 | 用途 |
| --- | --- |
| `sanitize_text(text, repo_root=..., workspace_root=...)` | repo 内绝对路径 → repo 相对 POSIX 路径；workspace 内（repo 外）路径 → workspace 相对路径；其他本机绝对路径/用户目录 → `<local-path>`；邮箱 → `<redacted-email>`；凭据 → `<redacted-secret>`。只返回新字符串，不写文件。 |
| `sanitize_public_evidence(value, ...)` | 对 dict/list/字符串递归净化，返回新对象，不修改调用者对象。 |
| `portable_environment(env, keep=("os","platform","python_version","tool_versions","runner"), ...)` | 环境描述**只保留 allowlist 字段**并净化其值；`hostname`/`username`/`cwd`/令牌等默认整项丢弃。 |
| `scan_text` / `scan_public_evidence` / `scan_public_evidence_document` | 与门禁共用扫描器；命中结果只有 `kind` 与 `location`，不含命中值。 |

使用顺序：**先生成并净化技术检查/日志摘要/环境描述，再生成 evidence、计算两层指纹、送独立审阅；授权按可信政策：当前 standing 模式校验独立长期记录，不再逐版本批准；旧逐版本模式才写独立批准文件（不得由候选或机器生成）**。原始浏览器/DOM dump、完整命令日志与环境原文留在 `work/iterlight-2.8/` 私有过程区；公开记录只写原始文件的 sha256/bytes 与必要的去标识摘要，不把原始日志整份复制到公开证据。辅助函数**不得**用于已批准 2.7 证据或已经签名的证据；门禁也不会自动“洗白”命中内容——它只拒绝，由候选在审阅与授权之前重新生成/修正。

### 7.3 `.gitattributes` 新候选路径与 checkout 字节保真

- 新候选公开证据目录约定为 `docs/course-collection/reviews/<reader>-2.8/`（当前 2.7 为 `regression-analysis-2.7/`）。其 `evidence/` 可放审阅报告、质量证据 YAML、检查 JSON/LOG；`artifacts/` 放候选最终交付物；`checks/` 等子目录同样被覆盖。
- `.gitattributes` 仅对**新 2.8 候选目录**新增规则（按 2.7 套件既有路径命名习惯）：

  ```gitattributes
  docs/course-collection/reviews/*-2.8/** -text -eol
  docs/course-collection/reviews/*-2.8/artifacts/** binary
  ```

  它不匹配 2.7 路径、不泛化到全仓。整个新候选目录禁止 EOL/编码转换（包括 `.md` 报告、`.yaml` 证据、`.json`/`.txt`/`.log` 检查记录），`artifacts` 再按 binary 标记（含 HTML 等文本型交付物）。若完整候选最终选用不匹配 `*-2.8` 的目录，必须同步调整规则并重跑下述探针，不能依赖“碰巧一致”。
- 复跑字节探针：`python -X utf8 ../work/iterlight-2.8/scripts/c2b_git_bytes_check.py`。脚本只用临时 Git 仓库，复制当前 `.gitattributes` 作为唯一属性来源，分别以 `core.autocrlf=true/false` 全新 clone 并 `reset --hard`，比较每个夹具原始字节的 SHA-256；覆盖新 evidence 的 CRLF/LF/混合换行、新审阅报告/检查 JSON/LOG、artifact HTML/PDF、既有 2.7 已钉路径与不相关 `.md` 正向对照。绿色结果应为 9/9 通过且 `all_passed=true`；探针红→绿记录和实际 `git check-attr`/`ls-files --eol` 输出在 `work/iterlight-2.8/evidence/c2b-git-bytes-*`。既有 2.7 根目录 `.md` 审阅报告并未新增属性（按本轮“不改动 2.7”的范围），在 `core.autocrlf=true` 的全新 Windows clone 上仍可能被转成 CRLF；CI/Linux 或当前工作树不受影响，此既有风险已在 C2b 报告披露。

### 7.4 复跑清单

```powershell
cd my-blog
python -X utf8 tools/course-catalog/test_quality_gate.py              # 51 项：40 既有（v2 + portability）+ 11 standing/legacy
python -X utf8 tools/course-catalog/test_quality_gate.py -k portability
python -X utf8 tools/course-catalog/check_textbooks.py --self-test
python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math
python -X utf8 ../work/iterlight-2.8/scripts/c2b_git_bytes_check.py
python -X utf8 ../work/iterlight-2.8/scripts/c2b_audit_2_7.py         # 只读披露，不改 2.7
```

## 8. R2：批次 / 累计出版范围（`publication_scope`，2026-12-25）

> 实现：`tools/course-catalog/quality_gate.py` 的 `validate_publication_scope`、
> `_validate_review_record` 批次扩展、`validate_quality` / `validate_publication_gate`
> 新增的仅关键字参数 `baseline_content_fingerprint` 与 `baseline_chapter_content_sha256`；
> `tools/course-catalog/batch_scope.py` 是同一解析器的兼容再导出入口。
> 测试：`test_quality_gate.py`（55 项，原 51 + R2 4）、`test_batch_scope.py`（29 项）、
> `test_batch_baseline_archive.py`（2 项）。本次真实运行：55/55、29/29、2/2 通过。

### 8.1 可信政策开关（不是候选自报）

- `allow_scoped_batches: true` 必须写在 `quality-policy.yaml` 的
  `pilots.<reader_id>` 下；缺失/false 保持旧全量语义；任何非布尔值 fail closed。
  `allow_delta_batch_reviews` 同理，只有 true 时批次发布才接受合法 `delta` 三向记录。
- 候选 evidence 顶层或 `publication_scope` 内出现这两个开关、或未知字段，都拒绝。
- live policy v4 已为 `regression-analysis` 开启两者；其它课程仍需可信政策登记，
  普通候选不能自行启用。

### 8.2 证据字段

```yaml
publication_scope:
  mode: batch                     # 或 full_book；缺省 publication_scope = 旧全量
  batch_id: batch-l05-ab-markup-20261225
  units: [lesson-05]              # 本批变更/新增的登记单元
  cumulative_units: [...]         # 本批后应全部公开的累计单元（含本批）
  baseline_content_fingerprint: d5cd4e99...   # 首批 null；非首批上一版 content_fingerprint
  baseline_chapter_content_sha256: {lesson-05: d715e84b...}   # 可选；delta 审阅需要
```

- `mode: batch`：`chapters` 键必须**恰好等于** `cumulative_units`；`units` 非空且
  `units ⊆ cumulative_units ⊆ allowed_publish_units`；`book_review.review_scope: batch`
  时必须声明一致的 `batch_id`/`cumulative_units`。哪怕累计覆盖全部 allowed，
  没有 `review_scope: full_book` 仍只标「批次终审」，绝不写「全书完成」。
- `mode: full_book` / 旧证据：仍要求覆盖全部 allowed 单元，`book_review` 按全书终审。
- 非首批 `baseline_content_fingerprint` 不能自报生效：调用方必须传入上一版已发布
  证据的 `content_fingerprint` 且相等，否则报告 `调用方未提供…` / 不一致阻断。
  Blog 门禁入口 `check_textbooks.py` 已实现 `_archived_batch_baseline`：在
  `docs/course-collection/reviews/**` 找旧 `course-quality-v2` 证据，重新计算
  `candidate_bundle_sha256` 核对内容指纹与逐章 content hash，再作为可信基线传给
  `validate_publication_gate`；找不到/被改/多份冲突则 fail closed。
- 发布期 `units` 中的章节必须有当前绑定的三方向有效审阅；当政策允许 delta 且
  `baseline_chapter_content_sha256` 与该章上一版指纹一致，才接受合法 `delta`
  （基线报告存在且哈希有效、基线指纹≠当前指纹、当前报告哈希不得复用基线）。
  不在本批 `units` 的累计旧单元仍要求三向审阅绑定当前正文与内容指纹，不能借
  累计范围绕过已出版内容的审阅/正文/资产/来源/问题/交付物/授权全部门禁。
- 所有现有强门禁（覆盖、问题、8 类技术检查、3 类交付物、双层指纹、standing
  授权、可移植性扫描）对批次证据的每个累计单元原样生效。`require_publish_ready=False`
  的 Reviewing/preview 语义不变：delta 可供审阅但发布仍需当前全篇或合法 delta。

### 8.3 STAT 501 L05 增量修订（真实使用）

- 证据：`docs/course-collection/reviews/regression-analysis-3.0/regression-analysis-3.0.yaml`。
- `publication_scope`: `mode=batch`, `batch_id=batch-l05-ab-markup-20261225`,
  `units=[lesson-05]`, `cumulative_units=18`, `baseline_content_fingerprint=d5cd4e99…287c91`；
  `book_review.review_scope=batch`，报告为 `book-delta-review.md`：只做增量全书
  一致性与批次终审，不是 771 页重审。公开正文 18/18 与 2.8 `candidate_sha256`
  逐字节不变，L05 canonical 单行修订以 `canonical_revision` 独立登记并绑定新的
  原始稿哈希与公开可移植 delta 报告。
- 真实 `check_textbooks.py --no-self-test --no-site --no-math` 在隔离候选克隆上：
  exit 0；实际复算来源归档 `9497a0ff…` 与成员哈希；8 项技术检查、3 项交付物；
  notes 明确「覆盖批次范围 18/18，累计已出版 18/18；`review_scope=batch`，
  未声明整书终审」。本地额外把只读官方归档放在 `../source-archive/` 供本地门禁
  实际复算；CI/其他克隆若无该过程区归档则按原有规则给 warning、不冒称已复算。
- `quality-policy.yaml` v4 与门禁改动由 `36544c1c` 提交；3.0 证据/交付物同提交归档。
  独立报告见该目录两份 md；历史 2.8 证据/PDF/交付物原字节保留。

### 8.4 负例与未验证边界

- 拒绝：未 opt-in 的 batch、非布尔开关、空/未知/重复 units、cumulative 漏项、
  跨范围 `chapters`、伪 `full_book`、缺失/错配/自报基线、无上一版指纹的 delta、
  复用同哈希报告、旧累计单元正文变化但审阅未更新、缺必需技术检查/交付物、
  batch 的 `book_review` 不绑定当前内容指纹、篡改 archived 基线证据等。测试覆盖
  29 + 2 项；真实 3.0 证据另在隔离克隆实跑门禁通过。
- 未验证：真实在线部署后的 3.0 页面/PDF 哈希需发布后线上核验；本次没有用
  `validate_quality` 替代真实浏览器/PDF 视觉审阅。partial 范围的**实际目录与
  搜索索引只暴露 cumulative_units**由上层 manifest/textbook 生成与 `check_textbooks`
  既有目录/正文/索引一致性检查负责（本次 3.0 是累计 18/18，不是新增部分课程）。
