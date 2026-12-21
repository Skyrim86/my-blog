# ITERLIGHT · 迭光 — 实施与验收报告

日期：2026-12-21（Asia/Shanghai）· 适用站点：`https://skyrim86.github.io/my-blog/`
设计规范：[ITERLIGHT Visual Identity & Design System](ITERLIGHT-Visual-Identity-and-Design-System.md)

## 1. 结论

行间学社正式 Hugo Blog 的公开装帧已从 **PALIMPSEST** 重构为 **ITERLIGHT · 迭光**。
本轮完成了公共壳、首页、课程目录/课程首页、手记、工坊总览/CMC2026/本博客、关于、检索、
404 的重写，并让尚未重写的功能模块（读本正文、library、notes、collection、quotes、tags 等）
通过 token 别名与兼容层接入同一套纸墨、字体与色彩。旧的首页/封面骨架与旧主视觉文件已移除。

关键结果：

- 桌面 1440、平板 768、手机 390 与 360 五档的最终审计：**210/210 状态**无横向溢出、无破图、
  无 JS/请求错误、主题状态正确（当前运行记录见第 7 节）。
- axe-core WCAG 2.0/2.1/2.2 A+AA 全页扫描（关键面）**0 违规**。
- 功能回归：主题切换/持久/跨页、夜景图、手机目录、检索、读本设置与练习 dialog、无 JS 基线全部通过。
- 生产构建 `hugo --minify --gc --cleanDestinationDir`：92 pages、61 个公开 HTML（其余为分页/别名、
  站内 15 个重定向）；0 WARN。`check-*`、体积预算等校验均通过（第 6 节）。
- 搜索首包 **176 KiB gzip ≤ 180 KiB** 预算；没有增加索引体积。首页 IR 新主视觉增量未改变既有课程/正文。

## 2. 为什么改：改造前的可见问题

两份审计在过程区：`../../work/iterlight/audit-site.md`（PALIMPSEST 基线与全站）、
`../../work/iterlight/audit-v2.md`（ITERLIGHT v2 原型复核）。要点：

1. 旧首页像“纸本编辑 + 四章”，识别力来自角色大图，但层级偏叙事，课程与真实进度不够抢眼；
   深色面（工坊）缺一块真正的色彩事件。
2. v2 原型中，P3 棱镜/柱体以 z-index 直接压在人像上，视觉上像贴纸；轨道与角色抢焦点。
   移动端菜单越界、主题按钮在 ≤880px 消失、亮色几何带压文案。
3. 旧公共壳对内容页面很强，但课程/项目/手记/关于之间缺少“下一层”的版式差异；目录、搜索、
   tags 等次级页仍带旧式圆形装饰与罗马数字饰件。
4. 空态（手记/知识库/笔记/收藏馆）已有真实留白与插画，但壳与卡片语言没统一到新主题。

本轮接受的方向：**不重生成角色，重排构图与版式**。用椭圆透镜、共用圆心的轨道与折光 echo
把数学变成空间结构；让颜色承担页面分区（蓝=课程、粉=手记、深蓝=工坊、纸=关于与档案）；
让旧功能页只换皮不丢功能。

## 3. 最终艺术方向与设计决定

- **标志 C“行间折光 / Interval”**：两条支架 + 三束折光 + 酸绿点。已取代 PALIMPSEST 的印章式
  顶部标记，并同步 favicon、apple-touch、页脚、OG。
- **首页**：暖纸 → 蓝色大课表（4/18、四讲）→ 粉色手记留白 → 深色工坊 CMC 概念图 → 关于短句。
  叙事长度从旧版四章压到一屏多；CTA 可直接进读本或工坊。
- **人物**：沿用审阅通过的 Mio 日图与 Céleste 夜图；`srcset` 增加 560/840/1122 三档（从既有
  1122×1402 绘景派生，1122 档是 WebP→WebP 重编码，不冒充原始 PNG）。日/夜主图按主题切换，
  首屏只预取当前主题图。关于页两位主持者各占整栏，不再用卡片墙挤在 About 顶端。
- **每页有“一眼可记”的结构**：课程蓝课表、手记粉色 `il-journal-empty`、工坊 `il-atelier-feature`
  深蓝主档、关于双栏 Hero + 数字事实、检索的 74px 大字输入与结果行、404 的 “Lost in light.”
  几何折光图。
- 旧 `interlinear*.css` 的首页/封面两包退役；保留 `interlinear.css` 仅作未迁移功能的兼容层。

## 4. 资产：保留、重做与不做的

