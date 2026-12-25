#!/usr/bin/env bash
# 页面体积报告 + 体积预算。CI 每次构建都跑，用来让「公式页越来越胖」这类增长可见。
#
# 用法：
#   bash scripts/report-size.sh            # 量 public/（CI 用；CI 的 public/ 一定是干净构建）
#   bash scripts/report-size.sh --fresh    # 先构建到临时目录再量（本地推荐）
#
# 为什么要有 --fresh：hugo 默认**不会**清空目标目录（`hugo --minify --gc` 的 Cleaned 恒为 0），
# 所以只要曾经跑过 hugo -D，public/ 里就会留下草稿页等陈旧产物，量出来的页数与体积都偏大。
# --fresh 构建到临时目录，从根上避免这个偏差。
#
# 退出码：0 = 全部在预算内；1 = 有项目超预算
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

# ---- 预算（可用环境变量覆盖，例如 MAX_PAGE_KB=2000 bash scripts/report-size.sh）----
# 定得比现状宽松，只在真出现回归时报警，不做日常噪音。
MAX_PAGE_KB="${MAX_PAGE_KB:-1638}"   # 单页 raw HTML 上限 1.6 MB（现状最重约 1318 KB）
# 2026-12-11 18.01SC 读本增加 113 节静态正文，以及约 14 MB 按页懒加载的原公式与图表。
# 2026-12-16 回归分析 STAT 501 第 2 课上线：新增 1 页（约 846 KB raw HTML，含 338 个 KaTeX 数学区、
# 43 张顶层表与 8 段 R 代码）及 15 张公开图（其中 14 个新资产共约 1.18 MB；SVG 为源矢量，另 1 张复用）。
# 整站 raw 由 51,284 KB 增至 53,357 KB（+2,073 KB，全部为有意新增的课程内容与图）。52 MiB → 54 MiB。
# 2026-12-24 ITERLIGHT 2.8 正式发布 STAT 501 其余 14 个单元：正文从 17 个公开章节增至 31 个，
# 实测整站 81,215 KB raw / 51,307 KB gzip。这是新增教材内容本身，不是冗余产物；按实测留约 5% 余量。
MAX_TOTAL_KB="${MAX_TOTAL_KB:-86016}" # 整站输出上限 84 MiB
# 2026-09-21 从 52 抬到 56：**不是哪一条变胖，是内容真变多了**。逐条量过：27 个条目、每条约 1.8 KB
# （正文 22.6 + 页内标题 12.4 + 其余 13.0 KB），最重的一条 2.7 KB —— 把每条正文截到 1000 字节
# 也只能省 0.3 KB（正文本来就已经很短了）。**真正的风险是「再加两页就顶到」**：条目数是线性增长，
# 所以这条预算要盯着条数，而不是盯某一条。访客视角：搜索索引是打开搜索时才下的那个文件，
# 压缩后约 13 KB（JSON 压得很好），所以抬这 4 KB 对首屏没有影响。
# 2026-12-09 抬到 68：课程库改成「每门课一个主页」后多了 31 个页面（/courses/<id>/），
# 每页在索引里约 0.48 KB（正文就是那句简介，没有正文堆料）—— 45 → 60 KB，这条是**条目数**
# 的线性增长，与上一条同一性质。压缩后 60 → 17 KB，仍只在打开搜索时下载一次。
# 2026-12-19 起搜索改为全文：普通页首包前 12000 字，长尾是独立指纹资源，只有首包没有完整
# 命中时才补取。index.json 的旧 72 KB 单文件上限不再描述真实取用；这里量“搜索页首包”
# = 主索引 + 术语 + 实际绑定的读本索引 的 gzip 合计（不含按需尾部，也不重复计同内容读本别名）。
MAX_SEARCH_GZIP_KB="${MAX_SEARCH_GZIP_KB:-512}"
# 压缩后的预算（2026-09-18 加）。**这两条才是「访客实际下载多少」**：raw 那条量的是磁盘上的字节，
# 而公式页的 raw 里绝大部分是 KaTeX 逐符号生成的 <span>，压缩比极高 —— 实测最重一页
# raw 913 KB → gzip 108 KB（8.5×），整站 19037 KB → 3260 KB（5.8×）。线上由 Pages 的
# gzip/brotli 兜着，所以 raw 那 1.6 MB 的预算在描述真实传输量时是失真的。
# 两条都保留、都阻断：raw 更敏感（内容一涨就动，能在早期报警），压缩后才是用户视角。
MAX_COMP_PAGE_KB="${MAX_COMP_PAGE_KB:-160}"    # 单页 gzip 上限（现状 108 KB）
# 2026-09-20 从 4608 抬到 5120（4.5 → 5 MB）：首页卡片组从 20 张加到 30 多张，每张两个派生图
# 合计约 38 KB（272 档 q78 + 544 档 q70），是**访客真会一页页翻到的东西**，不是冗余产物 ——
# 加卡前实测过一次「不抬预算就正好顶死、一点余量不剩」。抬这一档留出约 490 KB 余量，
# 之后再加卡仍然看得见增长（这条预算的用处就是让增长可见，不是卡死增长）。
#
# 2026-09-20 晚再抬到 6656（6.25 → 6.5 MB）：同一天又加了两个角色系列（艾米莉亚 27 张、
# 初音未来 4 张）。**这一档的账**：31 张 × (卡面约 44 KB + 深度图约 5 KB) ≈ 1.5 MB，
# 正好是 4563 → 6358 KB 的全部增量（差额约 100 KB 来自取景口径改动：卡面从「补边留白」
# 改成「填满」，画面细节变多、压缩率略降）。实测 6358 KB，抬到 6656 留约 300 KB 余量。
# 仍然遵守同一条原则：**不靠压画质硬凑**，每一张卡都是访客会一张张转着看的东西。
#
# 2026-09-21 抬到 9600（6.5 → 9.4 MB），raw 抬到 27648：3D 查看器的台面从 430px 放大到 600px，
# 卡面贴图从 544px 那档撑不住了，于是新出**第三档 760px（q72）**，只给查看器与弹层大图用。
# **逐目录对过账**（对 HEAD 各做一次新构建）：整站 +2455 KB raw / +2439 KB gzip，其中
#   · +2441 KB = 63 张 760px 卡面（每张约 39 KB；webp 已压过，gzip 与 raw 几乎相同）——**唯一的大头**
#   · +6.2 KB = card-3d.js（新通道、余韵、六档阶梯），另外两个页面的 HTML 各 +3.9 KB（清单多一个字段）
#   · −14 KB = 深度图重出后**更小**（倒角把断崖变成圆坡，压缩率反而更好）
# 访客视角不变：760px 那档**不进 srcset**，列表页一个字节都不多下，只有打开弹层时才多下一张
# （约 39 KB，与今天下 544px 那档相差约 12 KB）。抬到 9600 留约 690 KB 余量。
# 2026-09-22 抬到 11264（9.4 → 11 MB）：收藏库卡片墙加了一档 412px（63 张 × 20.4 KB ≈ 1286 KB，
# 就是这次的全部增量 9222 → 10512）。**这是一笔「用磁盘换访客带宽」的交易**：DPR2 下收藏库一页的
# 卡片下载从 1710 KB 降到 1286 KB（−24.8%），DPR1 基本不变（只省下 --art 那一份，−36 KB）；
# 代价是多 1.29 MB 产物 —— 前者每个访客都付，后者只在仓库/部署里占一次。实测与观感见
# docs/features.md 追加九。**不把 544 档换掉**：3× 手机与 760px 弹层还要它。
# 2026-12-24 同上：18 单元正式版的整站 gzip 实测 51,307 KB，上调至 52 MiB；单页仍沿用 160 KB。
# 2026-12-26 R2-5：所有者选定 ANIREEAL 风格后，真实生成并应用 4 个插画槽位，新增 12 个公开
# WebP 衍生（4 个图族 × 560/840/1536；原 PNG 母版不进仓库）。整站实测 54,799 KB gzip /
# 84,713 KB raw，较 2.8 的 81,215 KB raw 增约 3,498 KB：这是四个可见主视觉的实际访客下载
# 资产（webp 已压缩，gzip 与 raw 几乎等大），不是冗余产物或未优化文本。按实测上调 gzip 上限
# 至 56 MiB（留约 2,545 KB 余量）；raw 仍沿用 84 MiB 上限（余约 1,303 KB），单页预算不变。
MAX_COMP_TOTAL_KB="${MAX_COMP_TOTAL_KB:-57344}" # 整站 gzip 上限 56 MiB

