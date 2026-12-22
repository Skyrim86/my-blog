# ITERLIGHT 2.4 · 验收报告（仓库内简版）

日期：2026-12-22（Asia/Shanghai）  
完整过程、原始读数、命令与证据索引见过程区 `work/iterlight-2.4/FINAL-REPORT.md`（不入库）。

## 0. 交付一览

| 项 | 结果 |
|---|---|
| 主代码提交 | `09f21425` `feat(iterlight): 2.4 Studio art workbench, appearance wiring, reader short-viewport fix, search CLS`；后续小修见本文件所在提交 |
| 线上 | <https://skyrim86.github.io/my-blog/>（CI Deploy success；线上 `html[data-il-palette]` 已见） |
| A 公开站 | 短视口 Aa 修复；搜索 CLS 0.06→0；320px 头部溢出修复；PDF/搜索/音乐/主题回归 |
| B Studio | 艺术资源「本地候选 → 衍生 → 真实 Hugo 预览 → 保存 → 备份回滚」闭环；`ilPalette` / `ilContrast` / 五个主视觉槽位接到首页与关于页 |
| C 图像工具 | 官方 Codex CLI `image_gen` 交接工具（`tools/art/codex-art.mjs` + skill）；官方 Images API adapter 仅离线；本工具真实生成 3 张新立体主义候选（本地） |
| D 新立体主义 | 独立本地原型 <http://127.0.0.1:4410/>；3 张候选原图 + 设计说明/对照/截图；**未上线、未定稿** |
| 保护 | 未改真实课程/手记/知识库正文；未发布新艺术到生产；`themes/`、`content/`、`course-chapters/` 无 diff |

## 1. A · 公开站

### A1 短视口 Aa 设置面板

- 根因：901–1439px 与 ≤900px 的竖轨 `.reading-controls` 用 `transform: translateY(-50%)` 居中，成为 `position: fixed` 子元素（`#reading-panel` 等）的包含块；1156×603 下面板 `top=-60.8`、字号组 `-48.8…-4.8`。短高度下 sticky 页头（z-index 80）也盖住面板上沿。
- 修复：`assets/css/iterlight/31-reader.css` 去竖轨 transform（`top/bottom + height: fit-content + margin-block: auto` 居中）；面板 `max-height` 按 `100dvh` 减页头/底部按钮/安全区间距推导并在内部滚动；`assets/js/reading-controls.mjs` 重开时 `scrollTop=0`。
- 1156×603：面板 `168.7…591.0`、字号组 `180.7…224.7`、15 个控件命中 0 失败、`scrollY 0→0`；真实线上复测同为 `168.7…591.0`。
- 实机 Edge 矩阵：**117/117**（8 视口 × 6 状态 × 顶/中滚动 + 抽屉/缩放/极短屏补充）；基线 56/106。1560 次控件命中与 Tab 全部通过；26 个内部滚动面板可达；ESC 关闭并还焦点；PDF 链接为对应课程。
- 限制：仅 Chromium/Edge；无读屏/NVDA 实测；焦点按 disclosure 留在 Aa（无 focus trap）。

### A2/A3 回归与性能

- 搜索浏览器回归 48/48；音乐状态回归 55/55（`after24`）；PDF 回归 4/4（90 HTML / 19 条链接 / 17 章 Aa 面板）；主题开关、6 条路由 × 3 视口（1440 / 1156×603 / 390）无横向溢出、无错误：24/24；320px 下 6 条路由溢出消失，菜单 popover 可开。
- 搜索 CLS：**0.06 → 0.00**（原因：defer 的全站搜索脚本在首次绘制后才填入 8 条快速入口，页脚被推下 224px；把搜索 bundle 改为在 `layouts/search.html` 的 `#searchbox` 之后按解析顺序加载）。本地 3 次与线上 3 次均 0。LCP 本地 84→80ms / 线上中位 828ms（次要）。
- 2.4 基线（`80d29269` 冻结 worktree）与当前（`09f21425` 构建）同条件各 3 次：见 FINAL-REPORT 表。读本 LCP 544→404ms 属 localhost 波动（同一构建两次测量 296/404ms），不宣称改善；传输 +3KB（0.2%）。读本 LCP 元素是文字 P；阻断 woff2 后 LCP 344 vs 348ms → 本机证据不支持「字体是首屏 LCP 瓶颈」；字体仍是读本传输的大头（Serif used 718KB + Sans used 553KB），进一步子集化是后续可做的最大杠杆，本轮未动。
- 未验证/不宣称：Firefox/Safari；读屏；axe 的 incomplete 不算通过。

## 2. B · Studio 真实闭环

