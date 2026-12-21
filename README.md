# 行间学社 · ITERLIGHT · 迭光

Skyrim 的个人学社与技术博客，公开地址：<https://skyrim86.github.io/my-blog/>。

把喜欢的颜色、人物和问题放在一起。课程做成有出处、有编校的读本；手记留下学习现场；工坊收好项目与源码；字句之外的页边，住着原创的司昼朝凪澪与司夜塞莱斯特。

## 这里有什么

- **课程 / 回归分析**：Penn State STAT 501《Regression Methods》中文读本。课程目录与多读本结构以 schema v2 的 `data/course-catalog.yaml` 为准，章节正文在 `course-chapters/`，发布范围以已审校清单为准；当前 4 / 18 个单元公开。见[课程内容模型](docs/course-collection/content-model.md)。
- **手记**：学习时的疑问、做东西时的取舍与随笔；没有文章时如实留白，不用假稿撑门面。
- **工坊**：CMC2026 的数学建模档案，以及这个博客自身的工程档案。
- **学社别册 / 关于**：品牌、两位主持者、建筑房间与版权页；现行视觉规范见 [`docs/ITERLIGHT-Visual-Identity-and-Design-System.md`](docs/ITERLIGHT-Visual-Identity-and-Design-System.md)，实施与验收见 [`docs/ITERLIGHT-Implementation-and-Acceptance-Report.md`](docs/ITERLIGHT-Implementation-and-Acceptance-Report.md)。旧 [`docs/interlinear.md`](docs/interlinear.md) 只作历史回看。
- **收藏馆**：正式馆藏尚未启用。空态不虚构数量、不加载破图；卡面、清单与 3D 机制保留，真实数据就绪后由原本的清单驱动。

## 写作与发布

日常写作打开仓库里的本地校勘台（Windows 双击 **`启动管理页.bat`**，或 `bash tools/admin/start.sh`）。它是零前端依赖的本地 Node 服务，由 **案头 / 文稿 / 发布 / 库务** 四个工作区和常驻体检状态组成；新口令、Markdown 工具条、保存版本检查、浏览器暂存、409 冲突保留、已保存版本的预览、审阅范围发布和快照恢复都在里面。界面细节见 [`docs/admin.md`](docs/admin.md)。

维护课程目录、资源分组、读本与章节用**课程工作台**（Windows 双击 **`启动课程工作台.bat`**，或 `python tools/course-studio/server.py`，本地 <http://127.0.0.1:1416>）。它直接读写 schema v2 文件，保存前备份、写后过课程门禁，失败回滚；内置 Hugo 预览，编辑章节时可选择 Markdown 源码或 OpenMarkdown 即时排版（值安全，不是会改写自定义语法的块级 WYSIWYG）。它只监听本机，不进入公开构建。见 [`docs/course-studio.md`](docs/course-studio.md)。

```bash
bash tools/admin/start.sh            # 本地校勘台（推荐日常写作）
bash scripts/preview.sh              # 纯本地预览（含草稿）http://localhost:1313/my-blog/
hugo --minify --gc --cleanDestinationDir
bash scripts/push-blog.sh --validate-only # 只校验、构建，不提交
bash scripts/push-blog.sh --all "feat: 说明" # 明确确认全收工作区后：校验 → 构建 → 提交 → 推送
```

`push-blog.sh` 默认不再替人吞掉整个脏工作区：先核对改动，再选择校勘台的已审阅发布，或在确认全部改动都属于本次提交时显式加 `--all`。推送前本地验收与 CI 校验复用同一份清单；不要只为了变绿删掉门禁。

## 技术与约定

Hugo **0.165.0** extended + vendored PaperMod（不改主题源码，走 hook 与登记的模板覆盖）→ GitHub Actions 校验构建 → GitHub Pages。数学公式在构建期用自托管 KaTeX 排成 HTML；前端无运行时框架、无外部字体 CDN、无构建步骤的管理页只用 Node 内建模块。现行公开装帧是 **ITERLIGHT · 迭光**：`layouts/_partials/iterlight-*.html` 公共壳 + `assets/css/iterlight/*` 按页拆包；旧功能页用 `assets/css/interlinear.css` 兼容层接到同一 token。规范在 [`docs/ITERLIGHT-Visual-Identity-and-Design-System.md`](docs/ITERLIGHT-Visual-Identity-and-Design-System.md)。

改内容前先读 [`AGENTS.md`](AGENTS.md) 与 [`docs/content.md`](docs/content.md)：手写 front matter、手删内容或绕过脚手架都会让事实源漂移。指定主题内的角色原案、课程来源与设计决定，分别见 `docs/interlinear.md`、`docs/course-collection/` 与 `work/` 过程区。若发现文档与实现不一致，以现行源码 + 当轮真实构建证据为准，并顺手修正文档。
