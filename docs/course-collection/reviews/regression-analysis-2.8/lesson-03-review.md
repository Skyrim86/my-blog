# ITERLIGHT 2.8 · Lesson 01–04 历史审查复用独立审计（2.7 reuse audit）

- **审计者**：`evidence-privacy`（独立复核者；未参与第 1–4 课正文生产，非 lead）。
- **审计时间**：2026-12-24（UTC 2026-12-24T10:13:45Z 绑定）。
- **范围**：将 2.7 closeout 已批准的第 1–4 课正文、审查与资产复用到 2.8 完整候选（Reviewing / not_published）。
- **审计类型**：**基于哈希和规则的复用审计（hash/rule reuse audit）**，不是重新翻译、重新逐句语文学审查或新的统计分析。原 2.7 正文/来源/资产未改，历史 full_chapter 审查在完全相同的字节和来源绑定上继续有效；本审计新增的是**独立复用签核**与可移植的新审查报告，不是声称重新做了四章内容审读。
- **最终结论**：**PASS——4 章复用有效；没有未解决的 P0/P1/P2。** 期间发现并已由 lead 修复的 5 个 SVG 行尾（LF→CRLF）问题记作 `L01-REUSE-01`、`L02-REUSE-01`（P1，**verified**）。修复后重新审计全部通过。
- **不修改边界**：没有修改 `my-blog` 的旧 2.7 evidence/policy/approval/报告、没有写任何 2.8 批准/latest/Published，也没有 commit/push/deploy；本审计只写本报告、`reviews/final/lesson-01..04.json` 和 `evidence/reuse-audit-2.7.json`。

## 1. 当前快照与旧 2.7 保护

- 审计时公共仓库 `my-blog` HEAD：`f1e5d317f6a37947b133b54b27c6d48a058e7e53`，工作树 clean（`git status --short` 无输出）。2.7 closeout 基准为 `cf1cc29eb0069ea8eaac2e628bbc67decc1eadda`。
- 保护的 20 个 2.7 公共文件（`docs/course-collection/reviews/regression-analysis-2.7/**` 17 个文件 + 旧 policy + 2.7 批准记录 + manifest）逐一 `git show cf1cc29e:<path>` 与当前实际文件字节比较：**20/20 相同，0 缺失、0 变化**。
- 关键旧快照（均与 `git show cf1cc29e:` 相同）：

  | 2.7 公共对象 | SHA-256 | bytes |
  | --- | --- | ---: |
  | `docs/course-collection/reviews/regression-analysis-2.7/regression-analysis-2.7.yaml` | `a74826816af61307d22c9993f083f8d3abae5ebdebdd08467e86c12ce7816a0a` | 163182 |
  | `docs/course-collection/quality-policy.yaml` | `89de72a64730b684787aee057e758e4eae05357be047eeef492b75ab1b1fbf68` | 25168 |
  | `docs/course-collection/approvals/regression-analysis-pilot.yaml` | `48cda9d3135ccf46330810a18c0a716be955891d3089b818ab747c830ff4a14f` | 1214 |
  | `docs/course-collection/manifests/regression-analysis.yaml` | `0c639a9cba8d5ab6572e849f3c055bb7c86d6ed308f094281645b2a26edb27aa` | 11497 |
  | `.../lesson-01-review.md` | `e3267408ea979a46517f79162fc5205890ad3c0912b4a5318a8124ce425b6243` | 18329 |
  | `.../lesson-02-review.md` | `99a2373655b2d632d4c0e06edf72fb74ba4920e5a2be5d88b098453b25654588` | 25467 |
  | `.../lesson-03-review.md` | `48b1354073d237f586134f81e8bd52a81656ebfa4c3b071d423bb2aa025161f6` | 11985 |
  | `.../lesson-04-review.md` | `980ad90fe63b51758843908cc6065e4ebf1a652f13fae4c966087480fb53250b` | 33349 |
  | `.../book-review.md` | `e4c5d6f6c777eccbb102a7d3960403815f4de734ddb806011922e87f0639fa6e` | 27035 |

