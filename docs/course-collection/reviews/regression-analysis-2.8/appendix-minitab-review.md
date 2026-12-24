# B1-Minitab 独立三方向审阅报告 · 附录 B · Minitab 操作

- **审阅者**：`pdf-scope-fix`（独立审阅者；未参与本附录写作/修订，非 `lead`）。
- **审阅日期**：2026-12-24（Asia/Shanghai）；复审 `reviewed_at=2026-12-24T10:07:48Z`（初审 2026-12-24T10:01:19Z）。
- **复审结论：`passed_with_minor`**（绑定新哈希 `1e5a…`）。原 P2 **MINITAB-REV-01、MINITAB-REV-02 已 verified**；没有未解 P0/P1/P2；保留 1 项 P3 open（非阻断，REVIEWER-GUIDE 允许 `passed_with_minor`）。旧哈希 `90c4…` 的 failed 报告与 JSON 已由 lead 归档在 `reviews/history/B1-Minitab-review-failed-90c4.md` 与 `reviews/history/appendix-minitab-failed-90c4.json`，历史不覆盖。
- **审阅对象**：`candidate/courseforge-library/courses/stat501-regression-analysis/chapters/appendix-minitab/manuscript.md`
  - **当前复审 SHA-256 `1e5a23f21be326278476d3f19b1a47b184ba39c3df3f14e805e1def1bac48da9`**；42,900 bytes；649 行。
  - 初审旧哈希 `90c439a935e980726cadf6c7e7b167312e2e687716bdebaf3886f8bcb269bd9b`；42,047 bytes；641 行（failed 记录见上）。
- **锁定源**：`work/课程制作/regression-analysis/原始资料/stat501/Minitab_procedures.html`
  - **SHA-256 `0b681efae50efc79001af68760ea37d3666522eafa7fc4167edb95601cc39ed5`**；135,235 bytes；2,401 行；本轮 live GET 字节相同、SHA 相同（`reviewer-links.txt`）。
- **当前计划**：`candidate/.../plan.yaml`，sha256 `e82c0686af9af1b245ba132e7347f90c4713d42907845dee8717dd6154f545f5`；`appendix-minitab` 标题「附录 B · Minitab 操作」，goals 是保留原 Minitab 操作参考的菜单路径、步骤与官方嵌入视频链接，作为软件操作索引。
- **范围**：`scope=full_chapter`，全章 29 个 h2 操作项（AM-01..AM-29）。任何后续稿件修改都会使本报告哈希绑定失效，须重新审阅。
- **复审变更核对**：新稿只在**开头**与**AM-27 步列表后**各加 1 条译者注（共 2 条，新增 853 bytes / 8 行）；新稿删除 L1–4 与 L614–617 这两个 remark 块后，字节长度恢复 42,047、SHA-256 恢复 `90c439a9…`（逐字节相同，`evidence/B1-Minitab/reviewer-rereview-new-hash.txt`）。其余表格/步骤/公式/链接/标题逐字节未变；新稿 audit 仍为 h2 29 / h3 30 / h4 3、6 表 84 格、2 inline math、0 display、27/27 iframe、27/27 data links、0 img/code；remarks 5、inline math 2。

**独立性与写入范围**：作者自查 `reviews/B1-Minitab.md` 与其 evidence 仅作定位线索，不作通过依据。本轮独立编写并运行 `evidence/B1-Minitab/reviewer_audit.py`（结构/表格/公式/链接对比）、`reviewer_source_text.py`（源 364 块）、`reviewer_links.py`（目标页、数据与 YouTube 探针），并人工通读源正文与候选全文。没有修改候选、计划、锁定源、真实库、批准、发布或 latest；只写本报告、`reviews/final/appendix-minitab.json` 与 `evidence/B1-Minitab/` 本轮证据。

## 1. 原文忠实：覆盖、结构、表格、公式、链接

源 `main#quarto-document-content`（不含页眉/面包屑/导航/TOC）与候选（`reviewer-audit.txt`）：