DIR="public"
TMP=""
SIZEFILE="$(mktemp)"
trap 'rm -f "$SIZEFILE"; if [ -n "$TMP" ]; then rm -rf "$TMP"; fi; true' EXIT

if [ "${1:-}" = "--fresh" ]; then
  command -v hugo >/dev/null 2>&1 || { echo "✗ --fresh 需要 hugo，但找不到" >&2; exit 1; }
  TMP="$(mktemp -d)"
  echo "▸ 构建到临时目录做无偏差测量"
  # hugo 是原生 Windows 程序，不会把 MSYS 的 /tmp/... 翻译成 Windows 路径：直接把 /tmp/x/site
  # 传给它，它既不报错也不产出（实测 exit 0、目录不存在），本脚本随后只能报「找不到」。
  # 有 cygpath 时先转成 C:/... 形式；非 MSYS 环境（CI 的 Linux）没有 cygpath，路径原样使用。
  DEST="$TMP/site"
  if command -v cygpath >/dev/null 2>&1; then DEST="$(cygpath -m "$DEST")"; fi
  hugo --minify --gc --cleanDestinationDir -d "$DEST" >/dev/null 2>&1
  DIR="$TMP/site"
fi

[ -d "$DIR" ] || { echo "✗ 找不到 $DIR，先跑一次构建（或加 --fresh）" >&2; exit 1; }

