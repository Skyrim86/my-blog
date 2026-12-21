# ITERLIGHT · 迭光 — 第二轮实施与验收报告

日期：2026-12-21（Asia/Shanghai）· 站点：`https://skyrim86.github.io/my-blog/`
设计规范：[ITERLIGHT Visual Identity & Design System](ITERLIGHT-Visual-Identity-and-Design-System.md)

## 1. 结论摘要

本轮不是给第一轮换色：首页、课程目录/课程主页、手记、工坊/CMC/本博客、关于、搜索、
404 以及所有空态与语录/标签索引都重新排了版；公共壳、品牌标记、OG、根图标与字体表也
重新做了。文案按逐页审计大幅删减，删除了空宣言、装饰英文、卷次编号、假占位与大空块；
空手记不再在首页占一屏。

**最高优先级的角色艺术：开始交付，但只完成一半。** 用户在本轮明确授权后，已实际生成并接入
司昼的新主视觉《向日面》（1536×1024，白场 + 青圆 + 柠檬黄面，全身扭转举臂，不再是旧的半身
正视构图）。司夜的新夜间图紧接着发起，却撞到 Codex 图像配额不可用，**没有新图落地**，夜间
首屏仍是第一轮《夜棱镜回望》。日间新图的请求 quality 为 high、实际回报 quality 为 low；
详见 6.1。

主要结果：

- 最终全量：21 页 × 1440/768/390 × 亮/暗 = **126/126** 状态通过溢出、破图、h1 与 axe WCAG 2
  A/AA 扫描（**0 violations**）。主要 10 页另测 360 的亮/暗 **20/20** 干净。
- 交互核验 **40/40**：主题切换/持久/OS 偏好、移动目录与 Esc 焦点、音乐面板、搜索（结果、
  零结果、范围筛选、`/`）、读本设置/专注模式/随堂练习、无 JS 基线。
- 生产构建：92 pages、61 个公开检查页 + 15 个保留的重定向、76 个 HTML、0 WARN；
  `check-css-split`、全部内容/公式/搜索/链接/体积/一致性检查通过（第 5 节）。
- 页面拆包保持原预算：搜索首包 **175.3 KiB gzip**（≤180），整站 26,952 KB raw /
  14,654 KB gzip，单页最大 848 KB raw / 75 KB gzip。

**保留限制（简表）**：司夜新图因图像额度没有落地；司昼新图实际 quality low 且手部近看
略含糊；4 个读本章节、`materials`、`toolbox` 共 6 页仍走旧功能样式表（token 已统一、
功能已验）；2 条指向已空知识库的旧锚点仍有 warning；CMC 夜间版概念图已生成但没有
页面使用；没有新公开文章。没有编造评分或“已完成”的假象。

## 2. 本轮主线

第一轮 ITERLIGHT 已把主题换名、换色、换字，但多数页面仍像“同一套纸本的几章”：首页
有大宣言与大空段，读本内页还由旧 serif 规则压住 H1；手记没有内容却占一整块粉色版位；
课程、工坊、关于之间缺少真正不同的构图。第二轮改为：

1. **一张海报一个主角。** 日间首页由新绘《向日面》满幅铺开，左下压一块墨色刊名板；
   夜间仍是深紫墨场 + 塞莱斯特在左；课程是大型读本封面 + 蓝底课表；工坊是深场 CMC 概念
   海报；关于是双透镜 + 双联原画 + 四格数字。
2. **字面换成当代艺术字排。** 中文大标题从衬线改为 Noto Sans SC 900，英文由 Archivo
   承担，不再用 Instrument Serif 斜体做通用栏目标题；只有读本正文保留 Noto Serif 阅读面。
3. **色彩是面积，不是点缀。** 日间 `#F4F0E7` 暖纸 + `#101118` 墨 + `#1F3BFF` / `#02A6EE`
   / `#FF3F83` / `#DFFF3F`；夜间 `#0B0822` 底、暖白字、提亮的同族光谱。大色块彼此直接
   切换，不再加玻璃、阴影、渐变边框。
4. **装饰退场。** 双透镜（Double Lens）取代旧“行间折光”；免费的海报字与轨道线不再
   到处出现；CMC 封面换成有数学组织逻辑的 TDOA 相位图版；其他数学研究不上线。
