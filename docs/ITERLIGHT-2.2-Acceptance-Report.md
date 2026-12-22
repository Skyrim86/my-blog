# ITERLIGHT 2.2 — 实施与验收

日期：2026-12-22（Asia/Shanghai）。在 2026-12-21 第二轮视觉修订之上，完成公开站
信息架构与首页/课程页收敛、原生音乐播放器、日食式明暗过渡、字体与搜索按需加载、
以及统一的本地 ITERLIGHT Studio。规范见
[Visual Identity & Design System](ITERLIGHT-Visual-Identity-and-Design-System.md)；
第二轮基线见 [ITERLIGHT Implementation & Acceptance Report](ITERLIGHT-Implementation-and-Acceptance-Report.md)。

## 1. 公开站

- 顶栏统一为 **课程 / 知识库 / 手记 / 工坊 / 关于** 五项；知识库在无公开词条时也保留，
  不再临时消失。目录 popover 以五个 room 为主，另有搜索/标签/语录等次级入口。
- 首页改为「原画 + 标题 + 真实数字」一张海报：日间用第二轮《向日面》，夜间用第一轮
  《夜棱镜回望》；原画在靠纸/墨一侧用渐变淡入底色，不再使用独立墨块。日间/夜间都
  保留 2 门课程、17 个公开读本单元、2 个项目的真实数字。
- 首页课程区从逐章清单改为两张编辑顺序的课程卡（时间序列分析在前、回归分析在后），
  含学科/STAT 代码、中文名、拉丁名、短摘要与已上线进度；`data/course-editorial.yaml`
  是顺序与短摘要的唯一来源。课程目录同步改为两张卡与搜索/学科筛选；课程主页只留
  章目标题，参考资料折叠。全部 17 个读本单元均走新的 ITERLIGHT 壳。
- 知识库空态重做为「定义 / 定理 / 证明 / 方法」四格 + 诚实空态（0 条已确认），不画假
  词条；搜索页首屏改为 8 个两列快速入口，不预取索引；页脚统一品牌、阅读/索引、
  音乐/RSS/源码与版权。

## 2. 阅读器与音乐

- 读本页全部迁到 `iterlight` 干净 head 与 reader bundle；搜索、练习、设置面板的样式
  抽到 `32-reader-tools.css`。≤900px 普通阅读态把目录/搜索/Aa 收为右侧竖排图标轨，
  正文让出右边距；设置面板打开时停在轨道左侧，不遮住关闭按钮。专注模式仍用原布局。
- 音乐播放器改为原生 shadow-DOM 控制器，**移除 media-chrome**（也删除了未被引用的
  静态文件）。默认不显示；页脚「音乐 ♪」或键盘触发后出现左下角小圆盘，播放后才常驻；
  展开为左下方编辑式唱片套面板（渐变谱线、内联 SVG 封面、进度/音量/循环/曲目）。
- 保留同一套六首曲目、连续播放 iframe（带标签的 dialog、Escape 焦点返回）、Media
  Session、刷新后曲目/进度/音量/循环恢复与可见重试。焦点模式隐藏整个播放器宿主而
  音频继续；移动端面板让出右侧阅读轨（16px 间隙）。所有控件 ≥44px，支持 reduced motion。

## 3. 明暗过渡

- `static/bell/tone.js` 与 `assets/css/view-transition.css` 实现从主题按钮位置扩散的
  圆形日食式 View Transition（约 600ms），页头/页脚用命名区域固定。目标主题原画先
  解码再揭幕；夜间图只在意图（悬停/聚焦/按下）时取，空闲不下载另一主题图。
- 用户选择后清除旧的 `?tone=` 参数；快速连点以最后一次意图为准；读本页用安静交叉
  淡入、不替换整页快照、不改变滚动位置；`prefers-reduced-motion` 立即切换。

## 4. 性能与搜索

- CJK 可变字体按字形使用频率拆为 `*-used.woff2` / `*-extra.woff2`，由
  `fonts-cjk.css` 的互不重叠 `unicode-range` 声明；当前页面只取 used 与拉丁字体。
  完整子集移到 `tools/iterlight/font-sources/`，不再随公开站发布。
