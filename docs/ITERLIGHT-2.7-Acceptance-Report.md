# ITERLIGHT 2.7 · 工程工作包验收简报（STAT 501 首门候选）

日期：2026-12-23（Asia/Shanghai）· 范围：**2.7 工程与 CourseForge 工作包**，以及健康地隔离完成的 **STAT 501 第 1–4 课候选读本**。
**这不是整体 2.7 完成，也不是新艺术上线。** 候选在所有者明确批准前保持 Reviewing、不发布、不替换现有公开课程/PDF/主题或正式艺术。过程区证据索引：[iterlight-2.7/README.md](../../work/iterlight-2.7/README.md)；完整交付报告：[FINAL-REPORT.md](../../FINAL-REPORT.md)。

基线与保护：`my-blog` 基线 `0485c743`、`courseforge` 基线 `2b6c01f`（入场时 ahead 1）、真实 `courseforge-library` 基线 `e2b183f`（仅用于比较，未改）。所有候选写入仅在 `work/iterlight-2.7/candidate/` 隔离副本。保护核对：课程 17 章、公开读本索引、文章、配置、主题/艺术/字体 364 项、现有 2 份公开 PDF、原始来源归档 145 项、真实 CourseForge 库 145 项均与入场哈希一致；仅本工作包新增/更新工程门禁文档。艺术、插画、配色、字体与候选 02/03 未动；未调用任何计费图像服务。

## 1. 本阶段实际交付

| 项 | 状态 | 实际产物 / 证据 |
|---|---|---|
| **CF-01 来源、内容契约、现有 Skill** | 完成本阶段 | 来源锁定：19 个官方 HTML 归档 zip，SHA-256 `9497a0ff…725`；本轮范围 Lesson01–04 的成员哈希逐一复算。官方主页快照明确原课笔记 CC BY-NC 4.0；中文译本按 CC BY-NC-SA 4.0。证据契约写入 [quality-gate.md](course-collection/quality-gate.md)；权威课程制作 Skill 仍为 `.agents/skills/course-authoring/SKILL.md`，未另建第二套。 |
| **CF-02/03 独立审查、数学复算、错误闭环、终审** | 候选内完成，待所有者验收 | 4 个隔离上下文审查者逐章对照锁定原件；L02–L04 最终 round2 报告绑定当前哈希；L01 最终哈希由 `review-l01-r3` 做独立增量复核（本轮更正专项 + 对 round1 基线全章回归），原 round1/round2 三方向审查保留为历史，不冒充对最终哈希的全量重审；`book-review-r2` 做整书终审。问题台账见下及证据文件。仍有不能确认的源文差异与未运行工具，均明示不冒称已解。 |
| **CF-04 CourseForge 质量证据门禁** | 完成并本地通过 | 新增 `tools/course-catalog/quality_gate.py`（`course-quality-v1`），接入 `check_textbooks.py`、Course Studio `publish_chapter()`；新命令 `courseforge build --preview`；旧 17 章只按 legacy 原样兼容。19 项质量门禁测试、11 项自检、14 项 Course Studio 测试、CourseForge 157 项测试通过；真实 `push-blog.sh --validate-only` exit0。 |
| **CF-05 STAT 501 首门真实完整试点** | 4/18 课候选完成、Reviewing、待审批 | 194 页 PDF、独立网页、源包、四章候选正文与完整证据；均未公开。详见下节及根报告。 |
| **CF-06 其他旧课程推广** | 未开始（无授权） | 未重制 STAT 510 或任何其他课程；不以 501 结果外推其他课程质量。 |
| **Work E（2.6 遗留精修）** | 未新增主题/样式改动 | 本轮改动集中在课程质量门禁与 CourseForge；未修改公开 CSS/JS/主题，不重新宣称 E1–E4 的 2.6 结果。候选窄屏量测与限制已如实记录（下节）。 |
| **正式艺术工作包** | 冻结、未启动 | 原艺术规范/资源/候选保持；待所有者与艺术指导单独确认。 |

## 2. STAT 501 候选读本

