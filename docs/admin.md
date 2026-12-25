# 本地管理页

课程教练可在本机副本调用同一套脚手架与校验；未确认的学习草稿不进入博客仓库。
卡片工具支持在现有课程下新增数学卡，使用课程生成器输出页面并标记 `edited: true`。
编辑数学卡时立即同步页面标题，沿用原日期与网址；课程导入也保留其他课程的卡片网址。

## 0.2 ITERLIGHT Studio 3.0（2026-12-25）：四工作区与课程协作

管理页仍是 `tools/admin/server.mjs` 的零依赖本机服务；2.5–2.8 的嵌入、预览、外观、发布与体检能力保留。3.0 只把主导航收拢为四个语义工作区，并新增一个读取真实 CourseForge 数据的协作工位：

- **四工作区**：`内容`（新建、文稿；知识确认、卡片库、收藏库与旧版工具移到内容工作区顶栏的「更多」，旧 tab 与旧 hash 都保留）、`课程`（课程工作台、协作与反馈）、`外观`（新站外观、旧主题、歌单）、`发布`（发布、体检）。`#knowledge`、`#kb`、`#cards`、`#concepts`、`#notes`、`#deck`、`#course` 等旧深链仍打开原面板；`#collab`、`#collaboration`、`#course-collab` 打开新协作工位（`shell.js` 的 `WORKSPACE_ORDER` 为 `content/course/appearance/publish` 四项，`knowledge` 相关 tab 归入 `content`）。工具区 `体检` 仍是侧栏底部入口，不算第五个工作区。
- **为什么合并知识入口**：知识确认、卡片库与收藏库都是内容工作流的一部分，不再另占一级侧栏；`#panel-knowledge` 的 DOM、`kb.mjs` 调用与停用旧通道的边界没有改变，`applyPreviewVisibility` 仍按原 tab 规则隐藏不相关预览栏。旧说明中的「五工作区」属于 2.5 历史。
- **课程协作工位（`#panel-collab` / `ui/course-collab.js` + `ui/course-collab.css`）**：只从真实课程库读数据。后端 `lib/coursecollab.mjs` 调 CourseForge 自身 CLI（`courseforge collab overview --json`），不读取副本、不在 Node 重写 YAML；课程、阶段、阻断、候选、来源与权利、计划单元、审阅状态、构建/发布记录、决定历史与 `collaboration.yaml` 都由课程库当前字节派生。没有 `plan.yaml` 的课程（例如仍在来源研究阶段、旧选择因许可被阻断的机器学习课程）如实显示没有方案；没有 `latest.json` 不显示通过。
- **所有者协作反馈**：`POST /api/course-collab/feedback` 需要 `X-Admin-Request: 1` 与合法 Host，字段 `courseId/kind/targetKind/targetId/quote/expectedSha256`。`kind` 为 `source/outline/sample/learning/correction/other`，目标仅允许白名单类型（来源建议→候选/课程，大纲→方案/课程，样章→章节/方案，学习疑问→章节/方案/课程/构建等）。后端通过 `courseforge collab add-feedback` 重新解析目标并重算 SHA-256：目标缺失、类型不匹配或预览后变化（`COLLAB_TARGET_STALE` / 409）都拒绝且不写。成功只追加到 `courses/<id>/collaboration.yaml`，不修改 `candidates.yaml/plan.yaml/正文/审阅/决定/latest`，不构成批准，不改变课程阶段或发布状态。反馈不是逐版本艺术/课程批准，也不是学习跟踪数据库。
- **真实外观/发布能力不变**：新站外观工位（五槽位、草稿、真实 Hugo 预览、样式保存、候选导入/暂存/应用/回滚）与 `/api/art/*`、`/api/theme/*` 保持原实现；本次没有生成或替换正式艺术，也没有改正式槽位。发布仍按既有可信门禁；`--no-preview` 时协作与课程工作台照常可用（协作工位本来不需要预览栏）。
- **启动/体检**：`node tools/studio/launch.mjs --no-open --no-preview` 继续只监听 `127.0.0.1`；协作视图需要本机 Python + CourseForge `.venv` 与真实课程库，可通过 `COURSEFORGE_HOME`、`COURSEFORGE_LIBRARY`、`COURSEFORGE_PYTHON` 指定。读失败在页内给出可操作错误，不展示缓存假状态；缺依赖/库不影响其它工作区。
- **测试**：`node --test tools/admin/test/course-collab.test.mjs tools/admin/test/course-collab-ui.test.mjs tools/admin/test/workbench.test.mjs tools/admin/test/art-theme-ui.test.mjs tools/admin/test/studio-25.test.mjs tools/admin/test/studio-ui.test.mjs tools/studio/test/studio-preview.test.mjs`。其中 `course-collab.test.mjs` 用临时课程库经真实 CourseForge CLI + 临时管理服务验证只读概览、追加写入、旧哈希拒绝、类型错配、安全头与刷新后记录；`course-collab-ui.test.mjs` 锁定四工作区、旧深链、真实接口调用与无外链/无第二存储的 DOM 契约。真实浏览器证据在过程区 `work/iterlight-3.0/evidence/p2-browser-check.json` 与 `p2-screens/`（只读真实库，不提交反馈）。
- **草稿、选择与焦点保护**：反馈原文未提交时切换课程会被拒并保留当前选择；刷新读取保留已选目标与原文，不会在第一项与旧目标间静默改绑。读取失败保留 `courseId`/目标/原文并禁用提交，不显示旧课程列表；重试后若原目标内容变化或消失，则下拉要求显式重新选择、禁用提交，直到用户确认新目标。提交中的原文只读、刷新/切换/类型/目标暂时锁定，避免读写竞态。课程按钮重建后在原点击/键盘事件内把焦点还给新选中的按钮。窄屏（≤980px）子导航改为换行且 `overflow: visible`，避免横向滚动容器裁掉「更多」下拉；390px 真实点击证据见 `work/iterlight-3.0/evidence/p2-narrow-menu-check.json`。
- **审阅与验证新鲜度**：overview 对每章输出 `reviews_current`（绑定当前正文与 plan 哈希）、对全书输出 `book_review_current`（绑定当前 `book_content_sha256`）、对发布输出 `release_verification`（直接取 CourseForge 派生 `verified` 状态及合法后继提交数）。协作页不再用原始 `passed`/自行计算替代门禁：正文改了但仍存旧审阅时显示「审阅已过期 · 需重新审阅」，不显示绿色通过；已验证课程存在合法发布后站点后继提交时仍显示「部署验证有效（CourseForge 派生）」并注明后继提交数。隔离副本证据 `p2-stale-review-ui-check.json`；真实 STAT 510 只读证据并入 `p2-browser-check.json`。
- **并发写入与桥接错误**：CourseForge `collab add-feedback` 对同一课程的 `collaboration.yaml` 使用跨进程排他锁（课程目录内 `.collaboration.lock`，崩溃遗留 30 秒后可回收），失败关闭不写入。桥接层对 `null`/数组请求体、非法课程 ID、缺失解释器、超时与进程启动失败映射为明确的 4xx/5xx，不用 500 吞掉；两个并发 POST 都保留的回归见 `course-collab.test.mjs` 与 CourseForge `tests/test_collaboration.py`。
- **已知边界**：本工位提供的是「真实只读状态 + 所有者反馈台账」，不是招生/审核后台；不自动把反馈转为 `plan.yaml` 改动或 `decision record`，后续由 P3 审阅与共同策划流程显式处理。未提供在线登录；安全边界仍依靠本地绑定、Host 白名单与 `X-Admin-Request`。

## 0. ITERLIGHT Studio（2026-12-22 起；统一本地工作台）

管理页现在是 **ITERLIGHT Studio** 的壳与工作区，仍是零依赖 Node 本地服务（`tools/admin/server.mjs`，默认 `127.0.0.1:1414`，预览 1313）。**2026-12-22 ITERLIGHT 2.5** 起，Studio 用新立体主义的专业创作工作台：`ui/studio-25.css` 最后加载，覆盖 `style.css` / `workbench.css` / `studio.css` / `art-theme.css` 的壳层与工作区视觉（暖纸 `#EFEADF` / 墨 `#14130F` / 钴蓝 `#1C3ED1`、品牌区 `#1D3BD0` / 朱红 `#E44A31` / 酸黄 `#E7DB4A`；夜间深墨 `#11110F` + 提亮色），旧组件契约与面板脚本不变。四块平面的品牌标记写在 `index.html` 内联 SVG 中。不加载任何外部字体、图片或 CDN（系统 `Segoe UI` / `Microsoft YaHei UI` / `Cascadia Mono` 回退栈）。

- **统一入口**：根目录 `启动 ITERLIGHT Studio.bat`（纯 ASCII、CRLF、无 BOM）→ `node tools/studio/launch.mjs [--no-open] [--no-preview] [--admin-port N] [--course-port N]`（或 `STUDIO_ADMIN_PORT` / `STUDIO_COURSE_PORT`）。启动器拉起管理页（1414）与课程工作台（1416），等 `GET /api/ping` 与 `GET /api/overview` 都就绪后再打开管理页；只绑 `127.0.0.1`。端口被占或同仓库已有存活的管理实例锁时直接失败并说明，不创建额外守护进程或仓库。课程工作台以 `PYTHONUTF8=1 PYTHONIOENCODING=utf-8 --no-preview --no-browser --disable-publish` 启动；`--no-preview` 只关管理页自己的 Hugo 预览。旧的 `启动管理页.bat` / `启动课程工作台.bat` / `bash tools/admin/start.sh` 仍可用。
- **导航（2.5）**：左侧只留五个语义工作区 —— **内容**（新建/文稿，含收藏库折叠入口）、**课程**（课程工作台）、**知识库**（确认与编译/卡片库，旧版知识库/旧笔记在折叠菜单）、**外观**（新站外观/旧主题，昼夜歌单在折叠菜单）、**发布**（发布/体检）；体检状态常驻侧栏底部，快捷键帮助改成默认折叠的 `<details>`。子视图在顶栏 `#workspace-subnav` 按当前工作区显示，`shell.js` 的 `WORKSPACES` / `workspaceOfTab` 负责同步。旧 hash（`#create`、`#edit/<路径>`、`#publish`、`#deck`、`#cards`、`#notes`、`#concepts`、`#music`、`#check`）全部保留；`#content`→create、`#course`（`#courses`）、`#knowledge`（`#kb`）、`#art`（`#arts` / `#gallery` / **`#appearance`**）、`#theme`（`#themes` / `#oldtheme`）；`#appearance` 现在指向新站外观，旧主题保留 `#theme`。`#knowledge` 不再指向旧 `concepts`；旧 `#concepts` 仍指向旧版面板。命令面板仍可直达所有工作区与旧工具。
- **课程工作区**：`#panel-course` 用 iframe 嵌入 `<COURSE_STUDIO_URL>?embed=1&theme=<light|dark>`（默认 `http://127.0.0.1:1416/`，`COURSE_STUDIO_URL` 可改）。切入时才探活（`GET /api/studio/course-status`），失败显示说明与重试 / 重新载入按钮；主题切换只 `postMessage({type:'iterlight-theme',theme})`，不重载 iframe，保留未保存的章节编辑。2.5 起课程工作区默认显示右侧已保存版本预览，可点「收起预览」；`--no-preview` 时预览栏只显示占位。课程工作台 `?embed=1` 隐藏自己的顶栏 / 侧栏、显示「← 课程库」条。嵌入 / `publishDisabled` 时课程工作台自己的发布表单隐藏、按钮禁用，服务端 `--disable-publish` 让 `POST /api/publish` 返回 `403 PUBLISH_DISABLED`；发布统一回管理页「发布」（已审阅范围、隔离副本校验、重试）。课程保存、校验、预览、PDF 登记与章节发布仍走原接口。
  - **2.8 C1 信息层级（2026-12-24）**：管理页五工作区与外壳不变；只精简嵌入的 Course Studio 子页：课程头显示目录版本与读本/待审核事实行，章节状态改为中文复核摘要，保存/校验失败页内持续显示原因，锁定发布页只留一条统一发布说明，确认丢弃脏章节后父页预览不再保留「未含未保存改动」。详见 [课程工作台](course-studio.md) 的 2.8 C1 条目与 `work/iterlight-2.8/reviews/C1-studio.md`。