5. **文案减负。** 先审计再改：删掉“自由与秩序”式宣言、重复定位语、装饰英文副题、
   01/02 编号、过度文学化的“卷首语”与假“待刊”。剩下的文案只交代事实、出处、许可与操作。
6. **排版复位的特异性修复（第二轮补遗）。** 10-core 旧的 `body.il-page p { margin:0 }`
   以 0-2-1 压过组件写在 `<p>` 上的 `margin-top`（课程英文名、语录 lead、关于 lead 等
   都被静默清零，768 审查时仍会撞字）。改为零特异度 `:where(body.il-page p)` 后，
   34px 课程英文间距、28px 语录 lead 间距与各页说明段全部恢复；768/360 再截屏复查，
   审计与 40 项交互重跑通过。
7. **日间角色新作接入（用户授权后）。** 图像服务解锁后产出司昼《向日面》（1536×1024）：
   白底、青圆盘、柠檬黄面与橙粉光带，低机位全身扭转、举臂扬袖。日间 hero 改为满幅原画 +
   左下墨色字块；≤860px 为图上、墨块在下；夜间与关于页不动。请求 quality high，实际
   quality low。司夜新图受额度不可用阻塞；详见 6.1。

## 3. 逐页发生了什么

| 页面 / 区域 | 本轮的实际变化 |
| --- | --- |
| 首页 hero | **日间已换成第二轮新绘《向日面》**：1536×1024 原画满幅铺开（白场、青圆盘、柠檬黄面、橙粉光带），左下叠墨色刊名板（kicker、116/52px 的「迭光 / ITERLIGHT」、lede、两枚按钮、4/18 credit）；≤860px 改为图上、墨块在下。**夜间保持第一轮深紫场折幅**（塞莱斯特在左、标题在右）；夜间新图见 6.1。旧日间小圆章不再出现，五格 rail 不变。 |
| 首页 hero 之后 | 直接进入「课程」：回归分析大标题、进度与四讲；**空手记大版块被删**（无公开文章时整段不出现）；工坊深场用 CMC 相位图版；关于只留一句与链接；无第二套大宣言。 |
| 课程目录 | 大 H1「课程」；左侧课程主卡（校名/课号/中英课名/真实摘要/4/18/两个行动），右侧蓝底 syllabus 只列已上线四讲；分类/最新发布/形式作为真实事实行；底注与来源。旧 H1 上的英文斜体叠字已去掉。 |
| 课程主页 | 纸面 H1；深色进度牌 4/18、来源、更新、作者、许可链接；课节目录只列已上线章，未发布章折叠可展；底部“原课与编校”。 |
| 读本 4 课 | H1 重设行高并断开英文叠字；标题/正文/侧栏字族恢复到 Sans 标题 + Serif 正文（由 30-courses 覆盖）；修好练习题标签对比与 opacity；深浅主题、390 宽度实际截图检查。布局保留原有读本骨架。 |
| 手记 | 紧凑空态：粉色小面板“还没有公开文章”、两个出口、无假封面；标题下方只保留“学习记录与项目随记”。有真文章时才出现列表。 |
| 工坊 | 深场 CMC 主档：整幅 **CMC Phase Plate** 概念海报（含“概念图版 · 非实测数据”图注）、标题、摘要、标签与入口；下面「其他项目」两行（本博客的说明、标签与下载/源码链接已清理）。 |
| CMC2026 | 深场 H1 CMC2026、标签、整幅相位图版与明确图注；项目说明；2 列 16 篇文档目录按章节分组；手机 H1 已缩到不裁字。 |
| 本博客 | 去掉旧式装饰侧栏；文件式大标题 + 一句说明 + 技术标签/源码/ZIP/日期；正文保留；移动端可读。 |
| 关于 | 大「关于」+ 蓝 ITERLIGHT + 双透镜大图；四格真实数字（1 门课 / 4·18 / 2 项目 / 0 手记）；司昼与司夜双联原画与缩短的档案；真实刊记与来源许可。 |
| 搜索 | 新 H1 与输入框；索引加载前保持禁用；快速入口只收 6 个真页面（去掉空的知识库/收藏等）；真实检索、命中数、零结果与范围筛选由原脚本驱动；`/` 快捷键仍到输入框。 |
| 404 | 深/浅两套 Double Lens 几何图 + 巨大 404；去掉英文口号；首页/搜索/课程三个出口；`noindex` 保留。 |
| 知识库 / 笔记 / 收藏馆 | 空态统一成 `il-blank`：小粉面板 + 一句事实 + 两个真实出口，不再用旧大型空态；旧功能模板仍在数据非空时保留。笔记的本地 Markdown 预览按钮与安全说明保留。 |
| 语录 | 40 条引文重新排版：大 H1、搜索与语言筛选、计数、衬线引文、复制按钮与反馈；H1 与 lead 的叠字间距已修。 |
| 标签 / 分类 / 系列 / 词条页 | 总览改为 4 列词典式索引 + 原生筛选（terms-filter）；词条页改为新列表模板、每页 10 条并保留旧 `/page/1/` 重定向；旧的总览 serif 版式已移除。 |
| 页脚 / 公共壳 | 新 Double Lens + 刊名；主题键名/可见标签；移动菜单 popover 与键盘焦点；夜墨页脚在旧功能页上也被强制回正确对比（修了链接变深蓝的低对比问题）。 |
| 其余旧页 | 材料索引、toolbox 与读本内部仍加载旧功能 CSS；只换 token，未重写版式（已知限制）。 |