- 旧 2.7 `candidate-state.json` SHA-256 `3d6b30ce926c15f947c29e9967e020ec890cb2494e0c546fb280436bb9bbc15a`：`candidate_version=2.7.0-closeout.1`、`content_fingerprint=eed1ae5db65c294e84e428e43f5540050fa2d4b5b2ed18b5bf698b79bcdf34e2`、`release_fingerprint=5ace6e4792330b499c35d49f1d152802465430d89283ab9d7fc5addc8f8c9955`、`evidence_sha256=a7482681…`；与旧实际 evidence 重算的 `candidate_bundle_sha256`/`release_fingerprint` 一致。
- 旧公共证据/政策/批准未被本审计触碰。实际重新运行旧门禁（`quality_gate.validate_quality(root=my-blog, …, require_publish_ready=True)`）：**errors=0、warnings=0、notes=8**，notes 含“来源归档字节已在本机实际复算”“已见独立所有者批准记录（结构+版本绑定）”“发布清单指纹 5ace6e479233…（绑定 8 项技术检查和 3 项交付物）”。另运行 `python -X utf8 my-blog/tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math` → exit 0。旧批准仍只批准 4 课；不把 2.8 候选当作已批准。

## 2. 每章字节哈希链（4 个独立来源一致）

每章正文在以下五处都相同：`my-blog` 公共实际文件、公共 2.7 manifest 的 `translation.manuscript_sha256`、公共 2.7 evidence 的 `chapters.<id>.candidate_sha256`、2.7 closeout candidate-state 的 `chapter_sha256`、2.8 candidate blog-repo 实际文件；CF manuscript 在 closeout、2.8 candidate 与 candidate-state 的 `forge_chapter_sha256` 之间也相同。

| 单元 | Blog 正文 SHA-256 (bytes) | CF manuscript SHA-256 (bytes) | assets | 来源成员 SHA-256 |
| --- | --- | --- | ---: | --- |
| lesson-01 | `e8642374b6ed58c4d60b27935dfac55186873755b99bca4ef09203edde066803` (102186) | `f88635bfaab4ad2463c00559e1ef059bf2bb1568641c3369e2a4b2430d55e761` (101412) | 42 | `b2c631a5de59a9f2a56ee46979d4bda6020db8862d270f78a942f07610749ad0` |
| lesson-02 | `51530b5ba05019f166a57065c652312b0fff46289feee77899abb60b94221c0d` (100811) | `244683b2219cfb7305dafe0205fb508772bfa04a4b4ab71975cd17311dc8a6e3` (101722) | 15 | `1e70ff328d0ed946e167ac2949a287f8b23c3ae7f407af884fe4c6e447a6be32` |
| lesson-03 | `50d4331318e0a9ac04eab540a188f00a94ab28cb613d8988b77c1260f45bbd19` (34224) | `5ef3969d8928d693e327bdc3cb3ff9dddef3ea0613ef214d1451a6abafceecaa` (34822) | 7 | `07a9109b88fea19cf633b9030d1c3799e0983cc7b2ac828ffe702d1299af796e` |
| lesson-04 | `c67f51a1f6c67647df6f4b65ea51c4158bda61612f22ec84b219174d4cd7459b` (80189) | `0ef721669648f6ea045a5a3b2f60f3c0fce45e458cc64f8a77881ed373ac8192` (80657) | 47 | `af097ae3a85c7cacb40f3a05735bfda4f6a46a26ad26bed95556e7457ac58b6c` |

