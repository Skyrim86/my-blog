# 课程模块维护说明（2026-12-17 起）

> **在架范围：只保留回归分析（`regression-analysis`）。** 2026-12-17 按用户决定，除回归分析外的课程目录条目、中文读本、旧 6.042J 读本、18.01SC 读本、线性代数样张和候选审核页均已下架。源文件副本在 `../work/备份/withdrawn-courses-2026-12-17/`，Git 历史仍可恢复；旧读本模板只留代码，不再有数据驱动它们出页。

## 单一事实来源

| 文件或入口 | 角色 |
| --- | --- |
| `data/course-catalog.yaml` | 在架课程的元数据（目前仅回归分析）。页面不会再列出不在该文件的课程。 |
| `data/textbooks/regression-analysis.yaml` | 唯一公开的读本正文；已发布章节数直接取 `chapters` 的长度。 |
| `docs/course-collection/manifests/regression-analysis.yaml` | 18 个单元的完整范围、原文定位、审校与发布状态。 |
| `layouts/_partials/course-progress.html` | **进度的唯一读取入口**：已上线数取公开读本，总数取 manifest；两者标记的 `published` 数不一致时构建直接失败。 |
| `content/courses/_content.gotmpl` | 只按在架目录与公开读本生成 `materials/` 和各章节页；主课程页继续使用手工宿主页。 |
| `data/course-catalog.yaml` 的 `reader` 字段 | 指向 `/courses/regression-analysis/`；新目录首页、课程主页与读本 CTA 都以它为准。 |

目录里不再手写“已上线 N / 18”或课程总数。`course-progress` 会从读本数据与清单算出：**4 / 18 个单元**，最近发布 2026-12-18。以后发布一个单元，只需要更新经审校的公开读本与 manifest；目录、课程页、搜索摘要会跟随变化。

## 页面与阅读能力

- `/courses/`：单课目录。显示课程简介、来源、已上线进度、最近发布日期、开始阅读和查看课程目录；浏览器已有续读记录时显示“继续上次阅读”。
- `/courses/regression-analysis/`：课程主页，来源与许可、发布状态、章节目录。
- `/courses/regression-analysis/<slug>/`：读本正文。侧栏有全书目录与随滚动高亮；底部有上一单元、下一单元与返回读本首页；正文页可搜索本读本（`/` 或 `Ctrl/⌘+K`）。
- `/courses/regression-analysis/materials/`：只保留来源、许可、官方入口和课程说明。
- 在 Aa 设置中可以切换整课与分节阅读。分节沿用正文二级标题和原有锚点，仅在屏幕上隐藏其他小节，打印与无 JS 阅读保留整课。课程首页默认折叠未发布范围，仅展示清单中的英文原题与编号，不生成链接。
- 浏览器只在 `localStorage['skyrim-course-progress-v1']` 保存最近读到的章节、小节及对应的分节位置，不上传。课程主页和单课目录据此显示“继续上次阅读”，链接到该章节的具体小节。若章节已下架或不在公开目录中，按钮保持隐藏。

## STAT 501 分课制作

使用 [生产规范](authoring.md) 和 [术语表](stat501-terms.yaml)。第 3 课起先在仓库外写独立 Markdown，再按 SHA-256 复核。优先采用已核准的中文表达，保留原意、论证、语气与结构。确认的错误就地加经复核的译者注，疑点记入[勘误档案](stat501-errata.md)。可用英文原图保留原件，翻译图题、图注与替代文字。

在仓库根运行下列命令，把 lesson-03 替换为目标单元。生产工具需要 Python 3.10+、PyYAML 和 beautifulsoup4。浏览器验收另需 Python Playwright 和 Edge，也可用 --channel chromium。工具只在本地制作时使用，不随页面加载。

1. `python tools/course-catalog/produce.py extract lesson-03` 校验快照及对应 HTML，以清单指定的原件为准。过程区 `提取结果/<id>/audit/` 保存正文片段、纯文本和带行号的结构清单。核对列表 start、每项末尾、图表与外链，勿以纯文本替代原件。
2. 在 `../work/课程制作/regression-analysis/译稿/<id>/<id>.md` 统稿（UTF-8 无 BOM、LF、空行分段）。图件核准后放在课程图片目录，保留原字节。运行 `python tools/course-catalog/produce.py snapshot lesson-03`。在 `审校/<id>/` 查看 current.json、术语命中、全文快照和修订差异。公式比对忽略空白、句末标点及少量排版差异，顺序与语义另由复核者对照。对齐清单适用于当前 STAT 501 HTML、管道表、三反引号代码及 reader-figure。遇到新结构先核对并扩展工具。
3. 按三方向独立复核各节，修改后重新生成快照并复验。总编核对报告后在该审校目录签录 approval.yaml。snapshot 为 current.json 完整内容，reviewed_base 为初审全文哈希，reviews 按 fidelity、mathematics、language 记录报告 file、sha256、status。终稿变化时 delta 用同样格式记录增量报告。sections 以节哈希为键逐一记录三方向结论。另填 title、description、date（引号日期）、assets、open_blockers。仅三向 passed、图件 ALLOWED 且无未决阻断项时可发布。脚本校验记录绑定，不能代替独立判断。
4. 更新 manifest 后运行 `python tools/course-catalog/produce.py export lesson-03`。只追加新单元，反向解析 YAML 核对所有原有数据和新正文。单元各自保留 published 日期。
5. 完成下列构建和检查。运行 `python tools/course-catalog/visual_qa.py lesson-03`，在过程区 `验证/<id>/local/` 检查截图和打印 PDF，另验外链、暗色对比、宽公式与表格。经仓库规定流程发布后加 `--live` 复查。浏览器脚本不上传审校材料。

## 更新一门在架课程

1. 新单元必须按 `docs/course-collection/authoring.md` 完成来源、翻译、独立复核与授权检查；不要为补齐进度自行编写教材。
2. 在 manifest 中把对应单元标为 `approved` / 三方向 `passed` / `published`，并绑定最终正文哈希。
3. 在 `data/textbooks/regression-analysis.yaml` 的 `chapters` 中按原顺序加入该单元。读取本与课程主页的进度会自动更新；无需改模板或手改数字。
4. 运行：

```bash
hugo --minify --gc --cleanDestinationDir
node scripts/check-course-catalog.mjs
node scripts/check-textbooks.mjs
node scripts/check-search.mjs
node scripts/check-links.mjs
```

课程目录校验会用 `tools/course-catalog/export_manifest.py` 生成两份内部清单；改过 `data/course-catalog.yaml` 后运行它同步：

```bash
python tools/course-catalog/export_manifest.py
python tools/course-catalog/export_manifest.py --check
```

## 新增或恢复课程

当前目录与渲染器按“有公开中文读本”的在架课程设计。恢复一门已下架课程时，应从 Git 历史和过程区归档取回对应源文件，再补回该课 manifest、公开读本、必要资产与目录条目；不要直接把旧入口链接重新挂上。非回归分析的旧读本不符合本次范围，本仓库当前构建与工作流会把它们视为已下架并检查其不可达。

## 归档

- 源文件：`../work/备份/withdrawn-courses-2026-12-17/`（2026-12-17 下架前副本，已逐文件核对 SHA-256）。
- 本次下架包括：旧课程目录的其余 30 门、机器学习的 CS229 第 1 章、6.006 第 1 讲、18.01SC 第 1 个 Session、6.042J 十讲、旧 18.01SC 读本、线性代数两讲样张、候选清单与审核页、对应 manifest/资产。回归分析 18 单元的全文、审校记录和公开读本保持不变。