- **范围**：现行公开读本实际 4 个单元（Lesson01 Simple Linear Regression、Lesson02 SLR Model Evaluation、Lesson03 SLR Estimation & Prediction、Lesson04 SLR Model Assumptions）；STAT 501 官方登记共 18 个翻译单元，其余 14 个 `not_started`，本候选不声称全书/全 18 单元。未自行扩大至 Lesson05+。
- **来源**：Penn State STAT 501 官方在线笔记 2026-12-16 快照；候选隔离归档 `work/iterlight-2.7/candidate/source-archive/stat501-2026-12-16.zip`（与入场归档同哈希）。逐章 `source_locator=stat501/Lesson0N.html` 与 `source_sha256` 写进证据并由门禁核对 zip 成员。外部辅助数据用于独立数值复算（如 skincancer、heightgpa、fev_dat、signdist、poverty 等），未作为新的主来源或补编教材。
- **候选版本**：`2.7.0-candidate.1`，候选包指纹 `18d79e13a487d23642daeb69235a2b7ad2ddeb160427d87e008e9c96ccb1fb93`。四章 Blog 候选 SHA-256：
  - L01 `976bcf083de97c39cd7df98d4c8724f8baa79931bc246ba92259e3a2f3730023`
  - L02 `28af292685730b2078a6b4bf72bb728ac2437f6012957c81a423d032db28e12e`
  - L03 `efa98b47f8deb83e4476f5fead84cf92528afc816667eb908eec98d5b52321ac`
  - L04 `7ab327b864b9fccdaeb3f2a2f3268d94324668778f15456276146ecf219ae18e`
- **隔离候选正文/证据**：`work/iterlight-2.7/candidate/blog-repo/course-chapters/regression-analysis/lesson-01…04.md`；`docs/course-collection/reviews/regression-analysis-2.7/` 含四章最终报告、全书报告、`regression-analysis-2.7.yaml`（`pilot: true`、`pilot_approval: null`）及 checks。CourseForge 对应 4 章 `manuscript.md` 与三方向审阅绑定；候选库另有源包 PDF/网页/源包构建产物。
- **交付给所有者**：`work/iterlight-2.7/deliverable/STAT501-2.7-candidate.pdf`（6,929,700 B，SHA-256 `cd7e0ab5…2dd3`，194 页 A4，112 图位，PDF 顶层书签含出版说明与 4 课）；`STAT501-2.7-candidate-web.html`（独立自含网页，SHA-256 `48e4687d…8b64`）；`STAT501-2.7-candidate-source.zip`（源包，SHA-256 `170d0386…931c`）。同一 `book_sha256=637dcdb6…` 的 PDF/网页/源包由 `courseforge build --preview --target all` 产生；**未写 `builds/latest.json`，未进入 release_ready**。
- **候选访问**：独立网页可直接用浏览器打开；静态 Blog 候选快照在 `work/iterlight-2.7/candidate/site-preview/`，一键 loopback 查看命令 `python work/iterlight-2.7/scripts/serve_candidate_preview.py --port 1439`，然后打开 `http://127.0.0.1:1439/my-blog/courses/regression-analysis/lesson-01/`。脚本只绑定 `127.0.0.1`，未在结束时保留运行服务。

### 2.1 独立审查与错误闭环

- **方法/独立性边界**：审查者 `review-l01`、`review-l02`、`review-l03`、`review-l04` 各自在独立上下文读取锁定源 HTML/SVG/图/数据与候选，再交报告与 JSON；他们不是生成候选的 `lead`。发现的问题由 lead 统一修订后由审查者复核。`review-l01-r3` 复核最终 L01 更正，`book-review-r2` 在未见生成上下文的前提下做整书终审。四名审查者为同一模型服务的隔离会话，不是人类专家、也不是独立第三方法律审阅；CourseForge/门禁只验证报告存在、哈希绑定和问题台账，不自动证明数学。**L01 最终 hash 的报告是增量复核，而非再次逐节全篇三向重审**；证据 YAML 的三方向记录绑定该最终报告，其范围以 r3 报告与 L01-06 更正说明为准。
- **审查并非一路形式通过**：round1 四章共提出 44 项（L01 17、L02 19、L03 2、L04 6），P0 0、P1 5、多项 P2/P3；初稿因此未放行。修订后 round2 发现并又处理了回归问题（L01 注破坏列表、L02 注拆列表、L03 CF 注措辞等）。**关键纠错**：round1 的 L01-06 误信官方旧 alt 的“y 均值 14.7”，实际锁定 `negative_slope1/2.svg` 图内标签和局部几何均约 **9.2**，源正文 `(2−5.5)(15.4−9.2)=−21.7`、`(9−5.5)(2.5−9.2)=−23.45` 本来正确；依该误判做的 14.7 修改被撤销，终稿只把负斜率两图 alt 订正为 9.2，并订正正向图 1.6/1.7 的 alt 仍为 14.7。该条最终在证据台账记 `not_an_issue`，由 r3 与整书终审确认，不掩盖评审错误。
- **最终台账（证据 YAML 内逐条）**：L01 17 条（16 resolved + 1 not_an_issue；包含 4 条 round2 回归问题）、L02 20 条（19 + 新 L02-20，全部 resolved）、L03 3 条（含 CF 回归 L03-R2-CF01，全部 resolved）、L04 6 条（全部 resolved）。全部 P0–P2 在最终证据中为 resolved 或 not_an_issue 并有 resolution/evidence。
- **主要实质修订（历史上已有与本次新发现均按原值留痕）**：
  - L01：SSR `6679.3→6779.3`（满足 6779.3+1708.5=8487.8，R²0.799）；FEV 6–10 岁子集 n351、方程 `0.01165+0.26721×age`、8 岁约 2.14934（与图/官方 fev_dat 一致）；1.2 MSE `74.4→74.67`；点 B/C/D 距离与坐标更正；R²(0.71/0.68) 不再误称相关系数；若干 alt 与 `Regression Plot`/`Fitted Line Plot` 等有注；R-sq(pred) 87.84% 与 PRESS 复算 81.61% 差异、Old Faithful 当前 272 行无法复现 21 行旧题解等保留原值并明示。
  - L02：两处 ANOVA F `98.80→99.80`；GPA 方程 `3.14→3.41`；四个 CI 中心式补回 `−3.0068` 负号；9 张 ANOVA 的回归项 `Constant→Regression`；H_A 改为 `μᵢ ≠ β₀+β₁Xᵢ`；删悬空错误公式、补第 4 步残句/µg/dl/地点数；`Score1`/`HandSpan` 校订；R 帮助失拟表承诺与真实代码缺失用译者注明示；White Spruce 错误链接移除并标正确 URL 未确认；不补写新题解/代码。
  - L03：图 3.6 alt 按实际单面板重写、正文“右图”保留并就旧 alt/原图不一致加译者注；北纬 28° CI 上限保留 236.8，就地说明官方链接数据复算 236.7456、按一位小数通常 236.7、原因未确认。
  - L04：跑步机 44 名 vs 官方随文数据 43 条记录明示；R 皮肤癌节缺 `read.table`、血压/老忠实泉变量名不一致、Anscombe 缺 detach 均以译者注说明、原代码不改；恢复 4.3 第二次 Residuals 数据链接；R²=43.44% 并入原句。已披露 13.53 vs 156.75 的表间冲突并复算上限约 12.52，原值保留。