- `chapter_content_sha256` 独立重算（`quality_gate.chapter_content_sha256(body_sha, locator, source_member_sha, actual_asset_hashes)`）：lesson-01 `d271cb1f6c1a56c3045ea2f72a484157ae8957e69f90f66a894d9d28976e619e`、lesson-02 `bb14130981ebfafb71fb166b462518d7cf86fa97bddee2678600db4d9c6516f5`、lesson-03 `0b52ce3ab058a8a6399698d6d05b262006a96e0a7b56297428f3932839ac380b`、lesson-04 `a06e8ebc775a94ed84499bad0b07bfc4fe8dc20787973d93a0c86f007f02da98`；四章均与旧 public evidence 完全相同，也与旧 2.7 三方向审阅记录的 `candidate_content_sha256` 相同。
- 来源定位逐项：`stat501/Lesson01.html`、`stat501/Lesson02.html`、`stat501/Lesson03.html`、`stat501/Lesson04.html`。来源归档 `stat501-2026-12-16.zip` 在公共 `local_archive`、2.7 closeout、2.8 candidate source-archive 三处 SHA-256 均为 `9497a0ffe0b25968578551dabeba6610b58d8c5e3a796195f96d4246bdbdd725`；ZIP 成员实际复算与 evidence `source_sha256`、锁定 `原始资料/stat501/Lesson0N.html` 磁盘字节完全一致。2.8 manifest 的 source `sha256` 相同，`local_archive` 指向 candidate/source-archive 同字节副本。
- 修复后的 2.8 完整候选 18 单元 `content_fingerprint`（按 `ctb` 同样定义只用 body/locator/member/assets 的 `candidate_bundle_sha256` 只读重算）为 `e694dffe84fa609656db62bac31e7bc63a0a6847b70c19e15d904783ad9a674f`，与 lead 2026-12-24 报告的值一致；这只是完整性核对，不是新的质量批准。

## 3. 图片/资产与来源成员核对

- 旧 evidence 共 **111 条**资产记录（lesson-01 42、lesson-02 15、lesson-03 7、lesson-04 47；108 个唯一文件）：对公共 `my-blog/assets/images/course-reader/` 与 `candidate/blog-repo/assets/images/course-reader/` 两处逐个文件实际计算 SHA-256 比对，修复后 **111/111 记录、108/108 唯一文件一致，0 缺失、0 哈希不符**；候选 blog 没有额外的 l01–l04 旧资产文件（两处资产集合一致）。
- 每章资产 canonical digest（按 ref 排序的 `{ref,path,sha256}` JSON 的 SHA-256）：lesson-01 `4b5e425299a8d83d098fbc95d74482c6890aca08b7eaf6430a7eee94f8f90fa8`、lesson-02 `bcd98e55d61dfb1592bf4e7b5b0640f2d9f7932c783f590980b8ebbb3fd8d56c`、lesson-03 `9db303998e4e21a53afbb7bf348a0427fbef1071dd799fdfe8c52b773cb9b179`、lesson-04 `9c70a043f74ecdc9ac9bece07ce709375df0c3c5c354d3728156d197fc54fc99`。
- 2.7 closeout CF course assets：108 个旧资产文件全部在 2.8 candidate CF 中存在且字节相同（0 missing、0 changed）；2.8 新增的 208 个 CF asset 属新单元/额外资源，不是对旧四课资产的重写。

### 3.1 期间 fail-closed 发现与修复（`L01-REUSE-01` / `L02-REUSE-01`，P1 verified）

首次审计时 `candidate/blog-repo` 的 5 个 SVG 因 checkout `core.autocrlf=true` 且没有 `-text` 规则被转成 CRLF（内容本身只是 LF→CRLF 转换）。它与公共 2.7 / 2.7 closeout / 旧 evidence 的 LF 资产不字节相同，导致 lesson-01/02 的 `chapter_content_sha256` 重算值偏离旧审阅绑定值；我向 lead 报 fail-closed，不先给通过。

