---
# 这一页有两个身份，别拆开：
#   1. /courses/regression-analysis/ 是第 14 门课「回归分析」的课程主页（layout: course-resource，
#      资料从 data/course-catalog.yaml 按 courseId 回查）—— 其余 30 门课由 content/courses/_content.gotmpl
#      生成，只有这一门不能生成：它的 URL 与下面的 toolbox 目录绑定。
#   2. 它是数学库卡片页 /courses/regression-analysis/toolbox/<id>/ 的父级，那个目录不能挪
#      （/library/ 的卡片固定链接指向那里），所以这一页同时又是个 section。
# cascade 只负责把 toolbox 那一窝页从 sitemap / RSS / 搜索里摘掉，与本页无关。
title: "回归分析 · Regression Analysis"
description: "简单与多元线性回归、诊断、共线性与变量选择。STAT 501 是应用回归的完整在线读本，例子与 R 代码并重。"
layout: "course-resource"
courseId: "regression-analysis"
math: false
hiddenInRss: true
date: 2026-12-09
lastmod: 2026-12-09
cascade:
  - target:
      kind: page
    searchHidden: true
    hiddenInRss: true
    sitemap:
      disable: true
---
