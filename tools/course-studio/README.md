# Course Studio（课程工作台）

本地维护课程目录、读本与章节的轻量控制台。**仅本地使用，不会进入 Hugo 公开构建。**

```powershell
python tools/course-studio/server.py            # http://127.0.0.1:1416
```

需要 Python 3.10+、PyYAML；预览/完整校验需要 `hugo`、`node` 与 `bash`（Git for Windows；可用 `COURSE_STUDIO_BASH` 指定）。也可双击仓库根目录 `启动课程工作台.bat`。

## ITERLIGHT Studio 嵌入（2026-12-22 起）

仓库根目录 `启动 ITERLIGHT Studio.bat`（`node tools/studio/launch.mjs`）会以 `--no-preview --no-browser --disable-publish`（`PYTHONUTF8=1`）启动本服务；管理页「课程」工作区用 iframe 加载 `/?embed=1&theme=light|dark`。嵌入时本页隐藏自己的顶栏 / 侧栏，主题跟随管理页，发布改为「发布统一走 ITERLIGHT Studio 管理页」只读说明（`POST /api/publish` 返回 `403 PUBLISH_DISABLED`）。独立运行本命令或旧 `.bat` 时不带 `--disable-publish`，原有预览与课程发布流程不变。`ui/course-studio.css` 支持 `html[data-theme="dark"]`，令牌与公开站 ITERLIGHT 同源。

2026-12-23（2.6）起，嵌入外壳收敛为**一条 40px 上下文栏 `#embedBar`**（不再由 JS 注入旧的「← 课程库 / 课程工作台 · 嵌入 ITERLIGHT Studio」标题条）：左侧「课程」下拉切换「全部课程」与各课程；在课程/章节视图显示「信息 / 资源 / 读本 / PDF」子视图（与课程页内 tabs 同步、激活态一致）；右侧「校验 / 发布」。嵌入时课程页的重复页头与大标题收为紧凑行，课程介绍在非「信息」页不再重复出现；章节编辑隐藏与「章节标题」输入框重复的大 H2，编辑工具栏吸顶，并默认在 iframe 高度 < 660px 时把「标题与简介」收进 `<details>` 摘要（独立入口仍默认展开）。

- **单一滚动区**：`html.embed` 下 `#app` 为 `100dvh` flex 列、`html/body` 不滚动，唯一滚动容器是 `.main`；内嵌页面不再出现自己的预览栏（`embed-no-preview`）。所有断点按**实际 iframe 宽度**（实测 892 / 760 / 364px）调过：表单在 ≥460px 恢复两列、窄于此改单列，无内部横向滚动。
- **新标签打开**仍打开 `?embed=1&theme=…` 的嵌入外壳：同样的上下文栏；若服务未开预览（如统一启动器的 `--no-preview`），子页隐藏无效预览列（`embed-preview-off`）而不是留空白列；若以带预览的独立服务打开则可继续用自身预览。
- **主题**仍由 `?theme=` / 父页 `postMessage({ type: 'iterlight-theme', theme })` 驱动，切换不重载 iframe（保留未保存编辑）。
- **独立入口**：`--no-preview` 时整列无效预览隐藏，主区占满（1440 宽下 1214px，原 669px）；带预览时保持「编辑 + 真实预览」双栏，网格为 `226px | 主区 | minmax(320px, 31vw)`（1440 下主区 768px、预览 446px，原主区 669px），顶栏「收起预览 / 展开预览」可逆收起（预览栏内旧 × 按钮收起后也由顶栏按钮恢复；iframe 不重载）。≤1000px 时独立入口不显示内嵌预览列与顶栏切换按钮。

## 文件