| 类别 | 处理 | 证据 / 说明 |
| --- | --- | --- |
| 两位角色原图 | **保留**，不重生成 | 原角色图审过；重生成有身份漂移风险。原图在过程区 prototype/art-source；站点只放派生 WebP |
| 角色响应式档 | **重做** | 560 / 840 / 1122：约 116 / 218 / 355 KB（Mio）与 111 / 210 / 361 KB（Céleste） |
| CMC 项目封面 | **重做（SVG）** | `static/iterlight/art/field-cmc.svg`，820×640，约 5.9 KB；`tools/iterlight/make-field-art.py` 可复跑。概念示意，模板图注明确“不是实验数据” |
| 工坊主档图 | **新增** | 同上图，在深色块中作主视觉；不再手绘旧帆船/等高线封面 |
| Logo | **新选 C** | `static/iterlight/brand/brand-mark*.svg`；候选 A/B/D 仅留过程区 |
| favicon / apple-touch | **重做** | 由 favicon.svg 光栅化；ico 6777 B，16px 710 B，32px 1401 B，apple-touch 6417 B |
| OG 分享图 | **新增** | `static/iterlight/og-1200x630.jpg`，约 191 KB，1200×630；源模板 `tools/iterlight/og-source.html` |
| 字体 | **新增/自托管** | Noto Serif SC 子集 665 KB、Noto Sans SC 子集 511 KB、Instrument Serif ×2、DM Mono ×2；OFL 原文在 `static/fonts/iterlight/licenses/` |
| 旧 PALIMPSEST 主视觉与封面 | **退役** | `static/interlinear/`（约 915 KB）与 `interlinear-home.css` / `interlinear-covers.css` 删除；对应 dead partials 一并删除 |
| 课程/文章正文、数据 | **未改** | 不新增公开文章，不公开草稿，不恢复归档课程 |

## 5. 实现与架构变化

### 5.1 新增与新写

- 公共壳：`layouts/_partials/iterlight-{header,footer,styles,about}.html`；
  `il-breadcrumb.html`、`il-project-meta.html`、`il-doc-tree.html`。
- 页面模板：`layouts/home.html`、`layouts/courses/{catalog,book-home}.html`、
  `layouts/posts/{journal,single}.html`、`layouts/projects/{list,project-home,single}.html`、
  `layouts/search.html`、`layouts/404.html`。
- 设计系统 CSS（`assets/css/iterlight/`，合计约 123 KB 未压缩源、按页拆成 6 个 bundle）：
  `00-tokens.css`、`10-core.css`、`20-home.css`、`30-courses.css`、`40-journal.css`、
  `50-workshop.css`、`60-about.css`、`70-pages.css`。
- 主题脚本：`assets/js/home-tone.js`、`static/bell/tone.js`、`assets/js/music.js` 与
  `assets/css/music/player.css` 的主题适配。
- 资产：`static/iterlight/`（品牌、art、og）、`static/fonts/iterlight/`、
  `tools/iterlight/{subset-fonts.py,make-field-art.py,og-source.html}`。
- 门禁：`scripts/check-css-split.mjs` 重写为 ITERLIGHT 契约；`check-content-dates.mjs` 不再依赖
  已不存在的 `#ix-courses`，改从真实首页链接核对最新课程单元。

### 5.2 关键机制

1. **按页样式拆分不会串包**：`iterlight-styles.html` 给 `resources.Concat` 不同目标名（home、courses、
   journal、workshop、about、pages）。此前同名目标导致 Hugo 缓存让所有页共用第一个 bundle，
   部分新页变黑字/无样式——已修并由门禁查「每页只带其一」。
2. **新旧样式隔离**：新主页跳过旧 `interlinear.css` 与 `30/40` 功能表；旧功能页仍加载它们，
   且 token 文件把 `--f-*`、`--ix-*` 映射到 `--il-*`，所以读本、library、notes、collection 等
   不需要各自重写也能换到同一纸墨与字体。`check-css-split.mjs` 锁死 fresh 页不得加载旧层、
   旧功能页必须保留兼容层。
3. **主题状态**：`skyrim-tone-v1` 唯一键，兼容 `pref-theme`；`?tone=`/`#night` 仅覆盖本次会话。
   首绘前 `home-tone.js` 写 `data-theme`；`tone.js` 驱动按钮 `aria-pressed`、可见标签、
   View Transition 与跨页 tone 参数。首屏夜图按 with CSS/HTML 切换，弱网不先下昼图再用夜图覆盖。
4. **音乐不抢阅读**：默认隐藏悬浮盘，页脚「音乐」按钮经 `data-music-open` 打开既有 shadow DOM
   乐器面板；开始播放才显示右下小盘。读本 “Aa” 控件不再被压住，手机页头不再出现突兀圆盘。