- **内容 / 预览栏（2.5）**：`applyPreviewVisibility` 按场景显示右侧校样 —— 仅「文稿」与「课程」默认展开（各自记住收起/展开偏好），新建、知识库、外观、发布、旧工具与体检把整幅宽度让给主任务。编辑已选文件仍走原 `setPreviewFor` 真实 Hugo 1313；深链 `#edit/<路径>` 保持可用。新建页把拖入 `.md` 与类型选择合并成首行，旧版补充章/课程快捷入口降到高级工具折叠。
- **知识确认**：`#panel-knowledge` 是个人知识库唯一写入口。后端 `tools/admin/lib/knowledge.mjs` 只做只读总览与 CLI 包装，解析 / 确认 / 编译仍交给 `tools/knowledge/kb.mjs`：
  - `GET /api/knowledge/overview`（只读）：vault 路径、可确认候选块（标题、类型、来源笔记与路径、正文）、已确认 registry 条目、快照计数、解析错误；`demo: true` 笔记只预览、不列为候选。
  - `POST /api/knowledge/confirm`：`note`、`id`、`title`、`quote` 必填，`quote` 去除空白后必须非空；`aliases` 可选。服务端校验后以 argv 数组调用 `kb.mjs confirm --vault <vault> --json`（不经 shell），环境 `KB_ROOT` 固定为当前仓库或测试隔离根。
  - `POST /api/knowledge/remove`：只移除 registry 登记，笔记里的 `<!-- kb:id -->` 标记保留；移除后快照会过期，需要再 `sync`。
  - `POST /api/knowledge/sync`：`kb.mjs sync --vault <vault> --json`，从已确认 registry 重新编译 `data/notebook.json` 与 `data/concepts.json`。
  - `POST /api/knowledge/check`：只读校验（`kb.mjs check --json`），把 `errors` / `warnings` 原样回给界面；返回 200，`ok` 表示是否一致。
  - 环境：`KB_ROOT` 指定 registry 与快照所在仓库（默认当前仓库；测试用临时目录）；`ADMIN_KB_VAULT`（或 `KB_VAULT`）指定 vault（默认沿用 `kb.mjs` 的默认路径）。
- **旧版知识通道默认停用**：`GET/POST /api/notes` 与 `POST /api/concepts` 默认返回 `410 LEGACY_KB_DISABLED`；启动时每 4 秒的旧版笔记自动同步也关闭（否则后台会直接写 `data/notebook.json` / `data/concepts.json`）。`GET /api/concepts` 仍只读展示旧快照。只有显式 `ADMIN_LEGACY_KB=1` 才恢复旧行为。旧面板标题标「旧版 / 已停用写入」，并提示到「知识确认」。
- **艺术资源总览（`#panel-art` 高级折叠区）**：`tools/admin/lib/art.mjs` 扫描 `static/iterlight/{art,brand}/`、`static/iterlight/og-1200x630.jpg`、`assets/images/` 顶层与 `covers/`、`static/music/` 图片，并以 `data/art-assets.yaml` 提供人工说明（标题 / 作品 / 角色 / 分类 / 昼夜 / 来源 / 许可 / 用途 / 排序）。文件存在与像素、字节、SHA-256、引用均为实时读取：WebP（VP8/VP8L/VP8X）、PNG、JPEG、GIF 读文件头，SVG 读 `viewBox`/宽高；引用在 `layouts/`、`assets/`、`static/` 文本与 `hugo.toml` 中只读搜索；2.4 起 `hugo.toml [params.appearance].il*` 槽位指向的图族也会被计为引用。`GET /api/art/overview` 返回已发布清单与候选占位；`tools/cards/sources`、旧版管理页插画与未上线数学艺术候选只给数量占位，**不返回路径、文件名、哈希或缩略图**。`GET /api/art/file?path=…` 只按白名单提供已发布图片字节（`realpath` 防穿越、SVG 加 `script-src 'none'` CSP）；`POST /api/art/verify`（需 `X-Admin-Request: 1`）只读重算哈希/字节/像素与清单比对。2.5 起这份技术清单收进「高级：已发布资产、候选占位与诊断」折叠抽屉，新站外观主操作不再被诊断信息压住（见 2.5 工位说明）。
- **主题（`#panel-theme`，高频参数，安全写入）**：只读写 `hugo.toml` 的 `[params.appearance]` 与 `[[params.appearance.presets]]` 内已存在字段：`defaultPreset`、预设 `name` / `light` / `dark` / `position` / `maskLight` / `maskDark`；`id`、预设数量/顺序与 `shaders`/`dynamicDefault` 不可改，其他 section、CSS 令牌（只读解析自 `assets/css/iterlight/00-tokens.css`）、`[params].defaultTheme` 与模板里的角色作品选择均只读展示。`GET /api/theme/overview` 返回整文件 `version`（SHA-256）、预设与壁纸白名单（只允许当前预设已使用且存在于 `assets/images/` 的图片）、令牌、只读角色引用、`--no-preview`/预览状态与最近备份。`POST /api/theme/save` 接收 `{version, settings}`：缺版本 `428`、版本不一致 `409`（带当前版本，不覆盖）、白名单外键/非法值/非 hex 令牌名等 `400 THEME_VALIDATION`；通过后行级改写并保留注释、未知键、换行风格与其他 section，先在本机管理状态目录 `theme-backups/` 写备份（仓库外）再原子写入，运行真实 `hugo --source <repo> --destination <临时目录> --minify --gc --cleanDestinationDir` 构建校验；失败自动回滚到原字节并返回 `422 THEME_BUILD_FAILED`（含 `rolledBack` 与构建日志），成功后更新备份状态与新版本。`POST /api/theme/restore` 接收 `{id, version}`，先校验备份哈希，再走同一「白名单 → 写前备份 → 原子写入 → Hugo 构建 → 失败回滚」流程。保存/回滚成功后，若本服务托管预览则重启 `hugo server` 并让界面重载预览 iframe（`--no-preview` 时明确跳过）。UI 在 `ui/theme-panel.js`：客户端即时预检、本地示意图、真实公开站 iframe/「打开站点」、保存状态、错误列表、构建日志、最近备份与两段式确认回滚；`ui/art-theme.css` 只经既有令牌适配明暗与 390 宽（两面板沿用课程 / 知识确认的做法收起通用编辑预览栏）。
- **其它 API**：`GET /api/studio` 返回品牌名、`courseStudioUrl`、KB 根 / vault、`legacyKbEnabled`；`GET /api/studio/course-status` 只读探活课程工作台。
- **测试**：`node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs`。`tools/admin/test/knowledge.test.mjs` 用临时 `KB_ROOT` + 临时 vault 验证 overview 只读、缺原话 / 非法标识被拒、confirm 写标记 + registry + 快照、check 检出移除后的过期快照、sync 恢复、旧通道 410；`studio-ui.test.mjs` 校验导航 / 令牌 / 嵌入 / `.bat` 契约；`tools/admin/test/art.test.mjs` 验证真实像素/哈希/引用、候选不泄露、白名单预览与 verify 只读；`theme.test.mjs` 用临时站点验证白名单、版本冲突、并发保存、CRLF/注释/其他 section 保留、真实 Hugo 构建、构建失败自动回滚、备份篡改拒绝与 HTTP 路由；`art-theme-ui.test.mjs` 校验新导航/深链/界面契约；`tools/studio/test/launch.test.mjs` 校验参数、端口探活、实例锁探活、占用端口时不拉子进程。`python tools/course-studio/test_store.py` 7 项数据层测试仍通过（夹具按仓库当前多门课程复制读本与清单）。真实知识库数据在测试与本次改造中未改动。

- **2.4 艺术资源 → 本地候选 / 新站外观工位**（`ui/art-workbench.js` + `lib/artworkbench.mjs` + `lib/iterlight-look.mjs`）：
  - 数据：`GET /api/art/workbench` 返回 `version`（hugo.toml SHA-256）、已保存 `saved`、草稿 `draft`、`dirty`、`families`（`static/iterlight/art/<family>-{560,840,1536}.webp` 齐全的图族；默认 `mio-day-r3`、`celeste-night-r3`、`double-lens-study`、`mio-day-r2`）、`candidates`、`slots`（`ilHomeDay`、`ilHomeNight`、`ilAboutDay`、`ilAboutNight`、`ilAboutStudy`）、`palettes`（`spectrum` / `vermilion` / `jade`）、`contrasts`（`standard` / `high`）、最近 `backups` 与最近一次 `preview`。`GET /api/art/candidate/<id>[?size=560|840|1536]` 只从**仓库外**的管理状态目录 `art-inbox/` / `art-staging/<id>/` 返回本机预览字节（原图或已生成衍生）；不进入 `public/`，不是公开 URL。
  - 导入与衍生：`POST /api/art/import` 接收 `{name, dataBase64}`（PNG / JPEG / WebP，≤20 MB，宽 ≥560 px；校验文件头、像素与 base64），原图写成 `ADMIN_STATE_DIR/art-inbox/<id>.<ext>`（`id` = SHA-256 前 16 位）+ `index.json`；`POST /api/art/stage` 用 Pillow（`lib/art_resize.py`）生成 560 / 840 / 1536 宽 WebP 到 `art-staging/<id>/`（`local-<id>-*` 家族名）；`POST /api/art/candidate/remove` 移除本机候选 / 暂存衍生（被已保存外观引用时 409）。源图永不改写、永不进仓库。
  - 草稿：`POST /api/art/draft {draft}` / `POST /api/art/draft/reset` 只改 `ADMIN_STATE_DIR/art-draft.json`。槽位值可为已发布图族名，或 `cand:<id>`（预览 / 保存时解析成 `local-<id>` 并自动催生衍生）。`ilPalette` / `ilContrast` / 槽位值都在 `iterlight-look.mjs` 的统一白名单内校验；不合法给 400 与逐项 `details`。
  - 真实预览：`POST /api/art/preview {draft}` 生成 `art-preview/override-<buildId>.toml`，运行 `hugo --source <repo> --config hugo.toml,<override> --destination <state>/art-preview/build-<buildId> --baseURL http://<host>/art-preview/<buildId>/my-blog/ --minify --gc --cleanDestinationDir`。候选衍生只拷进该构建输出的 `iterlight/art/`；仓库文件不动。overlay 的 `ilDraftPreview = true` 只让 `il-art-family.html` 在预览构建里接受「文件尚未进 static」的候选家族；生产 `hugo.toml` 不写此键，模板对缺失图族照旧回退默认。管理服务 `GET /art-preview/<buildId>/my-blog/…` 只从状态目录提供预览（buildId 正则 + `path.relative` 防穿越）。构建后读回 `index.html` / `about/index.html` 做 12 项检查（palette/contrast 属性、首页与关于页槽位 URL、各槽位衍生文件存在），并把构建里真实存在的外观页面入口随 `pages` 返回（当前为首页 / 关于 / 课程 / 搜索）；失败 422 带构建日志、原外观不受影响。
  - 保存：`POST /api/art/apply {version, draft}` → 版本（缺 428 / 冲突 409）→ 白名单 → 把选中的候选衍生复制到 `static/iterlight/art/local-<id>-{560,840,1536}.webp` → 首次出现时在 `data/art-assets.yaml` 的 `assets:` 末尾登记 3 条（`category: other`、`tone: both`、许可写「用户本地素材（发布前须确认许可）」）→ 行级改写 `hugo.toml` 的 `il*` 键 → 真实 Hugo 构建校验。任何一步失败都把衍生、清单、`hugo.toml` 恢复到写前字节并留 `rolled-back` 备份（422）。保存成功后清空草稿；`previewRefresh` 随响应返回（同主题保存）。所有写接口经 server.mjs 的 `X-Admin-Request: 1` 与 Host 白名单。
  - 备份与回滚：每次真正改动前写 `ADMIN_STATE_DIR/art-backups/art-<id>.json`（写前 hugo.toml、清单原文、新增文件列表、被覆盖文件 base64）；`POST /api/art/restore {version, id}` 校验版本与备份原文哈希（409 `ART_BACKUP_CORRUPT`），恢复三处并运行 Hugo 校验；失败恢复回滚前状态。界面两步确认回滚。`il*` 键只活在 `[params.appearance]` 基础段，`[[params.appearance.presets]]` 与其它 section / 注释原样保留。
  - 模板 / 令牌：`layouts/_partials/il-appearance.html` 消毒 `ilPalette` / `ilContrast`（范围外回退 `spectrum` / `standard`）；`layouts/_partials/il-art-family.html` 解析槽位（三档 WebP 不全回退 `fallback`，并从清单取 `work` 做通用 alt / 图题）；`home.html`、`iterlight-about.html` 与 `baseof.html` 已接线（含 `data-il-*` 属性）；`assets/css/iterlight/00-tokens.css` 末尾定义 `html[data-il-palette="vermilion|jade"]`（昼夜成对）与 `html[data-il-contrast="high"]`（`color-mix` 加深正文 / 次级文字 / hairline，不改版式）。`GET /api/theme/overview` 额外给出 `iterlight: { current, palettes, contrasts, slots, families }` 与由 `il*` 槽位解析出的只读 `roles`。
  - 主题面板的旧预设保存**不触碰** `il*`：`validateThemeSettings` 在请求不带 `iterlight` 时保持旧 settings 形状、`renderAppearanceEdits` 跳过 il* 行，只在显式带 `iterlight`（外观工位）时校验并写入。
  - 测试：`tools/admin/test/iterlight-look.test.mjs`（白名单 / 归一化 / 解析 / 行级写入 / 旧请求保留 il* / 真实预览→保存→回滚集成 + 草稿预览页入口；无 Pillow 的环境自动跳过集成项）。2.5 端到端浏览器与隔离副本证据在过程区 `work/iterlight-2.5/evidence/`。