| 单元/资产 | 公共与旧 evidence 的 SHA-256（字节） | 修复前候选 blog SHA-256（字节） | 修复后 |
| --- | --- | --- | --- |
| L01 `stat501-l01-negative_slope1.svg` | `3181d602639f96b9bc6a424e18cb9eac9e5a5dfd41dcdc9d8f8895ccc795e908` (6815) | `2da4844dda5cd94d0ccc272dd5ccecb6b7c0347785c3b0c6fb0189425cfdeb10` (6969) | 等于原值、LF |
| L01 `stat501-l01-negative_slope2.svg` | `d925270e3c882f926a75adb30092c150bad1fa5373dcfdc5d00ce7805c8d372c` (6770) | `2baa906545c97b33322ceb4974da145d8d04f174bdfe4e89cf9c9e336d1d89a0` (6920) | 等于原值、LF |
| L01 `stat501-l01-positive_slope1.svg` | `2df79231114f73fc8eca6169829bcf43c4f7e7319c32d474f0fe5d7fd0a9848c` (6524) | `a6a27c48b41e51271a5db8996dc19eeb65bbef0a9eeedaadc31ce4c86109ef2b` (6670) | 等于原值、LF |
| L01 `stat501-l01-positive_slope2.svg` | `eeb402fc01d8c25e73cc9ad6a132b0fed54d38e3980eaf9c93e2e3aa74b24484` (6574) | `52591cdf86704291750533c835dd8c90dd7cce5febf83ca0d31fd24ad4228479` (6721) | 等于原值、LF |
| L02 `stat501-l02-fig2-16.svg` | `e72c66e829c941dbc15e1a26829377685bc1ca701b3d9b645ef0305fcff212a0` (1637) | `12c7033e1a09c66bdd7e17df0bc3b4d1d319e9f918ea497555327f994edb22c2` (1643) | 等于原值、LF |

- 修复前错误重算：L01 `d8288dbc90ee2b8248c629c364b2e088706f57e826076e888ced5a8bd96ae2c2`（应为 `d271cb1f…`）；L02 `586c29f80b4a3f6997907f552b9bc6719f5624e689e653856a1d8bd0268b5596`（应为 `bb141309…`）。修复前旧 full_chapter 审查的 content 绑定因此不成立，审计明确 fail-closed。
- **lead 实际修复**：将 candidate Blog repo `core.autocrlf` 设为 false，并从原始公共字节恢复上述 5 个 SVG（l01 negative_slope1/2、positive_slope1/2、l02 fig2-16）。本审计随后独立重算：5/5 hash 恢复，L01 42 条 / L02 15 条资产记录全部匹配，四章 `chapter_content_sha256` 与 108 个唯一文件全部回到旧批准值；未修改公共仓库或旧 2.7 证据/policy/approval。
- 结论：`L01-REUSE-01`、`L02-REUSE-01` **P1 → verified（2026-12-24）**，不是 open finding。为保持可追溯，这两个已解决事件也写入了对应的新 `reviews/final/lesson-01/02.json` findings；其余 69 条旧 evidence issues 原样保留。

## 4. 旧 full_chapter 审查与 issue 台账核对

| 单元 | 历史 reviewer（非 producer `lead`） | 旧 public 报告（同一报告绑定三方向） | 旧 evidence 三方向 status/scope | 历史报告总体结论 | copied old issues | unresolved P0–P2 |
| --- | --- | --- | --- | --- | --- | --- |
| lesson-01 | `final-review-l01` | `docs/course-collection/reviews/regression-analysis-2.7/lesson-01-review.md`，SHA `e3267408ea979a46…` | 3× `passed` / `full_chapter` | `passed_with_minor`（2 项已披露非阻断源输出限制） | 26（P0 3、P1 5、P2 10、P3 8；全部 resolved/not_an_issue） | 0 |
| lesson-02 | `closeout-review-l02` | `.../lesson-02-review.md`，SHA `99a2373655b2d632…` | 3× `passed` / `full_chapter` | `passed`（F01–F04 P3 均 closed） | 26（P1 3、P2 12、P3 11；全部 resolved） | 0 |
| lesson-03 | `final-review2-l03` | `.../lesson-03-review.md`，SHA `48b1354073d237f5…` | 3× `passed` / `full_chapter` | `passed` | 5（P2 3、P3 2；全部 resolved） | 0 |
| lesson-04 | `closeout-review-l04` | `.../lesson-04-review.md`，SHA `980ad90fe63b5175…` | 3× `passed` / `full_chapter` | `passed`（F01–F03 P3 closed） | 12（P1 1、P2 6、P3 5；全部 resolved） | 0 |

