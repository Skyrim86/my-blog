#!/usr/bin/env bash
# 一键构建 + 提交 + 推送博客（日常更新内容的固定入口，见 docs/architecture.md 第 4 节）。
#
# 用法：bash scripts/push-blog.sh ["提交说明"]
#   不传说明时用默认说明。示例：bash scripts/push-blog.sh "feat: CMC2026 新增问题二"
#
# 行为：
#   1. 所在分支必须是 main，否则中止（避免误推）
#   2. 自动修复公式转义（`\*` → `*`，见 docs/formulas.md 第 3 节）：这是**写操作**，
#      修完再判断工作区是否有改动，所以修出来的改动会进入同一次 commit、一起校验与构建
#   3. 工作区有改动时，按「先快后慢」的顺序跑校验，任何**阻断项**失败即中止、不提交不推送：
#        section 结构校验（阻断）→ front matter 校验（阻断）→ 公式内容预检（阻断）
#        → 公式真检（阻断）→ 标签词表（只警告）→ 草稿提醒（只警告）
#        → hugo 构建（阻断）→ KaTeX 配对（阻断）→ 站内链接（阻断）→ 体积预算（阻断）
#      这套校验与 CI 的 .github/actions/validate 同源，所以本地过了 CI 基本就过。
#   4. 仅当显式传 --all 时 git add -A（含删除）→ git commit；默认拒绝替人全收工作区
#   5. git push origin main
#   6. CI 复核（不等 gh）：tools/ci-status.mjs 按这次 SHA 等 GitHub Actions 跑完 ——
#      绿了报绿，红了列出失败的 job/step 与注解并以非零退出，问不到就明写「未复核」。
#      它需要能直连 api.github.com（匿名即可，public 仓库不需要 token）。
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

allow_all=false
if [[ "${1:-}" == --all ]]; then
  allow_all=true
  shift
fi

if [[ "${1:-}" == --reviewed ]]; then
  exec node scripts/publish-reviewed.mjs "$2"
fi

if [[ "${1:-}" == --push-reviewed ]]; then
  # 重试只推送已经校验且提交的 SHA，工作区与暂存区不参与。
  base="$2"
  target="$3"
  if [[ "$(git symbolic-ref -q HEAD)" != refs/heads/main || "$(git rev-parse HEAD)" != "$target" ||
        "$(git rev-list --parents -1 "$target")" != "$target $base" ]]; then
    echo "✗ 当前分支或提交已经变化，不能重试这次发布。"
    exit 1
  fi
  echo "BLOG_PUBLISH_STAGE push"
  # 精确的父提交加 lease，远端仍处于预览基准时才能更新。
  git push --force-with-lease="refs/heads/main:$base" origin "$target:refs/heads/main"
  echo "BLOG_PUBLISH_STAGE verify"
  if [[ -f tools/ci-status.mjs ]]; then
    node tools/ci-status.mjs "$target" --strict
  else
    echo "⚠ 已推送，CI 状态未复核。"
    exit 3
  fi
  exit 0
fi

validate_only=false
if [[ "${1:-}" == --validate-only ]]; then validate_only=true; fi
branch="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$branch" != main && "$validate_only" == false ]]; then
  echo "✗ 当前分支是 $branch，本脚本只从 main 推送。已中止。"
  exit 1
fi

if ! command -v hugo >/dev/null 2>&1; then
  echo "✗ 找不到 hugo，无法做构建校验。已中止。"
  exit 1
fi

