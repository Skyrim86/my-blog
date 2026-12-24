# 课程工作台（Course Studio）

本地维护课程库的控制台。它是**本地工具**，不是公开站点的一部分；不进入 Hugo 构建，也不随 GitHub Pages 发布。

入口：

```powershell
cd my-blog
python tools/course-studio/server.py                 # http://127.0.0.1:1416
python tools/course-studio/server.py --no-browser    # 不自动打开浏览器
python tools/course-studio/server.py --no-preview    # 不起 Hugo 预览（只改文件）
```

Windows 也可以双击仓库根目录的 `启动课程工作台.bat`（纯 ASCII、CRLF，调用同一命令）。需要 Python 3.10+ 与 PyYAML；预览与完整校验需要本机 PATH 里的 `hugo`、`node` 与 Git for Windows 的 `bash`（默认按 `git` 位置推导；也可设 `COURSE_STUDIO_BASH`）。服务只绑定 `127.0.0.1`；默认端口 1416，预览端口 1317。

## 嵌入 ITERLIGHT Studio（2026-12-22 起）

统一入口是仓库根目录的 `启动 ITERLIGHT Studio.bat`（`node tools/studio/launch.mjs`）：它同时启动管理页（`127.0.0.1:1414`）与本工作台（`127.0.0.1:1416`），本工作台以 `--no-preview --no-browser --disable-publish` 运行并强制 `PYTHONUTF8=1`。管理页的「课程」工作区用 iframe 嵌入 `http://127.0.0.1:1416/?embed=1&theme=light|dark`（管理页侧地址可用 `COURSE_STUDIO_URL` 覆盖）。

