# 课程目录清单

> 由 `data/course-catalog.yaml`（schema_version 2）生成，最后更新：2026-12-21。
> 公开页面只展示 `status: published` 的课程与资源；本清单也仅列出它们。

以完整的在线讲义为主体的个人课程库。按学科浏览课程，在课程页查看主要读本、补充资料与原始课程来源。

- 已发布课程：**1** 门
- 已发布读本：**1** 份
- 学科：统计学

## 课程

### 回归分析

- 标识：`regression-analysis`
- 学科：统计学
- 简介：Penn State STAT 501《Regression Methods》官方在线笔记的中文读本，按原文顺序忠实翻译： 从简单线性回归、参数估计与假设检验，到模型假定、残差诊断与模型验证。

**主要学习资源**

- [回归分析中文读本](/courses/regression-analysis/) · 站内读本（主资源） — 按 STAT 501 官方笔记的原文顺序翻译，可逐章连续阅读，也可下载已公开 4 课的 A4 打印版 PDF。
- [回归分析读本 PDF · 第 1–4 课](/downloads/courses/regression-analysis-notes.pdf) · download — 与在线读本同源的 A4 打印版，含来源与许可说明、目录、页码与公式排版；当前收录已公开的 4 / 18 个单元。

**官方资料与参考书**

- [STAT 501 · Regression Methods](https://online.stat.psu.edu/stat501/) · link — Penn State 官方现行在线课程与原始笔记（英文）。
- [STAT 462 · Applied Regression Analysis](https://online.stat.psu.edu/stat462/) · link — Penn State 另一套应用回归课程资料（英文，供延伸查阅）。


---

## 维护

1. 仅修改 `data/course-catalog.yaml`，然后运行 `python tools/course-catalog/export_manifest.py` 同步本快照。
2. 一门已发布课程必须有且只有一个 `primary: true` 的 `reader` 资源；补充读本用 `primary: false`，放在 `read/<reader>/`。
3. 新增课程时为每份读本建立 `data/textbooks/<reader>.yaml` 与 `docs/course-collection/manifests/<reader>.yaml`。
4. 发布状态只使用 `draft` / `reviewing` / `published`；未发布资源不会出现在公开目录和清单中。