- 搜索页不再预加载 `index.json`；第一次查询先取主索引 + 术语（约 120 KiB gzip），
  再按主索引完整命中指向的课程取对应读本分片（单课程最大约 71 KiB），必要时补其余
  课程；两门课全量最坏约 249 KiB gzip（预算 280 KiB）。读本搜索仍是单书索引。
- 读本页预加载 used 字体，并把 `.study-menu` 直接渲染在阅读控件内（不再由 JS 从
  grid 中挪出），消除首屏布局位移；页头固定高度也消除了移动端 8px 跳动。

### 实测（3 次中位数，Edge 159，cache disabled）

| 路由 | LCP ms | CLS | 传输量（KiB） | 请求数 |
|---|---|---|---|---|
| home-light | 168→144 | 0→0 | 3362.2→1784.5（−47%） | 20→20 |
| home-dark | 204→216 | 0→0 | 3362.2→2356.5（−30%） | 20→22 |
| courses | 144→188 | 0→0 | 1337.6→802.6（−40%） | 19→20 |
| tsa-course | 224→160 | 0→0 | 2752.9→1505.8（−45%） | 19→20 |
| tsa-lesson-01-light | 424→576 | 0→0 | 3425.9→1902.5（−44%） | 46→25 |
| tsa-lesson-01-dark | 464→620 | 0→0 | 3425.9→1902.5（−44%） | 46→25 |
| library | 116→132 | 0→0 | 1333.6→797.7（−40%） | 19→20 |
| search | 108→116 | 0.05→0.06 | 1670.0→800.3（−52%） | 18→18 |
| projects | 204→200 | 0→0 | 1355.2→815.8（−40%） | 19→20 |
| about | 128→152 | 0→0 | 1742.8→1188.7（−32%） | 22→22 |
| mobile-home | 168→172 | 0→0 | 2908.8→1581.4（−46%） | 20→20 |
| mobile-reader | 488→440 | 0.86→0 | 3425.9→1902.5（−44%） | 46→25 |

基线是冻结的 `6a70eb9f` 构建；为消除机器负载时差，前后在 2026-12-22 同一时段
各重测 3 次（Edge 159、cache disabled、CDP transfer）。原始数据：
`work/iterlight-2.2/baseline/perf-before-now.json` 与 `perf-after.json`。
**LCP 在本机波动很大**：读本单次 400–980 ms，跨次中位数 424→576 ms（暗色 464→620）；
这是实验室噪声/资源竞争，不能宣称 LCP 全面变快。传输量、请求数与 CLS 是本轮稳定收益。

### 扩展性隔离测试

在过程区复制站点后注入合成数据（不写入真实仓库/知识库）：**22 门课程**（2 门真实 +
20 门规模测试、80 个合成读本单元）、**100 篇合成手记**、**300 个合成知识词条**。
`hugo` 构建 **907 页、7.2 s**，整站 raw 105.9 MB；主搜索索引仅 132.0 KiB gzip
（22 门课共 22 个读本分片，最大 70.4 KiB），搜索「规模检索词 05」只请求
`scale-reader-05` 分片并正确命中；课程目录 22 张卡无溢出；300 词条的知识库页面
178.1 KB raw、无溢出，单条词条页 15.5 KB。该数据只用于隔离验证，已不在公开仓库。

### 无障碍审计

用 axe-core 4.14.1 对 **48 个基础状态**（12 条路由 × 1440/390 × 亮/暗）、
**8 个交互状态**（移动菜单、音乐面板、阅读设置、读本搜索、专注模式、目录抽屉、
练习弹层、搜索结果）和 **9 个 Studio 状态**（亮/暗/移动 + 课程 iframe）实测，
**65 个状态 0 violations**。修掉的问题包括：代码行号/注释对比度、表格滚动区重复
landmark 与空 MathML 表头、课程卡/PDF/主题/阅读控件/音乐队列的可访问名与可见文字
不一致、焦点模式退出按钮对比度、Studio 的嵌套交互、预览/CI/备份刷新按钮结构。