- **`?embed=1`**：纯前端外壳模式，隐藏本页自己的顶栏与侧栏；`#app` 顶部是一条 40px 的上下文栏 `#embedBar`（不再生成旧版「← 课程库 / 课程工作台 · 嵌入 ITERLIGHT Studio」标题条）：左侧「课程」下拉在「全部课程」与各课程之间切换，课程/章节视图显示「信息 / 资源 / 读本 / PDF」子视图（与课程页内 tabs 同步、激活态一致），右侧是「校验 / 发布」。嵌入时课程库不再重复大标题（只留紧凑 `library-bar`）；课程页隐藏重复 eyebrow 与大标题下的说明（课程介绍在「信息」里仍可编辑）、内部 tabs 由上下文栏代替；章节编辑隐藏与「章节标题」字段重复的大 H2。`html.embed` 下 `#app` 为 `100dvh` 单列布局、`html/body` 不滚动，唯一滚动容器是 `.main`；断点按 iframe 实际宽度适配（实测 892 / 760 / 364px，表单一律 ≥460px 两列、更窄改单列，无内部横向滚动）。章节编辑工具栏吸顶；iframe 高度 < 660px 时「标题与简介」默认收进 `<details>` 摘要（≥660px 与独立入口默认展开，可手动折叠；409 恢复条固定在摘要之外始终可见）。不改变任何数据接口，所有课程编辑 / 校验 / PDF 接口照旧。管理页「新标签打开」也使用这个外壳；若此时服务为 `--no-preview`，子页隐藏无效预览列（`embed-preview-off`），不再留空白列。
- **信息层级（2.8 C1，2026-12-24）**：课程头一行只留课程名、课程状态和**目录版本** chip（`version` 前 8 位，`title` 保留完整 SHA-256）；下一行课程事实行给出 `课程标识 · N 份读本 · N 章已发布`，只在非零时追加 `待审核 N 章` 与 `N 章草稿`。课程卡片只保留标题链接（去掉重复的「打开课程」按钮）；「信息」表单不再重复只读课程标识。「主要读本 / 主资源」改用中性 chip，不再借用绿色的已发布状态。章节状态行改为中文复核摘要：`已发布 · 发布于 日期 · 三项复核通过 · 再保存会撤回审校`、`审阅中 · 待复核 N 项 · 发布前需三项确认`、`草稿 · 未送审`；清单/发布/复核不一致时显示 `清单待复核` 警告。保存章节或课程失败（非 409）会在页内持续性红色提示（`#chapterSaveError` / `#courseSaveError`，`role=alert`）显示原因，不再只留在 3.8s toast；409 仍走可复制本地正文的恢复条。校验结果状态行直接给出通过项数，或未通过数量与名称。嵌入/`--disable-publish` 的发布页只留「修改与发布（只读）」标题与一条「发布统一走 ITERLIGHT Studio 管理页」说明；锁定模式下 `.publish-form` 仍隐藏，`publishLocked()` 判定不变。确认丢弃有未保存修改的章节离开后清掉 `S.dirty`，管理页预览不再错误保留「未含未保存改动」。≤600px 嵌入课程库隐藏较长的草稿说明（保留课程数与新建入口），单列无横向滚动；`--no-preview` 的「预览已关闭」chip 改为中性而非错误红。
- **主题**：`?theme=light|dark` 或父窗口 `postMessage({ type: 'iterlight-theme', theme })` 写到 `<html data-theme>`；未指定时跟随系统 `prefers-color-scheme`。`ui/course-studio.css` 现在有完整的 `html[data-theme="dark"]` 令牌（深紫墨 `#0b0822`、暖纸字、提亮电光蓝），与公开站 ITERLIGHT 同源；不加载外部字体。
- **统一启动下的预览**：管理页的「课程」tab 保留右侧父页预览栏（`tools/admin/ui/studio.css` 不再隐藏它）。嵌入 iframe 的课程工作台隐藏自己的预览栏（`embed-no-preview`），只把当前站内路径（如 `/courses/time-series-analysis/lesson-01/`）用 `postMessage({ type: 'iterlight-course-preview', path, dirty, hash })` 上报；父页按当前 HugoPreview 端口加载 `/my-blog/<path>` 的真实 Hugo 页面，并同步 `#preview-frame` 与 `#preview-open`。切换章节、点「预览读本」会改路径；章节有未保存修改时父页显示「未含未保存改动」而仍只预览上次保存到磁盘的版本。预览停止/未运行时父页显示「预览未运行（点「重启」启动）」并移除 iframe `src`；`--no-preview` 时子页显示 `preview.enabled: false` 的说明，不再给无效的「启动本地预览」按钮。嵌入时子页不重复显示可见预览状态（`#embedPreviewState` 仅 `sr-only`）；`--no-preview` 独立打开 1416 时整列无效预览隐藏，主区占满宽度（不再保留 37vw 空白列）。独立启动仍保留自己的 Hugo 预览（默认 1317，`--preview-port` 可改）。
- **统一发布**：`publishLocked()` 以 `STUDIO_EMBEDDED || overview.publishDisabled` 为准——嵌入模式，或服务端带 `--disable-publish`（统一启动器固定传）时，即使直接打开 1416（非嵌入）也隐藏旧 `.publish-form`，页头显示「修改与发布（只读）」，只在标题下保留一条「发布统一走 ITERLIGHT Studio 管理页」说明（不再与页头描述重复三遍）；旧 `--all` 指导文字同步替换。`POST /api/publish` 返回 `403 PUBLISH_DISABLED`（服务端判断未改）。**独立运行 `python tools/course-studio/server.py` 或旧 `启动课程工作台.bat`（不带 `--disable-publish`）的旧入口仍保留原来的「校验并发布」（`push-blog.sh --all`）表单与能力。** 统一启动下课程文件改动走管理页「发布」工作区：勾选、看差异、隔离副本校验、提交推送与重试。
- **git 状态**：`GET /api/git-status` 用 `git status --porcelain=v1 -z` 的原始输出解析（不 `strip`）：保留状态码前导空格；空格、引号（以及 -z 下不转义的路径）与重命名目标路径都能正确返回，首行不再丢第一个字符。
- `启动 ITERLIGHT Studio.bat` 不会自动改 `--preview-port` 或写任何课程数据；`server.py` 启动时把 stdout / stderr 重配为 UTF-8，避免 Windows 下 stdout 被重定向到管道时打印 `▸` 触发 GBK `UnicodeEncodeError`。
- 课程数据层测试的夹具按仓库当前课程库复制全部 `data/textbooks/*.yaml` 与 `docs/course-collection/manifests/*.yaml`，并断言按课程 id 取摘要，不再假设在架只有一门课。