- 源/候选标题：**h2 29 / h3 30 / h4 3 / h5 0**，逐项顺序对应；候选无新增标题。新稿 h2 行号：AM-01 L5、AM-02 L22、AM-03 L40、AM-04 L58、AM-05 L79、AM-06 L101、AM-07 L132、AM-08 L145、AM-09 L276、AM-10 L291、AM-11 L307、AM-12 L324、AM-13 L341、AM-14 L357、AM-15 L372、AM-16 L385、AM-17 L397、AM-18 L420、AM-19 L442、AM-20 L465、AM-21 L484、AM-22 L507、AM-23 L521、AM-24 L538、AM-25 L561、AM-26 L587、AM-27 L603、AM-28 L626、AM-29 L638。29 项全部存在、无增删。
- h3：源 30 = **29 个 `Example`** + 1 个 `Regression Through the Origin`（AM-25，源 L1433）；候选 30 = 29 个 `示例 {.unnumbered}` + 1 个 `过原点的回归`（候选 L577/L581 一带），一一对应。
- h4：源 3 个真实软件输出 h4（`Student’s t distribution with 168 DF`；`Analysis of Variance`×2）→ 候选 L197 / L223 / L250（`自由度为 168 的 Student t 分布`、`方差分析`×2）；无漏/无升格。
- Source **没有 Try It!/Solution**；候选 0 个 `courseforge:exercise/solution`，未自造题或答案。源/候选均无教学图、无代码块、无 `pre`。
- 我通读了 `reviewer-source.txt` 的 364 个正文块（40,557 bytes）与候选 649 行全文：29 操作项、全部步骤/项目符号/嵌套列表、29 示例、注意段落、2 个数学公式、所有表格与视频链接均存在；无摘要式改写、无增补 AI 内容、无删段。新稿只加 2 条译注，正文、表、步骤、链接逐字节未改（删除两块 remark 即恢复旧 hash 证明）。

### 1.1 覆盖计数（本轮独立结果）

| 项目 | 源（main） | 候选 | 独立核对结果 |
|---|---:|---:|---|
| h2 / h3 / h4 / h5 | 29 / 30 / 3 / 0 | 29 / 30 / 3 / 0 | 全部对应；29 Example + 1 RTO/示例对应 |
| 表格 | 6（84 单元格） | 6（84 单元格） | **6/6，84/84 单元格文本相同**；逐表数字 token 多重集 0 mismatch |
| 行内数学 | 2 | 2 | `t^{*}=...` 两式与源逐字相同；display math 0/0 |
| 代码块 / `pre` | 0 | 0 | 无 A/B/C 代码块，无代码执行声明 |
| 教学图片 `<img>` / figure | 0 / 0 | 0 / 0 | 无图片引用或新增资产 |
| YouTube iframe | 27 | 27 个 Markdown 链接 | URL 序列 **27/27 精确一致**（同序）；源 `title` 27 个全空、无 figure/figcaption；候选通用标签，不捏造标题 |
| 正文数据链接 | 27（另有 2 个面包屑，不属正文） | 27 | 解析后的绝对 URL 序列 **27/27 精确一致**（含 AM-09 源双 `.txt` 路径） |
| Examples | 29 | 29 个「示例」 | 29/29；无新增/漏 |
| Try It!/官方解答 | 0 / 0 | 0 / 0 | 未加练习/解答 |
| 译者注 `.remark` | — | **5**（L1、L126、L147、L246、L614） | 原 3 条 + 复审新增 2 条；逐条复核见 §1.2，全部准确必要 |

- 表格具体：6 张表行数 `[2,2,3,4,3,4]`、列数 `[2,1,5,6,5,6]`，候选与源相同；表头/数值/粗体（源 8 个 `<strong>`）未改；源 `&nbsp;` 空格转 Markdown 空单元格。
- 候选链接总 54 = 27 YouTube + 27 数据；无其它正文链接。源 `main` `<a>` 共 29 = 2 breadcrumbs+27 data。视频/数据链接本轮未变（删除两条 remark 后恢复旧 hash 证明）；本轮对 27 个视频 HEAD、27 个数据链接的 11 个唯一目标 GET 见 §2。
- 候选 remarks 位置由独立扫描：L1（新增）、L126（原 AM-06）、L147（原 AM-08 P）、L246（原 AM-08 回归表）、L614（新增 AM-27）；原三注因顶部插入整体 +4 行。没有其它 remark。

### 1.2 五条译者注逐条复核（全部准确、必要）