## 4. 资产与品牌

| 资产 | 本轮处理 | 证据 / 边界 |
| --- | --- | --- |
| 品牌标记 | **重新设计**：Double Lens / 双透镜 | `static/iterlight/brand/brand-mark{,-paper,-mono}.svg`、`favicon.svg`；`make-brand-icons.py` 同几何生成根图标 |
| 根图标 | **重做**：ico 16/32/48、16/32 PNG、180 Apple icon、Safari mask | `python tools/iterlight/make-brand-icons.py`；旧的肖像吉祥物图标不再被引用 |
| OG 分享图 | **重做**：1200×630，全幅《向日面》+ 左下墨色刊名板；源/渲染器 | `static/iterlight/og-1200x630.jpg`（约 213 KB）；`tools/iterlight/{og-source.html,render-og.cjs}` |
| 新字体 | **新增 Archivo**（拉丁 display），`--il-display` 改读 Archivo | `static/fonts/iterlight/files/archivo-latin-wght-normal.woff2` + OFL 许可；Noto SC 子集重跑；Instrument Serif 仅旧表使用 |
| CMC 概念图 | **换成数学生成图版 CMC Phase Plate**（纸面日版为主） | `static/iterlight/art/field-phase-day{,-820}.webp`；`tools/iterlight/math-art/` 脚本、manifest 与 README；**概念图版，非数据/非计算结果**；night 版未接线 |
| 旧 field-cmc.svg | **删除**（含旧生成器） | 模板与样式已零引用；git 历史保留 |
| 司昼《向日面》新绘 | **生成并接入日间 hero** | 1536×1024 PNG → `mio-day-r2-{560,840,1536}.webp`；history key `72d1ff92…`；请求 high → 实际 quality low（尺寸正确）、opaque、reportedModel gpt-image-2-codex；原图 sha256 `75b8f15b…`，在过程区 `art-review/`；已看图审阅（手部风格化含糊已记） |
| 司夜新图 | **未落地（额度）** | 司夜 1536×1024 计划（identity `celeste-brise`，asset `iterlight2-celeste-night`）已 arm；生成返回 `Codex image generation quota is unavailable`；attempt state quota、used=2/5、remaining=3、needsRetryConsent=true；没有新文件。夜间与关于仍用第一轮旧图 |
| 正文、课程内容、数据 | **未改** | 没有新增公开文章、没有恢复归档课程；只改模板/样式/i18n 文案/`data/workshop.yaml` 的自环 |

## 5. 自动化验证（2026-12-21 最终一轮）

环境：Hugo 0.165.0 extended（Windows）、Node 24、Edge + playwright-core。预览
`http://127.0.0.1:4311/my-blog/`（`work/iterlight/serve-public.mjs`）读取 `public/`。