# 公式转义自动修复：`\*` 不是 KaTeX 命令，一处就能让整站构建失败。
# 必须在算 dirty **之前**跑：① 修出来的改动才会进入这次 commit；
# ② 「已提交但仍是坏的」（工作区干净、只待 push）也会被修出来走完整校验，而不是直接推给 CI 去炸。
# 修法与校验只有 scripts/fix-math-escapes.mjs 一份实现（管理页的保存/新建也调它）。
if [ -f scripts/fix-math-escapes.mjs ]; then
  if [[ "$validate_only" == true ]]; then
    echo "▸ 公式转义检查"
    node scripts/fix-math-escapes.mjs
  elif command -v node >/dev/null 2>&1; then
    echo "▸ 公式转义自动修复（\\* → *）"
    if fix_log="$(node scripts/fix-math-escapes.mjs --fix 2>&1)"; then
      if printf '%s' "$fix_log" | grep -q '自动修复：'; then
        printf '%s\n' "$fix_log" | sed 's/^/  /'
      else
        printf '%s\n' "$fix_log" | tail -1 | sed 's/^/  /'
      fi
    else
      printf '%s\n' "$fix_log" | sed 's/^/  /'
      echo "✗ 公式转义自动修复失败，已中止（未提交、未推送）。"
      exit 1
    fi
  else
    echo "  ⚠ 找不到 node，跳过公式转义自动修复（CI 仍会检查）"
  fi
fi

# 公式真检自动修复：`\\theta` 这类 JSON 双重转义要"去掉一层"才对，但 `\\` 在 LaTeX 里本身是
# 合法的换行符，盲替换会改坏多行公式/矩阵——所以用真检的机制**改完试渲染通过才写盘**
# （本来能解析的公式一律不碰）。同样在算 dirty 之前跑，修出来的改动才进这次 commit。
# 修不干净时不在这里中止：下面那两道阻断检查会把剩余的报出来并中止，口径只有一处。
# 公式内容预检（只读，约 0.14 秒）：它本来是下面 dirty 分支里的一道阻断检查，这里提前跑一次，
# 兼作「要不要跑上面那趟昂贵的公式真检 --fix」的判据。
#
# 为什么能这么判：--fix 只对**渲染失败**的公式试三种候选修法，而其中唯一还没被上一趟
# （fix-math-escapes）覆盖的就是「JSON 双重转义」（`\\theta`）—— 而那正是预检会报的
# `doublebs` 指纹。所以预检通过 ⇒ 没有双重转义 ⇒ --fix 无事可做，跑它只是把全部数学区
# 再试渲染一遍，实测 7.6 秒。预检不通过时照旧跑 --fix（它可能把双重转义修好）。
#
# 代价说清楚：这是一次「拿时间换覆盖面」的取舍。跳过 --fix 后，若出现**预检看不见、只有真检
# 才测得出**的公式错误，就失去了自动修复的机会 —— 但下面那道阻断的真检仍会把它报出来并中止
# 推送，方向是「拦住」而不是「蒙混过去」。预检通过时结果可复用（之后没有任何写盘），
# 不通过时下面会**重跑**一次，看到的是 --fix 修完之后的文件。
ms_pre_log=""
ms_pre_code=0
ms_pre_reuse=0
if [ -f scripts/check-math-syntax.mjs ] && command -v node >/dev/null 2>&1; then
  ms_pre_log="$(node scripts/check-math-syntax.mjs 2>&1)" || ms_pre_code=$?
  if [ "$ms_pre_code" -eq 0 ]; then ms_pre_reuse=1; fi
fi

# 公式真检自动修复：`\\theta` 这类 JSON 双重转义要"去掉一层"才对，但 `\\` 在 LaTeX 里本身是
# 合法的换行符，盲替换会改坏多行公式/矩阵——所以用真检的机制**改完试渲染通过才写盘**
# （本来能解析的公式一律不碰）。同样在算 dirty 之前跑，修出来的改动才进这次 commit。
# 修不干净时不在这里中止：下面那两道阻断检查会把剩余的报出来并中止，口径只有一处。
if [[ "$validate_only" == false && -f scripts/check-math-katex.mjs ]]; then
  if ! command -v node >/dev/null 2>&1; then
    echo "  ⚠ 找不到 node，跳过公式真检自动修复（CI 仍会检查）"
  elif [ "$ms_pre_reuse" = "1" ]; then
    echo "▸ 公式真检自动修复：公式内容预检通过，没有要修的双重转义，本次跳过（省一次全量试渲染）"
  else
    echo "▸ 公式真检自动修复（双重转义：验证后才写盘）"
    if mkfix_log="$(node scripts/check-math-katex.mjs --fix 2>&1)"; then
      printf '%s\n' "$mkfix_log" | sed 's/^/  /'
    else
      printf '%s\n' "$mkfix_log" | sed 's/^/  /'
      echo "  ⚠ 有公式自动修不了；下面两道检查会列出来并中止。"
    fi
  fi