- 以上每章三方向的 `candidate_sha256` 等于该章当前 Blog 正文 hash，`candidate_content_sha256` 等于上面 §2 的 `chapter_content_sha256`，`report_sha256` 等于实际 public 报告文件 hash；每章 reviewer 都不是 producer `lead`。旧报告的 `scope` 为 `full_chapter`（旧 reports/JSON/evidence 均表明完整全章而不是 delta）。
- 旧 evidence 的 69 条 issues 全部为 `resolved` 或 `not_an_issue`（没有 open/accepted/blocked 的实质项）；每条均具 `resolution` 和 `verified_at`。本审计**逐条原样复制**这些 issue 到新的 `reviews/final/lesson-01..04.json.findings`，不更改旧 severity/status/finding/evidence/resolution，不虚构解决记录。除此之外只为本次复用审计新增 `L01-REUSE-01`、`L02-REUSE-01` 两个实测后 verified 的修复记录。
- 旧 2.7 `reviews/final/lesson-0N-review.json`（历史机器可读）的状态为：L01 `passed_with_minor`，L02/L03/L04 `passed`；三方向均为 `passed`。新的复用 JSON 继承这一总体状态（L01 `passed_with_minor`，其余 `passed`）；所有新 JSON 三方向 status 为 `passed`。这不把历史问题改写成未解决，也没有声称本轮重做了三向内容审查。

## 5. 新 2.8 可移植性规则与旧报告/新 policy 的绑定

- **新 2.8 candidate policy**：`work/iterlight-2.8/candidate/policy/quality-policy.yaml` SHA-256 `667092637e5908f9140101da16cf5a1cfd44847da5eaa45b4c45d38b71474788`（candidate blog-repo copy 相同）。与旧公共 policy 相比：`allowed_publish_units` 4→18、`registered_units` 仍 18、pilot `required_coverage` 保留旧 4 章的 31/31/16/68 项且新增 14 章共 432 项、`required_technical_checks` 与 `required_deliverable_kinds` 不变、`require_full_reviews` 仍 true、`require_portable_public_evidence` 新设为 true、`approval_file` 改为 `docs/course-collection/approvals/regression-analysis-2.8-full.yaml`（当前不存在）。旧公共 policy 未被修改；新 policy 的同四项 coverage 与旧 policy 逐项相等。
- **旧报告不可直接作为 2.8 证据报告**：以新的 `evidence_privacy` 规则扫描旧 public evidence 文档及其引用文件，得到 **8 个 portability findings**（`windows-absolute-path` 7 + `user-profile-path` 1）；分布：旧 lesson-03 report 3、`book-review.md` 1、`candidate-standalone-browser-check.json` 1、`candidate-studio-api-check.json` 2、`source-archive-integrity.txt` 1。旧 public evidence/policy/approval 原样保留，不修、不洗、不改哈希。旧 lesson-01/02/04 report 本身经扫描为 0 findings；旧 lesson-03 report 有 3 个。
- 因此，新 2.8 evidence 不能 verbatim 引用旧报告/旧 evidence 文件；必须使用**本次新的 portable reuse report** `work/iterlight-2.8/reviews/2.7-reuse-review.md`（report map `work/iterlight-2.8/review-report-map.json` 把 01–04 都映射到它；`build_candidate_evidence.py` 会复制为 2.8 evidence 的 `lesson-0N-review.md`，按 `reviews/final/lesson-0N.json` 绑定当前 CF manuscript hash 与本报告的 hash）。本审计对新报告做同一 scanner 检查：0 findings；对新 review JSON 解析后的字符串和 build 脚本将写入 evidence YAML 的文本扫描亦为 0 findings（JSON 序列化时 TeX 反斜杠的双重转义不是 gate 的扫描输入）。这样新 policy 的 portable 要求被满足，而 2.7 公共旧证据保持不变。
- 新 2.8 candidate 仍是 `reviewed`/`not_published`（18/18）：manifest 中四章 `translation.status=reviewed`、`publication.status=not_published`；新 approval 文件不存在；本审计未写 approval/latest/Published。candidate manifest `quality_evidence` 指向 `docs/course-collection/reviews/regression-analysis-2.8/regression-analysis-2.8.yaml`，该新证据文件在审计时尚未生成（由 lead 后续按 build 脚本生成），本审计不对未生成的新 18 单元证据作完成声明。