| 文件 | 职责 |
| --- | --- |
| `server.py` | `ThreadingHTTPServer`：只绑定 `127.0.0.1`，提供静态 UI 与本地 JSON API；写请求需 `X-Course-Studio: 1`；内嵌 Hugo 预览（默认 1317）；PDF 出版路由调用相邻 CourseForge。 |
| `studio_store.py` | 数据层：读写 `data/course-catalog.yaml`、`data/textbooks/<reader>.yaml`、`course-chapters/<reader>/<slug>.md`、章节清单；版本哈希、备份、门禁与回滚；`register_pdf` 替换 PDF 并登记下载资源。 |
| `ui/index.html` / `ui/course-studio.css` / `ui/course-studio.js` | 无构建步骤的原生 ES module 界面：嵌入上下文栏 `#embedBar`、课程目录、课程信息/资源/读本/PDF 出版、章节编辑（吸顶工具栏、可折叠标题/简介）、即时排版、预览（独立入口可逆收起）、校验、发布。 |
| `ui/vendor/openmarkdown/` | 固定版本 `@openmarkdown-dev/editor@0.2.2` 浏览器构建 + LICENSE；**不要**用 CDN 或自动升级。 |
| `ui/favicon.svg` | 本地工作台图标。 |
| `test_store.py` | 数据层测试：在临时副本上真实执行 `export_manifest.py` / `check_textbooks.mjs`，覆盖保存、版本冲突、审校撤回、发布、回滚、新读本/新章与 PDF 登记。 |
| `test_ui.py` | 2.6 UI 契约静态测试：嵌入单一上下文栏/旧 `#embedNav` 已移除、单一滚动区、短嵌入视口折叠元数据、可逆预览收起、发布锁与既有 postMessage 桥接字符串仍在（7 项，无需浏览器）。 |
| `.course-studio/`（运行时） | 备份、预览日志；已加入 `.gitignore`，不要提交。 |

## 数据规则摘要

- 保存课程：必须带 `expected_version`；已发布课程写后除 `export_manifest` 外还会跑 `check_textbooks`，保证不能通过把不完整的新读本设为 published 绕过内容门禁。失败恢复原目录与快照。
- 保存章节：必须带 `bodyVersion` 与 `metaVersion`；保存正文/标题/摘要会更新清单哈希并把 `translation` 撤回 `in_review`、`publication` 撤回 `not_published`，三向审校回到未审。`mode` 仅 `draft` 或 `reviewing`。
- 发布章节：`confirm_review: true` 且版本匹配，并先通过 2.7 返工版 `course-quality-v2` 门禁（可信政策的试点身份/范围、正文+引用资产+来源内容指纹、三向报告/问题台账、必需技术检查与交付物、独立所有者批准）；2.6 旧章节只有仍等于 legacy 基线哈希才可沿用兼容。通过后才写 `approved` / `fidelity|mathematics|language = passed` / `published`，再跑门禁。`confirm_review` 单独不再能把改过的旧稿或新章节标成通过；发布不代替人工复核。契约见 `docs/course-collection/quality-gate.md`。
- 新课程初始 `draft`、`resources: []`；新读本生成 book 与 manifest 骨架（`sources: []`），不能直接发布；有来源的读本才能新增章节。
- PDF 出版（`POST /api/pdf/build`）：只调用 CourseForge 的 `build`（其门禁先通过），读 `builds/latest.json`，把 PDF 复制到 `static/downloads/courses/` 并登记为下载资源；默认 `reviewing`，勾选确认后才 `published`。需 CourseForge 仓库与工具链；不代替内容审阅。详见 `docs/course-studio.md`。
- 发布站点只接受课程路径改动，并调用 `scripts/push-blog.sh --all <message>`。范围外工程改动会阻止发布。

完整字段与门禁见 [`docs/course-collection/content-model.md`](../../docs/course-collection/content-model.md)，使用说明与设计边界见 [`docs/course-studio.md`](../../docs/course-studio.md)。

## 编辑器选择

源码模式是可靠回退；「图文编辑」是 OpenMarkdown 的**值安全即时排版**，不是会改写自定义语法的块级 WYSIWYG。任何修改最终都经 `getDoc()` 取全文、由服务端校验后写回。不要为了“更像所见即所得”换入会在打开或切换时重排公式/div/表格的编辑器；评估证据在过程区 `work/course-refactor-20261221/editor-eval/README.md`。升级 vendor 前重跑该目录的 round-trip 夹具并核对 SHA-256。

## 测试

```powershell
python tools/course-studio/test_store.py
python tools/course-studio/test_ui.py
```

在仓库根运行完整门禁用 `bash scripts/push-blog.sh --validate-only`（Windows 下可直接调用 `D:\DevEnv\toolchains\Git\bin\bash.exe`）。`test_store.py` 只读取仓库当前课程作为夹具，在临时目录执行，不改真实数据。

2.6 的真实浏览器验收脚本、截图与日志在过程区 `work/iterlight-2.6/course-studio/`（`README.md` 为证据索引）：`scripts/interactive.cjs` 对真实 1416/1414 只读走查，`scripts/run-isolated-ui-test.ps1` 在临时副本 + 独立 loopback 端口验证写入流程，`scripts/preview-test.cjs` 在隔离副本验证带 Hugo 预览的独立入口。