- **全书终审**：`book-review-r2` 检查章序/节号、图号与引用、跨章术语、48 条译者注均在顶层 `reader-block`/`remark`、两副本无实质漂移、无新增题解或冒充官方；最终 `passed`，候选包指纹与四章哈希一致。保留 P3 观察：源文沿用的 `r²` 小写与 `R²` 记号异体，含义在语境中一致，不阻断；未宣称数学零错误。
- **不可验证/未测**：本轮未运行 Minitab/R（环境无 Rscript；官方代码按字符/公式与 R 语义审查，数值由 Python 独立复算）；H5P/YouTube 动态内容未播放；部分官方链接数据为当前在线版本，无法证明与原题生成时版本相同；以上均不冒称通过。

### 2.2 技术、网页与 PDF 实测

- **PDF**：`courseforge build --preview --target all` exit0；194 页、112 张图位、顶层 5 个书签条目（出版说明 + 4 课）、0 空文本页；三个目标同一 `book_sha256`，未写 `latest.json`。初始 PDF 构建发现 Latin Modern 缺 `ȳ/①/②/③/ᵢ` 导致静默缺字；已在 CourseForge `templates/pdf/header.tex` 加 Unicode 映射并回归测试，最终构建 `Missing character` 0 条，pypdf 读回含 `236.7456`、`99.80`、`43 条完整记录`、`detach(anscombe)`、单面板注、点 C/D 正确乘积与 `gpa = 3.41 -0.0066 height`。用 `pdftoppm` 实际查看封面、第 20/84/128/134/135/150/190 页（共 8 页抽样），确认中文、公式、表格、图、译者注可读，无版面截断；**未逐页人工检查全部 194 页**，剩余为自动结构/文本审计（见候选 checks）。
- **独立网页**：自含 HTML 在 1440×900 与 390×844 打开，906 个 MathML、112/112 图加载、48 条 remark、0 页面错误、0 失败请求；桌面无横向溢出。390 宽时自含审阅网页因长表/公式不换行而横向滚动（scrollWidth 565 vs 390），已记录；该独立网页是审阅版，不是博客正式响应式读本。
- **候选 Blog 快照浏览器实测**（Edge 159 headless；隔离 site-preview）：四章 × 1440×900/390×844 共 **76 项断言全通过**，0 页面错误/0 失败请求；KaTeX 错误 0、无裸 shortcode、43/15/7/47 张图全部加载、每章注可见、暗色偏好生效、关键校订文本/alt 在页面正确。**390px 横向溢出**：L01/L04 0px，L02 20px，L03 50px（定位：候选 L02 为宽表/旧内容、L03 为正文内联 KaTeX 公式 390.4px 超宽，非新译者注/图库）；属现有阅读器窄屏问题，本轮未改公开 CSS，作为非阻断限制交付。320px、Firefox/Safari、真实触屏/读屏、真实 RUM 未测；axe 未作为本轮认证。
- **Course Studio 实际路径**：隔离候选 Course Studio 曾临时运行在 `127.0.0.1:1437`（`--no-preview --no-browser --disable-publish`，已停止）；API 检查显示 4 章均为 `reviewing`/`not_published`、`publishedChapters=0`，`GET /api/validate?level=source` 两项均通过；`POST /api/chapter/publish`（带 `confirm_review:true`、当前 body/meta version）实返 **HTTP 422 `PILOT_APPROVAL_REQUIRED`** 且候选哈希/状态未变；`POST /api/publish` 403 `PUBLISH_DISABLED`。Edge 打开候选工作台、进入回归分析与“读本与章节”，界面可见四章“审阅中”（截图在候选 `screenshots/studio-1437-*.png`）。候选目录/资源沿用公开宿主“已发布”元数据标签，但候选章节在 manifest/读本索引/UI 均为 Reviewing、公开站未更新；这是隔离副本对旧宿主索引的保留，不是发布许可。
- **门禁红/绿与保护**：在候选副本临时允许发布时静态门禁退出 1，唯一业务阻断为“首门试点尚未获得所有者明确批准（pilot_approval 缺失）”；恢复 Reviewing 后 exit0。真实公开 Blog 仍通过旧基线兼容静态门禁（exit0）；`test_quality_gate.py` 19/19、11 项内置自检、`test_store.py` 14/14、`test_ui.py` 7/7、`check-consistency.mjs` exit0；`push-blog.sh --validate-only` 真实 exit0（含课程读本门禁、29/29 motion 等，日志 `work/iterlight-2.7/evidence/blog-validate-only-final.log`）。CourseForge `pytest -q` **157 passed**（最终 Unicode 映射后；日志 `courseforge-pytest-final.log`），ruff 通过。
- **工程实现边界**：`course-quality-v1` 不存 AI、评分、队列或第二课程系统；字段来自由人的最终签核，哈希/报告/结构/技术证据由门禁自动核对。legacy 基线只容许未改旧稿，修改旧稿即便更新哈希也阻断（有测试）；首门试点批准必须由所有者原话、绑定候选包，执行代理不能自填。批准后正文/证据变化会失效。详见 [quality-gate.md](course-collection/quality-gate.md)。

