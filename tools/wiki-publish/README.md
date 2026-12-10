# wiki 发布（知识库 → 博客的数学库 / CS 库）

## 它做什么

把博客仓库外的知识库中**状态为「已验证」**的卡片
写进博客的两个卡片库：

| 知识库里的东西 | 写到这里 |
|---|---|
| `wiki/<大类>/<细分>/<节点id>.card.md` | `data/math-toolbox.json` 或 `data/cs-toolbox.json` 里带 `source: wiki` 的条目 |
| `<节点id>.note.md` 的「证明 / 动机与定位 / 边界与易错」 | 条目的 `proof` / `usage` / `note` 字段 |
| `maps/curriculum.yaml` 节点的 `分类` | 条目的 `branch` / `section` |
| 卡片正文里的 `[[节点id]]` | 博客的 `{{< card "标题" >}}`（目标未发布时退化成纯文本并告警） |

哪个库由知识库 `_meta/分类.yaml` 里大类的 `库: math|cs` 决定。

## 与 import_course.py 的关系

- `tools/course-import/import_course.py` 更新回归分析的生成卡，保留 `edited: true` 覆盖、Wiki 卡和其他课程的卡片及页面。
- 本脚本写入由 Wiki 管理的 `source: wiki` 卡，其余条目原样保留。两个入口检测到跨来源 ID 冲突时都会停止写盘。
- 提交记录和导入预检共同记录生成器版本、源目录及写入文件。CI 执行 `python -X utf8 tools/test_content_pipeline.py`，用临时目录验证交替导入、重复执行与冲突处理。

## 用法

```bash
python tools/wiki-publish/publish.py --check     # 只比对，有差异退出 1
python tools/wiki-publish/publish.py --dry-run   # 打印计划，不写盘
python tools/wiki-publish/publish.py             # 落盘
python tools/wiki-publish/publish.py --wiki <路径>   # 知识库不在默认位置时
python tools/wiki-publish/publish.py --locate      # 检查目录与必要文件
```

也可以在博客管理页的**发布**页签点「从知识库发布卡片」。命令行的 `--wiki` 相对当前目录解析，并优先于 `ADMIN_WIKI`。环境变量的相对路径以博客根目录为准。未配置时，从博客所在目录向上检查各级的 `wiki/statml-wiki`，以分类表和课程地图齐全的最近一份为准。管理页发布、卡片工具和体检使用同一规则。

## 为什么它是本地检查、不进 CI

知识库在仓库外的本地绝对路径上，**CI 的机器上没有它** —— 这个检查在那边必然报
「知识库不存在」。所以它刻意不登记进 `.github/actions/validate/action.yml` 与
`scripts/push-blog.sh`，在管理页体检面板里也是 `blocking: false`（它拦的不是「博客有
问题」，只是「有卡片还没发布」，不该阻断发布）。理由同 `tools/admin/lib/checks.mjs` 那一项
的注释。

## 发布之后必须做的事

博客的公式是**构建期 KaTeX**（`throwOnError = true`），一处坏公式就让整站构建失败，所以：

```bash
node scripts/check-math-katex.mjs                          # 公式真检
hugo --minify --gc --cleanDestinationDir                   # 构建
```

再走 `scripts/push-blog.sh` 就是完整流程（它自带全套检查与提交）。

## 两个容易踩的坑

1. **行尾必须是 LF。** 本脚本一律以 `newline="\n"` 写盘：Python 在 Windows 上默认写 CRLF，
   而 `scripts/gen-cards.mjs cs --check` 是**逐字节**比对卡片页的 —— 写出 CRLF 会让本地全绿、
   CI 报「卡片页与数据不一致」，而肉眼看不出差别。`gen-cards.mjs` 的比对也已改成忽略行尾，
   两道一起挡。
2. **数学卡的课程必须有工具箱页。** 数学卡的 URL 是 `/courses/<课程>/toolbox/<id>/`，
   没有 `toolbox/_index.md` 时 `card-ref.html` 会退回「全站第一个 `layout: tools` 的页面」，
   于是卡片链接指向别的课程、点开 404。脚本会自动补建缺失的入口页。
