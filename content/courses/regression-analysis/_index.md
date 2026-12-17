---
# 这一页有两个身份，别拆开：
#   1. /courses/regression-analysis/ 是当前唯一在架课程「回归分析」的主页，也是
#      content/courses/_content.gotmpl 生成的读本页的父级。URL 与下面的 toolbox 目录绑定，
#      所以主页面不能由适配器生成；适配器仍会生成 materials/ 与章节页。
#   2. 它是数学库卡片页 /courses/regression-analysis/toolbox/<id>/ 的父级，那个目录不能挪
#      （/library/ 的卡片固定链接指向那里），所以这一页同时又是个 section。
# cascade 只负责把 toolbox 那一窝页从 sitemap / RSS / 搜索里摘掉，与本页及读文章节无关。
title: "回归分析 · Regression Analysis"
description: "Penn State STAT 501《Regression Methods》官方现行在线笔记的中文翻译。读本按原文顺序发布，已上线单元、总范围与最近更新以页面展示为准。"
layout: "book-home"
courseId: "regression-analysis"
math: false
hiddenInRss: true
date: 2026-12-16
lastmod: 2026-12-16
cascade:
  - target:
      path: "/courses/regression-analysis/toolbox/**"
    searchHidden: true
    hiddenInRss: true
    sitemap:
      disable: true
---