- **2.5 新站外观工位（统一创作面）**：`#panel-art` 现在直接显示一个工位 —— 左侧控制区（配色色卡、对比、五个主视觉槽位、本地候选导入/选用、保存与回滚），右侧「真实页面预览」 sticky 校样。预览来自当前草稿的独立 Hugo 构建，可切 **首页 / 关于 / 课程 / 搜索**、**日间 / 夜间** 与真实设备视口；切页只重载 iframe，并在切页前预检该页是否仍在构建里，旧构建被清理时显示「预览页面已失效」与刷新恢复，不把仓库、正文或草稿写坏。草稿改动只标「预览已过期」，不会每次微调都自动触发 Hugo；只有用户点「生成 / 刷新预览」才构建。徽标明确区分「未保存草稿」「已保存版本」「预览已过期」「预览不可用」，并展示构建耗时与检查结果；「新标签打开」始终指向当前预览页。`ui/art-workbench.js` 是这条链路的唯一前端实现；`ui/art-theme.css` 负责舞台内部缩放与放大态，`ui/studio-25.css` 负责工位/控制区和整体明暗。取舍：切页 / 昼夜切换会重新载入真实的 Hugo 页面（约 1–2 秒），这是静态站真实渲染，不是手绘截图或前端模拟。

- **2.6 真设备预览与 Studio 精修（2026-12-23）**：
  - **外观预览**：`art-workbench.js` 把设备切为 **桌面 1440×900 / 平板 820×1180 / 移动 390×844** 三档，iframe 自身 CSS 宽高严格等于目标视口，只对外层 canvas 做 `transform: scale()`；舞台里只有一个滚动区 `#ia-stage-scroll`，`#ia-viewport-bar` 展示设备、目标 CSS 视口、iframe 内实测 `innerWidth/innerHeight`、命中布局与缩放比例，支持「适配 / 1:1」。`#ia-focus-toggle` / 「放大预览」进入全屏工作区（非浏览器 Fullscreen API，`Esc` 可退出并保留页面/设备/昼夜/草稿与滚动位置）；焦点模式把侧栏、顶栏和后台区域设为 `inert`，并提供独立的保存/放弃/返回控制台。仅切设备、缩放、页面、昼夜或放大不写仓库、不改草稿，也不额外触发 Hugo 构建。`studio-25.css` 不再给舞台内部写宽高，只用 `.ia-preview-pane` 的 `--ia-stage-h` 按断点控制舞台高度。
  - **外观工位布局**：`.ia-actions` 移到字段前并 sticky（短标签可见，完整说明保留在 `aria-label`/`title`）；`>1080px` 控制区与真实预览左右同屏（1156×603 实测两列且 pane 在 sticky 后完整落在视口内）；`≤1080px` 单列、控制区在前，预览顺序不再 `order:-1`。`≤1080px` 的五个槽位改为紧凑横向卡（112px 媒体列 + 信息列），1024×640 槽位区不再被大图拉长；配色/对比分区隐藏原始 `il*` 变量代码；`#ia-preview-tools` 设备像素小字显式使用 `--muted` 通过对比度扫描（`art-theme.css` 中的舞台内部选择器仍优先于本文件）。
  - **统一工作台**：`studio-25.css` 保留 2.5 暖纸/深墨/钴蓝/朱红/酸黄品牌，改为平面纸稿＋细分隔线层次；侧栏五个工作区显示 `01–05` 编号与酸黄/朱红选中边条；顶栏 `#top-code` 由 `shell.js` 的 `WORKSPACE_CODES` 同步工作区代码（`01 / CONTENT` … `05 / PUBLISH`），状态胶囊收为一条元信息轨，移动端可横向滑动。全键盘 `:focus-visible` 使用 `--focus-ring` 2px 外框并保留 `--accent-soft` 输入聚焦反馈。
  - **内容**：`>1280px` 新建页为双栏「表单 + FIELD NOTES 制作备忘」，既有「这套界面在背后做什么 / 标签词表」`details` 移入右栏（ID/内容不变）；`≤1280px` 回到单栏。标签/分类 chip 改用 12px UI 字体与 5×10px 点击面；slug 辅助说明压缩为一行，首屏主按钮在 1440×900、1366×768、1156×603、1024×640 均落在首屏（1156×603 bottom=564），手机/320 宽滚动可达。空文稿编辑区增加 `editor-empty` 提示块（`index.html` 与 `app.js` 删除后状态共用），选中文件后的真实编辑器、预览与校验不变。
  - **知识库 / 发布 / 体检 / 旧主题**：知识库说明压缩留白、状态胶囊平铺、空态从虚线占位改为实线版面块（酸黄/钴蓝起点）；发布页 `#publish-versions` 拆为结构化版本胶囊，改动清单使用等宽路径＋独立状态方块＋选中高亮，提交说明成为右侧独立面板且禁用主按钮使用虚线轮廓；体检页改为「操作条 + 范围注记 + 结果列表/详情双栏」，详情带 `RESULT / 结果详情` 标；旧主题功能与只读令牌保持。
  - **课程嵌入**：管理页 `#panel-course` 顶栏只留极简状态点 + 新标签/重新载入，删去重复长说明；`#course-frame` 按视口高度计算（1440×900 高 700、1366×768 高 568、1156×603 高 461），`1440/1366` 顶页不再产生外层滚动；`≤1280` 课程工作区全宽（1156×603 iframe 宽 892），已保存校样按全局窄屏布局叠在 iframe 下方，可滚动查看；课程工作台 `?embed=1` 用自身 40px 上下文条替代旧大标题，内部只保留一个滚动区（见 `docs/course-studio.md`）。
  - **验证边界**：2.6 只读实机回归与截图证据在 `work/iterlight-2.6/studio/`（`REPORT.md`、`evidence/`、`screens/baseline-*`、`round1-*`、`round2-*`、`final-*`）；写盘流（保存/回滚、发布/校验）仍只应在隔离副本验证，真实 1414 状态未改动。

## 0.1 前一版外观：行间 · 校勘台（2026-12-19，历史；已被 ITERLIGHT Studio 取代）

管理页的品牌是 **行间 · 校勘台**。它仍是同一套零依赖本地服务的外壳：没有 `package.json`、没有打包步骤，界面资源只在 `tools/admin/ui/`。

- **导航**：左侧栏主导航收束为 **案头**（新建）/ **文稿**（编辑）/ **发布** / **库务**（子项：收藏库、卡片库、知识库、学习笔记、昼夜歌单）；**体检** 是侧栏底部的常驻状态入口（显示 尚未运行 / 运行中 / 通过 / 提醒 / 未通过 / 未启用），点它进入体检工作区。原有九块面板与全部按钮保留。
- **深链与快捷键**：旧 hash（`#create`、`#edit/<路径>`、`#publish`、`#deck`、`#cards`、`#notes`、`#concepts`、`#music`、`#check`）原样有效；另支持新别名 `#desk`、`#manuscripts`、`#library`、`#library/<子项>`。`Ctrl+K` 命令面板保留原动作并补上库务各子项、全检、刷新体检项；`Ctrl+S`、`Ctrl+Shift+S`、`Ctrl+Shift+D` 不变。
- **全空模块标注**：`GET /api/workbench` 按磁盘现算库务各清单（`data/home-cards.yaml`、`data/math-toolbox.json`、`data/cs-toolbox.json`、`data/notebook.json`、`data/concepts.json`、`data/music.json`）。清单为空时，侧栏子项标「未启用」、面板顶部显示「未启用（样张阶段）」说明，**不删除入口、API 或脚本能力**。收藏库在清单为 `[]` 时 `GET /api/deck/list` 直接返回同形状空结果，不启动 Python / Pillow。
- **视觉**：日间「暖纸 / 墨 / 黛青」，夜间「深墨 / 月白 / 绯红」；色板令牌在 `style.css` 顶部，壳层与版面在 `workbench.css`（后加载）。默认背景是 CSS 稿纸横线与极淡渐变，**不再使用神里绫华插画或任何 `ayaka*` 图片**；品牌字标与几何印记是原创 SVG（`ui/brand.svg` 与 `index.html` 内联）。旧 `ayaka*` 文件仍留在 `ui/`，但界面不再引用它们。
- **未保存保护**：见 §14.3（按文件、带 `baseVersion` 的浏览器暂存 `admin-stage-v2`；正文、标题、日期、标签、封面等一起暂存）。
- **预览口径**：见 §9（预览只显示上次保存到磁盘的版本；保存响应带服务端算出的 `preview`，同 URL 重载、URL 变了才重启）。
- **体检**：见 §13（`admin-publish` 移出快检；空卡片清单的 `deck` 项显示未启用并跳过 Python / Pillow；路径解析覆盖 `layouts/`、`i18n/`、`assets/`、`tools/`、`*.py` 等）。
- **回归**：`node --test tools/admin/test/workbench.test.mjs` 覆盖 shell 深链与摘要、暂存与冲突分类、预览计划、体检解析与空清单跳过、库务状态；`server-http.test.mjs` 另断言保存响应里的 `preview`、空清单 `/api/workbench` / `/api/deck/list` 与体检 SSE 跳过结果。


## 1. 入口与构成

两个入口**等价**：

- **双击仓库根目录的 `启动管理页.bat`**（不用开终端，桌面快捷方式也指向它）
- 命令行 `bash tools/admin/start.sh`（对话里用 `/admin`）

双击后它会自动打开浏览器、并顺手带起 `hugo server` 预览。

移动博客目录或更换机器后，可以先运行 `bash tools/admin/start.sh --check`，Windows 启动器同样接受 `--check`。诊断会显示实际使用的检出目录、站点子路径、Node、Git Bash、Hugo extended 和 Python/PyYAML。Wiki 与 Zotero 单独报告可用状态。Zotero 只检查本机端口。脚本默认从其所在的博客检出目录启动，也可运行 `node tools/admin/server.mjs --repo <博客路径> --check` 检查另一份检出。自定义 Git Bash 与 Python 可通过 `ADMIN_BASH` 和 `ADMIN_PYTHON` 指定。

它在本机起一个**零依赖的 Node 服务**（只用 `node:` 内置模块，**没有 package.json、没有 node_modules**），浏览器打开「行间 · 校勘台」中文单页。左侧主导航是 **案头 / 文稿 / 发布 / 库务**，库务含收藏库、卡片库、知识库、学习笔记、昼夜歌单，**体检**作为常驻状态入口；九块面板全部保留：**新建**（九种内容类型的表单 + 词表 chips 选标签 + **拖入 .md 导入**）、**编辑**（内容文件树 + front matter 表单 + Markdown 工具条 + 删除 + **拖入 .md 替换正文** + **粘贴/拖入图片**）、**发布**（git 改动清单 + diff + 草稿与排期 + 提交历史 + CI 状态 + 流式日志）、**收藏库**（首页卡片墙的清单 `data/home-cards.yaml`：列表 / 缩略图 / 搜索 / 明度体检 / 改字段 / 排序 / 删除，见第 21 节）、**卡片库**（数学库 / CS 库的卡片，走 `tools/wiki-publish/cards.py`）、**知识库 / 笔记 / 歌单**，外加**体检工作区**（跑 `scripts/` 那批校验脚本，结果按文件列出、可点进编辑器，见第 13 节）与**同屏 iframe 预览**（可拖宽、可切设备宽度）。顶栏常驻仓库状态（分支 / 改动 / 草稿 / 排期 / 预览），随时可按 `Ctrl+K` 开命令面板。清单为空的库务模块在侧栏和面板顶部明确标「未启用（样张阶段）」（见 §0）。

```
tools/admin/
├── start.sh        # 启动器：参数解析、找 bash/node/hugo、开浏览器、exec server.mjs
├── server.mjs      # HTTP 服务：静态页 + JSON API（新建/删除/编辑/词表/git/发布）
├── lib/            # 业务模块：content / frontmatter / taxonomy / git / hugo / exec / checks / search / asset / ci / workbench
└── ui/             # index.html + app.js + shell.js + staging.js（原生前端，无框架无构建）
                    # + style.css（色板/基础组件）+ workbench.css（「行间 · 校勘台」壳层与版面）
                    # + brand.svg（原创几何印记 favicon）；旧 ayaka* 文件仍在但已不被引用
```

