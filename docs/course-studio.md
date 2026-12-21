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

## 它管什么

- **课程目录**：左侧课程列表来自 `data/course-catalog.yaml`；新建草稿课程、编辑名称/学科/介绍/状态。
- **资源组织**：编辑资源分组标题、顺序与显示条件；编辑每个资源的标题、说明、分组、状态、链接/主要读本标记；增删分组，上移下移，添加外部资料。已发布课程必须有且只有一个已发布的 `primary` reader（门禁会拒绝不合法的保存）。
- **读本与章节**：查看每个读本的章节与发布状态；新建草稿读本（空清单/来源）；有来源的读本下新增章节草稿；点击章节进入编辑器。
- **章节编辑**：标题、摘要、Markdown 正文。支持 `.md/.mdx` 导入与只读 `.zip` 选篇（仅在内存中解析，拒绝路径穿越；单文件 2 MB、ZIP 8 MB、总计 12 MB 的上限由服务端检查）。
- **保存与发布**：保存章节可选择「草稿」或「审阅中」；保存为审阅中会写清单 `in_review/not_published`，任何修改都使旧审校失效。发布必须勾选三项复核确认，写 `approved/passed/published`。发布只改本地文件；公开站点仍需“修改与发布”中显式推送。
- **校验**：快速校验 = `export_manifest.py --check` + `check_textbooks.mjs --no-site --no-math --no-self-test`；完整校验再调用 `scripts/push-blog.sh --validate-only`。错误输出原样显示。
- **修改与发布**：显示 git 状态；只允许课程路径（`data/course-catalog.yaml`、`data/textbooks/`、`course-chapters/`、`docs/course-collection/`、`static/downloads/courses/`）。存在范围外改动时拒绝发布，需先在常规工作流中提交或处理。发布调用 `scripts/push-blog.sh --all "<message>"`（校验 → 构建 → 提交 → 推送 → CI 复核）。
- **本地预览**：内嵌启动 `hugo server`（默认 1317），右侧 iframe 显示**已保存**的页面；未保存的编辑器内容不会出现在预览。首次打开可能需要几秒；预览未运行时右侧有“启动本地预览”按钮。Hugo 的实时重载可能让 iframe 在重建时短暂 404，这属于预览时序，不是构建失败。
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
- 知识卡片：本轮不新增强制概念提取/自动插入；`reader-block` 的 `title` 仍可触发既有 glossary 术语弹卡，章节编辑不会自动改动术语表。

## API 摘要

所有写请求必须带 `Content-Type: application/json` 与头 `X-Course-Studio: 1`（服务端拒绝跨站表单式写入）。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/overview` | 课程摘要、预览状态、可选题材 |
| GET | `/api/course?id=` | 课程设置、读本、章节清单/状态 |
| GET | `/api/chapter?reader=&slug=` | 章节正文、版本哈希、清单状态 |
| GET | `/api/git-status` | 工作区改动与可发布性 |
| GET | `/api/preview/status` | Hugo server 预览状态 |
| GET | `/api/validate?level=source|full` | 运行门禁并返回各步输出 |
| POST | `/api/course/new`、`/api/course/save` | 新建草稿 / 保存课程设置与资源（带 expected_version） |
| POST | `/api/reader/new` | 新建草稿读本（骨架，无来源、不可直接发布） |
| POST | `/api/chapter/new`、`/api/chapter/save`、`/api/chapter/publish` | 新建章节草稿 / 保存 / 发布（带版本与确认） |
| POST | `/api/import` | 解析 `.md/.mdx/.zip` 导入文本 |
| POST | `/api/preview/start` | 启动内嵌 Hugo 预览 |
| POST | `/api/publish` | 校验并发布课程路径（带 `confirm:true`、提交说明） |

测试：

```powershell
cd my-blog
python tools/course-studio/test_store.py        # 6 个数据层/回滚/发布测试，在临时副本上跑真实门禁
python -X utf8 tools/test_content_pipeline.py
python tools/admin/test/test_course_shortcuts.py
```

浏览器验收脚本、截图与日志在过程区 `work/course-refactor-20261221/`（不属于站点产物）。

## 边界与当前限制

- 没有用户账号与云端数据库；这是个人/本机工作台。多用户或远程部署需要另行设计认证与锁（当前仅绑定 loopback）。
- 发布只对**课程范围**路径自动处理；模板、脚本、样式、文档等工程改动请在普通 git 流程中先提交，再在 Studio 里发布课程内容。
- 章节目录当前按公开读本中的 `chapters` 顺序；清单中未写入读本的单元只读列出。
- 新建读本只是合法草稿骨架；补来源、权利证据、审阅与发布须按课程内容规范完成。不能在来源未核时用 Studio 强制公开。
- PDF 生成按钮/自动 PDF 流程尚未接入本控制台；`kind: download` 资源已可编辑与校验。完整教材 PDF 由 CourseForge 的通过链生成（见该仓库 `docs/build-release.md`），发布文件放 `static/downloads/courses/` 后在此登记。
- 本轮没有新增或修改公开站点的 AI 接口；工作台不发任何 AI 请求。
