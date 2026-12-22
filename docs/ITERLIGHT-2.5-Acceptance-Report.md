# ITERLIGHT 2.5 · 验收报告（仓库内简版）

日期：2026-12-22（Asia/Shanghai）｜基线：`b151b42`（2.4 最终）｜主代码提交：`d6bbd345`  
线上：<https://skyrim86.github.io/my-blog/>｜CI：run [51090813612](https://github.com/Skyrim86/my-blog/actions/runs/51090813612)（Deploy Hugo Site to GitHub Pages，**success**）  
完整过程、脚本、逐项原始读数与截图索引在过程区 `work/iterlight-2.5/`（未入库、未部署）；本文件随代码之后的 docs 提交入库。**外观工作台与读本目录为本地 Studio/公开站交互修改；公开 Blog 的正式画风/主视觉未改。**

## 0. 交付一览

| 计划项 | 状态 | 结果 |
|---|---|---|
| Work A · Studio 视觉与信息架构 | **完成** | 五工作区导航（内容/课程/知识库/外观/发布）＋上下文子视图；新立体主义壳层（`ui/studio-25.css`）；旧工具/快捷键/诊断折叠；预览栏按场景显示；1156×603 侧栏重叠消除；明暗双态 |
| Work B · 外观统一工位 | **完成** | 控制区（配色/对比/5 槽位/本地候选）＋真实 Hugo 预览（首页/关于/课程/搜索 × 日/夜 × 桌面/窄屏）、保存/过期/失效/冲突/回滚；隔离副本 40/40 |
| Work C · 公开站克制动效 | **完成** | 纯 CSS 跨页转场：新页 170ms/4px，读本 120ms 纯透明度，外壳立即换新无位移；零新增 JS/请求；功能 20/20、合同 29/29；真实性能无确定回归 |
| Work D · 读本两级折叠目录 | **完成** | 所有已发布课的课标题为 `<details>/<summary>`，当前课展开「在读」，其他课单开手风琴；子标题扩展为真实链接；深链/整课/分节/专注/移动一致；197/197 |
| 回归 / 发布 / 保护 | **完成** | `push-blog.sh --all` 全阻断门禁通过；`d6bbd345` 已推送并部署；Studio 72/72；真实候选 02/03 保留；课程正文/清单/PDF/默认外观未动 |
| Firefox / Safari / 真人可访问性 | **未验证** | 仅 Edge 159（Chromium 159）实机；axe 14 次扫描 0 violations，不等于完整可访问性认证 |
| 公开 Blog 第二套画风 / 正式主题 | **待决定** | 未部署任何新立体主义原型、候选插画或 Studio 界面到公开站；公开站仍用 2.3 已发布品牌与艺术 |

## 1. Work A · Studio 新立体主义创作工作台

- **视觉**：暖纸 `#EFEADF` / 墨 `#14130F` / 钴蓝 `#1C3ED1` / 朱红 `#E44A31` / 酸黄 `#E7DB4A`；夜间深墨 `#11110F` 配提亮色。左侧钴蓝品牌平面＋墨色活动块，顶栏大号紧排标题与朱红短下划线；面板去全屏卡片阴影，以留白、规则线与字重组织层级。没有多边形雨、无意义编号或艺术展示页式堆叠。
- **信息架构**：`#tabs` 只保留 5 个工作区主入口；`#workspace-subnav` 是一条随工作区切换的上下文条：内容=新建/文稿（更多→收藏库），课程=课程工作台，知识库=确认与编译/卡片库（旧版→旧版知识库/旧版笔记），外观=新站外观/旧主题（更多→昼夜歌单），发布=发布/体检。体检状态常驻左栏底部，快捷键改为默认收起的 `<details>`。旧 `data-tab` 与旧 hash/别名全部保留（`#appearance` 归新站外观，`#oldtheme` 保留旧主题；`#content`、`#library/cards` 等别名有测试）。
- **效率与场景**：`applyPreviewVisibility` 只在「文稿」「课程」默认展开右侧校样（各 tab 记住开关），其余工作区让出整幅宽度；新建把类型选择与 `.md` 导入合并成首行，旧版补充章/课程快捷入口与外观资产清单/诊断降到高级折叠。重复标题仅保留顶栏一个可见 `h2`；知识库把环境与诊断收进折叠。课程 iframe、Markdown 编辑器、保存/发布、收藏库、卡片库、歌单、旧版知识库/笔记均保留原能力与接口。
- **短屏侧栏修复**：左栏改为 `height:100dvh` 的弹性列，`#tabs` 独立滚动、底部工具 `flex:none`，帮助折叠；1156×603 实测侧栏 nav `60…551`、底部工具 `551…603`，无重叠；帮助展开后最后一行仍可达（bottom 574 ≤ 603）。与 2.4 基线截图（首屏侧栏底部快捷键文字压住收藏库/旧版子项）对照。
- **实机证据**：
  - 6 视口（1440×900 / 1366×768 / 1156×603 / 1024×640 / 390×844 / 320×640）× 8 视图 = **48 个截图与布局帧**，0 横向溢出、0 导航重叠：`evidence/pass2-layout.json`、`screens/pass2/`（修复前 `screens/baseline/`、`evidence/baseline-layout.json`）。
  - 只读交互验收 **37/37**（`scripts/studio-ui-acceptance.cjs`）：五工作区切换、子视图、旧 hash、旧工具折叠、编辑器真实文件＋1313 已保存预览、预览栏折叠、1156 短屏侧栏/编辑、深色切换、390/320 操作、真实外观数据未变、0 页面错误。原始：`evidence/studio-ui-acceptance.json`、`screens/interactions/`。
  - axe-core（WCAG 2A/2AA/2.1AA 自动扫描）7 视图 × 明暗 = **14 次，0 violations**：`evidence/studio-axe-final.json`；修复前 10 类对比度问题（非活动导航副标题透明度、体检文字、旧树计数）已修。**不作完整可访问性认证**。