**它是现有脚本的界面外壳，不是替代品**：新建一律调 `scripts/new-content.sh`（front matter 仍来自 `archetypes/`），**删除调 `new-content.sh remove`**，读词表调 `new-content.sh tags`，发布调 `scripts/push-blog.sh`，**首页收藏库（`data/home-cards.yaml`）的读写与卡面明度体检调 `scripts/deck-edit.py`**。所以分支校验、构建校验、草稿与词表警告、commit/push/CI 那条链路一条都没有被复制。

### 编辑课程快捷入口

在「编辑」展开「课程快捷入口」，或按 Ctrl+K 搜索同名动作。下拉框可替换课程，上移、下移改变顺序，移除只影响快捷入口。列表最多七门，清空后课程目录隐藏这一行。选择「保存到本地」后预览课程目录，在发布页核对改动。编辑中若课程库或站点配置被其他程序修改，保存会中止，重新加载后再调整。

仅在展开时读取课程库。服务端用现有的 Python 3.11+ 和 PyYAML 读取 `data/course-catalog.yaml`，只更新 `hugo.toml` 中紧接 `[params.catalog]` 的单行 `shortcuts` 数组。用 `python tools/admin/test/test_course_shortcuts.py` 在临时目录测试读写和冲突保护。

### 编辑单变量微积分

在「编辑」展开「单变量微积分」，或按 Ctrl+K 搜索「微积分」。选择章节后，用「跳到小节」定位正文。「插入定义」和「插入习题」会在光标处放入可以直接修改的样例。保留题目和解答之间的 `<!-- solution -->`。英文术语的括号由模板生成。

章节切换会保留输入，星号表示该章尚未保存。Ctrl+S 保存当前章，保存后点「预览已保存的章节」。若文件已在别处修改，保存会停止。先复制自己的改动，再重新加载并核对。意外关闭后，可在原浏览器、同一管理页地址打开相应章节，用「恢复浏览器暂存」取回正文。暂存受浏览器存储限制。

管理页只改 `data/reader1801/` 下已有补充章和综合习题的正文。修改原件、章节名称、来源或顺序见[课程档案](course-collection/single-variable-calculus.md)。发布前在发布页核对文件和改动范围。用 `python tools/admin/test/test_reader_body.py` 对临时副本执行保存、结构和冲突检查。

## 2. 新建面板的两级类型选择

第一行是**分组**，第二行是该组下的**具体类型**：

```
[文章]  [课程 ▾]  [项目 ▾]
        └ 课程主页 / 章节 / 笔记 / 作业 / 实验
                          └ 项目：项目 / 子项目 / 项目文档
```

只有「文章」没有第二行（点了直接出表单），所以不会在它下面多出一个同名按钮。

**设计约束（改这里必须先读）**：分组**只影响界面**。`store.kind` 与按钮 payload 必须始终携带**叶子 id** —— `post` / `course` / `chapter` / `notes` / `homework` / `lab` / `project` / `sub` / `doc`。这些 id 同时是：

1. `scripts/new-content.sh` 的子命令名（`case "$cmd" in post) …`）
2. `tools/admin/lib/content.mjs` 的 allowlist（`buildCreateArgs` 里的 `KINDS` 与 `switch (kind)`），那里的注释明确写着「kind 的取值与脚本的子命令名一一对应」
3. 前端表单日志里打印的命令（`bash scripts/new-content.sh <kind> …`）

所以**加分组不涉及服务端改动**；反过来，**改叶子 id 会同时打断三处**。分组与叶子的映射表在 `ui/app.js` 的 `KIND_GROUPS`（唯一事实源），叶子规格在同一个文件的 `KINDS`。

实现要点：

- 分组按钮只带 `data-group`，叶子按钮只带 `data-kind`。`#kind-picker` 的点击委托先判 `data-group`——两者混用会把分组当成类型，`KINDS[store.kind]` 随即拿到 `undefined` 并抛错
- 切回某个分组时恢复**该组上次选的叶子**（`store.lastKindByGroup`），首次进入取 `kinds[0]`
- 重新点击当前类型只把分组切回来，**不清空已勾的标签、不重渲染表单**
- 选择存 `localStorage`（key `admin-create-kind`），读取时用 `KINDS[k] ? k : 'post'` 兜底——存的是坏数据（类型被删过）时不能让 `store.kind` 被带歪
- 切类型时字段值按字段名互相带过去（`snapshotCreateFields` 的既有行为，未清空），所以 `笔记 → 作业` 会保留已填的标题。**唯一的例外是 `dir`**（材料目录名）：它的正确取值跟着类型走，`renderCreateFields({ resetFields: ['dir'] })` 在切类型时把它丢掉 —— 否则「笔记」里填的 `notes-02` 会被带到「作业」上，去建一个叫 `notes-02` 的作业页

## 3. 九种类型

| 分组 | 类型（叶子 id） | 标签/分类可写 | 特有字段 |
|---|---|---|---|
| 文章 | 文章（`post`） | 标签 ✓ 分类 ✓ 系列 ✓ | `slug`（决定 URL） |
| 课程 | 课程主页（`course`） | 标签 ✓ 分类 ✓ | `unit`（章/周） |
| 课程 | 章节（`chapter`） | ✗ | `materials` 多选（建哪几个材料页） |
| 课程 | 笔记 / 作业 / 实验（`notes`/`homework`/`lab`） | ✗ | `dir`（表格中三个都填同一份说明，见 3.1） |
| 项目 | 项目（`project`） | 标签 ✓ 分类 ✓ | `repo`、`layered` |
| 项目 | 子项目（`sub`） | ✗ | 所属分层项目 |
| 项目 | 项目文档（`doc`） | 标签 ✓（分类 ✗） | `noMath`（纯文字不加载 KaTeX 样式） |

- 「章节」表单的材料多选（`type: 'checks'`）勾哪些建哪些、全不勾传 `none` 只建入口页
- **所有类型都有 `date` 与 `description` 字段**：`date` 留空就用骨架里的今天；它是拖入导入带日期过来所必需的
- 「笔记 / 作业 / 实验」三个入口用来**给已有章节补材料**：它们的「所属章节」下拉是唯一与其他字段有依赖的选项，跟着「所属课程」联动（`fillChapterOptions()`，选项由服务端 `options.chapters` 下发，前端不推导路径）
- `checks` 是字段渲染器里的一种类型：同名 checkbox 共用 `data-field`、靠 `data-cvalue` 区分，所以 `snapshotCreateFields`/`restoreCreateFields`/提交收集三处都必须把它们聚合成数组——按 `data-field` 直接赋值会让同组的多选框互相覆盖

### 3.1 材料页的分组在界面里是可见的

章节入口页 2026-09-18 起按**目录名**把材料分进「笔记 / 习题 / 实验」三组（认不出的落进「其他」）。目录名因此不再只是内部文件名，而这件事以前在管理页里完全看不见——`notes` 改名成 `study-notes`，站点上那页会悄悄从「笔记」掉进「其他」，界面上毫无提示。所以：

- **三个材料类型都有「目录名」字段**（原本只有实验有）。同一组可以有多页：填 `notes-02` / `homework-02` / `lab-02` 建第二份，权重由 `new-content.sh` 按同级最大值接着排。三个类型的提示文案共用 `app.js` 的 `DIR_HINT`，并提醒把标题也改开——两页同标题在章节页上分不出来。服务端不用改：`buildCreateArgs` 一直是对三种材料统一传 `--dir`
- **编辑树上材料页按分组显示**（`笔记` / `习题` / `实验` / `其他材料`），与站点那张入口页一致；其余类型仍按类型名。分组名也进树搜索的匹配字段
- **编辑器头部多一个徽章**：`章节页：笔记`；目录名认不出时它是警告色并显示 `章节页：其他材料`，同时出一条提示，写清规则、当前目录名、两条出路（`git mv` 改名，或改 `layouts/courses/chapter.html` 与 `i18n/zh.toml` 让它自成一类）
- **管理页不能改目录名**（那是文件位置，不是 front matter），所以改分组只能改名——提示里给的是 `git mv`

映射的**唯一事实源是 `layouts/courses/chapter.html`**：`lib/content.mjs` 的 `materialGroupOf()` 是第二份实现（`^([a-z]+)[-_0-9]*$` 取前缀 → 查表），与 `hugo.toml` 的 `fuseOpts` ↔ `layouts/index.json` 属于同一类「改一处必须同步另一处」，因为两边在不同的进程/语言里。组名在服务端只是界面文案（站点上的组名走 i18n 的 `courseGroup*`），所以不要求逐字相同。

## 4. 字段表与 `archetypes/` 是策展关系，不是副本

编辑器字段表是 archetype 的**子集 + 补充**（实测差异：只给 UI 的 `post.slug`、`material.math`、`project-doc.tags` 在 archetype 里没有；而有意不暴露的 `layout`、`cover.relative`、section 页的 `date` 等又在 archetype 里有）。

**`date` 是个例外中的例外**：`material` / `project` / `project-doc` 三类必须有 `date`（`check-frontmatter.sh` 的硬要求），所以编辑器也暴露它 —— 「文件没有 front matter」时要靠它补全，否则界面提示缺日期却给不出输入框。`post` 本来就有；section 页（`_index.md`）不需要，继续隐藏。详见第 6.1 节。

所以**没有**做「按 archetype 机械生成表单」——那会把 `layout`/`date` 顶进表单、丢掉 `slug`、并改掉每个类型的字段顺序，是行为回归。取而代之的是 `scripts/check-editor-schema.mjs`：archetype 里出现了既没被 UI 暴露、也不在它 `hidden` 列表里的键就报警，把**静默分叉**变成可见提醒。（这个检查在 `push-blog.sh` 与 CI 里跑，**只警告不阻断**。）

**列表页（section 的入口页）是一族类型**：`posts-list`（`content/posts/_index.md`）、`courses-list`、`projects-list`、`taxonomy-page`，加上兜底的 `section-list` —— 任何没被上面认领的 `_index.md` 都归到它（脚手架的 `section` 子命令能建任意路径的列表页；没有兜底的话这些文件会掉进「其他」，用错字段表与 tags 规则）。这五类共用同一份字段表（`title`/`description`/`summary`/`draft`，**不含** `date`/`weight`/`math`），骨架统一是 `archetypes/section.md`（`check-editor-schema.mjs` 的 `MAP` 里五类都指向它）。

## 5. 架构红线做成了界面约束