## 6. 扩展范围审计（仅计划的 18 单元扩展与必要的候选元数据）

| 对象 | 2.7 closeout | 2.8 candidate | 判定 |
| --- | --- | --- | --- |
| CF `plan.yaml` | 4 章，SHA `288d6de1…` | 18 章，SHA `e82c0686…` | 旧 4 个 chapter 条目深度相等；新增 14 章；顶层 `updated_at/book_title/front_matter/scope/learner_profile/design_notes/content_mapping/translation_rules/terminology_rules/exercise_plan/lab_plan/figure_plan/special_issues/chapters` 随全 18 单元候选更新；无旧四章文本内容变化 |
| CF brief/candidates/sources/research | — | 与旧文件规范化换行后相同；仅 CRLF 字节差 | 语义未改；`course.yaml` 字节相同 |
| 新 policy | 4 个 allowed units / 4 章 coverage | 18 个 allowed units / 18 章 coverage；旧 4 章 coverage 完全相同 | 允许范围扩展；必需检查/交付物/full review 要求不变；新 portable flag 见 §5 |
| candidate blog manifest | 公共 2.7 manifest（18 个登记但只有 4 课 approved/published） | `work/iterlight-2.8/candidate/blog-repo/docs/course-collection/manifests/regression-analysis.yaml` SHA `35be528f…` | 18 章全部 `reviewed/not_published`；四课 `translation.manuscript_sha256`、`source_locator` 不变；只改 translation/publication 状态；source archive 改指 candidate 同字节副本；edition/coverage_note 更新；`quality_evidence` 指新 2.8 路径（待生成） |
| CF `reviews.yaml` | 2.7 结尾旧 metadata | 当前仍是 2.7 复制（含旧 plan_sha256、部分 L03 旧 reviewer/report） | 不是新 2.8 签核；lead 的 `record_candidate_cf_reviews.py` 将用本 JSON 重记；不把旧 metadata 当新批准 |

- 这些 plan/policy/manifest 变化属全 18 单元候选的扩展/元数据，不是对旧四章正文、来源、资产或旧批准的改动；旧 public evidence/policy/approval 保持原样。
- 备注：candidate blog-repo 检出的旧 2.7 报告副本因 checkout 是 CRLF（SHA 与旧 evidence 不同），且旧 evidence YAML 副本虽 hash 相同但引用的是 public 旧报告 hash；这些是 candidate checkout copy，不是本审计使用的旧 2.7 权威报告，也不是新 2.8 evidence。新的 2.8 evidence 由 build 脚本读取本次新报告并在新目录生成，应取代这一临时旧副本；新证据生成后需由其实际门禁验证。

## 7. 独立核验方法、命令与结果（实际执行）

- 哈希链：用 Python `hashlib.sha256` 对 `my-blog` 公共正文、2.7 closeout candidate-state、2.7 blog/CF、2.8 candidate blog/CF、manifest、evidence、source ZIP 成员、锁定 HTML、全部 111 条 assets 逐字节计算；与 evidence/manifest/state 的登记值全量相等（修复后）。
- 旧门禁：`quality_gate.validate_quality(root=my-blog, manifest=..., reader_id='regression-analysis', require_publish_ready=True)` → **0 errors / 0 warnings / 8 notes**；`check_textbooks.py --no-self-test --no-site --no-math` → exit 0。
- 内容指纹：重算旧 evidence `candidate_bundle_sha256` 与 `release_fingerprint` 与旧 state 相等；重算 2.8 18 单元 content fingerprint `e694dffe…` 与 lead 报告值相等（read-only，未写 candidate-state）。
- 修复验证：修复后 `lesson-01`/`lesson-02` 逐条重算所有 assets/hash 与 `chapter_content_sha256`，与旧 evidence 完全相同；之前偏差只有 5 个 SVG 的 LF→CRLF 字节差，不含数据/图形语义改动。
- 可移植性：对旧 public evidence 文档扫描（8 findings，只读；保留）、对修复后 2.8 new reuse report 及四份新 review JSON 的解析后/YAML 写入文本扫描（0 findings）；证据数据与报告均无绝对盘符/邮箱/令牌。
- 结果 JSON：`work/iterlight-2.8/evidence/reuse-audit-2.7.json` 包含各章节 hash chain、asset 汇总、旧 issue 统计、policy/plan/manifest 差异、失败与修复记录、限制。