知识核心测试 9/9；CourseForge 完整套件 155/155（含真实 PDF 构建与 Web 构建；在
Windows 需把 `.venv\Scripts` 放进 PATH，否则 MCP stdio 测试找不到 `courseforge`
命令）；两个 SKILL.md 的 front matter 与本地链接通过只读检查，课程技能安装器
`--dry-run` 通过。

## 5. ITERLIGHT Studio

- 新增统一启动器 `tools/studio/launch.mjs` 与 `启动 ITERLIGHT Studio.bat`：同时拉起
  管理页（1414）与课程工作台（1416），探活后打开管理页；默认带 Hugo 预览，端口冲突/
  同仓库已有实例会明确失败。统一模式下课程工作台发布按钮停用，发布回到管理页。
- 管理页改名 **ITERLIGHT Studio**，新增「课程」标签嵌入 Course Studio（`embed=1`、
  主题跟随、隐藏它自己的顶栏侧栏），与「知识确认」标签。
- 「知识确认」是知识库唯一写入口：调用 `tools/knowledge/kb.mjs` 的 overview / confirm /
  remove / sync / check，参数用 argv 传递、可用 `KB_ROOT` 隔离；旧版笔记/概念直写
  API 默认返回 410，后台笔记同步关闭，只有显式 `ADMIN_LEGACY_KB=1` 才恢复。
- 管理页视觉收拢为与公开站同源的暖纸/夜墨/电光蓝/粉/酸绿令牌，补了 `studio.css`、
  `knowledge.js`、`studio.js` 与对应测试；未改真实知识库数据。

## 6. 验证（2026-12-22）

- 构建：`hugo --gc --minify --cleanDestinationDir` 通过（105 页，0 错误）。
- 浏览器功能：TSA 11/11、回归 13/13；音乐主验收 71/71、补充 11/11；主题探针
  （浅→深、深→浅、持久化、`?tone=`、快速连点、reduced motion、读本滚动保持）通过。
- 视觉审计：45 个状态（13 条路由 × 1440/1366/768/390/1920，含明暗）0 横向溢出、
  0 console/page error、0 ≥400 响应；截图与 JSON 在过程区
  `work/iterlight-2.2/round1/final-shots/`。
- 搜索：`check-search-engine.mjs` 17 项通过；`check-search.mjs` 生产查询 Top 3 8/8，
  基础首包 120 KiB、单课程分片 71 KiB、全课程最坏 249 KiB（预算 280 KiB）。
- Studio：`node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs` 45 通过；
  `python tools/course-studio/test_store.py` 7 通过；隔离 `KB_ROOT` 的
  confirm → check → remove → sync 实测通过，真实 KB 无 diff。实际启动统一入口后，
  文件列表 52 项、打开手记正文并加载预览、UI 快检 14 项（1 项知识库本机非阻断警告）
  均正常。
- 体积：`report-size.sh` 通过（整站 42,836 KB raw / 25,936 KB gzip；单页最大
  847 KB raw / 74 KB gzip）。
- 说明：音乐只在 Chromium/Edge 验证；Firefox/Safari 未测。新的夜间角色图未生成
  （图像生成未获批准），夜间 hero 仍用第一轮原图；关于页仍是第一轮双联图。

## 7. 复跑入口

```bash
hugo --minify --gc --cleanDestinationDir
node scripts/check-search.mjs
bash scripts/report-size.sh
node --test tools/admin/test/*.test.mjs tools/studio/test/*.test.mjs
python tools/course-studio/test_store.py
node work/iterlight-stage2-20261221/scripts/functional-check.cjs tsa
node work/iterlight-stage2-20261221/scripts/functional-check.cjs regression
node work/iterlight-2.2/music-after/test-music.cjs
node work/iterlight-2.2/scripts/visual-audit.cjs
node work/iterlight-2.2/scripts/theme-check.cjs
```

（`work/…` 为过程区路径，不随仓库发布；完整原始日志与截图在 `work/iterlight-2.2/`。）
