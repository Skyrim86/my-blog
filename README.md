# 行间学社 · ITERLIGHT · 迭光

Skyrim 的个人学社与技术博客，公开地址：<https://skyrim86.github.io/my-blog/>。

把喜欢的颜色、人物和问题放在一起。课程做成有出处、有编校的读本；手记留下学习现场；工坊收好项目与源码；字句之外的页边，住着原创的司昼朝凪澪与司夜塞莱斯特。

## 这里有什么

- **课程**：Penn State STAT 501《Regression Methods》与 STAT 510《Applied Time Series Analysis》两套中文读本，共 31 个公开读本单元（回归分析 18 单元：13 课 + 3 专题 + 2 附录；时间序列分析 13 章）。课程目录与读本结构以 schema v2 的 `data/course-catalog.yaml` 为准，编辑顺序与短摘要在 `data/course-editorial.yaml`，章节正文在 `course-chapters/`，发布范围以已审校清单为准。见[课程内容模型](docs/course-collection/content-model.md)。
- **手记**：学习时的疑问、做东西时的取舍与随笔；没有文章时如实留白，不用假稿撑门面。
- **工坊**：CMC2026 的数学建模档案，以及这个博客自身的工程档案。
- **学社别册 / 关于**：品牌、两位主持者、建筑房间与版权页；现行视觉规范见 [`docs/ITERLIGHT-Visual-Identity-and-Design-System.md`](docs/ITERLIGHT-Visual-Identity-and-Design-System.md)，2.3 实施与验收见 [`docs/ITERLIGHT-2.3-Acceptance-Report.md`](docs/ITERLIGHT-2.3-Acceptance-Report.md)，2.2 记录见 [`docs/ITERLIGHT-2.2-Acceptance-Report.md`](docs/ITERLIGHT-2.2-Acceptance-Report.md)，第二轮基线见 [`docs/ITERLIGHT-Implementation-and-Acceptance-Report.md`](docs/ITERLIGHT-Implementation-and-Acceptance-Report.md)。旧 [`docs/interlinear.md`](docs/interlinear.md) 只作历史回看。
- **收藏馆**：正式馆藏尚未启用。空态不虚构数量、不加载破图；卡面、清单与 3D 机制保留，真实数据就绪后由原本的清单驱动。

## 写作与发布

日常打开 **ITERLIGHT Studio（本地编辑与出版工作空间）**：Windows 双击仓库根目录的 **`启动 ITERLIGHT Studio.bat`**，或运行 `node tools/studio/launch.mjs`，然后访问 <http://127.0.0.1:1414/>。统一启动器会一并拉起管理页（Node，`127.0.0.1:1414`）与课程工作台（Python，`127.0.0.1:1416`），等两边 `/api/ping`、`/api/overview` 就绪后打开管理页；只监听本机，端口被占用或同仓库已有管理实例时直接报错退出。可选参数：`--no-open`、`--no-preview`、`--admin-port N`、`--course-port N`（或 `STUDIO_ADMIN_PORT` / `STUDIO_COURSE_PORT`）。旧的 `启动管理页.bat`、`启动课程工作台.bat` 仍然可用。

