# ITERLIGHT 2.7 · 工程索引（事实与待决）

更新：2026-12-23。**当前状态：2.7 工程工作包完成待验收；STAT 501 首门候选 4/18 课通过内部核验，Reviewing，待所有者验收。不是整体 2.7 完成，公开艺术与新主题未确认、未改动。**

## 当前事实入口

- **2.7 阶段计划（所有者给定）**：外部计划 `D:/ITERLIGHT-2.7-PLAN.md`。
- **2.7 工程验收简报（仓库内）**：[ITERLIGHT-2.7-Acceptance-Report.md](ITERLIGHT-2.7-Acceptance-Report.md)。
- **2.7 完整交付报告与候选访问**：工作区根 `FINAL-REPORT.md` 与 `work/iterlight-2.7/README.md`；候选 PDF/独立网页/源包在 `work/iterlight-2.7/deliverable/`；隔离候选与证据在 `work/iterlight-2.7/candidate/`。
- **上一阶段完成与证据（不改）**：[ITERLIGHT-2.6-Acceptance-Report.md](ITERLIGHT-2.6-Acceptance-Report.md)；2.6 根报告归档 `work/iterlight-2.6/FINAL-REPORT.md`。当前公开主题/画面/阅读器仍是 2.6 的结果。

## 课程生产与质量契约

- 权威课程 Skill（唯一）：[`.agents/skills/course-authoring/SKILL.md`](../.agents/skills/course-authoring/SKILL.md)；规范 [authoring.md](course-collection/authoring.md)。
- 内容模型（schema v2）：[content-model.md](course-collection/content-model.md)；清单语义：[manifests/README.md](course-collection/manifests/README.md)。
- **2.7 新增质量证据门禁**：[quality-gate.md](course-collection/quality-gate.md)；实现 `tools/course-catalog/quality_gate.py`、`check_textbooks.py`、Course Studio `studio_store.py`；旧 17 章兼容基线 `course-collection/legacy-publication-baseline.yaml`。
- 候选详情与核验方法：[2.7 验收简报](ITERLIGHT-2.7-Acceptance-Report.md) §2；STAT 501 门禁证据：`work/iterlight-2.7/candidate/blog-repo/docs/course-collection/reviews/regression-analysis-2.7/`；`pilot: true` 的 `pilot_approval` 为空。
- 既有课程来源/勘误记录（2.7 未修改公开档案）：[regression-analysis.md](course-collection/regression-analysis.md)、[stat501-errata.md](course-collection/stat501-errata.md)、[清单](course-collection/manifests/regression-analysis.yaml)。候选内的勘误说明只在隔离副本和逐章译者注中；不得把候选校订自动写回上述公开档案。

## 已确认的产品决策与冻结

- 所有艺术决策以所有者/艺术指导确认的 [ITERLIGHT 视觉系统](ITERLIGHT-Visual-Identity-and-Design-System.md) 与已发布资源为基线；2.7 本轮仅保证安全，**未授权实施新艺术/配色/插画/候选替换**（计划 §1.3、§8）。
- 既有公开课程、读本正文、PDF、文章、知识库、配置、字体、主题与候选 02/03 属保护范围；工程修复不得用“新门禁”错误阻断旧课程或覆盖用户改动。legacy 基线仅对未改旧稿原样有效。
- CF-01 至 CF-05 的 2.7 工作包与后续 CF-06/正式艺术是不同决策：首门 STAT 501 候选未获批准前不发布、不推广 STAT 510；艺术未付款/未生成/未替换。

## 已知问题与待决（截至 2.7 交付）

- **待所有者**：STAT 501 候选是否获准发布（4/18 课范围、校订留痕、剩余限制）；之后是否推广其他课程；正式艺术方向何时启动。
- **候选披露限制**：L02 White Spruce 正确 URL 未确认（错链已移除）；Old Faithful 当前 272 行无法复现原 21 行旧题解；L03 236.8 与官方数据复算 236.7456 差异根因未确认；未实跑 Minitab/R；H5P/YouTube 未动态验证；L04 44 名 vs 43 条数据、表间 13.53/156.75 等已注。均不冒称已解决。
- **工程/阅读限制**：候选静态 Blog 快照在 390px，L02 横向溢出 20px、L03 内联公式溢出 50px；独立自含网页在 390px 需横向滚动（565 vs 390），桌面正常；未在 2.7 修改公开基于 CSS 的 2.6 读本功能。320px、Firefox/Safari、真实触屏/读屏、真实用户 RUM 未测。
- **2.6 遗留**（历史记录，未作为本阶段新完成）：搜索真实查询 CLS 0.4336、外观预览缓存过期、读本窄屏旧溢出、字体加载成本；见 2.6 报告与根报告限制。不得把 2.7 的工程验证说成已修这些。

## 后续按批准启动

1. 所有者验收当前候选并记录原话、绑定 `candidate_bundle_sha256` 的 `pilot_approval`（按 `quality-gate.md`）：之后才可在保留旧路径/回滚/CI/线上核验下发布 STAT 501，并逐门重制其他课程（计划 §8）。
2. 正式艺术工作包：等待艺术指导给出所有者确认的规范与资产范围，再以隔离预览、审批后部署；本轮未开始。