| 校验 | 最终结果 |
| --- | --- |
| `hugo --minify --gc --cleanDestinationDir` | 通过：92 pages、3 paginator、13 aliases（共 15 重定向）、76 HTML；0 WARN |
| `node scripts/check-css-split.mjs` | 通过：扫 76 HTML，检查 61 页（首页 1、旧功能页 6、跳过重定向 15）；公共壳与拆包契约一致；新增“段落 reset 不得用高特异度”守卫 |
| `check-consistency` / 管理端单测 | 通过；`node --test` **31 pass / 0 fail** |
| `check-i18n.mjs` | 通过：152 模板、908 字面量调用、1050 个键 |
| `check-content-dates`, `check-search`, `check-links` | 通过；sitemap 54 条；常用查询 Top 3 6/6，首包 **175.3 KiB gzip**；76 页/2742 条站内链接，**2 条旧锚点 warning**（见限制） |
| `check-course-catalog`, `check-textbooks`, `check-cards`, `check-deck` | 通过（卡片组按空清单正常跳过） |
| `check-math-syntax`, `check-math-katex` | 通过：全站 52 文件 / 6774 个数学区 / 2434 条去重均可解析 |
| `check-prose`, `check-seo`, `check-katex-pairing` | 通过；JSON-LD / sitemap / RSS / robots / 订阅产物正常 |
| `check-frontmatter`, `check-sections`, `check-tags`, `check-editor-schema` | 通过；52 文件、31 sections、6 标签；无漂移 |
| `report-size.sh` | 通过：整站 26,952 KB raw / 14,654 KB gzip；单页最大 848 KB raw / 75 KB gzip；搜索 176 KB ≤ 180 |
| 布局 + axe 审计（全 21 页×1440/768/390×亮暗） | **126/126** clean；0 axe violations；无横向溢出/破图/缺 h1 |
| 布局 + axe 审计（主 10 页×360×亮暗） | **20/20** clean；无溢出 |
| 布局 + axe 审计（主 10 页×1120/1024/900/861×亮暗） | **80/80** clean；新 hero 的中间断点与 axe 全过 |
| `work/iterlight/functional.cjs` | **40/40** 通过：主题、持久化、OS、URL 覆盖、手机 index、音乐、搜索、读本、无 JS |
| `python -X utf8 tools/test_content_pipeline.py` | 4 tests OK |

审计脚本/原始结果/截图在过程区 `work/iterlight/round2/`：`audit-r4-01.log`（新 hero
接入后的 126 状态全量）、`audit-r4-360.log`（20 状态）、`audit-r4-breakpoints.log`
（80 个中间断点状态）、`functional-r4.log`（40 项）、`shots-hero-01/`、
`shots-hero-02/`（新 hero 的 1440/768/390 与 1120/1024/900/861 截图）、
`art-review/`（原图裁切、hero 方案与 OG 预览）、`copy-audit.md`；补遗前后的记录
`audit-r2-*`、`shots-10…13` 留作对照。审计不是只看代码：页面在真实 Edge 中加载、
滚到全页、等待字体与图片，再量 `scrollWidth`、visible overflow、破图、h1、axe 与
点击目标。

## 6. 未解决 / 实现限制（必须读）

### 6.1 夜间新图被图像额度挡住；日间新图实际是 low

**已拿到什么。** 用户在本轮给出普通聊天消息「允许生图，直接生成」后，`image_studio`
的许可从 `consent:false` 变为 `consent:true`；在计划
`ITERLIGHT 2.0 · 司昼 · 向日面`（1536×1024，identity 参考 `blog-mio-day-v2`）上完成
一次生成，history key `72d1ff92…`，state `done`、disposition `assistant-approved`。
原图在 `C:\Users\15350\.dsh\image-studio\images\v1\7d\img_7db9fa0c1172f3e8129c52b38fbeaa6f\original`
（sha256 `75b8f15b…`，1536×1024 PNG，2,066,535 B），副本在过程区
`work/iterlight/round2/art-review/mio-day-r2-candidate.png`。请求 **quality high**，回执的
实际值是 **quality low**（尺寸 1536×1024 正确、opaque、reportedModel
`gpt-image-2-codex`）；不能把它说成 high 已生效。生成后工具有一次回执 schema 校验报错
（`requestedQuality` 不是已声明字段），但 `status` 已列出 `state:done` 且
`recovered:true`，原图已核对；不是重复生成。
已看图并记审阅：身份（蓝黑长卷发+发顶弯翘、澄蓝眼、白底蓝牵牛花和服、深蓝腰带）、
观者右侧蓝结/白花/带浪纹玻璃风铃、暖亮笑容、低机位全身扭转、扬袖与橙粉/柠檬黄/青蓝的
平面构成都成立；保留意见是**手部**近看有风格化的指节含糊（左下接手、左上举手的个别
指缝），因此它并非无保留的“9.8 图”，也不能把 assistant-approved 冒充用户审美确认。

