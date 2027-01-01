---
# section 列表页（branch bundle / section 页）：
#   hugo new content <路径>/_index.md --kind section
# 日常新建请用 scripts/new-content.sh section <路径> --title "标题"
#
# 「列表页」= 一个分区的入口页：/posts/、/courses/、/projects/、/tags/ 这类 URL 都靠它存在。
# 少了它，Hugo 只会生成一个「隐式 section」—— 页面能不能存在，取决于下面还有没有子页面；
# 最后一个子页面被删空时，列表页本身与所有指向它的入口（导航栏、首页、正文链接）会一起 404。
# 实测踩过，判据与修法见 scripts/check-sections.sh 与 docs/traps.md。
#
# 这里刻意不写 tags / categories：section 页写标签只会让 /tags/ 计数虚高、词条页里并不出现
# （见 AGENTS.md 规则 3）。也不写 date / draft：这类页面没有草稿与排期语义
# ——现有列表页（content/{posts,courses,projects,tags,categories,series}/_index.md）
# 都只有 title + description，本骨架与它们保持一致。
layout: "tools"
title: "数学工具库"
description: "回归分析课程的数学工具索引。"
# 卡片页（每张卡一个页面）不参与标签体系、不进分类词条页、不出现在 RSS 里。
# 课程主页的 cascade 会给下属页面下发 tags 与 categories，若不在这里清掉：
#   · 80 张卡片会涌进 /tags/ 词条页与「相关内容」区块；
#   · 80 张卡片会涌进 /categories/课程/（刷出 9 页），而它们其实已经被 searchHidden 与
#     sitemap.disable 藏起来了 —— 三处口径必须一致，否则词条页里全是「定理」「定义」这类卡；
#   · 卡片页正文为空（内容在 data/math-toolbox.json），进 RSS 会得到 80 条空 description 的条目。
# cascade 只填空、不合并，所以这里写空数组就等于「显式不要标签 / 分类」。
cascade:
  - tags: []
    categories: []
    hiddenInRss: true
    comments: false
    math: true
# 卡片全部 hiddenInRss 之后这个 section 的 RSS 会是空 feed，直接不生成（与 /library/ 同口径）。
outputs: ["HTML"]
# 工具库当前没有可显示的卡片（/toolbox/ 是空态），且没有站内入链；
# 空态由 iterlight-head 自动 noindex，这里同时移出 sitemap。
sitemap:
  disable: true
---
