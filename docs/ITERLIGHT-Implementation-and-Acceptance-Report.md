# ITERLIGHT · 迭光 — 第二轮实施与验收报告

日期：2026-12-21（Asia/Shanghai）· 站点：`https://skyrim86.github.io/my-blog/`
设计规范：[ITERLIGHT Visual Identity & Design System](ITERLIGHT-Visual-Identity-and-Design-System.md)

## 1. 结论摘要

本轮不是给第一轮换色：首页、课程目录/课程主页、手记、工坊/CMC/本博客、关于、搜索、
404 以及所有空态与语录/标签索引都重新排了版；公共壳、品牌标记、OG、根图标与字体表也
重新做了。文案按逐页审计大幅删减，删除了空宣言、装饰英文、卷次编号、假占位与大空块；
空手记不再在首页占一屏。

**最高优先级的“两套新角色艺术”没有完成。** 本轮没有新的司昼/司夜插画，首页与关于页仍用
第一轮已审阅的正式原图（只重排构图与字体）。这是最重要的未交付项，不能把版权排版的改进
等同于新原画；详见第 6 节。

主要结果：

- 最终全量：21 页 × 1440/768/390 × 亮/暗 = **126/126** 状态通过溢出、破图、h1 与 axe WCAG 2
  A/AA 扫描（**0 violations**）。主要 10 页另测 360 的亮/暗 **20/20** 干净。
- 交互核验 **40/40**：主题切换/持久/OS 偏好、移动目录与 Esc 焦点、音乐面板、搜索（结果、
  零结果、范围筛选、`/`）、读本设置/专注模式/随堂练习、无 JS 基线。
- 生产构建：92 pages、61 个公开检查页 + 15 个保留的重定向、76 个 HTML、0 WARN；
  `check-css-split`、全部内容/公式/搜索/链接/体积/一致性检查通过（第 5 节）。
- 页面拆包保持原预算：搜索首包 **175.3 KiB gzip**（≤180），整站 26,444 KB raw /
  14,146 KB gzip，单页最大 848 KB raw / 75 KB gzip。

**保留限制（简表）**：新角色原画未生成；4 个读本章节、`materials`、`toolbox` 共 6 页仍走
旧功能样式表（token 已统一、功能已验）；2 条指向已空知识库的旧锚点仍有 warning；
CMC 夜间版概念图已生成但没有页面使用；没有新公开文章。没有编造评分或“已完成”的假象。

## 2. 本轮主线

第一轮 ITERLIGHT 已把主题换名、换色、换字，但多数页面仍像“同一套纸本的几章”：首页
有大宣言与大空段，读本内页还由旧 serif 规则压住 H1；手记没有内容却占一整块粉色版位；
课程、工坊、关于之间缺少真正不同的构图。第二轮改为：

1. **一张海报一个主角。** 首页做满幅的日间青场（夜间换成深紫墨 + 塞莱斯特在左）；课程是
   大型读本封面 + 蓝底课表；工坊是深场 CMC 概念海报；关于是双透镜 + 双联原画 + 四格数字。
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

## 3. 逐页发生了什么

