# 课程目录清单

> 由 `data/course-catalog.yaml`（schema_version 2）生成，最后更新：2026-12-21。
> 公开页面只展示 `status: published` 的课程与资源；本清单也仅列出它们。

按学科编排的课程目录。每一门课以一套公开讲义为主线，逐步校订成可连续阅读的中文读本。

- 已发布课程：**2** 门
- 已发布读本：**2** 份
- 学科：统计学、统计学

## 课程

### 回归分析

- 标识：`regression-analysis`
- 学科：统计学
- 简介：以 Penn State STAT 501《Regression Methods》官方在线笔记为底本的中文读本：从简单线性回归、参数估计与假设检验，到模型假定、残差诊断与预测。

**主要学习资源**

- [回归分析中文读本](/courses/regression-analysis/) · 站内读本（主资源） — 按 STAT 501 官方笔记的原文顺序翻译，可逐章连续阅读，也可下载已公开 4 课的 A4 打印版 PDF。
- [回归分析读本 PDF · 第 1–4 课](/downloads/courses/regression-analysis-notes.pdf) · download — 与在线读本同源的 A4 打印版，含来源与许可说明、目录、页码与公式排版；当前收录已公开的 4 / 18 个单元。

**官方资料与参考书**

- [STAT 501 · Regression Methods](https://online.stat.psu.edu/stat501/) · link — Penn State 官方现行在线课程与原始笔记（英文）。
- [STAT 462 · Applied Regression Analysis](https://online.stat.psu.edu/stat462/) · link — Penn State 另一套应用回归课程资料（英文，供延伸查阅）。


### 时间序列分析

- 标识：`time-series-analysis`
- 学科：统计学
- 简介：唯一主来源为 Penn State STAT 510 官方在线笔记 2026-12-21 快照。成品含 13 章：Lesson 1–6、Lesson 8–13 十二个实质教学单元，以及 Lesson 14 Review（复习总结）；Lesson 7 Exam Week 仅行政通知（11 词，无讲义），不作为章节，在出版说明与来源说明中明示。逐章按原课小节顺序忠实翻译；不拼接其他教材，不新增原课没有的章节、定理、例题、习题、学习目标或 AI 总结。

**主要学习资源**

- [时间序列分析](/courses/time-series-analysis/) · 站内读本（主资源） — 唯一主来源为 Penn State STAT 510 官方在线笔记 2026-12-21 快照。成品含 13 章：Lesson 1–6、Lesson 8–13 十二个实质教学单元，以及 Lesson 14 Review（复习总结）；Lesson 7 Exam Week 仅行政通知（11 词，无讲义），不作为章节，在出版说明与来源说明中明示。逐章按原课小节顺序忠实翻译；不拼接其他教材，不新增原课没有的章节、定理、例题、习题、学习目标或 AI 总结。
- [时间序列分析 PDF](/downloads/courses/time-series-analysis-notes.pdf) · download — 与在线读本同源的 A4 打印版，含来源与许可、目录、页码与公式排版。

**官方资料与参考书**

- [STAT 510: Applied Time Series Analysis — official online notes](https://online.stat.psu.edu/stat510/) · link — 官方在线版（2026-12-21 访问快照；官网页面标注更新日期 2026-08-25）；Pennsylvania State University Department of Statistics / Megan Romer / Bob Heckhard
- [来源许可 · CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) · link — STAT 510: Applied Time Series Analysis — official online notes 的许可说明。


---

## 维护

1. 仅修改 `data/course-catalog.yaml`，然后运行 `python tools/course-catalog/export_manifest.py` 同步本快照。
2. 一门已发布课程必须有且只有一个 `primary: true` 的 `reader` 资源；补充读本用 `primary: false`，放在 `read/<reader>/`。
3. 新增课程时为每份读本建立 `data/textbooks/<reader>.yaml` 与 `docs/course-collection/manifests/<reader>.yaml`。
4. 发布状态只使用 `draft` / `reviewing` / `published`；未发布资源不会出现在公开目录和清单中。