## 它管什么

- **课程目录**：左侧课程列表来自 `data/course-catalog.yaml`；新建草稿课程、编辑名称/学科/介绍/状态。
- **资源组织**：编辑资源分组标题、顺序与显示条件；编辑每个资源的标题、说明、分组、状态、链接/主要读本标记；增删分组，上移下移，添加外部资料。已发布课程必须有且只有一个已发布的 `primary` reader（门禁会拒绝不合法的保存）。
- **读本与章节**：查看每个读本的章节与发布状态；新建草稿读本（空清单/来源）；有来源的读本下新增章节草稿；点击章节进入编辑器。
- **章节编辑**：标题、摘要、Markdown 正文。支持 `.md/.mdx` 导入与只读 `.zip` 选篇（仅在内存中解析，拒绝路径穿越；单文件 2 MB、ZIP 8 MB、总计 12 MB 的上限由服务端检查）。
- **PDF 出版**：在课程的「PDF 出版」页选择 CourseForge 课程库与课程 ID，调用 `courseforge build <id>`（不绕过它的权利、审阅与构建门禁）；构建成功后读取 `builds/latest.json` 的 PDF，复制到 `static/downloads/courses/`，登记/更新该课程的 `kind: download` 资源，并跑导出门禁。默认把资源置为 `reviewing`（需人工勾选确认后才置为 `published`）。替换已有下载资源时保留资源 id、分组、标题与说明（可修改）；没有下载资源时创建 `<course-id>-pdf`。每次替换都备份并失败回滚。
- **保存与发布**：保存章节可选择「草稿」或「审阅中」；保存为审阅中会写清单 `in_review/not_published`，任何修改都使旧审校失效。发布必须勾选三项复核确认，写 `approved/passed/published`。发布只改本地文件；公开站点仍需“修改与发布”中显式推送。
- **校验**：快速校验 = `export_manifest.py --check` + `check_textbooks.mjs --no-site --no-math --no-self-test`；完整校验再调用 `scripts/push-blog.sh --validate-only`。错误输出原样显示。
- **修改与发布**：显示 git 状态；只允许课程路径（`data/course-catalog.yaml`、`data/textbooks/`、`course-chapters/`、`docs/course-collection/`、`static/downloads/courses/`）。存在范围外改动时拒绝发布，需先在常规工作流中提交或处理。发布调用 `scripts/push-blog.sh --all "<message>"`（校验 → 构建 → 提交 → 推送 → CI 复核）。
- **本地预览（独立旧入口）**：内嵌启动 `hugo server`（默认 1317），右侧 iframe 显示**已保存**的页面；未保存的编辑器内容不会出现在预览。首次打开可能需要几秒；预览未运行时右侧有“启动本地预览”按钮。带预览的独立入口网格为 `226px | 主区 | minmax(320px, 31vw)`（1440×900 实测主区 768px、预览 446px，原主区 669px）；顶栏「收起预览 / 展开预览」可逆收起（预览栏内 × 收起后也由该顶栏按钮恢复，iframe 不重载；≤1000px 不显示内嵌预览与切换按钮）。统一 Studio 中此栏由管理页提供（见上），子页不重复；C1 实测管理页真实预览（预览端口 1333，`hugo server --renderToMemory`）跟随当前章节与「预览读本」路径，编辑后正确标「未含未保存改动」，确认丢弃离开后恢复已保存徽标（证据 `work/iterlight-2.8/evidence/c1-real-preview.*`）。Hugo 的实时重载可能让 iframe 在重建时短暂 404，这属于预览时序，不是构建失败。
- **备份与回滚**：每次写文件前把涉及文件复制到 `.course-studio/backups/<id>/`，保存失败（校验器非零退出或版本冲突）自动恢复；备份目录与预览日志在 `.gitignore` 中被忽略。写操作使用版本哈希（catalog 的 `version`、章节的 `bodyVersion`/`metaVersion`），外部改动后旧页面保存会被 409 拒绝。写文件为原子替换。

