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

目录里不再手写“已上线 N / 18”或课程总数。`course-progress` 会从读本数据与清单算出：**2 / 18 个单元**，最近发布 2026-12-16。以后发布一个单元，只需要更新经审校的公开读本与 manifest；目录、课程页、搜索摘要会跟随变化。

## 页面与阅读能力

- `/courses/`：单课目录。显示课程简介、来源、已上线进度、最近发布日期、开始阅读和查看课程目录；浏览器已有续读记录时显示“继续上次阅读”。
- `/courses/regression-analysis/`：课程主页，来源与许可、发布状态、章节目录。
- `/courses/regression-analysis/<slug>/`：读本正文。侧栏有全书目录与随滚动高亮；底部有上一单元、下一单元与返回读本首页；正文页可搜索本读本（`/` 或 `Ctrl/⌘+K`）。
- `/courses/regression-analysis/materials/`：只保留来源、许可、官方入口和课程说明。
- 在 Aa 设置中可以切换整课与分节阅读。分节沿用正文二级标题和原有锚点，仅在屏幕上隐藏其他小节，打印与无 JS 阅读保留整课。课程首页默认折叠未发布范围，仅展示清单中的英文原题与编号，不生成链接。
- 浏览器只在 `localStorage['skyrim-course-progress-v1']` 保存最近读到的章节、小节及对应的分节位置，不上传。课程主页和单课目录据此显示“继续上次阅读”，链接到该章节的具体小节。若章节已下架或不在公开目录中，按钮保持隐藏。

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