# 陈旧提醒：源文件比输出目录新，说明这轮没重新构建
#
# **不要写成 `find … | sort -rn | head -1`**（2026-09-19 实测踩到过）：`head -1` 读完第一行就退出，
# `sort` 还在往管道里写，于是收到 SIGPIPE、报 `sort: fflush failed: 'standard output': Broken pipe`
# 并以 **2** 退出；本脚本开了 `set -o pipefail`，这个 2 就成了整条管道的状态，`set -e` 直接把脚本
# 中止 —— CI 报的正是「Process completed with exit code 2」，而且一行报告都没打印出来。
# 它是**竞态**：只有生产者的输出超过管道缓冲（64 KB）时才会撞上，所以同一份代码前几次都能过
# （`themes/` 里 PaperMod 的文件够多才越过这条线）。求最大值让 awk 一次读完自己比，就没有
# 「提前退出的读者」了。
newest_of() {
  { find "$@" -type f -printf '%T@\n' 2>/dev/null || true; } | awk 'NR==1 || $1>m {m=$1} END {if (NR) print m}'
}
newest_src="$(newest_of content layouts assets static i18n archetypes themes hugo.toml)"
newest_out="$(newest_of "$DIR")"
if [ -n "$newest_src" ] && [ -n "$newest_out" ] && [ "${newest_out%%.*}" -lt "${newest_src%%.*}" ]; then
  echo "⚠ $DIR 里有源文件比输出新 —— 现在量的是陈旧产物，建议加 --fresh 重新量。"
fi

find "$DIR" -type f -printf '%s\n' > "$SIZEFILE"