## 3. 待所有者决定 / 未完成

1. **是否批准发布 STAT 501 候选（4/18 课）？** 当前无 `pilot_approval`，不可发布；批准需明确同意该范围、阅读交付 PDF/网页、接受公开差异（错误校订/译者注）与列明限制。未获批准前公开旧版保持原样（仍含旧版错误），不得视作 2.7 质量通过。
2. **是否推广重制 STAT 510 及其他课程？** 须在 STAT 501 验收成功之后逐门进行，不能由本次工程完成自动获得。
3. **来源与内容保留限制**：L02 White Spruce 正确数据 URL 尚待官方确认，当前仅移除错链并披露；Old Faithful 原始 21 行版本、L03 236.8 显示根因、Minitab/R 实跑等仍为明示不确定；不得用“通过”掩盖。
4. **正式艺术方向**：Blog 正式新艺术/主题不在本授权，未做任何替换；待艺术指导另立工作包。
5. **公开站范围之外**：本轮未改读本/Studio 正面功能；2.6 遗留窄屏溢出/搜索 CLS/预览过期等未作为 2.7 新交付；候选 390px 溢出已量测记录。当前线上仍为 2.6 代码/内容，除非本报告顶部另有真实推送/CI 记录。

## 4. 复跑入口

```powershell
# 2.7 质量门禁测试（在真实公开仓库，仅测试不改正文）
cd my-blog
python -X utf8 tools/course-catalog/test_quality_gate.py
python -X utf8 tools/course-catalog/check_textbooks.py --self-test
python -X utf8 tools/course-studio/test_store.py
python -X utf8 tools/course-studio/test_ui.py
& 'D:\DevEnv\toolchains\Git\bin\bash.exe' scripts/push-blog.sh --validate-only

# 候选证据（隔离副本）
cd ..\..\blog\work\iterlight-2.7\candidate\blog-repo
python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math
cd ..\..\..\..\..\courseforge
.\.venv\Scripts\pytest.exe -q
.\.venv\Scripts\courseforge.exe --library D:\Workspace\02_Work\Projects\blog\work\iterlight-2.7\candidate\courseforge-library check stat501-regression-analysis --json
```

- 候选技术审计、浏览器检查、PDF 预览与保护核对的脚本/日志在 `work/iterlight-2.7/scripts/` 与 `work/iterlight-2.7/evidence/`；交付 PDF/网页/源包在 `work/iterlight-2.7/deliverable/`。
- 历史 2.6 完整报告归档在 `work/iterlight-2.6/FINAL-REPORT.md`；本报告不覆盖旧证据。
