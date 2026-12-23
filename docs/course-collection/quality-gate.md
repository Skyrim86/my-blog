# 课程质量证据门禁（course-quality-v2，2.7 返工版）

> 2026-12-23 返工。取代首轮的 `course-quality-v1`（v1 已撤销：`pilot:false` 可取消试点、候选指纹只含正文、批准记录嵌在 evidence 内，均不能满足独立验收）。旧课程只继续按 legacy 基线原样兼容。
> 本文是人工签核边界与机器门的唯一契约。机器检查哈希、结构、范围、绑定和证据完整性；**不自动证明数学/翻译正确，也不认证现实世界中是谁亲自作出批准**。

## 1. 分工与证据文件

| 文件 | 角色 | 谁可提供 |
| --- | --- | --- |
| `docs/course-collection/quality-policy.yaml` | **可信政策**：首门试点身份、批准范围、必需覆盖小节、必需技术检查、必需交付物类型、独立批准文件位置 | 项目维护者/所有者；普通候选证据不能改它来降低要求 |
| `manifest.quality_evidence` 指向 `docs/course-collection/reviews/<reader>-2.7.yaml` | 候选证据：内容/来源/资产/审查/覆盖/问题/技术检查/交付物/指纹 | 生产/统稿者（`producer`）；不是批准 |
| 政策指定的 `approval_file`（现为 `docs/course-collection/approvals/regression-analysis-pilot.yaml`） | 所有者明确批准记录，必须独立于候选证据 | 仅所有者明确给出时由有权记录者落盘；**执行代理不得生成/填写** |
| `legacy-publication-baseline.yaml` | 2.6 公开 17 章原样兼容文件 | 项目基线；不是新稿免检通道 |

真实写作/签核边界：`producer` 负责自荐稿与证据；三方向独立审查者（可同一报告但不得等于 producer）作语义判断；所有者决定是否批准发布。CI/本地门禁只能校验政策结构、独立批准文件的字段/版本指纹；无法验证 http 认证身份，因此不宣称“已证明是所有者本人”。当前实际候选的独立批准文件**不存在**，所有 Publish 路径必须被阻断。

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
3. **独立批准**：`approval_file` 必须 `schema: course-owner-approval-v1`、`approval_kind` 与政策一致、reader/course 匹配、`approved_by/approved_at/quote` 非空、`content_fingerprint`=当前内容指纹、`release_fingerprint`=当前发布清单指纹、`scope.chapters`=政策允许范围、`scope.deliverables`=政策要求类型。证据中出现 `pilot_approval` 直接报错。内容、引用资产、来源成员、审查/报告、问题台账、技术证据或最终交付物任一实质变化 → 旧批准绑定失配。批准记录必须 **Fail Closed**：文件缺失、不可读、YAML 解析失败、空白、`null`、空映射 `{}`、序列、标量 `false`/字符串/数字、必填字段缺失或类型错误（包括 `scope.chapters`/`scope.deliverables`/`accepted_issues` 非字符串列表）一律以受控错误拒绝发布，不能跳过批准校验或抛出未捕获异常。批准的环境（人/所有者）不能由普通生产自动写入；本门禁验证授权记录结构与版本绑定，不证明现实签名。正式发布前仍须人工验收。

### 2.2 真实阻断与所有者接受（不得把未解决写成已解决）

- `P0–P2 open`：未处理，Reviewing 与发布都失败；必须先实质处理。
- `blocked`：已调查并具 `blocker` 证据的真实外部限制（如官方原数据不可得）。它**不藏着过绿**：Reviewing 可在 warnings 中列明并交付给评审者；发布门禁永远报错，除非来源补齐或经所有者决定将其转为 `accepted`。不得把核心资料缺失写成 `resolved` 或降成 P3。
- `accepted`：候选可如实标为已知限制并必须写 `acceptance_basis`；仅 Reviewing 可带警告。发布前独立所有者批准记录必须包含 `accepted_issues: [该 issue id,...]`，且与证据中全部 accepted 实质限制集合**精确一致**；否则发布阻断。当前 STAT 501 实际 `pilot_approval` 为空，不能靠自标 accepted 过关。

## 3. 可信政策、完整复审与基线+增量复核

- **G1 首门不能自声明取消**：政策 `pilots` 明确登记 `regression-analysis` 为首门试点、`require_owner_approval: true`、`approval_kind: pilot_publication`；证据 `pilot` 必须为 true；改 false 失败；所有候选证据还必须在该政策登记，未登记不通过；批准不在 candidate evidence 内。
- **范围**：政策 `allowed_publish_units: [lesson-01..lesson-04]`；候选证据 chapters 必须等于此集合（缺/多均失败）。`registered_units: 18` 记录课程登记总数，绝不表示本候选覆盖 18。
- **覆盖清单**：政策 `required_coverage.<chapter>` 是经项目审查的必需小节 ID/label 清单（当前 146 项：L01 31、L02 31、L03 16、L04 68）；evidence `coverage[].section_id` 必须每个必需 ID 恰出现一次、字段完整、状态合法。必需项标 `not_applicable` 默认失败；只有政策显式 `allow_not_applicable:true` 且给出 `basis`/`reason` 才可依据例外（当前所有 146 项均不允许）。额外可选项不替代必需项。覆盖完整性仍由独立审查者语义负责 `coverage_complete:true`；机器只保证清单对账。
- **三向审阅范围**：`scope: full_chapter` 表示审查者针对当前 content fingerprint 做完整该章该方向复审；`scope: delta` 须有 `baseline_content_sha256`（≠当前）、`baseline_report`+hash、`changed_scope` 非空且复核报告不能是基线同一文件。可信政策 `require_full_reviews: true` 的最终发布要求每章三方向都 `scope: full_chapter`；增量报告只能在 Reviewing 证据接受，**不能冒作全篇最终三向通过**。2.7 返工最终稿按指令对 L01 全章三方向重审，其余变更章对应重审，整书再终审。
- `status: passed_with_minor` 表示三方向判断为通过，但仍有在报告和问题台账中明确披露的非阻断 P3/源精度限制；门禁把它与 `passed` 一样视为语义审查通过，绝不接受把 P0–P2 实质问题改标 P3 或藏在 `unresolved`。真实外部 `blocked` 继续由发布门禁拦截。
- **必需技术检查**：政策 `required_technical_checks` 为 `static-gate, courseforge-check, courseforge-preview-build, pdf-audit, candidate-blog-browser, candidate-standalone-browser, candidate-studio-api, source-archive-integrity`；证据必须对每项恰有一个 id/status/时间/命令/证据文件与 hash；`status: not_applicable` 不能用于必需项。必需交付物类型 `pdf/html/source`，每项实际存在并 hash/bytes 匹配。