total_b="$(awk '{s += $1} END {print s + 0}' "$SIZEFILE")"
total_files="$(wc -l < "$SIZEFILE")"
html_files="$(find "$DIR" -name '*.html' -type f | wc -l)"

echo
echo "▸ 总体积 $((total_b / 1024)) KB · $total_files 个文件 · $html_files 个 HTML 页"

echo
echo "▸ 体积构成"
find "$DIR" -type f -printf '%s\t%p\n' | awk -F'\t' '
  function bucket(p,   n, parts, ext) {
    n = split(p, parts, ".")
    ext = (n > 1) ? tolower(parts[n]) : ""
    if (ext == "html" || ext == "htm") return "HTML"
    if (ext == "js") return "JS"
    if (ext == "css") return "CSS"
    if (ext == "woff2" || ext == "woff" || ext == "ttf" || ext == "eot") return "字体"
    if (ext == "png" || ext == "jpg" || ext == "jpeg" || ext == "webp" || ext == "svg" || ext == "gif" || ext == "ico") return "图片"
    if (ext == "json" || ext == "xml") return "索引与订阅"
    return "其他"
  }
  { size[bucket($2)] += $1 }
  END {
    c[1] = "HTML"; c[2] = "JS"; c[3] = "CSS"; c[4] = "字体"
    c[5] = "图片"; c[6] = "索引与订阅"; c[7] = "其他"
    for (i = 1; i <= 7; i++) printf "  %-12s %6d KB\n", c[i], int(size[c[i]] / 1024)
  }'

echo
echo "▸ 最重的 10 个页面（raw HTML，未压缩）"
# 用 `sed -n '1,10p'` 而不是 `head -10`：sed 会把输入读完，不会像 head 那样提前退出把 SIGPIPE
# 甩给上游的 sort（见上面 newest_of 那段注释）。
find "$DIR" -name '*.html' -type f -printf '%s\t%p\n' | sort -rn | sed -n '1,10p' | while IFS=$'\t' read -r b p; do
  rel="${p#"$DIR"/}"; rel="${rel%index.html}"
  printf '  %6d KB  %s\n' "$((b / 1024))" "$rel"
done

echo
echo "▸ 压缩后体积（gzip -6，访客实际下载量的近似）"
# 用 node 算 gzip 而不是调 gzip 命令：node 是本仓库的硬依赖（校验脚本全是 .mjs），而 gzip
# 命令在 Windows/MSYS 上不一定在 PATH 里 —— 依赖一个可能不存在的工具，会让这一段**静默失效**，
# 正是 traps.md 反复强调要避免的那类问题。node 跑不起来就明确报错退出，不静默跳过。
# node 也是**原生 Windows 程序**，同样不认 MSYS 的 /tmp —— 与上面 hugo 那一段是同一个坑。
# 2026-09-21 实测：--fresh 下这一段一直以「找不到 <tmp>/site」非零退出（目录其实刚建好、
# 里面全是产物），因为 node 把 /tmp/... 当成了「当前盘符根下的 tmp」。量体积的输入单独
# 转一次路径，MSYS 侧的 find / awk 那几段继续用 $DIR，不影响别的读数。
NODE_ROOT="$DIR"
if command -v cygpath >/dev/null 2>&1; then NODE_ROOT="$(cygpath -m "$DIR")"; fi

comp_report="$(node -e '
const { gzipSync } = require("zlib");
const fs = require("fs");
const path = require("path");
const root = process.argv[1];
function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
let totalGz = 0, totalRaw = 0;
const html = [];
for (const f of walk(root, [])) {
  const buf = fs.readFileSync(f);
  const gz = gzipSync(buf, { level: 6 }).length;
  totalGz += gz; totalRaw += buf.length;
  if (f.endsWith(".html")) html.push([gz, buf.length, path.relative(root, f)]);
}
html.sort((a, b) => b[0] - a[0]);
console.log("TOTAL " + Math.round(totalGz / 1024) + " " + Math.round(totalRaw / 1024));
for (const [gz, raw, p] of html.slice(0, 5)) {
  console.log("PAGE " + Math.round(gz / 1024) + " " + Math.round(raw / 1024) + " " + p.replace(/\\/g, "/"));
}
' "$NODE_ROOT")" || { echo "✗ 压缩体积测量失败（node 不可用？）—— 这一段不能静默跳过" >&2; exit 1; }