| 候选行 | 源定位/问题 | 独立核对 |
|---|---|---|
| **L1–3**（复审新增，章节级） | 源 27 个 `assets/...` 数据链接（11 个唯一文件，含 `birthsmokers.txt.txt`）；本轮独立 GET 全部为 200 HTML 首页 | 注中说 27 处/11 唯一文件、双 `.txt`、2026-12-24 实测返回 200 的 STAT 501 首页 HTML（82,139 bytes），不是数据；链接照源保留未替换，勿把 200 当可下载，并指向官方数据入口；有可测依据且无私有路径/内部日志。修复 MINITAB-REV-01。 |
| L126–128（原 L122–124） | AM-06 例，源 L818：`included these terms in every module` | 上下文/前句为 models，应为 model；候选按“模型”译并加注，准确。 |
| L147–149（原 L143–145） | AM-08 标题，源 L841：`Population Correlation Coefficient P` | 候选标题保留大写 P，正文/公式用 ρ；注准确；源 h2 与 body 差异确实存在。 |
| L246–248（原 L242–244） | AM-08 第二组输出，源 L1019 系数行仍为 `WAge …`；源 L1027 `R-sq(adj)=80%`，同段 R-Sq=88.1%、n=170 | 第二组方程 WAge=1.57+0.911 HAge，系数行与上一组相同、与方程不符；独立算术 `1-(1-0.881)×(169/168)=0.8802917≈88.0%`；注准确，符号/数字照源。 |
| **L614–616**（复审新增） | AM-27 源 L1468–1469：`From columns:` 框写“指定数据点数”，`Sample … rows from columns` 大框写“指定来源列” | 源文两步的字段用途与字面/功能相反；注准确说明 `From columns` = 来源列、`Sample … rows from columns`（当前界面 `Number of rows to sample`）= 抽样行数，源步骤照录、操作以当前 Minitab UI 为准；不声称旧版 Minitab 必错；无私有路径/内部日志。修复 MINITAB-REV-02。 |

**五注结论**：原 3 条 + 新增 2 条均准确、必要，未发现内部返工/私有路径/Agent 日志。其它源文小瑕疵（AM-03 单段编号、AM-04 x2/x3 合并项、AM-05 Ryan-Joiner 拼写、AM-06 引号结构、AM-08 表头空格、AM-10 `Residuals Plots`、AM-13 `Display Option**s**`）经核对基本按源保留，仅做不影响信息的排版统一；AM-27 与数据链接的回退已在新增注中说明。AM-04 合并项为 P3 可选（§3）。

## 2. 专业正确、链接与执行边界

- 本附录是 Minitab GUI 操作索引，不是算法实现：**无 A/B/C 围栏代码块，6 张表是源软件输出，2 个行内公式只是 t 统计量的源式**（$t^*=r\sqrt{n-2}/\sqrt{1-r^2}$ 及其数值代入 35.39）；公式逐字核对，无 display math。Minitab/R 本环境未运行，未替换源输出、未伪称执行成功；当前 Minitab 版本菜单/字段标签未实际点验（limitation）。
- 6 张表独立文本比较全部一致；AM-08 第二组表源内矛盾由 L246–248 注解释；注中算术独立复算正确。
- **独立链接探针**（`reviewer-links.py` → `reviewer-links.txt`）：live source 与锁定 HTML 同字节同 SHA；27 个 YouTube URL HEAD 均 HTTP 200；**27 个数据链接中的 11 个唯一目标全部 HTTP 200，但 `Content-Type: text/html; charset=UTF-8`、82,139 bytes、title `STAT 501 | Regression Methods`——是 STAT 501 首页回退 HTML，不是 .txt 数据**。候选 27/27 数据 URL 与源精确一致，并在新 L1–3 章节级注中准确提示；没有替换 URL。同域 `Data_files/` 的 6/11 同名文件实测为 text/plain、另 5 个仍 HTML（`reviewer-data-alternates.txt`），但本审阅不据此改候选 URL。
- 27 个源 iframe 的 `title` 均空、无 `figcaption`、无祖先 `figure`；候选用 `[原课视频（官网嵌入）]` 通用标签并保留 URL/位置，**没有官方标题可保留**；视频只 HEAD 200，未观看内容。不要求捏造标题。

## 3. 复审后的状态与未解事项（结论 `passed_with_minor`）

### MINITAB-REV-01 · P2 verified（原 P2 已修复）

