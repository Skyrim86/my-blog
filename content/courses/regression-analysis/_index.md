---
# 这一页有两个身份，别拆开：
#   1. /courses/regression-analysis/ 是第 14 门课「回归分析」的课程主页。有中文读本时
#      layout 用 book-home（数据回查 data/textbooks/regression-analysis.yaml）；其余 30 门课
#      由 content/courses/_content.gotmpl 生成，只有这一门的主页不能生成：它的 URL 与下面的
#      toolbox 目录绑定。_content.gotmpl 仍会为这门课生成 materials/ 与章节页，只是不生成主页面。
#   2. 它是数学库卡片页 /courses/regression-analysis/toolbox/<id>/ 的父级，那个目录不能挪
#      （/library/ 的卡片固定链接指向那里），所以这一页同时又是个 section。
# cascade 只负责把 toolbox 那一窝页从 sitemap / RSS / 搜索里摘掉，与本页及读文章节无关。
title: "回归分析 · Regression Analysis"
description: "本读本是 Penn State STAT 501《Regression Methods》官方现行在线笔记的中文翻译。当前发布第 1 课「简单线性回归」：从两个连续变量的关系出发，介绍最小二乘最佳拟合线、斜率与截距的估计公式、回归模型与四个假定、公共误差方差与标准误、决定系数与相关系数，以及总体相关系数的假设检验；附官网 Minitab/R 帮助、Try It 练习与解答、全部图表及嵌入视频链接。后续 12 课与可选专题、附录尚未开始。"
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
