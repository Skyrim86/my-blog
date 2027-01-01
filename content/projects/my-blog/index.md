---
title: "本博客"
date: 2026-09-10
draft: false
description: "以 Hugo + PaperMod 与 ITERLIGHT 装帧搭建的静态学社：统计课程读本、CMC2026 建模档案与工程记录"
# 封面由 data/interlinear-covers.yaml 的线刻纸本封面系统派生，不再写位图路径。
tags: ["Hugo", "Go Template", "CSS", "GitHub Actions"]
repo: "https://github.com/Skyrim86/my-blog"
categories: ["项目"]
---

这是本站本身，也算一个持续维护的项目：从零配置 Hugo，逐步长成现在这套以课程读本与项目档案为主的静态站。

## 现在的样子

- **框架与主题**：Hugo 0.165（extended）+ PaperMod。PaperMod 直接 vendored 进仓库，不当作 submodule；扩展优先走主题 hook，少量页面模板有登记的覆盖（见 `AGENTS.md`）。公开页面在主题之上接入 **ITERLIGHT** 主题，统一外观、版式、阅读器与组件。
- **课程读本**：两条公开读本——回归分析 18 单元、时间序列分析 13 单元，共 31 个公开读本单元，各配一份 PDF。读本按「课程 → 单元」组织，可连续阅读。
- **数学与字库**：公式在构建期用 KaTeX 渲染；KaTeX 样式与字体、正文与界面字体均放在站内，不依赖第三方 CDN。
- **静态搜索**：搜索索引 `index.json` 随站生成，由浏览器端检索；没有后端服务，也没有数据库。
- **项目档案**：即本页所在的工坊 section，技术栈与仓库链接从 front matter 自动渲染。CMC2026 的公开范围与状态在该项目页说明。
- **可选能力**：评论（Giscus）与系列导航的模板、配置仍然保留，但当前公开构建没有启用——文章区尚无公开文章（唯一一篇还是草稿），也没有内容使用 `series`。它们不是现状，也不作为承诺。
- **部署**：push 到 `main` 后，由 GitHub Actions 完成校验、构建并发布到 GitHub Pages。
- **本地工具**：管理页与课程工作台只在本地运行，不随站部署，也不进入公开产物。

## 工程取向

自定义层只保留必要的东西：JS 放 `assets/js/` 经 minify + fingerprint 外链，CSS 按职责拆分、按页拆包，UI 文案集中在 `i18n/zh.toml`。仓库根目录的 `AGENTS.md` 记录了全部结构与约定。

## 源代码与反馈

- **源代码**：[Skyrim86/my-blog](https://github.com/Skyrim86/my-blog)。完整仓库除站点源码外，还包含课程证据、读本源文与两份 PDF；`.git` 约 280 MB，克隆或下载源码包都不算轻量，只读页面不需要克隆。
- **问题与建议**：[GitHub Issues](https://github.com/Skyrim86/my-blog/issues)。页面内容、读本表述或站点功能有问题，欢迎在那里提出。