## 8. 限制与边界（全部诚实保留）

1. 本审计是**复用审计**：没有重新逐句翻译/翻译忠实度、数学推导或中文表达审读，也没有重新独立复算所有统计数值、重新判定代码 A/B/C 或目视图片。它确认的是：完全相同的正文/来源/资产/报告字节与有效的 2.7 full_chapter 审查绑定。历史报告的原始限制（例如 2026-12-23 时点无最终 PDF/site 构建、非人类统计专家签字、部分图像未目视、R/Minitab 环境边界）仍属于历史记录，本复用未重新验证。旧 review JSON 无 per-block `code_blocks`，新复用 JSON 的 `code_blocks` 为空，不重新分类代码。
2. 旧 2.7 公共 evidence/policy/approval/报告**原样保留**，没有按新 portability 规则修改它们；新的 2.8 evidence 才能使用新的 portable report。旧公共 evidence 在新规则下会产生上述 8 findings 是已披露的迁移事实，不是本轮对旧证据的追溯修改。
3. 新 2.8 证据、`candidate-state.json`、新完整审批/最新发布尚未由本审计生成，审计时未声称它们存在或已完成；覆盖范围为旧四章 reuse，不对其他 14 个新单元的学术质量背书。18 单元 content fingerprint 的只读重算仅证明字节一致性。
4. CF 的旧 `reviews.yaml` 与 candidate blog-repo 中旧报告复制仍存旧 metadata/CRLF，属于待 lead 重记的候选状态；不把它们当 2.8 新签核；重记后应按 review-report-path/当前 plan sha 再核。
5. 旧 `candidate blog-repo` 的 5 个 SVG 曾因 checkout 配置发生 LF→CRLF；lead 已修复并本审计再次实测。为防复发，建议在候选 checkout/CI 明确禁用这类文本资产的 EOL 转换（不下结论为必须修改公共 `.gitattributes`；本轮只做审计不改文件）。

## 9. 结论

**复用审计通过（PASS）**：

- 4 章 Blog 正文 / CF manuscript / 来源成员 / 108 唯一资产 / 旧 full_chapter 审查报告哈希链完整相同；旧公开 2.7 evidence 和 approval 仍有效，未改动；旧证据 69 条 issue 全为 resolved/not_an_issue，无未解 P0–P2；L01 历史 overall `passed_with_minor`（旧证据三方向 status passed），其余 `passed`。
- 2.8 候选只扩范围到 18 单元并更新这一候选的必要 metadata；旧四章条目的 plan 定义不变、policy 旧四章 coverage 相等。
- 期间唯一 fail-closed 差异（5 个 SVG 的 LF→CRLF）已由 lead 修复并经本审计实测消除，记录为 `L01-REUSE-01` / `L02-REUSE-01`（P1，verified）。当前无 open P0/P1/P2。
- 本轮仅签核旧四章的复用；真实新 2.8 evidence/approval 与其余 14 单元的独立质量状态由后续 lead/build 流程处理。

机器可读：`work/iterlight-2.8/evidence/reuse-audit-2.7.json`；新逐章 JSON：`work/iterlight-2.8/reviews/final/lesson-01.json` … `lesson-04.json`。