5. **可访问性补丁**：tone.js 在 DOM/字体就绪及 resize 时检查 `.katex-display`、内容表/代码是否
   真溢出，若溢出再补 `tabindex=0`、`role=group` 与 i18n `aria-label`；不增加无意义的 Tab 停靠。
6. **i18n**：新增 `il*` 键覆盖所有新文案；`check-i18n.mjs` 通过。模板中不再输出旧关于页/旧首页
   文案；旧的 `content/about.md` 不再被渲染。
7. **404 重写**：仍由 `layouts/404.html` 输出（原有意覆盖之一），保留 noindex、单 h1、
   返回首页/搜索/知识库三入口；修复旧 404 提示文字与巨大数字重叠的问题。

### 5.3 旧骨架清退

删除：`layouts/_partials/{folio-footer,folio-styles,bell-about,ix-project-card,ix-cover,room-header,room-nav-script}.html`、
`assets/css/{interlinear-home,interlinear-covers}.css`、`assets/js/home-cover.js`、
`static/interlinear/` 全部旧图、`static/iterlight/brand/candidate-*.svg`。
保留：`assets/css/interlinear.css`（注记为兼容层，只服务未迁移功能页）、
`interlinear/` 之外的旧 PaperMod 功能资源。

## 6. 自动化验证

运行环境：Hugo 0.165.0 extended、Node 24、Edge 143（Playwright/CDP）、Git Bash
`D:\DevEnv\toolchains\Git\bin\bash.exe`；本地静态产物由 `work/iterlight/serve-public.mjs 4311` 提供，
路径前缀 `/my-blog/`。构建目录 `public/` 已用 `--cleanDestinationDir` 清空后重建。

| 校验 | 结果 |
| --- | --- |
| `hugo --minify --gc --cleanDestinationDir` | 通过；92 pages、61 个公开 HTML + 15 重定向、0 WARN |
| `node scripts/check-css-split.mjs` | 通过；首页 1、旧功能页 29、检查 61 HTML |
| `node scripts/check-content-dates.mjs` | 通过；sitemap 54 条、课程页 8 条；最新 2026-12-18 已列首页 |
| `node scripts/check-links.mjs` | 通过；76 页面、3548 条站内链接、锚点全命中 |
| `node scripts/check-search.mjs` | 通过；常用查询 6/6；首包 175.3→**176 KiB gzip**（预算 180） |
| `node scripts/check-i18n.mjs` | 通过；字面量 key 全部存在且非空（1010 调用 / 968 键量级） |
| `node scripts/check-prose.mjs`,`check-seo.mjs`,`check-textbooks.mjs` | 全部通过；SEO 未改坏 JSON-LD/sitemap/RSS/robots |
| `node scripts/check-consistency.mjs` | 通过；CI、push-blog、体检面板 22/21/21 项一致 |
| `bash scripts/report-size.sh` | 通过；整站 26,464 KB raw / 13,956 KB gzip（预算 55,296 / 29,696）；单页最大 849 KB raw / 76 KB gzip；搜索 176≤180 |
| `check-sections.sh`,`check-frontmatter.sh`,`check-tags.sh`,`check-katex-pairing.sh` | 通过 |
| `check-course-catalog.mjs`,`check-consistency`,`check-editor-schema` 等 | 通过 |

体积增量来自两张头像的响应式档与新 OG/字体；旧 `static/interlinear/` 约 915 KB 已抵消一部分。
所有预算保持原值，没有为了让检查变绿而抬高上限或删检查。

## 7. 浏览器与视觉验收

测试脚本（过程区）：`work/iterlight/audit.cjs`（Playwright + axe-core，5 档视口 × 亮暗、
全页滚动加载、溢出/破图/错误/对比/焦点区域检查）、`work/iterlight/functional.cjs`
（真实点击与键盘流）。最终一次运行的结果存 `work/iterlight/audit-results.json`、
`functional-results.json`；截图在 `work/iterlight/r1…r9`、`m1`。

页面集（21 类）：首页、/courses/、课程主页、lesson-01/03（读本正文）、/posts/、/projects/、
CMC 项目、本博客项目、/about/、/search/、/tags/、/library/、/notes/、/collection/、/quotes/、
materials、CMC 子目录、CMC 文档、CMC 解法文档、404。

视口 × 主题：1440、1280、768、390、360 × light/dark。
检查项：无 JS 异常/请求错误（本地 Giscus 与 favicon 除外判读）、无破图、无横向溢出、
字体加载、主题正确、单 h1、axe-core A/AA（颜色对比、target-size、scrollable-region-focusable、
label-content-name-mismatch 等）。