数据模型与门禁细节见 [课程内容模型](course-collection/content-model.md)。

## 编辑器：源码 + 值安全的即时排版

章节编辑器有两个工作模式：

1. **Markdown 源码**：原生 `<textarea>`，对 Markdown、Hugo 短代码、LaTeX 公式与 fenced code 完全透明。所有保存最终都由代码读取完整 Markdown 文本，经同一服务端门禁后写回同一文件。
2. **即时排版**（界面上的「图文编辑」）：vendor 入 `tools/course-studio/ui/vendor/openmarkdown/openmarkdown-editor.browser.js` 的 `@openmarkdown-dev/editor@0.2.2`（MIT，构建文件 SHA-256 `a0d16ca8d254d9ca40b9fc83e8b1f75246e3d9057654a67cc12757af1a63d117`）。只从 `editor.getDoc()` 读回文本，不解析 DOM，不做自动格式化或自动保存；关闭/切换时调用 `destroy()`。编辑后仍必须在源码/预览中按站点实际构建验收。
   - **它不是块级 WYSIWYG**：`{{< … >}}` 短代码、`::: {.theorem}` fenced div、`<!-- courseforge:… -->` 注释在即时排版里可能按源码显示；公式渲染依赖排版。真正渲染的语义块、题解、编号与交叉引用以右侧站点预览为准。
   - 选型依据在过程区 `work/course-refactor-20261221/editor-eval/README.md`（本轮比较 Vditor、Milkdown/Crepe、TOAST UI、OpenMarkdown；前几者的 WYSIWYG 在打开或切换时会改写 fenced div、公式标签、表格或末尾空行，不能用于值为先的保存链）。OpenMarkdown 仍很年轻（0.2.2），所以保留 textarea 回退；升级任何版本前必须重跑同一 round-trip 夹具与保存门禁。
   - `configureEditorEnvironment({language:'zh'})` 与 `resolveImage` 已接入；不引 CDN，全部资源本地。
- 保存时服务端再次做权威校验：`export_manifest.py`、`check_textbooks`（课程门禁）。**服务端校验不替代学术复核**：保存通过只说明格式、状态、哈希一致，不代表数学或翻译正确。
- 状态机：保存章节 → `translation.status: in_review`、`publication.status: not_published`、`translation.manuscript_sha256` 更新、三向审校字段撤回；发布 → `approved` + 三向 passed + `published`。新章节从 `sources` 继承来源，只写 `draft`。草稿/审阅中章节不进入公开页面或搜索。
- 知识卡片：知识库只收录用户明确确认的个人笔记块，由 `tools/knowledge/kb.mjs confirm/sync` 从 `data/knowledge-registry.json` 编译 `data/notebook.json`、`data/concepts.json`；本控制台不编辑知识库，也不在章节保存时自动生成词条或填充概念。`data/concepts.json` 非空时，构建期 `tools/knowledge/gen-links.mjs` 在相关读本的**首个合理正文位置**生成 `.concept-inline`（每章每词条至多一处，避开标题/学习目标/练习/代码/公式等）；点击打开原生卡片，Esc 关闭后保持滚动位置。详见课程维护说明的「个人知识库」。

## API 摘要