comp_total=0
comp_page=0
while read -r tag a b c; do
  case "$tag" in
    TOTAL) comp_total="$a" ;;
    PAGE)
      [ "$comp_page" -eq 0 ] && comp_page="$a"
      printf '  %6s KB gzip / %6s KB raw  %s\n' "$a" "$b" "$c"
      ;;
  esac
done <<< "$comp_report"
echo "  ── 全部文件合计 $comp_total KB gzip / $((total_b / 1024)) KB raw"

echo
echo "▸ 预算"
fail=0
check() { # $1=名称 $2=实测KB $3=上限KB
  if [ "$2" -gt "$3" ]; then
    printf '  ✗ %s：%s KB > 上限 %s KB\n' "$1" "$2" "$3"
    fail=1
  else
    printf '  ✓ %s：%s KB ≤ %s KB\n' "$1" "$2" "$3"
  fi
}
max_page="$(find "$DIR" -name '*.html' -type f -printf '%s\n' | awk 'NR==1 || $1>m {m=$1} END {if (NR) print int(m/1024)}')"
check "单页最大（raw）" "${max_page:-0}" "$MAX_PAGE_KB"
check "整站输出（raw）" "$((total_b / 1024))" "$MAX_TOTAL_KB"
check "单页最大（gzip）" "$comp_page" "$MAX_COMP_PAGE_KB"
check "整站输出（gzip）" "$comp_total" "$MAX_COMP_TOTAL_KB"
if [ -f "$DIR/index.json" ]; then
  search_values="$(node -e '
const fs = require("fs"), path = require("path"), { gzipSync } = require("zlib");
const root = process.argv[1], base = [path.join(root, "index.json")], shards = [];
const search = path.join(root, "search");
if (fs.existsSync(search)) for (const name of fs.readdirSync(search)) {
  if (/^lecture-terms\..*\.json$/.test(name)) base.push(path.join(search, name));
  if (/^.+?-book\.[0-9a-f]+\.json$/.test(name)) shards.push(path.join(search, name));
}
const gz = (file) => gzipSync(fs.readFileSync(file)).length;
const baseBytes = base.reduce((sum, file) => sum + gz(file), 0);
const shardBytes = shards.map(gz);
const shardMax = shardBytes.length ? Math.max(...shardBytes) : 0;
const worstBytes = baseBytes + shardBytes.reduce((sum, bytes) => sum + bytes, 0);
console.log([baseBytes, shardMax, worstBytes].map((bytes) => Math.ceil(bytes / 1024)).join(" "));
' "$NODE_ROOT")" || { echo "✗ 搜索分片体积测不出来（node 不可用？）" >&2; exit 1; }
  read -r search_base search_shard search_worst <<< "$search_values"
  check "搜索基础首包（gzip）" "$search_base" "${MAX_SEARCH_BASE_GZIP_KB:-160}"
  check "搜索单课程分片（gzip）" "$search_shard" "${MAX_SEARCH_SHARD_GZIP_KB:-320}"
  check "搜索全课程最坏合计（gzip）" "$search_worst" "$MAX_SEARCH_GZIP_KB"
fi

echo
if [ "$fail" -eq 0 ]; then
  echo "✓ 体积预算通过"
  exit 0
fi
echo "✗ 超出体积预算。确认是有意增长后，调高 scripts/report-size.sh 顶部的上限，并在提交说明里写明原因。"
exit 1