## 2. Work B · 外观工位：真实预览 → 保存 → 回滚

- **一个工位**：`#panel-art` 直接呈现控制区（三组色卡、对比、五个带缩略图与场景含义的槽位、本地候选导入/选用、操作区、保存/回滚）＋右侧 sticky 真实页面预览。配色是色块不是技术 token；`ilPalette` 等代码只在 `<legend>` 小字保留。已发布资产清单/哈希/引用/候选占位与诊断移入 `#art-advanced` 折叠；旧 PaperMod 主题保留为同工作区「旧主题」。
- **真实预览**：仍走 2.4 的隔离 `hugo --config hugo.toml,override --destination <state>/art-preview/...`；后端新增 `pages`（只返回构建里真实存在的 首页 / 关于 / 课程 / 搜索）。前端可切页面、日/夜（`?tone=` 强制主题，不改访客偏好）与桌面/窄屏；切页先 `fetch` 预检目标构建页、带 `previewSeq` 丢弃过期请求；旧构建被清理时显示「预览页面已失效」，点刷新重建恢复。切页/切昼夜只换 iframe，不写草稿或仓库；该过程不新增长期数据系统，保留最近 2 份构建的短期清理。
- **状态与操作**：徽标明确区分为「未保存草稿」「已保存版本」「预览已过期」「预览不可用」「正在构建/载入」；只在用户点「生成/刷新预览」时构建。草稿微调只标过期并提示刷新。构建失败、版本冲突（含外部改 `hugo.toml`）、保存校验失败均保留草稿并给出原因；保存成功走既有备份/构建/回滚；回滚用两段确认。
- **隔离副本验收**（`work/iterlight-2.5/studio/isolated/`，明确测试图 `studio/fixtures/test-art-01.png|test-art-02.png`，副本独立 git 根与状态目录；不写真实仓库）：**40/40**（`scripts/studio-isolated-acceptance.cjs`，原始 `evidence/studio-isolated-acceptance.json`，截图 `screens/isolated/01…14`）。覆盖：导入 2 张测试图→全部 5 槽位选本地候选→朱砂/增强→真实 Hugo 草稿预览（12/12 检查通过）→首页/关于/课程/搜索 × 暗色 × 窄屏 390px→切页/主题/设备后草稿与版本未变→草稿改动标过期且不自动构建→删除构建目录→「预览不可用」→刷新恢复→放弃草稿→玉石/增强＋本地族保存（6 个衍生、12 项检查/备份）→旧草稿+新保存后已保存版本预览→外部追加 `hugo.toml` 冲突 409 草稿保留→恢复外部改动→重载→两步回滚。回滚后 `hugo.toml`、`data/art-assets.yaml`、`static/iterlight/art` 全部 SHA-256 与初始一致（6 个 `local-*` 衍生移除）；`content`、`course-chapters`、`data/textbooks` 全程字节一致；2 张测试候选保留；真实 1414 版本/草稿/2 张用户候选（02、03）始终不变（`dirty=false`，默认 `spectrum/standard`）。
- **保护**：真实状态目录仅做只读查询与已保存预览的查看；未在真实仓库做保存/回滚演练；未删除或采用用户候选。

## 3. Work C · 公开站克制的页面过渡