fi

msg="${*:-chore: 更新博客内容}"
dirty="$(git status --porcelain -uall)"
ahead="$(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo 0)"

# 2026-12-19：命令行发布不再默认吞下整个工作区。别的会话或其他工具的改动必须由人看过；
# 日常请走管理端的已审阅发布，命令行确实要全收时再明确加 --all。
if [[ -n "$dirty" && "$validate_only" == false && "$allow_all" == false ]]; then
  echo "✗ 工作区有未提交改动，但本次没有明确选择「全收」。已中止（未校验、未提交、未推送）。"
  echo "  请先核对以下路径；日常发布建议在「行间 · 校勘台」审阅后发布："
  printf '%s\n' "$dirty" | sed 's/^/    /'
  echo "  若确认这些改动全部属于本次提交：bash scripts/push-blog.sh --all \"提交说明\"。"
  exit 1
fi

if [[ -n "$dirty" || "$validate_only" == true ]]; then
  # 校验清单一致性：**阻断**。CI / push-blog / 管理页体检面板三处的校验清单是人工同步的，
  # 漂移的代价是「本地全绿、推上去 CI 拦」——2026-09-18 体检就抓到一处（gen-cards 只在 CI 里）。
  # 排在所有内容检查之前：它只读文本，挂了说明清单本身要修，后面的检查结果不必看。
  if [ -f scripts/check-consistency.mjs ]; then
    echo "▸ 校验清单一致性"
    if cc_log="$(node scripts/check-consistency.mjs 2>&1)"; then
      printf '%s\n' "$cc_log" | grep -E '^✓' | sed 's/^/  /' || true
    else
      printf '%s\n' "$cc_log" | sed 's/^/  /'
      echo "✗ 三处校验清单已分叉，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  if [ -f tools/admin/test/publish.test.mjs ]; then
    echo "▸ 管理页发布回归测试"
  if ! publish_test_log="$(node --test tools/admin/test/git.test.mjs tools/admin/test/publish.test.mjs tools/admin/test/durability.test.mjs tools/admin/test/server-http.test.mjs tools/admin/test/workbench.test.mjs tools/admin/test/notes.test.mjs tools/admin/test/concepts.test.mjs tools/admin/test/knowledge.test.mjs tools/admin/test/studio-ui.test.mjs tools/studio/test/launch.test.mjs tools/knowledge/test/knowledge.test.mjs 2>&1)"; then
      printf '%s\n' "$publish_test_log"
      exit 1
    fi
    echo "  ✓ 发布回归测试通过"
  fi

  # 内容流水线回归：此前只在 CI 跑，本地全绿仍可能等 CI 才拦；与 CI / 体检同一份测试。
  if [ -f tools/test_content_pipeline.py ]; then
    echo "▸ 内容流水线回归测试"
    # Windows 的 WindowsApps 里可能有同名 python3 占位器；不能只 command -v。
    # 依次选第一个真能 import yaml 的解释器（CI 在跑测试前已装 PyYAML）。
    cp_py=""
    for candidate in "${ADMIN_PYTHON:-}" "${DECK_PYTHON:-}" python3 python py; do
      [ -n "$candidate" ] || continue
      if "$candidate" -c 'import yaml' >/dev/null 2>&1; then cp_py="$candidate"; break; fi
    done
    if [ -z "$cp_py" ]; then
      echo "✗ 找不到装了 PyYAML 的 Python，跑不了内容流水线回归测试（可用 ADMIN_PYTHON 指定解释器）。"
      exit 1
    fi
    if cp_log="$("$cp_py" -X utf8 tools/test_content_pipeline.py 2>&1)"; then
      printf '%s\n' "$cp_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$cp_log" | sed 's/^/  /'
      echo "✗ 内容流水线回归失败，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # section 结构校验：**阻断**。每个 section 目录都必须有 _index.md（它的列表页）——
  # 缺了它，分区会退化成「隐式 section」，子页面一删空，/posts/ 这类页面连同导航栏、首页
  # 指向它的入口一起 404（实测踩过）。下面的 front matter 校验只遍历**已存在的** .md 文件，
  # 看不见「文件缺失」，所以这条必须单列。只扫 content/，不需要先构建。
  if [ -f scripts/check-sections.sh ]; then
    echo "▸ section 结构校验"
    if st_log="$(bash scripts/check-sections.sh 2>&1)"; then
      printf '%s\n' "$st_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$st_log" | sed 's/^/  /'
      echo "✗ section 结构校验未通过，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # front matter 校验：**阻断**。这一项专门拦「构建能过、页面其实是坏的」——
  # 例如整页没有 front matter（标题会变成站点名）、section 页写了 tags（计数虚高）。
  if [ -f scripts/check-frontmatter.sh ]; then
    echo "▸ front matter 校验"
    if fm_log="$(bash scripts/check-frontmatter.sh 2>&1)"; then
      printf '%s\n' "$fm_log" | grep -E '^(✓|  ⚠)' | sed 's/^/  /' || true
    else
      printf '%s\n' "$fm_log" | sed 's/^/  /'
      echo "✗ front matter 校验未通过，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # 卡片页与数据一致性：**阻断**。CS 库的卡片页由 scripts/gen-cards.mjs 从 data/cs-toolbox.json
  # 生成 —— 改了数据却忘了重生成时，页面正文还是旧的，而**构建不会报错**，只有比对才发现。
  # 这一项此前只在 CI 里有（2026-09-18 由 scripts/check-consistency.mjs 抓出来补上）：
  # 少了它，本地会一路绿灯、推上去才被 CI 拦，正好是这套脚本最该避免的情形。
  if [ -f scripts/gen-cards.mjs ]; then
    echo "▸ 卡片页与数据一致性校验"
    if gc_log="$(node scripts/gen-cards.mjs cs --check 2>&1)"; then
      printf '%s\n' "$gc_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$gc_log" | sed 's/^/  /'
      echo "✗ 卡片页与 data/cs-toolbox.json 不一致，已中止（未提交、未推送）。"
      echo "  （重跑 node scripts/gen-cards.mjs cs 即可，别手改卡片页。）"
      exit 1
    fi
  fi

  # 卡片数据不变量：**阻断**。每张卡都要有名字（外加 id/kind 非空、id 不重复）——
  # 无名卡在卡片墙上只是一个裸类别词（「引理 4.1」），等于没有名字。数学卡那边由课程项目的
  # md 决定，本地推送时课程项目就在机器上，但这条查的是**产物**，所以推导出的 JSON 脏了
  # （手改过、知识库发布、管理页改过）一样会被拦。
  if [ -f scripts/check-cards.mjs ]; then
    echo "▸ 卡片数据校验（每张卡都要有名字）"
    if cc_log="$(node scripts/check-cards.mjs 2>&1)"; then
      printf '%s\n' "$cc_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$cc_log" | sed 's/^/  /'
      echo "✗ 有卡片缺名字，已中止（未提交、未推送）。"
      echo "  （数学卡的名字改课程项目的 md 再重跑导入；CS 卡补 data/cs-toolbox.json。）"
      exit 1
    fi
  fi

  if [ -f scripts/check-course-catalog.mjs ]; then
    echo "▸ 课程资源清单校验"
    if catalog_log="$(node scripts/check-course-catalog.mjs 2>&1)"; then
      printf '%s\n' "$catalog_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$catalog_log" | sed 's/^/  /'
      echo "✗ 课程资源清单校验失败，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # 首页卡片组清单：**阻断**。data/home-cards.yaml 是首页那副牌的单一事实源，但在 2026-09-20
  # 之前**没有任何脚本读它** —— style 拼错会静默退回全息 foil、crop 拼错会静默改成整幅硬裁、
  # src/产物路径写错会让模板 warnf 一下就跳过整张牌，全是「构建全绿、页面不对」那一类。
  # 与上面两项同一口径（CI 有就必须本地也跑），否则本地全绿、推上去才被拦。
  if [ -f scripts/check-deck.mjs ]; then
    echo "▸ 首页卡片组清单校验"
    if cd_log="$(node scripts/check-deck.mjs 2>&1)"; then
      printf '%s\n' "$cd_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$cd_log" | sed 's/^/  /'
      echo "✗ 首页卡片组清单不合规，已中止（未提交、未推送）。"
      echo "  （改 data/home-cards.yaml；加卡/换图后跑 tools/cards/make-cards.py 重出图。）"
      exit 1
    fi
  fi

  # 模板 i18n 键：**阻断**。layouts 里 i18n "键" 拼错或改名时 Hugo 不报错，页面静默渲染成空串。
  # 与 CI 同口径（CI 有就必须本地也跑），否则本地全绿、推上去才被拦。
  if [ -f scripts/check-i18n.mjs ]; then
    echo "▸ 模板 i18n 键校验"
    if i18n_log="$(node scripts/check-i18n.mjs 2>&1)"; then
      printf '%s\n' "$i18n_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$i18n_log" | sed 's/^/  /'
      echo "✗ 有 i18n 键缺失或空值，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # 公式内容预检：**阻断**。数学区里再嵌一个 `$`（区域被提前截断）、数学区里的 `§` 与圈号 `①②③`
  # 都会让 KaTeX 报错、整站构建中止，而且没法自动修。排在构建之前，是为了给出公式本体的
  # 文件:行:列——Hugo 为这类错误报的行列号是模板渲染位置（实测两个坏页都报 19:13，真缺陷在
  # 107/160 行）；另外 Hugo 报渲染错误时会取消剩下的页面，它列出的坏页可能不全，这一步能一次扫全。
  if [ -f scripts/check-math-syntax.mjs ]; then
    echo "▸ 公式内容预检"
    # 上面为「要不要跑 --fix」已经跑过一次：预检通过时结果可直接复用（此后没有任何写盘）；
    # 预检不通过时那次 --fix 可能已经改过文件，必须重跑，否则会拿着旧结果误报。
    if [ "$ms_pre_reuse" != "1" ]; then
      ms_pre_log="$(node scripts/check-math-syntax.mjs 2>&1)" || ms_pre_code=$?
    fi
    printf '%s\n' "$ms_pre_log" | sed 's/^/  /'
    if [ "$ms_pre_code" -ne 0 ]; then
      echo "✗ 公式内容预检未通过，已中止（未提交、未推送）。"
      exit 1
    fi
  fi

  # 公式真检：**阻断**。快检只认已知几类写法，这一步把每个数学区逐条交给 Hugo 内嵌的 KaTeX
  # 试渲染，覆盖全部语法错误（缺参数、环境没闭合、命令拼错…）；临时站点建在系统临时目录 +
  # --renderToMemory，不写仓库任何东西。这里不跑 --selftest：真检跑不起来时只警告（诊断工具坏了
  # 不该拦住发布），机制是否还有效由 CI 的自测盯住。
  if [ -f scripts/check-math-katex.mjs ]; then
    echo "▸ 公式真检（逐条交给 Hugo 的 KaTeX）"
    if ! mk_log="$(node scripts/check-math-katex.mjs 2>&1)"; then
      printf '%s\n' "$mk_log" | sed 's/^/  /'
      echo "✗ 公式真检未通过，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$mk_log" | sed 's/^/  /'
  fi

  # 标签词表校验：提醒拼写漂移（同名标签写错会分裂出两个词条页）。只警告，不阻断。
  if [ -f scripts/check-tags.sh ]; then
    echo "▸ 标签词表校验"
    if tag_log="$(bash scripts/check-tags.sh 2>&1)"; then
      printf '%s\n' "$tag_log" | tail -1 | sed 's/^/  /'
    else
      printf '%s\n' "$tag_log" | sed 's/^/  /'
      echo "  ⚠ 有未登记的标签（只警告，不阻断）"
    fi
  fi

  # 编辑器字段表漂移：archetypes 加了字段而管理页没跟上，会让 CLI 与界面新建出不同的内容。
  # 内部一致性问题，只提醒，不阻断发布。
  if [ -f scripts/check-editor-schema.mjs ]; then
    if ! schema_log="$(node scripts/check-editor-schema.mjs 2>&1)"; then
      echo "  ⚠ archetypes 与管理页字段表已分叉："
      printf '%s\n' "$schema_log" | sed 's/^/      /'
    fi
  fi

  # 草稿提醒：archetype 默认 draft: true，而 CI 不构建草稿，
  # 草稿会被静默提交推送、然后悄悄不上线（最容易踩的坑）。这里只提醒，不阻断。
  drafts="$(grep -rl --include='*.md' '^draft:[[:space:]]*true' content 2>/dev/null || true)"
  if [ -n "$drafts" ]; then
    echo "  ⚠ 以下内容仍是草稿（draft: true），本次推送后 CI 不会发布它们："
    printf '%s\n' "$drafts" | tr '\\' '/' | sed 's/^/      /'
  fi

  # --cleanDestinationDir 不能省：hugo 默认不清目标目录，曾经跑过 hugo -D 的话
  # public/ 里会留下草稿页等陈旧产物，后面链接/体积检查量的就是错的东西。
  if [ -f scripts/prepare-knowledge.mjs ]; then
    echo "▸ 个人知识库同步与引用解析"
    if ! kb_prepare_log="$(node scripts/prepare-knowledge.mjs 2>&1)"; then
      printf '%s\n' "$kb_prepare_log" | sed 's/^/  /'
      echo "✗ 个人知识库准备失败，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$kb_prepare_log" | sed 's/^/  /'
  fi

  # --cleanDestinationDir 不能省：hugo 默认不清目标目录，曾经跑过 hugo -D 的话
  # public/ 里会留下草稿页等陈旧产物，后面链接/体积检查量的就是错的东西。
  echo "▸ 构建校验（hugo --minify --gc --cleanDestinationDir）"
  build_log="$(mktemp)"
  if ! hugo --minify --gc --cleanDestinationDir >"$build_log" 2>&1; then
    echo "✗ 构建失败，未提交也未推送。日志尾部："
    tail -20 "$build_log"
    echo "  （完整日志：$build_log）"
    exit 1
  fi
  rm -f "$build_log"
  echo "  ✓ 构建通过"

  # 构建后才能做的三项（都是阻断项，且与 CI 同源）
  if [ -f scripts/check-katex-pairing.sh ]; then
    echo "▸ KaTeX 与 Hugo 版本配对校验"
    if ! kx_log="$(bash scripts/check-katex-pairing.sh 2>&1)"; then
      printf '%s\n' "$kx_log" | sed 's/^/  /'
      echo "✗ 公式样式与构建产物不配对，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$kx_log" | sed 's/^/  /'
  fi

  if [ -f scripts/check-links.mjs ]; then
    echo "▸ 站内链接与锚点检查"
    if ! ln_log="$(node scripts/check-links.mjs 2>&1)"; then
      printf '%s\n' "$ln_log" | sed 's/^/  /'
      echo "✗ 有坏链，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$ln_log" | head -1 | sed 's/^/  /'
  fi

  if [ -f scripts/check-search.mjs ]; then
    echo "▸ 搜索索引与相关性"
    if ! search_log="$(node scripts/check-search.mjs 2>&1)"; then
      printf '%s\n' "$search_log"
      exit 1
    fi
    printf '%s\n' "$search_log" | tail -1 | sed 's/^/  /'
  fi

  if [ -f scripts/check-content-dates.mjs ]; then
    echo "▸ 内容日期与首页最近更新"
    if ! dates_log="$(node scripts/check-content-dates.mjs 2>&1)"; then
      printf '%s\n' "$dates_log"
      exit 1
    fi
    printf '%s\n' "$dates_log" | tail -1 | sed 's/^/  /'
  fi

  # 课程读本的发布门禁（构建后）：manifest、data/textbooks、页面与搜索索引相互核对；
  # 同时用现有数学检查覆盖教材正文。阻断规则与 action.yml / 体检面板一致。
  if [ -f scripts/check-textbooks.mjs ]; then
    echo "▸ 课程读本清单与发布门禁"
    if ! textbooks_log="$(node scripts/check-textbooks.mjs 2>&1)"; then
      printf '%s\n' "$textbooks_log" | sed 's/^/  /'
      echo "✗ 课程读本清单、内容或站点不一致，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$textbooks_log" | tail -2 | sed 's/^/  /'
  fi

  if [ -f scripts/check-knowledge.mjs ]; then
    echo "▸ 个人知识库与课程内联引用"
    if ! knowledge_log="$(node scripts/check-knowledge.mjs 2>&1)"; then
      printf '%s\n' "$knowledge_log" | sed 's/^/  /'
      echo "✗ 个人知识库校验失败，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$knowledge_log" | sed 's/^/  /'
  fi

  if [ -f scripts/check-css-split.mjs ]; then
    echo "▸ CSS 按页拆包核对"
    if ! cs_log="$(node scripts/check-css-split.mjs 2>&1)"; then
      printf '%s\n' "$cs_log" | sed 's/^/  /'
      echo "✗ 拆包接线与产物不一致，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$cs_log" | sed -n '/▸/,$p' | sed 's/^/  /'
  fi

  if [ -f scripts/check-reader-outline.mjs ]; then
    echo "▸ 读本两级折叠目录"
    if ! ro_log="$(node scripts/check-reader-outline.mjs 2>&1)"; then
      printf '%s\n' "$ro_log" | sed 's/^/  /'
      echo "✗ 读本目录合同校验失败，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$ro_log" | sed 's/^/  /'
  fi

  # 读本居中（Work A1）与双向快捷控件（Work A2）的静态合同（ITERLIGHT 2.6，阻断，与 CI 同口径）。
  # 只需构建产物 + 源 CSS/JS/模板：防 64px 单侧留白、快捷控件不是原生命名按钮、指纹/回退隐藏丢失。
  if [ -f scripts/check-reader-chrome.mjs ]; then
    echo "▸ 读本居中与快捷控件合同"
    if ! rc_log="$(node scripts/check-reader-chrome.mjs 2>&1)"; then
      printf '%s\n' "$rc_log" | sed 's/^/  /'
      echo "✗ 读本居中或快捷控件合同校验失败，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$rc_log" | sed 's/^/  /'
  fi

  if [ -f scripts/check-motion.mjs ]; then
    echo "▸ 公开站切页过渡合同"
    if ! motion_log="$(node scripts/check-motion.mjs --site public 2>&1)"; then
      printf '%s\n' "$motion_log" | sed 's/^/  /'
      echo "✗ 切页过渡合同校验失败，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$motion_log" | sed 's/^/  /'
  fi

  # 正文与属性守卫（2026-10-03 加，阻断，与 CI 同口径）。两件事：
  #   1. 正文/meta 里出现字面 `**` —— goldmark emphasis 的 flanking 失配会把那对 ** 原样
  #      吐进 HTML，并经 .Summary 复制到 meta description、分类页/标签页摘要与搜索索引。
  #      此前没有任何检查看正文文本，累计漏了 41 处。
  #   2. data-* 属性未转义 + 从引号内部截断，把截断点之后的文本当正文吐进 DOM。
  # 必须在 hugo 构建之后跑：它读的是产物 public/。
  if [ -f scripts/check-prose.mjs ]; then
    echo "▸ 正文与属性守卫"
    if ! pr_log="$(node scripts/check-prose.mjs 2>&1)"; then
      printf '%s\n' "$pr_log" | sed 's/^/  /'
      echo "✗ 正文里有字面 ** 或属性被截断，已中止（未提交、未推送）。"
      exit 1
    fi
    printf '%s\n' "$pr_log" | tail -1 | sed 's/^/  /'
  fi

  # 体积预算：成功时只留 3 行结论，超标时打全表（含最重页面 Top 10）便于定位。
  if [ -f scripts/report-size.sh ]; then
    echo "▸ 体积预算"
    size_log="$(mktemp)"
    if bash scripts/report-size.sh >"$size_log" 2>&1; then
      sed -n '/▸ 预算/,$p' "$size_log" | sed 's/^/  /'
      rm -f "$size_log"
    else
      sed 's/^/  /' "$size_log"
      rm -f "$size_log"
      echo "✗ 超出体积预算，已中止（未提交、未推送）。确认是有意增长就调高 scripts/report-size.sh 里的上限。"
      exit 1
    fi
  fi

  if [[ "$validate_only" == true ]]; then exit 0; fi

  # 过滤 git 的 CRLF 提示，其余 stderr 保留
  git add -A 2> >(grep -v 'LF will be replaced by CRLF' >&2 || true)
  git commit -q -m "$msg"
  echo "▸ 已提交：$(git log -1 --format='%h %s')"
