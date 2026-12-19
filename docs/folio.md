# 潮汐帖 · 活页本：公开前端的装帧与效果（已归档，仅供历史回看）

> **2026-12-19 起此层已退场。** 现行公开装帧是 **行间学社 · PALIMPSEST**，见 [`docs/interlinear.md`](interlinear.md)。`00-tokens` / `10-chrome` / `20-base` / `50-effects`、鱼鸟仪式、水月卷首与页边花信不再在生产页加载；下面保留的是旧实现记录，不要把旧文件接回生产入口。

2026-12-19 起，公开页面统一使用这一层。它把首页原有的《潮汐帖》语汇（月白/酒漆、宋体、黄铜细线、拱窗册页）推广到全部页面；**不是新的配色主题**，原来的晨汐/夜航色相与人物原画继续使用。新样式在旧主题样式之后加载，页面模块只补自己的职责。

## 1. 顺序与归属

`layouts/_partials/folio-styles.html` 把 `assets/css/folio/*.css` 按两组输出，内页在 `baseof.html`、首页在 `home.html` 中**最后**引入：`folio-core`（00/10/20）每页都有；`folio-<home|courses|directories>` 再加一个页面族的皮肤，其中只有有需要的一页再接 `50-effects.css`。不要把 30 与 40 串进全站 core：66/84 KB 的压缩前样式只该去课程页或目录页。旧的 `assets/css/{home,decks}/` 仍归 PaperMod 旧首页/卡墙分流，不服务当前公开首页。

| 文件 | 负责 |
| --- | --- |
| `00-tokens.css` | `--f-*` 角色、旧 `--primary` 等变量到新角色的映射、晨汐/夜航纸面 |
| `10-chrome.css` | 静态 `folio-header`、原生 popover、`folio-footer` |
| `20-base.css` | 焦点、跳过链接、选择、打印中隐藏壳层 |
| `25-home.css` | 只有首页：标题节奏、主次操作、更新列表、唱片与页边引语、平板/手机重排 |
| `30-courses.css` | 课程目录、课程扉页、读本/读本侧栏与正文语义块 |
| `40-directories.css` | 空态、笔记/手记、工坊、收藏馆、关于、搜索、标签、404、工具空态 |
| `50-effects.css` | 三个活页效果的容器与降级样式 |

只服务一个页面的规则留在各自文件；不要在 `extended/` 里再加一条同名覆盖。颜色优先用 `--f-ink` / `--f-ink-soft` / `--f-muted` / `--f-accent` / `--f-metal` / `--f-jewel` / `--f-sea` / `--f-rule` / `--f-wash` / `--f-sheet` / `--f-ground`。旧主题变量的映射在 `body:not(.room)` 上做一次，组件不用同时认两套。新代码判暗色一律 `html[data-theme="dark"]`；`body.room.dark` 只留给旧首页规则。

字体继续使用系统宋体/无衬线栈和现有 1.6 KB 时钟数字子集，不引入中文 WebFont。正文纸张保持实色；装饰只在页首、页边和空态出现。

## 2. 壳层

- `layouts/_partials/room-header.html` 现在输出真正的 `<header class="folio-header">`，首页与内页都直接调用；内页不再用 `room-nav.js` 往 shadow DOM 注导航。`aria-current` 由模板按 `.Section` 生成。手机只显示品牌、目录与主题钮；目录是原生 `popover`，Escape/点外面关闭由浏览器负责。
- `layouts/_partials/folio-footer.html` 是首页与内页共用的卷尾。首页 `body` 带 `id="top"`，内页本来就有。模板中不再调用 PaperMod 的 `footer.html`；代码复制改由 `assets/js/a11y-controls.js` 创建 `.code-head .copy-code`，不要恢复主题页脚的内联脚本。
- 主题只由 `static/bell/home-tone.js`（首绘前）与 `static/bell/tone.js`（交互、跨页传参）修改 `html[data-theme]`。`skyrim-tone-v1` 是唯一保存键；`?tone=` 仅为本次会话覆盖。header 的按钮是 `.folio-header .toggle`；`static/bell/tone.js` 改过要同步更新引用它的 `?v=`。
- `static/quotes/index.html` 是静态例外：没有 Hugo 模板，导航自包含，仍加载 `initial-tone.js` 与 `tone.js`，不依赖 `bell/nav.js`。
- 旧的 `room-nav-script.html`、`room-nav.js` 与 `room-nav.css` 只为尚未迁移的旧结构留档；公开模板不要重新引用。

## 3. 三个活页效果