## 4. 状态含义与调用路径

- `draft` 草稿：未进入审阅；`reviewing` 已提交审阅但不可公开；`published` 已过门禁且可公开。`published` 不是永久冻结：任何正文保存撤回为审阅中并使旧审校失效。现在实际 STAT 501 四章在隔离候选内均为 reviewing/not_published。
- `tools/course-catalog/check_textbooks.py`：真实公开仓库入口（CI、`push-blog.sh --validate-only`、管理页体检、CourseForge 发布校验）。有 published 章节时调用 `validate_publication_gate(...require_publish_ready=True)`；全为草稿/审阅中时只校验 evidence 结构/内容绑定/独立审阅（不要求所有批准）；无 `quality_evidence` 的旧章节只按 legacy baseline 原样兼容，改旧正文即失败。
- `tools/course-studio/studio_store.py::publish_chapter()`：真实发布路径前置调用 `validate_publication_gate(require_publish_ready=True,target_chapter=...)`；`confirm_review` 单独不够。真实负向：带 confirm_review 的 API 请求在缺独立批准时返回 `422 PILOT_APPROVAL_REQUIRED`，无候选变更。
- `courseforge build --preview`：审批前候选 PDF/网页/源包构建；要求全部章节三向审阅绑定当前 manuscript，但不要求批准、不写 latest、不进入 release。正式 `build/release` 仍要求完整审批链。

## 5. 旧基线兼容（17 章）

`legacy-publication-baseline.yaml` 列出 2.6 已公开的 `regression-analysis` 4 章 + `time-series-analysis` 13 章原样 sha256。未改旧正文可无 `quality_evidence`。旧章改动（即使同步更新 manifest hash）或新增章没有旧条形目即阻断，必须提供当前 `course-quality-v2` 证据。legacy 不是新内容批准，也不代表旧 17 章本轮重审。

## 6. 测试与复跑

```powershell
cd my-blog
python -X utf8 tools/course-catalog/test_quality_gate.py   # v2 负向 + 合格夹具
python -X utf8 tools/course-catalog/check_textbooks.py --self-test
python -X utf8 tools/course-catalog/test_quality_gate.py
python -X utf8 tools/course-studio/test_store.py
python -X utf8 tools/course-studio/test_ui.py
& 'D:\DevEnv\toolchains\Git\bin\bash.exe' scripts/push-blog.sh --validate-only
```

`test_quality_gate.py` 实际在临时目录验证：Reviewing 证据无批准可过、完整绑定的所有者批准夹具可发布；pilot=false 无效；嵌在 evidence 的批准拒绝；缺批准/批准指纹不符阻断；**批准文件存在但为空白/`null`/`{}`/`[]`/`false`/字符串/数字/坏 YAML/不可读编码，或字段缺失、类型错误（如 scope 非映射、chapters/deliverables/accepted_issues 非字符串列表、数组内混入映射）时均受控阻断，不抛未捕获异常**；错误 reader/course/scope/内容或发布指纹也拒绝；改引用资产、来源成员、报告、证据、交付物均阻断旧审查/指纹/批准；delta 复核仅可 Reviewing、最终发布要求 full；缺必需技术检查/把必需项标不适用、缺/重覆盖小节、无依据 NA、producer 自审、未解决 P1、旧基线改文均阻断；旧基线原样通过。`test_store.py` 验证真实临时副本保存/回滚与发布入口。**测试夹具中的 owner 批准仅属临时文件，绝不写入真实候选/公开仓库。**

### 6.1 返工段红→绿记录（真实命令输出）

- 初次改版时旧 20 项测试发现：夹具使用旧 v1、manifest 字段写成 specialist 而非 mathematics、legacy 未设置 published、delta 调用误用 tuple；逐项修正后 20/20 OK；`test_store.py` 14/14 OK。
- 负向项在最终候选对应实现后由同一测试实跑；与真实候选的对照：Reviewing 候选过（无批准），模拟 published 仅缺独立批准等具体失败，详见验收报告 §G。
- 最终收尾 F1：先新增批准记录 Fail Closed 回归用例并观察到 10 项失败（空白/`null`/空映射/序列/标量被漏过，非法 scope/accepted_issues 类型触发未捕获 `TypeError`），随后把批准校验集中为 `_validate_owner_approval()` 的受控拒绝；质量门禁测试 **27/27 OK**。隔离临时批准夹具只在 `tempfile.TemporaryDirectory` 内有效；真实候选的独立批准文件仍不存在。
- 真实 `check_textbooks` / `check_textbooks --self-test` / `validate-only` / `push-blog` 日志均在返工证据区，不以测试夹具代替真实运行。