**没拿到什么。** 随后在同一 grant 下建了司夜的 1536×1024 计划并 arm，生成调用返回
`Codex image generation quota is unavailable (request …)`。`image_studio status` 记录
attempt `65a593d0…` 为 `state:quota`、`disposition:pending`、整组 `used:2/5`、
`remaining:3`，并置 `needsRetryConsent:true`；工具提示“请在当前聊天中明确同意继续生成，
无需点击任务卡”。没有新的司夜文件；夜间 hero 与关于页右图仍是第一轮《夜棱镜回望》，
没有自动重试、没有切换其它模型/服务，也没有用旧图冒充新图。
要继续：用户在下一条普通聊天中明确说“继续生成司夜”即可再试同一个计划（grant
`40531a37-c3f`）；若额度未恢复，需等它恢复或由用户决定怎么处理，不能自动重试。

**顺带说明日间 hero 的新结构。** 日间原画的 1536×1024 横幅与旧的左侧文/右侧像版式
不兼容，因此把日间 hero 改为“满幅原画 + 左下墨色刊名板”；≤860px 为图在上、墨块在下。
这是 light-only 的 `html:not([data-theme="dark"])` 覆盖；夜间保持原来的折幅与竖幅旧图，
等夜间新图落地后再统一。`ilHeroAltDay` 与新 `srcset` 已更新；OG 也换成新图。

### 6.2 旧功能页残留（已验但未完全重写）

- 6 个页面仍走旧样式表：`courses/regression-analysis/lesson-01…04`、`materials`、`toolbox`。
  它们已继承新 token，H1/正文/按钮有本轮覆盖，读本功能与主题切换实测通过；但阅读器里
  的旧控件、折叠组件与部分工具栏细节仍是旧材质，属于看得见的残留。旧版 `30-courses` /
  `interlinear` 此时仍不可删；等逐页迁移后再移出页型表。其他页面（含知识库空态、语录、
  标签、空收藏馆、手记空态）已切成新壳。

### 6.3 已知小问题

- `check-links` 的两条 warning：`toolbox` 指向 `/library/#math`、旧 `cs` 页指向
  `/library/#cs`。知识库为空，页面不再渲染这两个锚点；链接本身可打开。没有通过恢复空
  内容或修改正文来强行消 warning。
- 关于页仍用第一轮竖幅原画（日/夜双联），没有换成新横幅；`field-phase-night` 生成了
  但没有页面使用（当前深场用纸面海报）。`Bipolar Weave` / `Spectrum Bloom` 没有上线。
- 日间新图请求 high，实际 quality low；手部近看有风格化含糊；日间 hero 用 ink block
  压住了原画左下裙袖/藤蔓的一小部分（不压脸），这是经过比较后的版式决定。
- 本轮没有新公开文章；首页的手记只通过 rail 进入，未占大区块。
- 审计的视觉溢出检查豁免了 `katex` 等正式内容的内层滚动；公式/表格依靠原有脚本补
  `tabindex`。axe 不等于完整 WCAG 认证。
- 页面间的旧“归档”路由（`/page/1/`）保持重定向；15 个重定向不删。

## 7. 变更、发布

- 全部改动在 `my-blog` 工作区（主分支），本轮**未改正文内容文件**。
- 生成/工具：`tools/iterlight/make-brand-icons.py`、`render-og.cjs`、`math-art/` 归档；
  `tools/iterlight/README.md` 更新；旧 `field-cmc` 与生成器删除。
- 文档：本报告与设计系统已按第二轮重写（取代第一轮描述）；`AGENTS.md` 的 ITERLIGHT 规则
  更新为现行页型与 guard。
- 新资产：`static/iterlight/art/mio-day-r2-{560,840,1536}.webp`；`static/iterlight/og-1200x630.jpg`
  已用新图重渲；`tools/iterlight/og-source.html` 已换新构图。
- 验证命令与输出见 `work/iterlight/round2/final-*.log`、`audit-r4-*.log`、
  `functional-r4.log`；截图见 `shots-hero-01/`、`shots-hero-02/` 与 `art-review/`。
  提交后即可用仓库固定入口验证部署与线上页面（见最终回复中的提交/部署结果）。