三个脚本都在 `assets/js/`，无外部依赖；必须有挂载点/尺寸条件才工作，缺任何能力时保持基础纸面。各自在只读 `window.__folio*` 对象上暴露状态供验收，不是业务 API。

| 效果 | 页面 / 挂载 | 脚本 | 交互与停止条件 | 降级 |
| --- | --- | --- | --- | --- |
| 鱼鸟换页 | 仅首页；`folio-ritual.js` | `assets/js/folio-ritual.js` | 首页主题钮被点击时用两张光体图播放 ≤0.9s 的过场，中点调用主题提交；不锁滚动、不挡操作；再点/Esc 立即完成 | 减少动态、粗指针、省流、图未解码或不支持 WAAPI 时走原来的 View Transition；内页不加载 |
| 水月卷首 | 知识库没有概念卡片时；`[data-folio-tide]` | `assets/js/folio-tide.js` | 自写 WebGL2 九点波场与 Hessian 焦散；静止时显示雕版海报（SVG），只有细指针/触屏落点后的模拟时段 `data-active="true"` 才露出 canvas；离屏、隐藏、静置衰减后停帧并回到海报 | 无 WebGL2/浮点纹理、减少动态、粗指针或省流时一直保留 `.folio-tide-poster` 静态 SVG；不绑全局按键 |
| 页边花信 | 长正文（至少 4 个 h2、宽 ≥1280）；可放读本与文章 | `assets/js/folio-garden.js` | 右侧空白长一株按路径定种的墨藤；H2 为叶位，滚动进度以墨色走过；点叶跳到对应标题；静止和离屏不跑 rAF | 减少动态时直接按当前进度画静态；窄屏/短文/打印不创建 canvas；目录与锚点照常 |

鱼鸟光体图在 `static/bell/ritual/`，由 `work/样张/background-living-20261217/assets/sprite-{goldfish,firebird}.webp` 重压而来，不是新生成；`data-goldfish`/`data-firebird` 的具体 URL 由 `home.html` 用 `relURL` 传出。处理与来源见 [ritual-assets.md](ritual-assets.md)。水月与花信算法来自 work 的 `27-moonlit-caustics.html`、`28-ink-orchard.html` 的**自写部分**，生产版去掉 HUD、快捷键、自动巡游和常驻帧循环。

脚本接线：

- 首页在 `tone.js` 之前用 `resources.Get "js/folio-ritual.js" | minify | fingerprint` 加载，带两个 `data-*` 图址；`tone.js` 只在主题钮 `pointerenter` / `focus` 时预热两枚光体（不做空闲自动下载，首屏只取封面原图），点击时调用 `window.__folioRitual.play(apply, direction)`；没有模块、未预热或任何能力缺失就保持旧过渡。`tone.js` 同时把 `--disc-art-{light,dark}` 指向 `bell/disc-{day,night}.webp`，否则悬浮播放器会回退去取旧的壁纸变量。
- `extend_head.html` 在知识库空态与长正文页型上按条件加载 `folio-tide.js` / `folio-garden.js`；不要把三者放进全站 bundle。脚本自身仍要再次检查选择器、视口、`prefers-reduced-motion` 与 `navigator.connection.saveData`。
- 不在模板里写内联 `<style>`/`<script>`（`home.html` 的 stdout 外链除外）；访客文案进 `i18n/zh.toml`，三个模块本身不显示文字。

## 4. 验证与改动纪律

- 生产构建输出用 `node scripts/check-css-split.mjs` 对账：公共 folio 表每页都有，三个效果的锚点/脚本只在对应页型出现。它是阻断检查，登记在 `.github/actions/validate/action.yml`、`scripts/push-blog.sh`、`tools/admin/lib/checks.mjs` 的同一项里，别只改一处。
- 现有正文/公式/搜索/打印/音乐逻辑不能为视觉改动让路；改了 DOM 选择器要同步改验证脚本，而不是删断言。读本页必须继续通过 `check-katex-pairing.sh`、`check-links.mjs`、`check-search.mjs` 与 390px 宽表检查。
- 动效改动必须在 1440 两主题、390 两主题、`prefers-reduced-motion`、禁用脚本与能力缺失（WebGL2 不可用/图 404）下各看一遍；动画结束后用脚本统计确认无 rAF/无定时器残留。性能预算与量测记录在 `work/样张/folio-living-20261219/README.md`。
- 所有截图、夹具与量测工具在 `work/` 中，不进入发布包；只把模板、样式、脚本、图标、文档、必要的小图与本仓库三处校验登记一起提交。当前工作区若仍有别的会话改的 `hugo.toml`、旧图删除、草稿文章或 `static/music/`，不要暂存。