- 入口：`启动 ITERLIGHT Studio.bat` / `node tools/studio/launch.mjs`。当前实例：管理 1414、课程 1416、Hugo 预览 1313（均 127.0.0.1）。
- 艺术资源面板：只读总览（原 35 项）；新增「ITERLIGHT 新站外观」工位与「本地候选」区。`workbench` 数据、导入（PNG/JPEG/WebP ≤20MB、宽≥560）、Pillow 生成 560/840/1536 WebP 衍生（原图只在 `ADMIN_STATE_DIR/art-inbox`，不公开）、草稿（`ilPalette` / `ilContrast` / 5 槽位）、真实 Hugo 预览（`--config hugo.toml,override` 构建进状态目录，不写仓库）、保存（版本冲突 / 备份 / 改 `hugo.toml` + `data/art-assets.yaml` + `static/iterlight/art/local-<id>-*` / 真实构建校验 / 失败回滚）、备份回滚（同时清新增衍生）。
- 主题接线：`[params.appearance]` 新增 `ilPalette`（spectrum/vermilion/jade）、`ilContrast`（standard/high）、`ilHomeDay/ilHomeNight/ilAboutDay/ilAboutNight/ilAboutStudy`；`baseof.html` 与 `home.html` 输出 `data-il-*`，`il-art-family.html` 解析槽位并回退，`il-appearance.html` 消毒。旧主题面板不触碰 `il*`（旧请求字节不变）。
- 证据：隔离副本 API 冒烟 32/32；隔离副本浏览器 UI 24/24；真实 Studio（真实仓库）浏览器流程 **15/15**（导入 2 张候选→草稿预览不写仓库→放弃→保存 jade/high→1313 真实页面变为 jade→两步回滚→状态与 git 一致）；仓库保持 clean（`hugo.toml` / `data/art-assets.yaml` 哈希与保存前一致）。
- 已把新立体主义候选 02、03 导入 **本机 Studio 的 art-inbox**（仅本地候选、未选用、未保存、未上线）；真实 Studio 的草稿已清空到默认 spectrum。
- 旧全量 Studio 测试：69/69（含新增 `iterlight-look.test.mjs`，需 Pillow 的集成项在本机运行通过；无 Pillow 环境自动跳过）。

## 3. C · 官方生图协作

- 现状复核：Codex CLI 0.153.0、`Logged in using ChatGPT`、`image_generation` 稳定 true；当前无 `OPENAI_API_KEY`；没有调用付费 API。
- 新工具：`tools/art/codex-art.mjs` + `.agents/skills/codex-art/SKILL.md` + `.tests`（13/13 在过程区）。`--dry-run` 可校验；真实运行 `codex exec ... --enable image_generation`，只收本次新 PNG，写 receipt（sha256/尺寸/会话/日志/末条回复），不读凭据，清掉子进程 `OPENAI_API_KEY`。本轮用它在 **ChatGPT Plus 额度**下真实生成 3 张（01/02/03 全部成功，1536×1024）。
- 两条路径边界：Codex 内置 `image_gen` = 真实、方案额度、不可指定图像模型/quality/seed/mask/张数；官方 OpenAI Images API adapter（独立仓库 `dsh_image_studio` 4.0.0，115/115 离线测试，仍**从未 live 调用**）= 需 API key + 单独计费 + 明确费用确认。旧 Image Studio 私有订阅端点不再使用。
- 报告：`work/iterlight-2.4/codex-collab/REPORT.md`。

## 4. D · 新立体主义探索（本地 / 未定稿）

- 候选：`work/iterlight-2.4/neocubism/raw/`（01《折页与透镜》v0：解构不够；02《夜的两面》Céleste 夜；03《页即空间·习作 B》Mio 日）+ `CANDIDATES.md` 来源/自评/待定项。
- 原型：<http://127.0.0.1:4410/>（localhost，独立静态站，无 CDN）。页面：首页、关于·作品、工坊、课程、读本样张、对照 2.3。
- 检查：Edge + axe-core 4.14.1：**92/92 checks**，36/36 矩阵行（6 页 × 1440×900 / 1156×603 / 390×844 × 昼夜）无 pageerror / console error / 失败请求 / 横向溢出 / 破图；38 个内部目标全 200、24 个 hash 目标存在；主题跨页持久 8 步；reduced-motion 生效；截图 28 张。axe：violations = **0 节点**，**incomplete = 1668 节点（全部 color-contrast）**——来自 KaTeX 的 aria-hidden span、伪元素图版与装饰箭头，**不能据此宣称全站对比度通过**；另有独立令牌算术 35 对（正文最低 4.52:1、焦点环最低 4.86:1）只覆盖令牌组合。
- 设计：受控几何解构（清晰网格 / 折面与视角驱动的不对称版式 / 高饱和大色面 + 纸白留白 / 读本保持安静）；昼夜两态；不沿用 2.3 的发光透镜/彩虹飘带语言。
- 证据：`work/iterlight-2.4/neocubism/docs/{DESIGN-NOTE.md,COMPARISON.md,CHECK-REPORT.md,checks/,screenshots/}`；`README.md` 有复跑入口。
- 限制：原型不含 2.3 的搜索索引、音乐、PDF、整本读本目录、专注/沉浸等，不能直接替换正式站；未测 Firefox/Safari/读屏；本地性能记录不能与线上比较；候选画作版权/许可清理未完成。
- 状态：**未选画风、未部署、未进入正式 `hugo.toml` 槽位默认值**。需要所有者决定：新立体主义是否作为正式画风、解构强度、元素数量与系列方向。
- 说明：计划提及的更早实验（《折叠的夜》《未翻过的一页》《页即空间》）未在工作区/可检索会话中找到文件，本轮未看过其原图；01–03 是依计划书面方向独立新做。