| 页面 / 区域 | 本轮的实际变化 |
| --- | --- |
| 首页 hero | 满幅青场；左侧巨大「迭光 / ITERLIGHT」，右侧司昼原画，两枚入口与真实 4/18 credit；五格 rail 取代花哨索引；严格只留“课程读本、数学建模与本站工程记录”。**暗色反转为紫墨场，塞莱斯特在左、标题在右**，不再与日间镜像；手机 390 暗色小圆章已移出标题区。 |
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
| OG 分享图 | **重做**：1200×630，日间青场 + 司昼 + Archivo/Sans 字排 | `static/iterlight/og-1200x630.jpg`（约 152 KB）；源/渲染器 `tools/iterlight/{og-source.html,render-og.cjs}` |
| 新字体 | **新增 Archivo**（拉丁 display），`--il-display` 改读 Archivo | `static/fonts/iterlight/files/archivo-latin-wght-normal.woff2` + OFL 许可；Noto SC 子集重跑；Instrument Serif 仅旧表使用 |
| CMC 概念图 | **换成数学生成图版 CMC Phase Plate**（纸面日版为主） | `static/iterlight/art/field-phase-day{,-820}.webp`；`tools/iterlight/math-art/` 脚本、manifest 与 README；**概念图版，非数据/非计算结果**；night 版未接线 |
| 旧 field-cmc.svg | **删除**（含旧生成器） | 模板与样式已零引用；git 历史保留 |
| 司昼 / 司夜原画 | **沿用第一轮原图，没有重生成** | 560/840/1122 WebP；来源 `prototype/art-source/iterlight-v2/GENERATION_LOG.md`；本轮没有任何新原画可宣称 |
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
| `report-size.sh` | 通过：整站 26,444 KB raw / 14,146 KB gzip；单页最大 848 KB raw / 75 KB gzip；搜索 176 KB ≤ 180 |
| 布局 + axe 审计（全 21 页×1440/768/390×亮暗） | **126/126** clean；0 axe violations；无横向溢出/破图/缺 h1 |
| 布局 + axe 审计（主 10 页×360×亮暗） | **20/20** clean；无溢出 |
| `work/iterlight/functional.cjs` | **40/40** 通过：主题、持久化、OS、URL 覆盖、手机 index、音乐、搜索、读本、无 JS |
| `python -X utf8 tools/test_content_pipeline.py` | 4 tests OK |

审计脚本/原始结果/截图在过程区 `work/iterlight/round2/`：`audit-r2-01.log`（补遗后的 126
状态全量）、`audit-r2-360.log`（360 的 20 状态）、`functional-r2-01.log`（40 项）、
`shots-10/`（主页面 1440/768 亮暗）、`shots-12/`（390 亮暗）、`shots-11/`（360 首页与
about 768）、`copy-audit.md`（文案审计）；补遗前的 `shots-08/` 留作对照。审计不是
只看代码：页面在真实 Edge 中加载、滚到全页、等待字体与图片，再量 `scrollWidth`、
visible overflow、破图、h1、axe 与点击目标。

## 6. 未解决 / 实现限制（必须读）

### 6.1 最高优先级未交付：没有新角色原画

- 现有司昼/司夜原画仍是第一轮审阅通过的版本。它们在版式上被重新组织（满幅、日夜反转、
  关于页双联），但**插画本身没有改变**；对“更靠近 Mika Pikazo 的清澈色彩、平面构成、
  实验感与成熟人物姿态”的要求，现有图仍偏精致商业二次元插画。字体与色场不会把这个问题
  变成已完成。
- 图像服务已建立计划（`ITERLIGHT 2.0 · 司昼 · 向日面`，high 请求，1536×1024，
  identity 参考 `blog-mio-day-v2`），但 `image_studio arm` 返回
  `waitingForUser: true` / `consent: false`。此前聊天内的选择“允许生图，直接生成”属于
  问答控件，图像服务没有把它识别为当轮的用户消息；没有调用 `studio_generate`，没有绕过
  门槛，也没有用其他模型/API 或低质量替代品假冒。
- **解除条件很简单**：用户在下一条普通聊天消息里直接写「允许生图，直接生成」；即可在同一
  计划上继续做司昼/司夜的新原画、多轮比较与正式的 identity 审阅。当前工作区与验收结果不
  冒充这一步已完成。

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
- 关于页没有生成新角色；`field-phase-night` 生成了但没有页面使用（当前深场用纸面海报）。
  `Bipolar Weave` / `Spectrum Bloom` 没有上线，不占页面。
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
- 验证命令与输出见 `work/iterlight/round2/final-*.log`、`audit-r2-*.log`、
  `functional-r2-01.log`；截图见 `shots-10/` 与 `shots-11/`。提交后即可用仓库固定入口
  验证部署与线上页面（见最终回复中的提交/部署结果）。