`content/courses/**/notes|homework|lab`、章节入口页、子项目页、各类 section/列表页的 **tags 字段在界面上隐藏并禁用**（理由见 [`content.md` 第 4 节](content.md#4-cascade-的三条硬规矩)：section 写 tags 只会让计数虚高；材料页写了会整体丢掉 cascade 下发的标签）。分层项目的文档页写 tags 会给出「会丢掉项目级标签」的提示。

**服务端也会忽略不属于该类型 schema 的字段**——实测在材料页硬塞 tags 不会写进文件。所以界面护栏与后端规则不会分叉。

**新标签先入词表、再建内容**：界面上勾的新词会先经 `/api/taxonomy/add` 写进 `data/taxonomy.yaml`（写后立刻用 `new-content.sh tags` 复核，复核不过就回滚原文件），全部校验通过才建文件——沿用 `new-content.sh`「校验早于建文件」的原则。建内容前的预检走 `new-content.sh add-term --check`，**校验规则也只有 shell 那一份**。

## 6. 拖入 .md 导入（新建与编辑面板）

两个面板都是拖放目标（也可以点击拖放区选文件）：

- **新建面板**：正文替换骨架里的占位正文，front matter 按文件里的值补全，缺的用 archetype 默认值。
- **编辑面板**：替换该文件正文；front matter **只补空缺字段**，勾上「拖入 .md 时用文件里的 front matter 覆盖已有字段」才覆盖（默认不勾）。当前正文有未保存改动时，拖入前会先 `confirm()`。

拖入只做三件事，每一步都复用已有实现：

1. 浏览器把文件读成文本（先按 UTF-8 严格解码，失败退回 GBK 并提示；客户端上限 4MB），`POST /api/content/analyze` 交给服务端解析。
2. 解析用 `lib/frontmatter.mjs` 的 `splitFrontMatter`/`getField`/`getList` —— **不在浏览器里再写一遍 YAML 解析**。返回 `values`（文件里真实存在的键）、`fill`（推荐填进表单的值，`title`/`slug`/`date` 允许从正文一级标题、文件名、站点今天兜底）、`warnings`、`unknownKeys`、`notApplicable`。
3. 确认后才走原有两条写盘路径：新建走 `POST /api/content`（正文由服务端作为 **stdin** 交给 `new-content.sh`，argv 里只有 `--body-stdin` 开关，文本不进命令行）；编辑走 `PUT /api/content/file`，与手动编辑同一条路。

几条刻意的取舍：

- **标签只自动勾选词表里已有的**（与 `store.taxonomy` 求交），词表外的只在提示里列出来 —— 拖一个文件不应该顺手改 `data/taxonomy.yaml`。
- **`draft` 永远不因为导入而改变**：文件里写 `draft: false` 只给一条提示。是否发布只由「直接发布」勾选框（**默认勾上**）与编辑器的「仍是草稿」决定。
- 内容类型与目标目录**仍由表单选**（文件内容推不出该放哪）；`doc` 的「文档名」用原文件名 —— 这个仓库的项目文档本来就是中文文件名。
- 正文里的裸 `$` 用编辑器同一份 `lintDollar()` 提前报警：那会让 Hugo 构建失败，`push-blog.sh` 随即中止。
- 全局拦下 `dragover`/`drop`（`document` 上），否则浏览器会直接用它打开拖进来的文件、把管理页顶掉。

### 6.1 「按默认值补全」：修没有 front matter 的文件

`readContentFile` 会返回 `missingRequired`（规则与 `scripts/check-frontmatter.sh` 对齐：`title` 一律必填；`content/posts|courses|projects` 下非 `_index.md` 还要 `date` + `draft`）。缺键时编辑器显示红色提示 + 「按默认值补全」按钮：标题取正文第一个 `#` 标题、日期用站点今天（`store.state.siteToday`）、`draft: true`，文件原本没有 front matter 时再补 `weight: 1` / `math: true`。**只填进表单，仍要点「保存」才写盘。**

**为什么 `date` 必须暴露给这三类**：`check-frontmatter.sh` 要求 `material` / `project` / `project-doc` 必有 `date`，而这三个类型的 `editorSchema` 原先隐藏了 `date` —— 于是「文件没有 front matter」时界面只提示日期、却给不出可改的输入框，补全后仍然过不了校验（`content/projects/CMC2026/problem-0{3,4}/*.md` 就是这种文件）。所以规则是：**check-frontmatter 要求 `date` 的类型，编辑器就必须能改 `date`**（`post` 本来就有）；`scripts/check-editor-schema.mjs` 的 `hidden` 列表同步去掉了这三个类型的 `date`。

section 页（课程主页 / 章节 / 分层项目主页 / 子项目页 / 列表页）缺 front matter 时不重建 `layout`/`cascade`/`weight` 这些结构键 —— 那是骨架的职责，界面只提示重建。**列表页的提示指向 CLI**（`bash scripts/new-content.sh section <路径> --title 标题`）：新建面板里的 kind 一一对应 `new-content.sh` 的子命令，而列表页走的是 `section` 子命令，面板里并没有这个入口（`app.js` 的 `LIST_TYPES` 就是用来区分这两种提示的）。

## 7. 写入收敛

`data/taxonomy.yaml` 的追加不再由 Node 自己拼 YAML —— `new-content.sh` 提供了 `add-term <tags|categories> <词条>` 子命令（`--check` 只校验），界面只是调它。原先 Node 侧那份 `insertTerm`/`validateTerm` 已删除，词表的读、写、校验现在都只有 shell 一份实现。

同理，**页面 URL 不再由 Node 自己算，而是问 Hugo**：`hugo list all` 输出每页的 `path,permalink`（`lib/content.mjs` 的 `previewUrl` 读它，缓存 5s，保存/新建时失效）。所以 `permalinks` 规则、`pathToLower`（`CMC2026` → `cmc2026`）、front matter 的 `url`、中文的百分号编码都由 Hugo 说了算，配置改了不会与界面分叉；只有「Hugo 列不到这一页」（刚新建还没落盘、或 hugo 不可用）时才退回启发式，并标 `source: 'heuristic'`。

这条是通用原则：**能问工具的就不要自己实现**。此前两处重复实现（Node 拼词表、Node 算 URL）都因为「自己又写了一遍」而必然腐化，已删除。

### 7.1 公式写法自动修复（`\*`、`§`、圈号）

数学区里有三类写法会让 KaTeX 报错而整站构建中止，**而它们的正确写法都是机械可推的**：`\*` → `*`、`§` → `\S`、圈号 `①`–`⑳` → `\text{\textcircled{N}}`。但 `\*` 在 markdown 散文里是合法转义、`§3.4` 在散文里也该原样保留——所以**不能全局替换**，只能认数学区域。修法与扫描只有 `scripts/fix-math-escapes.mjs` 一份实现，管理页只是导入它的 `fixMathEscapes()`：

- **保存**（`handleSave`）：对「即将写入的正文」跑一遍。哪怕只是打开一个已写坏的文件、原样点保存，也会被修好。命中时响应里回传 `mathFix` 与修正后的 `body`，前端据此同步编辑器正文（不同步的话下次保存又会把坏文本写回去）并提示修了几处。
- **新建**（`handleCreate`）：喂给 `new-content.sh` 的 stdin 正文先过同一个函数，`mathFix` 一并回传，日志里打一行说明。
- **发布**：修在 `scripts/push-blog.sh` 里（管理页的「发布」就是调它，命令行发布同一入口共用），见 [`architecture.md`](architecture.md) 第 4 节。

扫描器先剔除围栏代码块与行内代码，再只对 `$$…$$` / `$…$` / `\(…\)` / `\[…\]` 内部动手：散文里的 `\*强调\*`、`§3.4`、代码块里的 `\*` 一律不碰。`\\*`（换行符 + 普通星号）也不会被误改。已知不覆盖四空格缩进的代码块（与列表缩进无法可靠区分）。

**保存路径故意不做第二层修复**：JSON 双重转义（`\\theta` 这类）要跑 Hugo 试渲染验证后才敢写盘，而管理页的保存要保持秒级响应，所以那一层只在 `push-blog.sh` 里由 `scripts/check-math-katex.mjs --fix` 执行（见 [`formulas.md`](formulas.md) 第 4.4 节）。

## 8. 删除：两步确认 + 预检

编辑器头部的「删除」按钮第一次点击先发 `POST /api/content/delete` 带 `dryRun: true`，`remove --dry-run` 把将删除的文件清单回报上来（渲染在 `#ed-delete-notice` 里，含文件数、未保存改动提醒、`git checkout --` 恢复命令），按钮转红变「确认删除」；第二次点击才真删。

**判定规则不在 Node 里**：`buildRemoveArgs()` 只做「必须在 `content/` 内、不含 `..`」的最小护栏，其余（连不连目录删、section 根拒绝）全在 `new-content.sh` 的 `cmd_remove`。

删除成功后要一起做四件事：清空编辑器占位、`loadItems(true)` + `renderTree()`、`renderCreateFields()`（课程/章节下拉跟着变）、并把预览改指到仍然存在的最邻近祖先 `_index.md`（`nearestSurvivingIndex()`）——否则 iframe 会停在已删掉的地址上。

重新渲染编辑器时必须 `resetDeleteArm()`：不解除武装的话，「确认删除」会落到下一个刚打开的页面上。

## 9. URL 与预览

预览由内置的 `hugo server -D -F --disableFastRender` 提供，iframe 指向 `http://127.0.0.1:<预览端口>/my-blog/<页面路径>/`。

**口径：右侧预览永远只代表「上次保存到磁盘的版本」**。编辑器里有未保存改动（正文或标题 / 标签 / 封面等元数据）时：

- 编辑器头部徽章、`#ed-preview-note`、预览状态条（`预览 :端口 · 已保存版本 · 未含未保存改动`）与 `#preview-dirty-badge` 明确标出，**不宣称未保存即时渲染**；
- 点「预览」/ 命令面板里的刷新只重载已保存页面，并提示未保存改动需先保存；保存失败（409）不刷新预览；
- 预览未运行或被 `--no-preview` 关闭时，iframe 舞台显示只读占位说明，不显示模糊旧页面。

**两个 hugo server 的坑，都在代码里处理掉了**：

- `--disableFastRender` 不能省（Fast Render 模式下新建的文件不会真正出现在站点里）
- `-F` 不能省（否则看不到日期写在未来的排期稿）

另外 hugo server 不会把「保存后固定链接变了」的页面注册到新地址上。**保存后是否重启不再由前端按文章类型和 `date`/`title`/`slug` 猜**：

- `PUT /api/content/file` 成功响应新增 `preview` 字段：服务端用 `previewUrl()`（问 `hugo list all`，缓存 5s，写入即失效；Hugo 列不到时退回启发式并标 `source: 'heuristic'`）算出保存后的 `url` 与 `href`（`previewRunning` / `previewReady` / `previewPort` 一并给）；
- 前端 `refreshPreviewAfterSave()` 把新 `url` 与当前预览 URL 对比：**地址没变** → 对同一 URL 追加一次性 `_xj` 参数强制重载；**地址变了**（任何类型、任何字段引起）→ 才调用 `restartPreview()` 重启后再加载新地址；正在看别的页面或预览未运行 → 只更新状态；
- 预览计算失败或超时不影响保存结果，接口仍返回已保存的 `version`。

## 10. 夜间模式

顶栏 `#theme-toggle` 切换，偏好存 `localStorage` 的 `admin-theme`（与站点主题用的 `skyrim-tone-v1` 无关）。

「行间 · 校勘台」的日间色板是暖纸 / 墨 / 黛青（`--bg: #f3efe5`、`--accent: #2f5d62`、`--seal: #a33a2c`），夜间是深墨 / 月白 / 绯红（`--bg: #0f1417`、`--accent: #86b7b0`、`--seal: #e0685a`）；旧 `--sakura` / `--gold` / `--frost` 只作为兼容别名指向新令牌。默认背景是 CSS 稿纸横线与极淡渐变（`workbench.css` 的 `body::before`），不再有插画背景。

- 状态是 `<html>` 上的 `data-theme="light|dark"`，`style.css` 只留 `:root` 浅色 + `html[data-theme="dark"]` 暗色两份色板。**不要再用 `prefers-color-scheme` 媒体查询**：系统偏好各写一份色板的话，会和手动选择互相打架（属性选择器特异性高于 `:root`，媒体查询里那份就永远漏出来）
- `ui/theme.js` 在 `<head>` 里**同步**加载（**不能加 `defer`**），属性要在首屏绘制前写进 `<html>`，否则会闪一下；点击绑定放在 `DOMContentLoaded`
- 没存过偏好时跟随系统，且系统偏好变了实时跟随；手动切换过就以手动选择为准，不再跟随
- localStorage 读写都包 try/catch（隐私模式下会抛错），沿用 `app.js` 里 `admin-create-kind` 那套写法
- `color-scheme` 跟着一起切，否则搜索框、复选框、滚动条这些原生控件还是浅色的
- `--log-bg` / `--log-fg` 有意不在暗色块里覆盖：日志区任何时候都是深底

**预览不同步，这是有意的**：管理页在 `:1414`、hugo 预览在 `:1313`，**端口不同就是不同 origin**，localStorage 不互通，所以切管理页主题不会影响 iframe 里的站点；要看预览的暗色就在 iframe 里点站点自己的主题按钮。不做 `postMessage` 同步——那得往站点模板加代码，为本地工具改站点不划算。

## 11. 安全边界

因为这个服务**能执行 shell**：

- 默认只绑 `127.0.0.1`
- 校验 `Host` 白名单（防 DNS rebinding：外来域名解析到 127.0.0.1 也会被拒）
- 所有写操作要求自定义头 `X-Admin-Request: 1`（防其他网页对本地端口发跨站 POST）
- 内容编辑路径限制在 `content/` 内，发布只能选择 Git 改动清单里的文件
- `--host 0.0.0.0` 只在显式传参时生效并打印风险提示

**界面资源绝不能放进 `assets/js/` 或 `assets/css/extended/`**：那两个目录会被主题合并进公开站点资源，等于把管理界面发到线上。所以它们在 `tools/admin/ui/`，由 Node 服务直接提供。

## 12. `启动管理页.bat` 的硬约束

**必须保持纯 ASCII + CRLF**，这不是风格偏好：批处理里一旦有中文，`chcp 65001` 之后 cmd.exe 会按错误的字节偏移重读文件、把半行当命令执行。实测症状很有迷惑性——窗口里出现 `'会自动打开' is not recognized as an internal or external command`，**但服务其实照常起来了**，所以只看到「能跑」就以为没事。

面向用户的中文提示由启动脚本和 Node 服务以 UTF-8 打印，`.bat` 里保留 ASCII 注释与英文错误。`.gitattributes` 的 `*.bat text eol=crlf` 固定了批处理行尾。

启动器找 bash 的顺序刻意**先查 Git for Windows 的安装位置、再退回 PATH**：`C:\Windows\System32\bash.exe` 是 WSL 的 bash，用它跑这个脚本路径会全错。顺序为 `ADMIN_BASH` → `%ProgramFiles%\Git\bin\bash.exe` → `%ProgramFiles(x86)%\...` → `%LOCALAPPDATA%\Programs\Git\...` → 从 `where git` 反推 `..\bin\bash.exe`。找不到就打印 Git 下载地址并 `pause`，参数原样透传（`启动管理页.bat --port 1415` 可用）。

## 13. 体检面板（把校验搬进界面）

`scripts/` 下那批校验脚本过去只出现在终端和 `push-blog.sh` 里。体检面板按**同一口径**跑一遍，并且**不在管理页里复刻规则**：`lib/checks.mjs` 只负责「调哪个脚本、怎么解析输出」，脚本改了规则界面自动跟上。

| 档 | 检查项 | 说明 |
| --- | --- | --- |
| 快检 | 校验清单一致性 / 分区结构 / 卡片页 / 卡片数据 / 课程资源清单 / 卡片组清单 / 模板 i18n 键 / 知识库同步 / 公式转义 / Front matter / 公式内容预检 / 标签词表 / 编辑器字段表（2026-12-19 浏览器实测 13 项 2.2s；空卡片组清单时该项 0ms 未启用） | 秒级项目。**管理页发布回归测试（`admin-publish`）已于 2026-12-19 移出快检**（真实 git 临时仓库 + 重试/并发/实例锁回归较慢），只在全检与 `node --test tools/admin/test/*.test.mjs` 里跑 |
| 全检 | 上面全部 + 管理页发布回归测试 / 公式真检 / 站点构建 / KaTeX 配对 / 站内链接 / 搜索索引 / 内容日期 / 教材清单 / CSS 拆包 / 正文与属性 / 体积预算 | 含慢项；依赖构建产物的检查排在「站点构建」后面。全检里的站点构建会重写 `public/` |

**那 72 秒不是检查逻辑慢，是 Windows 上 bash 逐文件开子进程的开销**（每次约 21ms；`check-frontmatter.sh` 原先对每个文件要调约 26 次外部命令，150 个文件 ≈ 3600 次 spawn）。改造做法与实测数字记在 `check-frontmatter.sh` 头部注释里 —— 三个脚本（frontmatter / sections / tags）都改成了「一次 awk 扫描 + bash 内建判断」。体检面板只是调用它们，所以自动跟上。

- 结果用 **SSE 流式**推：跑完一项推一项。慢项不会让界面全程空白，每项带耗时
- 阻断判定服从 `push-blog.sh`：`blocking` 的项失败时结论标「会阻断发布」；`check-tags` / `check-editor-schema` 只算提醒
- 状态分 `idle / running / ok / warn / fail / disabled`：`warn` 是「通过但有警告」或「不阻断发布」的失败，`disabled` 是主动跳过（未启用），**既不算通过也不算失败**；耗时统一格式化为 `77ms / 1.3s / 1m 05s`。侧栏体检入口用同一套摘要（`shell.summarizeChecks`），显示 尚未运行 / 运行中 n/m / n 项通过 / n 项未通过 / n 项未启用
- **依赖说明进入界面**：`lib/checks.mjs` 的 `ITEMS` 可写 `deps`（缺省按 runtime 推导：Node / Git Bash / Python+PyYAML / Hugo extended），`GET /api/check/items` 下发 `deps` / `emptyAware` / `runtime`；面板每项下方、图例与详情头部都显示「依赖：…」
- **空卡片组清单不强迫 Pillow（2026-12-19）**：`data/home-cards.yaml` 为显式 `[]` 时，`deck` 项直接返回 `status: 'disabled'`、`skipped: true`、`ms: 0`，摘要写「未启用：卡片组清单为空（[]，零依赖；跳过 Python / Pillow）」，不探测 Python。依赖说明里同时写明：**空清单应为未启用 / 零依赖；`scripts/check-deck.mjs` 属于 root 范围，待其本体更新后自动恢复真实校验**（管理端只是提前按同一口径跳过，没有改脚本）
- 输出解析成「文件 + 行号 + 级别」，按文件分组。路径解析覆盖 **`content/`、`archetypes/`、`data/`、`scripts/`、`layouts/`、`i18n/`、`assets/`、`static/`、`tools/`、`themes/`** 与 `.md/.ya?ml/.toml/.json/.sh/.mjs/.js/.py/.css/.html/.xml/.svg/.webp/.png/.jpg/.woff2` 等；同一行有多个文件时优先取带 `:行号` 的引用点
  - `content/` 下的文件显示「定位」按钮，直接打开编辑器并跳到正文行（文件行号减掉 front matter 高度才是正文行号）
  - 布局 / i18n / 资源 / 脚本路径显示「复制定位」（复制 `path:line`），不会误调编辑器去打开不存在的 `content/` 文件
- 全检里的「站点构建」会 `hugo --minify --gc --cleanDestinationDir` 重写 `public/`。`public/` 在 `.gitignore` 里，不会污染发布页的改动清单

## 14. 命令面板与快捷键

| 键 | 作用 |
| --- | --- |
| `Ctrl/Cmd + K` | 开/关命令面板（也可点顶栏「搜索」） |
| `↑` `↓`（或 `Ctrl+N` / `Ctrl+P`） | 移动选择 |
| `Enter` | 执行 |
| `Esc` | 关面板 |
| `Ctrl/Cmd + S` | 保存当前编辑的文件 |
| `Ctrl/Cmd + Shift + S` | 保存并切到发布页（与编辑器头部的「保存并去发布」同一个动作） |
| `Ctrl/Cmd + Shift + D` | 切到收藏库面板并重新加载（明度是现算的，重出卡面后要看新的就按它） |

面板里三类结果混排：**动作**（切 tab、跑快检 / 全检、刷新体检项、去库务各子项、刷新/重启预览、切主题、保存 / 保存并去发布 / 聚焦新建表单）、**文件**（本地已有的 `store.items`）、**正文命中**（`GET /api/search`，服务端按 mtime+size 缓存正文行，敲字时每 130ms 问一次也不重读磁盘）。正文命中带行号，回车跳到那一行。2026-12-19 补齐了卡片库 / 知识库 / 学习笔记 / 昼夜歌单 / 库务、全检与刷新体检项这些原顶栏页签对应的动作；旧的「去『新建』」「去『编辑』」「去『收藏库』」等标签全部保留。

### 14.1 三个「少跳一次」的动作

为「写完就能发」加的，都只做跳转与本地记录，**不新增任何写盘路径**：

- **最近打开**（`#tree-recent`，树上方，最多 6 条，存 `localStorage` 的 `admin-recent-files`）：树是按类型/分组分的（材料页还分了笔记 / 习题 / 实验三组），跨组找「刚写的那篇」要翻两组以上。**只记路径，标题每次从 `store.items` 现取**——文件被删或改名后条目自然消失，不需要另写失效逻辑。同名条目（每章都有「章节入口页」）右边补一个短标签：入口页（`index.md` / `_index.md`）取所在目录名、其他取文件名去 `.md`。树搜索框有输入时整块隐藏，让位给结果
- **保存并去发布**（编辑器头部按钮 / `Ctrl+Shift+S`）：保存成功后 `activateTab('publish')`。**保存失败不跳**——把人送到一个还没有改动的发布页没有意义
- **创建后直接打开编辑器**（新建面板的勾选框，默认勾上，存 `admin-create-open`）：创建成功后用 `createdFiles(stdout)` 的第一条 `openInEditor()`。批量建材料页（章节的 `materials` 多选）时取消勾选，留在原地看日志

深链：地址栏是 `#<tab>` 或 `#edit/<文件路径>`，刷新与收藏都能回原处；新壳另认 `#desk`、`#manuscripts`、`#library`、`#library/<子项>` 别名（`ui/shell.js` 的 `resolveHashLocation` 统一解析，旧链接永远优先兼容）。**只做单向同步**——状态变化时写 hash、hash 变化时恢复状态，不回写，否则两边互相触发。

未保存保护：有脏文件时 `beforeunload` 拦一次；切换文件 / 最近打开 / 命令面板打开另一文件前先按文件暂存并 `confirm()` 说明「已暂存、未写盘」；树与最近打开里当前未保存的条目带「未保存」点，其他文件有浏览器暂存时带「暂存」徽标。详见 §14.3。

### 14.2 少填几个框：选项折叠与标题派生（2026-09-18）

四处「减少要面对的选项」的改动，都不减少能力，只是把低频项从首屏挪走：

- **新建文章不再要求先想一个目录名**。`post` 的 `slug` 字段去掉 `required`，并挪到「标题」之后 —— 人通常只想先把标题写下来。留空时由**服务端**派生（`lib/content.mjs` 的 `derivePostDirSlug`，`handleCreate` 里调用，响应用 `derivedSlug` 回传、界面打一行日志）：标题能得出 ASCII slug 就用它（`My First Post` → `my-first-post`），否则用 `post-<站点今天>`，重名依次加 `-2` / `-3`（用 `postDirNames()` 比对现有目录）。
  - **为什么可以自动派生**：文章的 URL 与目录名无关 —— posts 的固定链接是 `/:year/:month/:slug`，那个 `:slug` 取自 front matter 的 `slug`（没写就用标题）。目录名只是一层内部组织，唯一要求是别撞名。
  - **为什么要求 ASCII**：非 ASCII 目录名会触发 `new-content.sh` 的「slug 含非 ASCII 字符」警告。中文标题若直接当目录名，每建一篇文章都刷一条警告，而**警告一多就没人看了**（这是本仓库反复踩的坑）。所以中文标题退到 `post-2026-09-18` 这种日期名。
  - 课程 / 项目 / 子项目的目录名**保持必填**：它们直接进 URL，必须是有意选的。
- **低频字段折进「更多选项」**：新建表单的 `date` / `description` / `series`，编辑器的 `weight` / `math` / `icon`。统一由 `more: true`（新建，`KINDS` 的字段规格）与 `EDITOR_LOW_FREQ`（编辑器，`app.js`）标记。
  - 折叠**不等于隐藏**，字段仍可改；`check-frontmatter.sh` 要求必填的键（`title` / `date` / `draft`）**不能**折进编辑器的「更多」—— 缺必填项时那个红色提示要能一眼看到（第 6.1 节的坑）。
  - 新建面板的折叠块里已经有值（拖入 .md 带进来的日期/描述）时**自动展开**，不让导入的值藏在收起的区块里让人以为没生效。
  - 因为 `#create-fields` 之外多了 `#create-more-fields`，`snapshotCreateFields` / `restoreCreateFields` / 提交收集三处的选择器都改成了 `#create-form` —— 用 `#create-fields` 会在每次重渲染（如往词表加了新词）时把日期与描述清空。
  - 系列随之变成一个普通的 `data-field` 字段（`index.html` 里加了 `data-field="series"`），提交时的特判那段删掉了。
- **发布页的两块默认收起**：「最近提交」与「CI 状态」去掉 `<details open>`。它们是查证用的，不该跟「提交说明 + 发布按钮」抢首屏。

### 14.3 未保存改动的按文件带版本浏览器暂存（2026-12-19）

`beforeunload` 只能拦一次确认，误关标签页或浏览器崩了，没保存的正文与元数据就没了。编辑器现在把「正在编辑的整份内容」按文件路径存进 `localStorage` 的 `admin-stage-v2`（纯函数与 localStorage 适配在 `ui/staging.js`，Node 测试可直接导入）：

- 每条记录：`path`、`baseVersion`（打开文件时 `GET /api/content/file` 返回的内容 SHA-256，与保存冲突判定同一个版本）、`local`（正文 + 全部字段值 + 封面 image/alt/caption）、`base`（打开时基线）、`savedAt` / `updatedAt`、`bodyOmitted`（正文超限时）；**正文、标题、日期、标签、草稿状态、cover 等任何未保存改动都进同一条记录**，不只是正文。
- 有未保存改动时**防抖 300ms** 写一次；不脏了（保存成功 / 恢复后还原）立刻删掉该条目。切换文件、最近打开、命令面板打开、`beforeunload`、`pagehide`、页面隐藏时同步 `flushStageNow()`，最后几笔改动不会丢。
- **切换文件前明确保护**：当前文件有未保存改动时先暂存，再弹 `confirm()` 说明「已按当前文件版本暂存到浏览器本地（未写盘），切回可恢复；现在切换吗？」取消则不切换。最近打开走同一个 `selectFile()` 入口，因此同样受保护。
- **重新打开文件时**：若暂存与磁盘内容不同（或版本不同 / 旧版 `admin-drafts` 迁移来的），编辑器顶部显示**浏览器暂存**提示：暂存时间、摘要（如「正文 + 字段 title、tags + 封面 cover.alt」）、以及「恢复全部暂存 / 仅恢复正文 / 对比磁盘与暂存 / 丢弃暂存」。恢复只填回编辑器并标成未保存，仍然要点「保存」才写盘；切换回来的当前实敲内容不会对自己弹恢复提示。
- **版本不同的暂存**：`classifyStage()` 返回 `stale`（磁盘在暂存后被外部改过）。提示明确写出打开版本与暂存基于的版本、本地内容仍保留；恢复后保存会进入 409 冲突流程，或可先对比 / 复制。
- **旧 `admin-drafts` 迁移**：首次启动把 `content/` 下的旧暂存迁入 `admin-stage-v2` 成 `legacy` 条目（`baseVersion: null`，只含正文，不冒充同版本）；`data/reader1801/*.yaml` 的读本暂存仍留在旧 key 给读本编辑器用。
- **保存 409**：`api.send` 把 HTTP 状态挂在 Error 上；409 时本地内容原样留在编辑器并立即写入暂存，编辑器顶部出现冲突面板，给出选择：
  - **重载磁盘版本（本地暂存保留）**：重新 GET 最新磁盘内容替换编辑器；本地内容不删，转为可恢复的暂存（标记为基于旧版本），可再恢复 / 对比 / 丢弃；
  - **对比本地与磁盘**：按字段列出 `旧 → 新`，正文给 unified diff（`ui/staging.js` 的 `formatStageDiff` / `unifiedDiff`）；
  - **复制本地正文 / 复制本地字段与封面**：写入剪贴板，供粘贴到别处合并，避免冲突时丢稿。
- 单文件正文超过 400KB（`localStorage` 通常只有 5MB）时不把正文塞进暂存，但仍保留字段 / 封面改动并显示提示，不静默截断半截正文。
- 暂存只写浏览器本地，**从不写盘**。保存到仓库后的文件才会进入发布页的待选清单；删除文件后对应暂存条目一并清理。

另外，预览口径见 §9：有未保存改动时编辑器头部与预览状态条都明确标出「预览 = 上次保存版本、未含未保存改动」，不会把保存前页面说成即时预览。


## 15. 插入图片

正文里**粘贴或拖入图片**即落盘：

- 存到**当前编辑文件所在目录**（Hugo leaf bundle 约定），插入的引用是 `./文件名`
- `POST /api/asset/upload` 收 `data:` URL；白名单 png / jpg / webp / gif / svg / avif，单张上限 8MB（该路由的 JSON 请求体上限相应提到 16MB，其余接口仍是 8MB）
- 文件名清洗后去重（`x.png` 已存在就写 `x-2.png`），`resolveContentPath` 保证只落进 `content/`
- 图片保存为仓库里的真实文件。通过管理页发布正文时，同批勾选引用到的新增图片。

## 16. 预览：宽度与设备宽度

- 中间的分隔条可拖动（宽度存 `localStorage` 的 `admin-preview-w`），双击复位到默认 `42vw`
- 三档设备宽度：桌面（撑满）、平板 834px、手机 390px，存 `admin-preview-device`；后两档在 iframe 上加边框与阴影，切回桌面即还原

## 17. 发布与重试

在 `main` 勾选改动，生成待发布差异，再填提交说明并确认。预览展示所选文件合并暂存和未暂存改动后的最终版本。Git 已识别的改名会同时选中旧路径和新路径。校验从基准提交和所选文件构建隔离快照，其他文件保留原来的暂存及未暂存状态。所选内容、所选路径的暂存记录或本地 HEAD 在预览后变化时，需要重新预览。远端有待同步的提交时，先核对本地、远端和最近通过线上验收的 SHA。

同一个管理服务同时只接受一个发布任务。刷新页面或重新打开「发布」可继续查看进度和日志。提交后推送失败时，可从该任务重试同一 SHA，后续工作区编辑留在本地。已推送而线上状态待确认时，重试会重新核对部署。GitHub Actions 若明确失败，可从对应运行日志查看原因或重跑作业。任务记录随当前管理服务进程保留，服务重启后可通过最近提交、远端和部署 SHA 核对进度。

发布页同时展示：

- **草稿与排期**：`drafts` / `futureDated` 逐条列出。草稿行有「转正式」——只改 `draft` 一个字段（`PUT /api/content/file`），正文原样交回，服务端按行替换，其他内容不动
- **最近提交**：`recentCommits`（`git log --oneline`）
- **CI 状态**：`GET /api/ci` 读 GitHub Actions 最近 6 次运行、远端 main 和最近通过 Pages 部署验收的提交。公开仓库可匿名读取，可用 `GH_TOKEN` 提高限流额度。

CI 这块走 `curl` 而不是 Node 的 `fetch`：这台机器上 `fetch` 直连 `api.github.com` 会挂（实测 socket 超时 / 504），同一地址走本地 HTTP 代理 7 秒回 200。代理来源按优先级：`ADMIN_PROXY` → `HTTPS_PROXY` → `https_proxy` → **后台探测到的本地端口**。结果缓存 5 分钟，发布后自动失效。

**代理探测不在启动路径上**（2026-09-18 改）：原先 `start.sh` 在启动时同步跑 `curl -m 3 -x … api.github.com/rate_limit`，按 `7891 → 7890 → 10809 → 1080` 逐个试；本机没有代理在跑时四次全超时，实测「双击 → 浏览器打开」要 **8774ms**，其中 8.1 秒是这段静默等待，而它只服务 CI 那一小块。现在改由 `lib/ci.mjs` 在服务起来之后**后台**探（`warmProxyProbe()`，不 await）：

- 探测顺序改成「先 TCP 探端口（毫秒级，不 fork 进程），端口确实开着才用 curl 验证它真能代理」——「没有代理」这个最常见的情况下后台只花几百毫秒
- 真正要读 CI 时才 `await` 探测结果（`discoverProxy()`），所以发布页的 CI 面板行为不变
- 已设 `ADMIN_PROXY` / `HTTPS_PROXY` 时直接用，不探测

同一次改造还改了 `lib/content.mjs` 的 `listContent`：**按 (路径, mtime, size) 缓存每个文件的解析结果**。前端每 6 秒轮询 `/api/state`，而 `listCache` 的 TTL 只有 1.5 秒 —— 每次轮询都在重新读盘并解析全部 150 个 markdown（约 45ms，一小时 600 次）。有了这层缓存，轮询退化成 150 次 `stat`（实测 9ms）。**没有新鲜度代价**：mtime 变了就自动重解析，所以别的会话在外面改文件也能在下一次列表里看到（这与 `lib/search.mjs` 的正文行缓存是同一套做法）。


## 18. 新增 API

| 路由 | 作用 |
| --- | --- |
| `GET /api/check/items` | 检查项表（来自 `lib/checks.mjs`），含 `fast` / `blocking` / `deps` / `emptyAware` / `runtime`；界面用它渲染左栏、依赖说明与图例 |
| `POST /api/check` | 跑体检，SSE 流：`start` / `item-start` / `item-done` / `done`；`item-done` 可带 `status: 'disabled'` + `skipped: true`，`done` 给 `skipped` 计数 |
| `GET /api/workbench` | 库务各模块状态（`deck` / `cards` / `notes` / `concepts` / `music` 的 `count` / `enabled` / `badge` / `note` / `source`），按磁盘清单现算；空清单标「未启用」 |
| `PUT /api/content/file` | 带 `version` 保存；成功响应除 `version` / `changed` / `mathFix` 外新增 `preview`（服务端算出的 `url` / `href` / `exact` / `previewRunning` / `previewReady` / `previewPort`），409 保留 `currentVersion`；缺版本 428 |
| `GET /api/search?q=` | 正文全文搜索，返回 `path` / `title` / `line` / `text` / `kind` |
| `POST /api/asset/upload` | 图片落盘，返回 `{path, markdown}` |
| `GET /api/ci` | GitHub Actions 最近运行、远端 main 与最近通过 Pages 部署验收的 SHA |
| `POST /api/publish/preview` | 输入所选路径，返回可确认的预览标识、基准与差异 |
| `POST /api/publish` | 接收预览标识与提交说明，启动后台发布任务 |
| `GET /api/publish` | 读取最近任务、阶段与日志 |
| `POST /api/publish/retry` | 接收失败任务标识，继续推送或复核已生成的提交 |
| `GET /api/backup/list` | 列出仓库外状态目录里的本机源码快照（不含已删除的任何内容） |
| `POST /api/backup/create` | 复制当前已提交与未提交的站点源文件到仓库外，生成逐文件 SHA-256 清单 |
| `POST /api/backup/verify` | 按快照标识重新校验全部文件大小与哈希 |
| `POST /api/backup/restore-preview` | 将快照复制到新的独立目录并生产构建，不动当前工作区 |
| `GET /api/deck/list` | 收藏库清单 + 卡面明度体检（`scripts/deck-edit.py list --json`，见第 21 节）；`data/home-cards.yaml` 为 `[]` 时不调用脚本，直接返回 `{ok:true, empty:true, cards:[], count:0, note, lightness:{skipped:true}}` |
| `GET /api/deck/face?image=` | 卡面缩略图（`assets/images/cards/` 下的产物，只接受平铺文件名） |
| `POST /api/deck/plan` | 改动预演：脚本 `--dry-run`，回 unified diff，**不写盘** |
| `POST /api/deck/apply` | 改动落盘（与 plan 同一份 ops，只差 `--dry-run`） |
| `POST /api/deck/rank` | `scripts/rank-deck.py --check` / `--apply`（body 里 `apply: true` 才写回 rank） |
| `POST /api/deck/regenerate` | 重出卡面：`tools/cards/make-cards.py` |

`lib/` 里新增四个模块：`checks.mjs`、`search.mjs`、`asset.mjs`、`ci.mjs`。

## 19. 已知限制

- 只在本机可用（不做在线后台）
- 2026-12-19 起同仓库只允许一个管理服务：获得状态目录里的实例锁；正常退出释放，崩溃后凭 PID 与心跳回收。多个标签页共用同一服务即可，不要再手动开第二个实例
- 体检的**全检会重建 `public/`**（数分钟）。期间预览照常，但别同时点发布——`push-blog.sh` 自己还会再构建一遍，白等一次
- CI 状态要有能连 `api.github.com` 的通道（本机得靠代理，见第 17 节）。拿不到时那块只显示「读不到」，**不影响发布本身**
- 拖入 .md 的客户端上限 **4MB**（更大会被拒；服务端 JSON 请求体上限是 8MB）
- **不能改目录名**：材料页的分组、以及所有页面的 URL 都由目录名决定，而管理页只写 front matter 与正文。改名要在外面 `git mv`（提示语里就是这么写的，见 3.1）
- `start.sh` 的 `usage()` 用 `sed -n '2,14p' "$0"` 打印文件头注释——**改文件头时行号要一起调**（注释块是第 2–14 行）

## 22. 并发写入、发布恢复与源码快照（2026-12-19）

- **状态目录**：默认是 `%LOCALAPPDATA%/SkyrimBlogAdmin/<仓库路径摘要>`（其他系统是 XDG state 或 `~/.skyrim-blog-admin/<摘要>`）；可用 `ADMIN_STATE_DIR` 指定。里面只有实例锁、发布任务日志／已审阅快照与恢复副本，绝不放进公开站或 Git。`ADMIN_BACKUP_DIR` 可单独指定快照仓库，默认是其下 `snapshots/`，必须在工作仓库外。
- **编辑版本**：`GET /api/content/file` 返回内容 SHA-256 `version`。`PUT /api/content/file` 必须带回打开时的版本：不匹配返回 `409`（文件已被外部编辑器或其他标签页改动），缺版本返回 `428`。服务在计算字段与数学修法后会再次读盘核对后，才用同目录临时文件替换原文件；成功响应返回新 `version`，编辑器据此更新。没有版本信息的旧客户端不再允许写正文。草稿快捷“转正式”会先重新 GET 再带版本保存。
- **单实例锁**：服务在监听端口前原子取得 `instance.lock`，记录 PID、端口与心跳；第二个同仓库实例退出并说明占用者。空目录在启动窗口内不当作陈旧锁；已退出 PID 或超时心跳的锁会被原子替换。正常 SIGINT／SIGTERM 释放锁，进程退出再同步兜底。
- **发布任务**：`publish-job.json` 随 `review`/`start`/阶段行/完成同步写入状态目录。重启读到 `running:true` 时不会把它当作成功：先核对本地 `HEAD`、远端 `refs/heads/main` 与落盘快照（提交树和父提交都可确认）—— 尚未提交且本地远端仍为基准，则从原已审阅快照重新校验再提交；本地已提交但远端仍在基准，只推同一 SHA；远端已是该 SHA，只标为“已推送、线上验收待确认”并禁止重试再次推送；三方对不上则停为 `needs-confirmation`，不自动强推或新建第二个提交。`GET /api/publish` 的 `reconciliation` 与 `recovered` 给界面说明当前是哪种状态，“重试”按钮不会出现在待对账状态。
- **已审阅快照**：预览 token 仍只在本进程内存里（最多八个）；只有已开始任务保存发布脚本必需的已审阅清单（不含展示用 diff）。中断前尚未开始的预览过期就重新生成。
- **备份/恢复**：`createSnapshot` 用 `git ls-files --cached --others --exclude-standard -z` 列文件，收录已提交和未提交源码，跳过忽略项、`public/`、`resources/`、依赖缓存、`.env*`、常见私钥、符号链接；清单记录基准提交、脏状态、逐文件大小／哈希和总摘要。`verifySnapshot` 能指出缺失、大小不符、哈希不符或清单被改；`restoreSnapshot` 只有校验通过且目标不存在或为空时才复制，绝不覆盖。管理页“本机源码快照”与 `python` 无关的零依赖命令 `node tools/admin/backup.mjs create|list|verify|restore` 共用同一模块。**本机快照不等于异地备份**，导出到其他设备前不能抵御整机丢失。

回归位置：`tools/admin/test/durability.test.mjs`（锁、快照、恢复）、`server-http.test.mjs`（真实 HTTP 保存冲突与备份、第二实例拒绝；2026-12-19 追加保存响应 `preview`、空清单 `/api/workbench` / `/api/deck/list` 与体检 SSE 跳过断言）、`publish.test.mjs`（落盘与三种重启对账）、`workbench.test.mjs`（新壳深链/摘要、带版本暂存与恢复、409 分类、预览刷新计划、体检解析/路径目标/空清单跳过、库务状态）。`admin-publish` 回归测试已移出快检、保留在全检与本地 `node --test tools/admin/test/*.test.mjs`。

## 20. 外观：行间 · 校勘台（2026-12-19；2026-12-22 起已被 §0 的 ITERLIGHT Studio 外观覆盖，本节留作历史）

当前外观见 §0：日间 **暖纸 / 墨 / 黛青**，夜间 **深墨 / 月白 / 绯红**。色板令牌在 `style.css` 顶部（`:root` 与 `html[data-theme="dark"]` 两份），壳层 / 侧栏 / 顶栏 / 面板 / 响应式在 `workbench.css`（后加载）。面板改为近乎不透明的纸面（`color-mix(card 96%)`），默认背景是 CSS 稿纸横线加极淡渐变（`body::before`），**不再有插画背景**。

- **对比度（按 WCAG 相对亮度公式复算）**：日间 `--accent #2f5d62` 配 `--accent-fg #fbf9f3` 6.97:1，`--muted #5d6969` 在 `--card #fbf9f3` 上 5.41:1；夜间 `--accent #86b7b0` 配深字 `#0d1618` 8.22:1，`--muted #9ba7a6` 在 `--card #151b1f` 上 7.01:1。`--seal`（绯红）只做点缀与激活/警示，不承担正文长段；侧栏始终是深墨底（`--nav-bg: #182528` 日间 / `#0a0e11` 夜间），活动项用纸色/月白底反转。旧 `--sakura` / `--gold` / `--frost` 只保留为兼容别名。
- **品牌**：字标「行间 · 校勘台」用衬线显示体（系统字体栈 `--font-display`，不引外部字体/网络请求）；几何印记是原创 SVG（方印 + 「行」的两横 + 「间」的两竖 + 朱砂点），favicon 是 `ui/brand.svg`（`.svg` 已在 `STATIC_TYPES`）。旧 `ayaka.ico` 不再作为默认标签页图标；如仍有桌面快捷方式指向它，可在需要时自行换图标。
- **旧资源**：`ui/ayaka-bg.webp`、`ayaka-day.webp`、`ayaka-night.webp`、`ayaka.ico` 仍留在目录里（不动 root 的历史文件），但 `index.html` / `style.css` / `workbench.css` / `app.js` **不再引用任何 `ayaka*` 图片**。旧版外观（冰蓝/霜白/樱花粉、66% 半透明面板、庭院插画背景与蒙版）只保留在 git 历史与本节旧记录中，**不要重新接回默认视觉**。
- **换图 / 换色**：改 `style.css` 顶部令牌或在 `workbench.css` 调整壳层即可；界面资源只能放 `tools/admin/ui/`，`server.mjs` 的 `serveStatic` 只接受 `ui/` 下的平铺文件名（`[A-Za-z0-9._-]+`，无子目录），新增扩展名要同步加进 `STATIC_TYPES`。
- **响应式**：`@media (max-width: 1500px)` 把发布 / 库务 / 体检的两列表单改纵向，编辑树宽收到 216px；`≤1180px` 预览落到下方；`≤980px` 侧栏变横向可滚动导航条（体检状态卡仍在），`≤680px` 表单单列、预览缩到 58vh。`prefers-reduced-motion` 下关闭动画。

## 21. 收藏库面板（首页卡片墙的清单）

首页卡片墙的卡是 `data/home-cards.yaml` 里的 57 条（单一事实源：模板 `layouts/_partials/home-cards.html`
与卡面生成器 `tools/cards/make-cards.py` 都读它）。这个面板管的就是那个文件：**列表 / 缩略图 / 搜索、
明度体检、改 名字 / 系列 / 等级 / 工艺、上移下移、删除**，外加把两个现成脚本接到按钮上。

**当前仓库状态（2026-12-19）**：`data/home-cards.yaml` 是显式空数组 `[]`，所以收藏库在界面上标为「未启用（样张阶段）」；`GET /api/deck/list` 直接返回空结果（`empty: true`），**不调用 Python / Pillow**；体检里的「首页卡片组清单」也按空清单显示未启用并跳过（见 §13）。面板的搜索、预演、写盘、定级、重出卡面 API 与脚本入口都保留，以后清单恢复非空时按本节旧规则自动工作。历史「57 条」是这份清单曾经的内容规模。

**与「卡片库」是两个面板，别合并**：卡片库管的是知识库（数学库 / CS 库）的卡，走 `tools/wiki-publish/cards.py`，
四个来源各自写回源头；收藏库管的是首页收藏卡（`craft` / `rank` / `style` / 取景那一套）。tab id 分别是
`cards` 与 `deck`（`#deck` 深链直达；命令面板里有「去『收藏库』」与「收藏库：跑定级差异」两条动作）。

### 21.1 写盘只有一条路：`scripts/deck-edit.py`

界面不解析也不生成 YAML（硬规则 14：写盘一律转交脚本）。服务端把面板发来的 ops 原样转给脚本：

| 命令 | 作用 |
| --- | --- |
| `python scripts/deck-edit.py list --json` | 清单 + 明度体检（`GET /api/deck/list` 用它） |
| `python scripts/deck-edit.py apply --stdin --dry-run` | 预演：出一份 unified diff，**不写盘** |
| `python scripts/deck-edit.py apply --stdin` | 同一份 ops 落盘 |

ops 是 JSON，`index` / `to` 都是 1 起的**顺序号**（就是面板上显示的那个号）：

```json
{"ops":[{"type":"update","index":3,"fields":{"style":"silver"}},
        {"type":"move","index":5,"to":2},
        {"type":"delete","index":7}]}
```

- **行级手术，不重新序列化**：只改被打到的那些行（`update` 就地换值、`move` / `delete` 挪或删整条），
  其余行逐字保留 —— 清单里那些注释（分组说明、工艺分布的实测数字）不该被一次改名字洗掉。
  实测：`move` 出去再挪回来，文件 **sha1 逐字节相同**。
- **每条卡带着它的组注释一起搬**：`- image:` 上面紧贴的那几行注释（`# ---- 黑长直少女：…`）算这条卡的一部分；
  删掉某组第一条时注释交给组里下一张，删掉最后一条时一并删掉并在结果里报出来。
- **写盘前自检**：改完的文本再解析一遍，卡数、必备字段（`image` / `src` / `name` / `style` / `rank`）、
  产物与「系列+名字」唯一性都对得上才敢写；不过就**整份不写**并返回 `ok:false`。自检过了才生成 diff ——
  顺序不能反，否则自检不过时也会显示一份「看起来能落盘」的 diff。
- **`craft_exempt: true` 是显式豁免**：明度规则（§十八）判它违规也放行，面板上标成「豁免」而不是「违规」。
- 允许改的字段只有 `name` / `series` / `rank` / `style`：写别的（如 `credit`）会被脚本拒掉并说明原因。

### 21.2 明度体检列

规则是 `docs/card-redesign-brief.md` 第十八节那张表（亮 `L≥185`、中 `140≤L<185`、暗 `L<140` 各允许哪几种工艺），
**实现只有 `scripts/deck-edit.py` 里那一份**，界面不复刻：

- **L 现算、不写进清单**：卡面图缩到 60×84 取灰度均值，与 `work/工具/craftfit.py`（那次体检的实测脚本）
  同一套口径。57 张复算值逐张对得上（观星 180.3 / 夜思 146.4 / 初始之音 37.3 / 雨幕 64.0），
  分布 亮 32 / 中 12 / 暗 13，违规也正好是那次实测报的 2 张（观星、夜思挂星屑）。**换图后自动重算**。
- **只判 8 种口径里的工艺**：现有的 `foil` / `holo-prism` / `silver` / `starnight`，加上新 8 种的代码
  （`emboss` / `pearl` / `goldfoil` / `inkwash`，表在 `scripts/deck-edit.py` 的 `CRAFT_CODES`）。
  还没并进那 8 种的旧工艺（`washi` / `ink` / `yukika` / … 共 44 张）标**「不判定」而不是违规** ——
  工艺正在从 16 种收到 8 种，这期间乱判就是谎报。**迁移若换了代码名，改 `CRAFT_CODES` 一处即可。**
- **允许集合里每种都标「实现没实现」**：`available` 取自渲染链上真实存在的工艺代码
  （`data/card-styles.yaml` 的键 + `21-card-styles.css` / `21-card-deck.css` 里的 `.home-card--*`），
  没实现的那种只显示、不给点（点了也写不出东西）。
- **一键改成推荐值** = 该档允许集合里**第一个有实现的**工艺（表序取 §十八 那张表），只对违规卡出现；
  允许集合里其它有实现的工艺也能直接点，都只是把「工艺」下拉填上，仍要走「预演 → 写盘」。
- 工艺与等级的中文名不是这里编的：工艺名从 `layouts/_partials/deck-manifest.html` 的 `styleLabel` 表
  配 `i18n/zh.toml` 现取，等级名同源于 `deckRank*`。
- **需要 Pillow**（读 webp 算明度）：缺了就整列留空并在面板上说明，其余功能照跑。

### 21.3 预演 → 写盘

改动先变成 diff 才允许落盘：`POST /api/deck/plan`（脚本 `--dry-run`）把 unified diff、逐条改动说明、
自检结果回显到面板；确认后 `POST /api/deck/apply` 发的是**刚预演过的那一份 ops**（ops 存在界面侧，
服务端只转发）。面板头部写明这一版是「预演（没有写盘）」还是「已写盘」—— 两处共用同一个面板，
标错就等于骗人。改动落盘后列表会重拉，选中的卡按**名字**找回（移动 / 删除会换顺序号）。

### 21.4 接上来的两个现成脚本（逻辑不复刻）

| 按钮 | 调的脚本 | 说明 |
| --- | --- | --- |
| 跑定级差异 | `scripts/rank-deck.py --check` | 清单 rank 与建议档的差异（实测：21 张） |
| 应用建议档 | `scripts/rank-deck.py --apply` | **写回清单**，所以按钮要点两次确认 |
| 重出卡面 | `tools/cards/make-cards.py` | 改完 style / 换图之后要跑；也点两次确认 |

输出原样贴进面板（`#deck-tool-log`）—— 判分、取景、出图都在脚本里，界面不解读也不复刻。

### 21.5 已知边界

- **删除只删清单里那一行**：`assets/images/cards/` 下的卡面产物（以及 3D 用的深度图）不在这里删，
  留着会被 `node scripts/check-deck.mjs` 报成孤儿产物 —— 面板会提示，但真要删产物得走终端。
  理由是产物归 `tools/cards/` 那条链，界面只碰清单这一个事实源。
- **缩略图按 `?v=<产物 mtime>` 取新鲜度**（浏览器缓存 300 秒）：重出卡面后 URL 自动变，不用清缓存。
  卡面路由只接受 `images/cards/<平铺文件名>.webp|png`，与静态资源同一条纪律（不给子目录、不给 `..`）。
- 面板不显示 `crop` / `pad` / `flat` —— 取景与垫底是生成器的输入，改它们要看图，不适合在表单里盲改；
  `src` / `credit` 只在详情里作为只读信息露一行。
- 57 张缩略图按需加载（`loading="lazy"`），一次进面板不会把 2MB 卡面全拉下来。

## 旧版正文与发布核对

在编辑器打开「查看与恢复旧版正文」，选择当前路径最近 20 次新增或修改中的一版。改名前的历史不在列表内。只读预览不会改动文件。「将此版本填入正文」只替换正文，保留当前标题、日期、标签及草稿状态。检查内容后保存，刷新右侧预览，再到发布页逐项核对所选路径和差异。已上线的错误可按此流程重新提交修正版，原提交记录保留。未提交过的内容使用浏览器暂存恢复。