所有写请求必须带 `Content-Type: application/json` 与头 `X-Course-Studio: 1`（服务端拒绝跨站表单式写入）。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/overview` | 课程摘要、预览状态、可选题材；`publishDisabled` 反映服务端是否带 `--disable-publish` |
| GET | `/api/course?id=` | 课程设置、读本、章节清单/状态 |
| GET | `/api/chapter?reader=&slug=` | 章节正文、版本哈希、清单状态 |
| GET | `/api/git-status` | 工作区改动与可发布性 |
| GET | `/api/preview/status` | Hugo server 预览状态 |
| GET | `/api/pdf/options?course=` | CourseForge 检查、课程库与课程列表、本机上次选择（忽略在 `.course-studio/`） |
| GET | `/api/validate?level=source|full` | 运行门禁并返回各步输出 |
| POST | `/api/course/new`、`/api/course/save` | 新建草稿 / 保存课程设置与资源（带 expected_version） |
| POST | `/api/reader/new` | 新建草稿读本（骨架，无来源、不可直接发布） |
| POST | `/api/chapter/new`、`/api/chapter/save`、`/api/chapter/publish` | 新建章节草稿 / 保存 / 发布（带版本与确认） |
| POST | `/api/import` | 解析 `.md/.mdx/.zip` 导入文本 |
| POST | `/api/preview/start` | 启动内嵌 Hugo 预览 |
| POST | `/api/publish` | 校验并发布课程路径（带 `confirm:true`、提交说明） |
| POST | `/api/pdf/build` | 调 CourseForge build 并登记 PDF（`courseId`、`library`、`courseforgeCourse`、`title`、`description`、`publish`）；可能需要数分钟 |

测试：

```powershell
cd my-blog
python tools/course-studio/test_store.py        # 20 个数据层/回滚/发布/PDF 登记、课程日期作用域与 git status 回归测试，在临时副本上跑真实门禁
python tools/course-studio/test_ui.py           # 10 个静态 UI 契约测试（2.6 嵌入/单滚动/短视口 + 2.8 C1 信息层级/错误/校验摘要）
python -X utf8 tools/test_content_pipeline.py
python tools/admin/test/test_course_shortcuts.py
```

浏览器验收脚本、截图与日志：2.6 在过程区 `work/iterlight-2.6/course-studio/`（`README.md` 为证据索引：真实 1416/1414 只读走查、隔离副本写入流程、带 Hugo 预览的独立入口）；历史 2.5 在 `work/course-refactor-20261221/`（均不属于站点产物）。2.8 C1 的审查在 `work/iterlight-2.8/reviews/C1-studio.md`，只读交互/隔离写入/真实预览证据为 `work/iterlight-2.8/evidence/c1-*`，前后截图在 `work/iterlight-2.8/screenshots/c1-before/` 与 `c1-after/`，脚本为 `work/iterlight-2.8/scripts/c1-*.cjs`。

## 边界与当前限制

- 没有用户账号与云端数据库；这是个人/本机工作台。多用户或远程部署需要另行设计认证与锁（当前仅绑定 loopback）。
- 发布只对**课程范围**路径自动处理；模板、脚本、样式、文档等工程改动请在普通 git 流程中先提交，再在 Studio 里发布课程内容。
- 章节目录当前按公开读本中的 `chapters` 顺序；清单中未写入读本的单元只读列出。
- 新建读本只是合法草稿骨架；补来源、权利证据、审阅与发布须按课程内容规范完成。不能在来源未核时用 Studio 强制公开。
- PDF 生成需要本机有相邻的 `courseforge` 仓库（或设 `COURSEFORGE_HOME`/`COURSEFORGE_LIBRARY`）并具备其构建工具链（Pandoc、XeLaTeX、字体）。控制台只调用其 `build`，不会替它完成来源研究、翻译、审阅或批准。首次使用需在表单里选课程库与 CourseForge 课程 ID；上次选择只存在本机 `.course-studio/pdf-targets.json`。
- 一个课程当前只有一个 PDF 下载槽：若已有站内 `kind: download` 资源就替换它并沿用已有路径；没有则创建 `<course-id>-pdf`。不支持单章 PDF 或多 PDF 附件列表，也不在服务端生成 PDF 缩略图/逐页预览——仍需打开产物检查。一次构建需 1–3 分钟，是同步本地请求；期间别关服务或刷新页面。
- 本轮没有新增或修改公开站点的 AI 接口；工作台不发任何 AI 请求。