- **实现**：重写 `assets/css/view-transition.css`（仍不压缩外链、仍由原 head 接线；`@view-transition { navigation:auto }` 产物完整）。旧 root 快照保持不透明垫底；新 root 仅 **170ms 淡入 + 4px 落定**，无旧页淡出、不露浏览器底色；共享 `.il-header/.il-footer/.header/.footer` 直接上新快照，无 250ms 位移/交叉淡化；`book-chapter` 的 `<html class="il-reader">` 仅 **120ms 纯透明度**；`prefers-reduced-motion` 关闭全部 group/pair/old/new 动画；保留 eclipse / quiet 主题切换规则并用更高优先级覆盖切页动画。删除未引用且会叠加的 0.55s 页头标题入场。**零新增 JS/请求，不拦截链接，不等网络**。Studio 内页面切换另用 CSS `studio-panel-in` 160ms 微位移，并在 reduced-motion 关闭。
- **实机**：`work/iterlight-2.5/motion/`（`README.md` 详列脚本/读数）。对最终 `my-blog/public` 重跑 20 条功能浏览器用例 **20/20，consoleErrors=0**（`evidence/functional-final.json`）：五栏目导航、课程目录→读本、课→课、同页锚点、搜索→结果→返回、转场中再点链接、前进后退与滚动恢复、连续昼夜/预设首帧、reduced-motion、无 JS、PDF 下载、外链、深链、刷新、390px 菜单、主题后立刻导航、旧页 opt-out、读本 quiet 不叠加、legacy→新页无转场。`check-motion.mjs --site public` **29/29** 并已接入阻断门禁。`throttled.cjs`（CPU 6×/慢网）：到达后仍一次 170ms，无错误；`music.cjs`：本地 WAV 替身下跨页/iframe 导航/后退全程单 audio 续播，暂停后顶层导航正常。
- **性能对照**（7 轮冷缓存交错，Edge 159 headless 1440×900；基线 `b151b42` 冻结构建 vs 当前）：请求数五页完全一致（20/20/25/18/23）；传输每页少约 965–981 B；CLS 全 0；JS/Task/Layout/LCP 差异在重叠噪声内，**不宣称 LCP 改进或回归**；动画数量由每次 13 个伪元素动画降为 1 个。仅本机/Edge，无线上真实用户字段。

## 4. Work D · 读本全书两级折叠目录

- **实现**：所有已发布章节的课标题改为原生 `<details class="study-outline"><summary>`（不再有 `a.study-guide`）；当前课默认 `open`＋`aria-current="page"`＋「在读」，其他课单开手风琴、只展开不导航。子目录在 Hugo 构建期用 `site.GetPage(...).TableOfContents` 取各章真实内容生成，非当前课的 `href="#..."` 改写为 `章路径#...`；无小节页给唯一「开始阅读」；只循环 `status: published`。滚动高亮只作用于当前课顶层小节，展开别课不抢回展开态/侧栏滚动；JS 同步 `aria-expanded`，bfcache `pageshow.persisted` 归位。`course-mode.mjs` 让分节 `?part=` 与 TOC/hash/跨课跳转同步；`31-reader.css` 分开「展开态」「在读态」「active 小节」，并修复 fresh reader 缺失 `.part-off` 导致的分节旧缺陷。
- **最终回归**：`node work/iterlight-2.5/reader/scripts/run-all.cjs` → **退出 0**（`evidence/reader-run-all-final.log`、`reader/evidence/run-summary.json`）：静态 checker 主构建 17/17、压缩 17/17、隔离新增课程夹具 19/19（draft 内容 0 泄漏）；Edge 真机 **197/197，0 页面错误**；`check-reader-outline` 已接入阻断门禁。受保护 30 个内容/读本/清单/PDF 文件 SHA-256 全部一致。
- **关键实测**：STAT 510 13 章 / STAT 501 4 章；点父项 URL/正文/scrollY 不变、只展开对应课；跨课子项落到 `lesson-02/#概述` 且当前课/活动小节正确；当前/非当前、h2/h3 深链、特殊标题锚点、整课/分节/专注/移动抽屉/bfcache 均有断言；1156×603、1024×540、800×560、390×844 的 Aa 15 控件全部在屏内可命中、与侧栏无重叠；真实下载 510 PDF 与仓库哈希一致。
- 限制：只测 Edge/Chromium（含独立 bfcache 实例）；Firefox/Safari、真实触屏硬件未测；未做读本专项性能基准；no-JS/reduced-motion 仅作为原生回退与静态语义考虑，未单列浏览器用例。

## 5. 集成、发布与保护边界