elif [ "$ahead" -eq 0 ]; then
  echo "· 没有需要推送的内容（工作区干净，且与 origin/main 同步）"
  exit 0
else
  echo "· 工作区无改动，有 $ahead 个提交待推送"
fi

echo "▸ 推送到 origin/main"
git push origin main

# CI 结果复核：**按这次推上去的 SHA 等它跑完**，不是「顺便看一眼最近一次」。
# 2026-09-25 之前这里只有 `gh run list`，而本机没装、也没登录 gh —— 那句「请到 Actions 页面
# 查看」跟着 13 次红色 run 一路打了 13 遍：本地每次都显示「推送完成」，线上从 09-24 中午起
# 就没再部署过。复核一旦是可选的、静默的，它就等于没有，所以这一段现在会**等**：
# 绿了报绿；红了把失败的 job/step 与注解打出来并以非零退出；问不到就明写「未复核」。
# 工具在 tools/ci-status.mjs（匿名 GitHub API，不需要 gh 或 token），最长等 CI_WAIT 秒（默认 600）。
if command -v node >/dev/null 2>&1 && [ -f tools/ci-status.mjs ]; then
  if node tools/ci-status.mjs "$(git rev-parse HEAD)"; then
    echo "✓ 推送完成，CI 已部署到 https://skyrim86.github.io/my-blog/"
  else
    echo "⚠ 推送已完成，但 CI 未确认上线成功。请查看上方构建、部署和线上检查的结果。"
    exit 1
  fi
else
  echo "⚠ 找不到 node 或 tools/ci-status.mjs，这次推送的 CI 状态**未复核**。"
  echo "  去 $(git remote get-url origin | sed -E 's#^git@[^:]+:##; s#\.git$##')/actions 看这次 SHA"
fi