功能回归（Playwright，40 项断言，最终运行 **40/40 通过**）覆盖：

- 首页点击主题 → `data-theme=dark`、`skyrim-tone-v1=dark`、按钮可见标签“日间”、`aria-pressed=true`、
  Celeste 夜图显示、昼图隐藏；刷新与跨页保持；切回 light 持久；新访客无存储、OS dark → 夜间；
  `?tone=light` 临时覆盖不写偏好。
- 手机（390）目录按钮 → `#il-index` 原生 popover 在视口内、10 个链接；Esc 关闭并归还焦点；
  外点关闭；切夜间后夜图显示；悬浮音乐盘初始隐藏。
- 检索输入启用、空查询 9 个真实快捷入口、“回归分析”18 条结果、`qwertyuiopasdf` 0 条提示、
  `Hugo` + projects 过滤到本博客；`/` 快捷键跳转并聚焦搜索框。
- 读本设置面板、专注模式、练习 dialog 开关、目录链接存在；无 JS 下首页/课程/手记/关于/工坊
  仍单 h1、无溢出、内容可读。
- 页脚「音乐」打开真实播放器面板；关闭后页面不残留悬浮小盘。

截图人工复核：1440 亮/暗、390 亮/暗关键页全页；重点确认：课表块不压字、移动端长标题与
文档描述换行、404 数字与提示不重叠、关于页两位角色宽幅排版、嵌套 CMC 文档的公式/表格可读。

**明确没有做的浏览器/设备**：Safari、Firefox、iOS/Android 真机、读屏实机（VoiceOver/NVDA）。
axe 与 Playwright 的通过不等同于真机无障碍认证；部署后以 Chrome/Edge 桌面 + 缩放 200% 再抽查。

## 8. 限制与后续建议

1. **未迁移功能页**（library / notes / collection / quotes / tags / 读本正文等）仍是旧模板配
   token 兼容层：视觉已统一到暖纸、紫墨、自托管字体，但部分次级组件（空态外框、旧分页、
   老筛选条）仍有旧结构痕迹。下一轮宜逐页把模板迁到 `layouts/` 新壳并在 `check-css-split.mjs`
   加 fresh 规则，再删旧规则。
2. **compat 层与 PaperMod 旧壳仍在首屏加载**：新页 body/header/footer 已替换，但 `extend_head.html`
   仍会合并旧 `stylesheet` / 部分旧脚本。本轮没有动主题 hook 的全局加载顺序以降低功能回归风险；
   后续可在新页面排除无用旧 JS/CSS，进一步减首屏。
3. **音乐面板依赖 Shadow DOM 与原功能脚本**：未改歌单/音频资源；只调整入口与悬浮位置。
   未验证每个浏览器/设备的 autoplay 限制（开始播放仍需用户手势，符合现状）。
4. **原角色图分辨率 1122×1402**：大屏 2x 下 Hero 为放大使用；1122 档是重编码派生，不是重新
   生成的高分辨率原图。若以后需要更清晰的 Hero，应另立角色一致性审阅，不静默换图。
5. **首页 CMC 图是概念构图**，已在图注/alt 明确，不应当被引用为实验数据；后续如需数据图，
   另做可溯源数据可视化替换，保留“概念图”标签直到有真实数据。
6. **内容依赖**：首页四讲与 4/18、课程页 18 单元等均由真实数据驱动。未来新增单元/文章后
   要重拍截图并重跑字体子集（新字符）与相关日期/链接/搜索门禁；不要手填假数量。
7. **Giscus**：本地预览的 404 来自 giscus.app（无法为 127.0.0.1 找到讨论），线上以正式域名验证；
   自动化已把 giscus 响应与真实站内 404 区分。部署后需查看真实评论区主题同步。

## 9. 提交与部署

本轮变更将随同一个常规提交进入 `main`；随后 GitHub Actions `validate → build → deploy`
（Pages）执行上线。最终提交哈希、Actions 运行号与线上实测结果记在本轮交付的最终说明中。
回滚：本主题变更集中在 `layouts/`、`assets/css/iterlight/`、`assets/js/{home-tone.js,music.js}`、
`static/iterlight/`、`static/fonts/iterlight/`、`static/bell/tone.js`、`i18n/zh.toml`、门禁与文档；
如需回退，整提交 revert 即可恢复 PALIMPSEST 旧模板、旧首页与旧图片（旧图在本轮提交父节点仍可取得）。