- **门禁**：`bash scripts/push-blog.sh --validate-only` 退出 0（构建 105 页；一致性、i18n、公式语法/KaTeX、标签、front matter、课程清单、搜索、链接、正文守卫、体积预算、`check-css-split`、`check-reader-outline` 17 页、`check-motion` 29/29 均过）。Studio 全量 `node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs`：**72/72**（含新增 `studio-25.test.mjs` 3 项与更新后的导航/外观集成断言）。
- **提交 / CI / 线上**：`d6bbd345` 推送 `origin/main`；run 51090813612 **success**，已部署。线上复核：首页/关于/搜索/STAT 510 lesson-01 均 200；lesson-01 HTML 含 `html.il-reader`、13 个 `details.study-outline`、0 个 `study-guide`；指纹 CSS 仍含 `navigation:auto`、`il-page-enter`、`il-reader-enter`。线上 Edge 实测（`evidence/live-browser-check.json`、`screens/live/`）：第 1 课默认展开，点第 2 课标题 URL/scrollY 不变且仅第 2 课展开，点子项进入 lesson-02/#概述 且活动项正确，0 页面错误。
- **未改变**：`content/`、`course-chapters/`、`data/textbooks/`、课程 manifests、PDF、`themes/`、`hugo.toml`、`data/art-assets.yaml`、已发布艺术；未重新生成/调用 Images API；公开站仍 `spectrum/standard` 与 2.3 既有角色插画。用户真实 Studio 状态未因验收改变（`dirty=false`、候选 2 张）。
- **2.4 遗留对照修正**：本地新立体主义原型（4410）的「本地 2.3 静态镜像」旧指向误用 4320；已把 `work/iterlight-2.4/neocubism/site/*.html` 的链接改为冻结 2.3 的 **4321**，4320 为当前公开构建。仅过程区，未入正式主题。

## 6. 本地入口与复跑

| 服务 | 地址 | 说明 |
|---|---|---|
| Studio 管理 | <http://127.0.0.1:1414/> | 真实仓库；最终代码；仅 `127.0.0.1` |
| 课程工作台（嵌入） | <http://127.0.0.1:1416/> | `?embed=1` 由 Studio 载入 |
| 真实 Hugo 预览 | <http://127.0.0.1:1313/my-blog/> | 由 Studio 启动器管理 |
| 2.4 新立体主义原型 | <http://127.0.0.1:4410/> | 本地对照；2.3 镜像请用 4321 |
| 当前/冻结对照 | 4320 / 4321 | 4320=`my-blog/public`；4321=2.3 冻结 worktree |

- 重启 Studio：`cd my-blog; node tools/studio/launch.mjs --no-open`（或双击 `启动 ITERLIGHT Studio.bat`）。本轮最终实例日志/PID 在 `work/iterlight-2.5/studio/`。
- 复跑证据：`node work/iterlight-2.5/scripts/studio-ui-acceptance.cjs`；`node work/iterlight-2.5/scripts/studio-isolated-acceptance.cjs`（需先重建隔离副本/状态并起 1427，脚本状态见 `studio/isolated/`）；`node work/iterlight-2.5/reader/scripts/run-all.cjs`；`node work/iterlight-2.5/motion/scripts/functional.cjs --base <built-site>/my-blog`；`node work/iterlight-2.5/scripts/live-check.cjs`。
- 完整报告与截图索引：`FINAL-REPORT.md`（根过程区）、`work/iterlight-2.5/README.md`。

## 7. 已知限制 / 未验证 / 待决定

1. 仅 Edge 159（Windows 11，headless；含 bfcache 第二实例）实测；Firefox、Safari 未安装，基于官方兼容资料说明渐进回退，不宣称实测支持。无读屏（NVDA/VoiceOver）与真实触屏硬件测试；axe 自动扫描 0 violations 不等于完整无障碍认证。
2. Studio 验收在 1440/1366/1156/1024/390/320 的 Edge headless 中完成；非真实移动设备。预览切页或昼夜会重新载入真实 Hugo 文档，约 1–2 秒；极窄屏把预览放在控制区上方（需滚动），未做额外可拖拽分栏。
3. 公开站转场性能仅本机、单机共享工作机、7 轮；未测真实 4G/低端手机、Firefox/Safari 或线上真实用户指标。性能结论仅「无新增请求/JS，字节略降，CLS=0，LCP/JS 噪声内」。
4. Work D 保留现有只列顶层 h2 的目录层级（h3 仍为隐藏层级且深链归到所属顶层 h2）；未单独跑 no-JS/reduced-motion 专项读本浏览器用例；未做读本性能基准。上游正文中的 `TableOfContents` 为构建时快照，新增/改章后需重新构建（CI 本来就构建）。
5. 公开 Blog 的新立体主义/第二套明亮插画最终画风仍待所有者决定；本轮 **未** 把 Studio 的新立体主义界面、2.4 原型或未确认候选图用于正式 Blog；没有调用计费 Images API 或生成新艺术。

---

*完整过程证据：`work/iterlight-2.5/README.md`、`work/iterlight-2.5/reader/REPORT.md`、`work/iterlight-2.5/motion/README.md`、`work/iterlight-2.5/evidence/`、`work/iterlight-2.5/screens/`。*
