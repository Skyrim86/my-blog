---
# section 列表页（branch bundle / section 页）：
#   hugo new content <路径>/_index.md --kind section
# 日常新建请用 scripts/new-content.sh section <路径> --title "标题"
#
# 「列表页」= 一个分区的入口页：/posts/、/courses/、/projects/、/tags/ 这类 URL 都靠它存在。
# 少了它，Hugo 只会生成一个「隐式 section」—— 页面能不能存在，取决于下面还有没有子页面；
# 最后一个子页面被删空时，列表页本身与所有指向它的入口（导航栏、首页）会一起 404。
# 实测踩过，判据与修法见 scripts/check-sections.sh 与 docs/traps.md。
#
# 这里刻意不写 tags / categories：section 页写标签只会让 /tags/ 计数虚高、词条页里并不出现
# （见 AGENTS.md 规则 3）。也不写 date / draft：这类页面没有草稿与排期语义
# ——现有列表页（content/{posts,courses,projects,tags,categories,series}/_index.md）
# 都只有 title + description，本骨架与它们保持一致。
#
# 大类页（/cs/<大类>/）与细分页（/cs/<大类>/<细分>/）**没有**对应的 md 文件：
# 它们由 content/cs/_content.gotmpl（内容适配器）从 data/cs-toolbox.json 现算生成，
# 与数学库同一套机制（见 docs/features.md ㉒）。
title: "CS 库"
layout: "library-legacy"
description: "按主题浏览数据结构、算法与工程实践"
# 旧入口：页面内容由 extend_head 输入 meta refresh 指向 /library/。
# 不要再把它当可索引页面或放进 sitemap；旧链接由 0 秒跳转承接即可。
robotsNoIndex: true
sitemap:
  disable: true
# 这一支不要 RSS：/cs/ 下的页面全是导航页（大类 / 细分），没有正文，
# 喂进 feed 只会多出一串空条目（与 /library/ 同口径）。
outputs: ["HTML"]
---