- **案头 / 文稿 / 发布**：新建九种内容（仍调 `scripts/new-content.sh`，front matter 来自 `archetypes/`）、按文件编辑（版本化保存、浏览器暂存、409 冲突保留、拖入 Markdown 与图片、旧版正文查看）、审阅差异后发布（已审阅范围、隔离副本校验、重试与 CI 复核、本机源码快照）。课程工作台的课程改动也在这个「发布」工作区统一提交推送。
- **课程**：管理页内直接嵌入 Course Studio（<http://127.0.0.1:1416/?embed=1>，用 `COURSE_STUDIO_URL` 可改）：课程目录、资源分组、读本、章节编辑（Markdown 源码 / OpenMarkdown「图文编辑」）、校验、PDF 出版。嵌入时隐藏它自己的顶栏与侧栏、主题跟随管理页；它自己的直接 `--all` 发布按钮在嵌入 / 统一启动下停用（`--disable-publish` 同时在服务端拒绝 `POST /api/publish`），发布统一回管理页「发布」。独立启动的课程工作台仍保留原来的校验与发布。
- **知识确认**：个人知识库的唯一写入口，调用 `tools/knowledge/kb.mjs`：列出 vault 里可确认的笔记块（标题、来源、正文），填稳定标识与你本人的确认原话后 `confirm`；列出已确认词条（来源、别名、确认人 / 时间 / 原话），可移除确认、运行 `sync` 与 `check`。旧版「旧版笔记 / 旧版知识库」面板默认停用写入（接口返回 `410`，后台笔记自动同步也关闭），只有显式 `ADMIN_LEGACY_KB=1` 才恢复旧直写。
- **库务 / 体检**：收藏库、卡片库、昼夜歌单与体检（快检 / 全检，结果可定位到行）保持原能力；空清单的库务模块标「未启用」。
- **外观**：ITERLIGHT Studio 用公开站同源的暖纸 `#F4F0E7` / 墨 `#101118` / 电光蓝 `#1F3BFF` / 粉 `#FF3F83` / 酸绿 `#DFFF3F` 与夜间深紫墨 `#0B0822`；管理页可切日间 / 夜间，嵌入的课程工作台跟随；不加载外部字体、图片或 CDN。

单独维护课程目录、资源分组、读本与章节时，仍可双击 **`启动课程工作台.bat`** 或运行 `python tools/course-studio/server.py`（<http://127.0.0.1:1416>）。它直接读写 schema v2 文件，保存前备份、写后过课程门禁、失败回滚；独立模式仍带自己的 Hugo 预览。细节见 [`docs/course-studio.md`](docs/course-studio.md)；管理页（现 ITERLIGHT Studio 外壳）见 [`docs/admin.md`](docs/admin.md)。

```bash
node tools/studio/launch.mjs         # ITERLIGHT Studio：管理页 1414 + 课程工作台 1416
node tools/studio/launch.mjs --no-open --no-preview   # 不开浏览器 / 不启动 Hugo 预览
bash tools/admin/start.sh            # 只启动管理页（旧入口，仍可用）
bash scripts/preview.sh              # 纯本地预览（含草稿）http://localhost:1313/my-blog/
hugo --minify --gc --cleanDestinationDir
bash scripts/push-blog.sh --validate-only # 只校验、构建，不提交
bash scripts/push-blog.sh --all "feat: 说明" # 明确确认全收工作区后：校验 → 构建 → 提交 → 推送
node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs   # 管理页 + 统一启动器测试
python tools/course-studio/test_store.py                               # 课程工作台数据层测试（临时副本）
```

`push-blog.sh` 默认不再替人吞掉整个脏工作区：先核对改动，再选择 ITERLIGHT Studio 的已审阅发布，或在确认全部改动都属于本次提交时显式加 `--all`。推送前本地验收与 CI 校验复用同一份清单；不要只为了变绿删掉门禁。

## 技术与约定

Hugo **0.165.0** extended + vendored PaperMod（不改主题源码，走 hook 与登记的模板覆盖）→ GitHub Actions 校验构建 → GitHub Pages。数学公式在构建期用自托管 KaTeX 排成 HTML；前端无运行时框架、无外部字体 CDN、无构建步骤的管理页只用 Node 内建模块。现行公开装帧是 **ITERLIGHT · 迭光**：`layouts/_partials/iterlight-*.html` 公共壳 + `assets/css/iterlight/*` 按页拆包；旧功能页用 `assets/css/interlinear.css` 兼容层接到同一 token。规范在 [`docs/ITERLIGHT-Visual-Identity-and-Design-System.md`](docs/ITERLIGHT-Visual-Identity-and-Design-System.md)。

改内容前先读 [`AGENTS.md`](AGENTS.md) 与 [`docs/content.md`](docs/content.md)：手写 front matter、手删内容或绕过脚手架都会让事实源漂移。指定主题内的角色原案、课程来源与设计决定，分别见 `docs/interlinear.md`、`docs/course-collection/` 与 `work/` 过程区。若发现文档与实现不一致，以现行源码 + 当轮真实构建证据为准，并顺手修正文档。