- **原问题（初审绑定 90c4…）**：27 个数据链接（11 个唯一 `assets/...` URL）返回 200 的 `text/html` 首页（82,139 bytes，title STAT 501 | Regression Methods），并非数据；候选无提示。
- **已做修复（lead 只加 1 条 remark，不改 URL）**：新稿开头 L1–3 的章节级译者注说明 27 处/11 唯一文件（含 `birthsmokers.txt.txt`）、2026-12-24 实测返回 200 STAT 501 首页 HTML 82,139 bytes、不是数据；链接按源保留、未替换；勿把 200 当可下载，并指向官方原课数据入口/原始资料。该注内容经独立核对与 `reviewer-links.txt` 一致；L1–4 为新增块，删除 L1–4 与 L614–617 后恢复旧 hash/bytes，证明没有 URL 改动。**状态 verified（2026-12-24）**。

### MINITAB-REV-02 · P2 verified（原 P2 已修复）

- **原问题（初审绑定 90c4…）**：AM-27 L604–605 按源把 `From columns:` 写成填数据点数、把 `Sample … rows from columns` 写成填来源列，与字段语义/当前 Minitab 帮助相反，且无注。
- **已做修复（lead 只加 1 条 remark，不改步骤）**：在 AM-27 步骤列表后、Example 前（新稿 L614–616）加注，说明原源步骤 2–3 字段用途疑似互换：`From columns` 用于来源列，`Sample … rows from columns`（当前界面 `Number of rows to sample`）用于抽样行数；原步骤照录，实际操作以所用 Minitab 版本界面为准。注文与源 L1468–1469 自相矛盾及当前帮助一致，准确且无私有路径。新稿步骤 L607–612 逐字未改（删除两块 remark 恢复旧 hash）。**状态 verified（2026-12-24）**。

### MINITAB-REV-03 · P3 open（可选，非阻断）

- 新稿 **L72**（AM-04）仍照源把 `Predictor x3: ...` 并入 `Predictor x2` 的同一条 bullet，且 x3 无下标；源 L761 同样如此；同数据在 AM-06（新稿 L119–122，源 L813–816）分开且带下标。没有数字/列名遗漏，x2/x3 都存在。可选加一句“源表把 x3 并入 x2 项”的说明或后续统一排版；不改变数值，P3 非阻断。

**P0/P1：未发现；P2：全部 verified。** 本轮复审结论 `passed_with_minor`（REVIEWER-GUIDE 允许仅 P3 open）；P3 可由作者/维护者决定。不是批准、不是发布许可。

## 4. 本轮实际验证、限制与未做

- 实际运行：`reviewer_audit.py`（exit 0；新稿 `reviewer-audit.txt`，旧稿 audit 留存 `reviewer-audit-failed-90c4.txt`）、`reviewer_source_text.py`（364 块）、`reviewer_links.py`（exit 0；`reviewer-links.txt`）、`reviewer-data-alternates.txt`；独立找人眼通读源 364 块与候选 649 行。另用源行号逐条核 5 条译者注与 AM-27/AM-08；`reviewer-rereview-new-hash.txt` 记录删除两块 remark 后恢复旧 hash/size，证明仅两条 note 变化。
- 未运行 Minitab 或 R（本环境未安装/不可用），未验证当前 Minitab 版本界面逐字相同；这是 C 类软件参考限制，不是伪造运行。A/B/C 代码块=0，无运行断言。
- 27 个 YouTube 仅检查 URL/位置/HEAD 200，未观看视频；源无 title/caption，候选用通用标签，不要求自造标题。数据链接 200/HTML 回退限制已独立 GET 确认，并由新 L1–3 注准确披露；本审阅不将 200 误报为数据可用。
- 未生成 CourseForge 正式 PDF/HTML、未运行 KaTeX/浏览器/PDF 审查、未验证 Blog 输出层宿主（按 lead 口径：blog output-only host compatibility 是 lead work，CF 为 canonical）；未做引用之外的许可审计；未用第三方数据源。
- 作者自查 `reviews/B1-Minitab.md` 与作者 evidence 脚本只作线索；本轮独立审计脚本/输出在 `evidence/B1-Minitab/reviewer_*`。未修改稿件、计划、源、批准、发布、latest；不是批准/发布许可/全书终审/其它单元审阅。复审绑定新哈希 `1e5a23f2…`；任何后续改动都会使本报告失效。
