# ITERLIGHT 2.6 · 验收报告（仓库内简版）

日期：2026-12-23（Asia/Shanghai）  
基线：`c292eb19`（2.5 最终）→ 功能提交 **`a6fa1d32`**  
线上：<https://skyrim86.github.io/my-blog/>  
CI：Deploy Hugo Site to GitHub Pages，run [51213325992](https://github.com/Skyrim86/my-blog/actions/runs/51213325992) **success**（build / deploy / 线上入口检查均 success；新 run 三条 check-run annotations 均为 0；日志确认新增静态门禁 51/51 已在 CI 执行）。  
过程区：`work/iterlight-2.6/`（不入库、不部署；索引见其 `README.md`）。  

**结论**：读本收起目录后正文按真实视口居中、原生两级折叠目录完整保留；全站普通公开页/长内容/课程门户/两门读本拥有同一对真实可用的顶部/底部悬浮控件；Studio 五工作区、Course Studio 嵌入体验、真实设备外观预览及放大预览均已落地并验证；性能做了冻结基线 A/B 实测后保留现状，CI 固定版本定向更新到 Node 24 运行时。**公开 Blog 正式画风、已发布主题/插画仍待所有者确认，本轮未更改。**

## 1. 计划项状态

| 计划项 | 状态 | 实际结果与证据入口 |
|---|---|---|
| Work A1 收起目录正文居中 | **完成** | 1156×603 收起后误差 **0.0078px**（旧 +139.32px）；1024×540 **0px**（旧 +77.28px）。165/165 浏览器矩阵、独立 197/197 读本回归与 51 项静态门禁全部通过。 |
| Work A2 回到顶部/回到底部 | **完成** | 原生双按钮，真实滚动/边界禁用/短页隐藏/减弱动态/键盘/无 JS 页脚回退；`scrollHeight` 增长时跟到底部。最终 **1476/1476**，189 张过程截图；静态门禁覆盖 75 渲染页。 |
| Work B Studio 视觉/体验精修 | **完成** | 新立体主义推进为「编辑工坊」；五工作区与关键子视图全视口/明暗复核。Node **72/72**、只读交互 **37/37**、几何/专注 **92/92**、axe 14 次 0 violations、96 张最终截图。 |
| Work C Course Studio 嵌入 | **完成** | 嵌入态唯一 40px 上下文栏与单一滚动区，重复壳层/空预览列收口；独立预览可逆收起。只读交互 **46/46**、隔离写入 **20/20**、预览隔离 **10/10**、`test_ui` **7/7**。 |
| Work D 真实设备预览/放大 | **完成** | iframe 真实 CSS 视口：桌面 **1440×900**、平板 **820×1180**、移动 **390×844**，实测 `innerWidth`/媒体查询与标签一致；放大、1:1、返回不重载、不额外构建。真实只读 **42/42**、隔离全流程 **44/44**。 |
| Work E1 性能审查 | **完成（测量后保留现状）** | round2 264 runs，0 失败；每页恰 +1 JS 请求，冷传输 +2,186–2,635 B（CSS+JS）；字体/图片/JSON 字节不变；计时无可靠 A/B 变化（3 对非重叠被判为噪声，不作提速/回归结论）。 |
| Work E2 CI 维护 | **完成** | 官方 Node 24 运行时版本固定到 commit SHA：checkout v7.0.1、upload-artifact v7.0.2、upload-pages-artifact v5.0.1、deploy-pages v5.0.1、actions-hugo v3.3.0（lychee v2.9.0 保持）；推送后真实部署成功且无 Node20 警告 annotations。 |
| 回归/保护/线上 | **完成** | 全量 `push-blog.sh --validate-only` / 发布门禁通过；46 个受保护公开站源文件 SHA-256 一致；真实 1414 外观状态未变；线上 Edge **19/19** 实测通过。 |
| Firefox / Safari、真实触屏/读屏、真实用户字段 | **未验证** | 仅 Windows 11 Edge 159（Chromium headless）实机；axe 为自动扫描，不冒称完整无障碍认证或跨浏览器实测。 |
| 公开 Blog 第二套艺术方向/正式主题 | **待所有者决定** | 未改已发布 `spectrum/standard` 与 2.3 角色插画/品牌资源；未调用计费图像服务、未新增公共艺术素材。 |

## 2. Work A · 读本居中与双向快捷控件

### A1 读本目录收起（硬要求）

- **实现**：`assets/css/iterlight/31-reader.css` 在 901–1439px 用 `--reader-rail-clear: 58px` 对两侧做对称避让，取消旧 `margin-right:64px` 单侧预留；`margin-inline:auto` 按真实 `clientWidth` 居中，保留 standard/wide/max、字号、行距与专注模式独立全幅规则。`assets/js/reading-controls.mjs` 用字符 Range 锚定顶栏下第一行可见文字，在宽度变化时以 `behavior:'instant'` 保持当前阅读行，不动 sidebar 内部滚动、hash、模式或读取偏好。
- **前测**（`work/iterlight-2.6/evidence/baseline-probe.json`，Edge，整课 STAT 510 第 1 课）：1156×603 收起后 article 342.64..1092，中心 717.32（视口中心 578 → **+139.32px**）；1024×540 收起后中心 589.28（中心 512 → +77.28px）。
- **后测**（`work/iterlight-2.6/evidence/reader-acceptance.json`，165/165）：1156×603 收起后 203.31..952.67，中心 577.99，误差 **0.01px**；1024×540 中心误差 **0px**；1440/1366/1156/1024、标准/宽屏/最大化、昼夜、减弱动态、STAT 510/501、整课/分节/深链/专注全部覆盖。收起前后阅读字符 top 偏差 ≤1.5px（独立回归实测 ≤0.19px）；重新展开恢复 side+article 几何；短屏 Aa 15 个控件全部视口内且中心命中；390 移动抽屉关闭后正文几何不变。
- **独立复核**：`work/iterlight-2.6/reader/REPORT.md`——适配 2.5 全套 197/197、静态 outline 17/17 + minified 17/17 + fixture 19/19、`check-css-split`/`check-i18n`/`check-consistency`/`check-links`/`check-motion` 均通过。390 下读本正文仍按 342px 可用阅读栏（左 6px、右侧工具 40px+安全区）居中，相对完整 `clientWidth` 的 −24px 为既有可用栏策略、抽屉开关不改变；未为追整屏中心把正文压窄。
- **回归门禁**：新增 `scripts/check-reader-chrome.mjs`（51 项），在 `.github/actions/validate/action.yml`、`scripts/push-blog.sh`、`tools/admin/lib/checks.mjs` 同步登记为阻断项；红/绿证明确认旧单侧 `margin-right:64px`、quick-nav 写入 history、回退链接重复可见等回归会被判失败。

### A2 全站双向悬浮控件

- **实现**：`layouts/_partials/quick-nav.html` + `assets/js/quick-nav.js` + `assets/css/quick-nav.css`（并进各页既有新站 CSS bundle；旧工具箱/回退页单独引用）。两个 40×40 原生 `<button>`（回到顶部/回到底部，`aria-label`/`title` 中文，SVG `aria-hidden`/`focusable=false`）随视口固定在右侧安静栏；无 JS 时保留页脚 `回到顶部 ↑` 原生锚点并由 `html.js` 隐藏回退以免重复；旧 PaperMod `#top-link/#bottom-link` 同时废除。
- **行为**：按真实 `document.scrollingElement` 计算可滚距离；到顶/底分别禁用且禁用态仍清晰可辨（深色页脚/面板上保持不透明表面）；短页/无滚动空间隐藏并在 resize/内容变化后自动恢复；滚轮/触摸/指针/滚动键可中断底部意图；`prefers-reduced-motion` 即时跳转；不写 URL/hash/history、不触碰目录内部滚动；在移动抽屉/读本搜索模态、专注模式、打印与读本 1440+ 打开 Aa/复制/状态面板时让出位置；音乐播放中滚动不打断音频，点击快捷控件时既有音乐 outside-click 收起面板但保持播放。
- **窄屏不遮正文**：≤1599px 为内容壳预留右侧安全栏（只增内侧右 padding，不改 header/footer 对齐、背景块或 home hero 图）；≤900px 为 56px，实测 54 个核心流程文字/控件与快捷控件最小间距 8px；390/320 不再遮挡正文，模态打开时自动隐藏。
- **底部真实到达**：`quick-nav.js` 在底部意图期间跟踪懒加载评论/图片使 `scrollHeight` 增长（如 1156×603 post 1129→1351），一次点击追到真实底部，用户输入可取消；分节模式只滚当前有效页面。
- **验收**：`work/iterlight-2.6/a2/REPORT.md`——最终全量 **1476/1476**，0 失败；core 1060、core-320 133、reader 98、keyboard 27、reduced-motion 16、theme 28、short-page 10、history 7、no-js 6、music 79、continuous 12；189 张截图。覆盖首页/关于/课程/搜索/项目/长项目文/两门读本/旧工具箱；真实鼠标点击、边界禁用、连续操作、键盘 Tab/焦点可见/Enter、昼夜、滚轮打断、音乐本地 WAV 路由、Aa/目录/抽屉/专注。既有长项目文 390 溢出（117px）、STAT501 320 溢出（12px）与本次控件无关且隐藏 quick-nav 仍在，未归因于本轮。

## 3. Work B · Studio 五工作区精修

- 沿用 2.5 五主入口与原 hash；视觉推进为「编辑工坊 / 装订索引」：左侧蓝品牌平面与 01–05 编号装订索引，顶栏大号工作区名 + `01 / CONTENT` 印记，纸面细线/字重/留白；内容页反向边注 FIELD NOTES，发布版本胶囊/改动清单/提交说明分区，知识库/体检空态与列表重排，外观页先动作后控制-校样两列（≤1080px 单列且控制在前），去掉重复工作台标题与技术字段堆叠。
- 只读真实 1414：**72/72** Node 测试、**37/37** 交互验收（公共 iframe 预览 View Transition abort 单独记录 1 次，非预期页面错误 0）、**92/92** 几何/焦点/状态保护、axe **14 次 0 violations**、Work D 只读复验 **42/42**；最终明暗 96 张截图，0 横向溢出、0 裁切控件、0 页面错误。真实外观 `version=df6384d88f21`、`dirty=false`、候选 2 个不变。
- 证据：`work/iterlight-2.6/studio/REPORT.md`、`screens/final-{light,dark}/`、`evidence/studio-*.json`。

## 4. Work C · Course Studio 融入 Studio

- 嵌入态（`?embed=1`）用唯一 40px 上下文栏（课程下拉、信息/资源/读本/PDF、校验/发布）取代旧重复导航/大标题/介绍；`100dvh` 单滚动区，编辑工具栏吸顶，短 iframe（<660px）自动折叠「标题与简介」，按 iframe 宽度断点测试 892/760/364px 无内部横向溢出。独立 1416 在 `--no-preview` 下隐藏整列空预览（1440 下主区 669→**1214px**）；带真实预览时 `226px | 768px 主区 | 446px 预览`，新增可逆收起/展开预览（旧栏内 × 仍可恢复）；iframe 内嵌入态新标签 URL 精确写 `?embed=1` 并配 `embed-preview-off`，不显示无效预览。
- 验证：真实 1414/1416 两课只读交互 **46/46**（信息/资源/读本/PDF/校验/发布，昼夜/短屏/编辑器/预览）；隔离夹具写 **20/20**、带真实预览隔离 **10/10**；`test_store 11/11`、`test_content_pipeline 4/4`、`test_course_shortcuts 2/2`、`test_ui 7/7`、完整 Node **72/72**；27 个真实课程/清单/PDF 文件哈希一致；临时 1428/1429 已停止。未做完整生产发布或 CourseForge PDF 重建，不声称端到端生产链重验。
- 证据：`work/iterlight-2.6/course-studio/README.md`、`screens/{before,after,isolated}/`、`evidence/`；文档已同步 `docs/course-studio.md`、`tools/course-studio/README.md`。

## 5. Work D · 真实设备视口与放大预览

- 2.5「桌面」实际 596×621（≤860 菜单布局）已修正：iframe 本身保持设备 CSS 宽高，只对 canvas `transform:scale()` 适配容器；**桌面 1440×900 / 平板 820×1180 / 移动 390×844**，状态条实时显示目标与 iframe 实测 `innerWidth/innerHeight/matchMedia/导航形态/缩放`。适合「适配」完整显示构图与「1:1」像素滚动；放大预览用 fixed 覆盖层 + `inert` + Esc/返回，不调用 Fullscreen API、不重载 iframe，保留页面/设备/昼夜/草稿/构建条件，镜像保存/放弃按钮。
- 真实 1414 只读 **42/42**：桌面实测 1440×900、`≥901` 导航为 flex 菜单按钮隐藏，适配比例 **0.397**；平板 820 命中 ≤860，移动 390 命中 ≤560；放大状态桌面比例约 0.726，返回原比例 0.397，`buildId`/版本/候选/清单/字节不变；切页/昼夜/设备/缩放 0 次 POST、0 次额外 `/api/art/preview`。隔离副本 **44/44** 跑通导入→草稿→1 次 Hugo 构建→各视口/放大→过期/失效恢复→保存→冲突 409→两步回滚，回滚后 `hugo.toml`/清单/艺术目录逐字节恢复；单测 **21/21**。
- 说明：双栏桌面适配约 40% 仅适合看整体构图，看细节用「放大预览」「1:1」「新标签 ↗」；放大 overlay 依赖停用 `.panel.active` 入场 transform，本轮已加 CSS 规则；未改后端/真实艺术。
- 证据：`work/iterlight-2.6/appearance/REPORT.md`、`README.md`、`screens/after/`、`screens/after-isolated/`、`evidence/`。

## 6. Work E · 性能与 CI 维护

- **性能 round2（当前主报告）**：`work/iterlight-2.6/perf/README.md` + `evidence/summary-round2.md`。A 为 detached `c292eb19`、B 为当前工作树同条件 Hugo 0.165.0 生产构建；Edge headless 本机 loopback，desktop/narrow × cold/warm + Slow-4G/4×CPU，6 页（home/about/courses/reader/search 真实查询/project），**264 measured runs，0 失败**。
  - 每页 **+1 个 JS 请求**（quick-nav，2007 B minified）+ 冷传输 **+2,186–2,635 B**（CSS +717–805 B、JS +1,156–1,588 B；reader 另含 reading-controls +428 B gzip）；字体/图片/JSON 字节 Δ=0。
  - desktop-cold LCP 中位 A→B：home 172→180、about 172→180、courses 176→184、reader 532→636、search 496→496、project 192→172 ms；所有区间重叠（†）。135 对计时中 round2 有 3 对非重叠（仅 desktop-cold/project 的 Task/Layout/Load，B 快 20–40ms），round1 无且无机制解释，记为噪声/环境漂移，**不宣称提速或回归**。
  - 冷传输成本主体是 CJK 字体（66–93%，reader 1.381 MB/1.485 MB）；搜索查询桌面既有 CLS 0.4336（A/B 及冷/暖/节流一致，narrow 0）。warm 命中缓存传输 0 B。KaTeX 字体/图片 lazy 既有策略有效。未改公开站资源/字体/图片。
- **CI**：官方 release / action.yml 核对运行时，5 个固定 pin 更新到 Node24 版本，`lychee-action v2.9.0` 与 `./.github/actions/validate` 保持；`pin-actions --dry-run`、Python YAML parse、`check-consistency`、`check-reader-chrome`、`check-motion`、`push-blog --validate-only` 通过。推送后真实 `Deploy Hugo Site to GitHub Pages` run success；`gh api .../check-runs/*/annotations` 为 0，旧 Node20 warnings 消失；CI 日志确认新静态门禁 51/51。CI 复核说明：`work/iterlight-2.6/ci-perf/README.md`（未验证项是未来其他 run；未改外部服务/权限）。

## 7. 保护、服务与复跑

- **内容/资产保护**：46 个基线保护文件（17 章正文、2 教材元数据、4 回归章节、3 文档清单、`hugo.toml`、`data/art-assets.yaml`、22 静态艺术品牌文件）本轮前后 SHA-256 **46/46 一致**；真实 1414 已保存版本、dirty=false、候选 02/03 不在库内且未动；真实 27 个课程/清单/PDF 文件一致。`work/iterlight-2.5/**` 原证据未动（仅根报告归档副本写入 `work/iterlight-2.5/FINAL-REPORT.md`）。
- **真实运行入口**（仅 127.0.0.1）：Studio <http://127.0.0.1:1414/>、Course Studio <http://127.0.0.1:1416/>、真实 Hugo 预览 <http://127.0.0.1:1313/my-blog/>；由 `my-blog/启动 ITERLIGHT Studio.bat` 或 `cd my-blog; node tools/studio/launch.mjs --no-open` 一键启动（结束会同时关闭三项）；隔离验收端口 1427/1428/1429/18731/18732 均已停止。
- **流水线复跑**：`cd my-blog` → `bash scripts/push-blog.sh --validate-only`（含新 `scripts/check-reader-chrome.mjs` 51 项，exit 0）；`node scripts/check-consistency.mjs`；`node scripts/check-motion.mjs --site public`；`node scripts/check-reader-chrome.mjs`。浏览器过程套件在 `work/iterlight-2.6/{scripts,a2,reader,appearance,studio,course-studio}/`（相应 README 有命令）；性能重建/运行见 `work/iterlight-2.6/perf/README.md`。
- **线上复验**：部署后 Edge 对 `https://skyrim86.github.io/my-blog/` 实测 **19/19**（`work/iterlight-2.6/evidence/live-after-deploy.json`）：首页/长项目文真实回到底部与顶部且 URL/历史不变；STAT 510 1156×603 与暗色 1024×540、STAT 501 1156×603 收起/展开中心误差、阅读行、偏好/hash 与布局恢复；390 移动抽屉/快捷控件。截图 `work/iterlight-2.6/screens/live/`。

## 8. 已知限制 / 未验证 / 待决定

1. 仅 Edge 159 / Windows 11 headless；未测 Firefox、Safari、真实触屏手机、NVDA/VoiceOver、真实用户性能字段/线上 LCP。axe 0 violations 是 14 次自动扫描结果。
2. 公开站 390 长项目文档既有内部横向溢出 117px（320 时更宽）与 STAT501 320 的 12px 既有溢出不属本轮修改，未掩盖也不宣称已解决；A2 安全栏防遮挡验证以非溢出页面完整通过，存在既有溢出的文档仅对控件层做部分抽测并在 `a2/REPORT.md` 明列。
3. A2 读本 1440+ 打开 Aa/复制/状态面板时隐藏快捷控件、模态抽屉/搜索打开时隐藏、专注模式隐藏（关闭后恢复）；这是有意的层级避让，不表示这些临时状态下控件仍可点击。点击快捷控件会让已展开的音乐面板依既有 outside-click 收起为 mini，音频持续播放不中断。
4. 读本窄屏采用 342px 可用内容栏居中（左侧安全边距），不按整屏 `clientWidth` 强行对称压缩可读宽度；此既有策略抽屉开关不变。
5. 性能 A/B 为本机 headless loopback 与 CDP 节流模拟、共享工作机噪声明显；结论是「+1 JS 请求/+2KB 级静态增量，无可靠计时改善或回归」，不是线上真实用户体验测量。
6. 公开 Blog 新艺术方向与正式主题未定；本轮只精修 Studio 与既有已发布公开站工程/交互，不部署未确认艺术。

*详细过程证据：`work/iterlight-2.6/README.md`、`work/iterlight-2.6/a2/REPORT.md`、`studio/REPORT.md`、`course-studio/README.md`、`appearance/REPORT.md`、`reader/REPORT.md`、`reader/gate/REPORT.md`、`ci-perf/README.md`、`perf/README.md`。*
