# 博客维护与恢复

## 外链和课程资料

[外链周检](https://github.com/Skyrim86/my-blog/actions/workflows/links.yml)在每周一 09:00（上海时间）扫描生产 HTML。每月选最近两次报告，按 URL 去重，记录受影响页面、HTTP 或 TLS 状态、复查时间及替代入口。报告中的总数包含排除项，比较错误时按页面内的链接出现次数统计，并注明构建 SHA 与扫描范围。

```bash
gh workflow run links.yml --ref main
gh run list --workflow links.yml --limit 5
gh run download <run-id> --name external-links-report --dir <报告目录>
```

主讲义、官方课程、作业与配套答案优先复核。404/410 先找发布者的新入口。遇到 403、429、503、超时或证书错误，用另一条正常 HTTPS 访问路径复核，并记录差异。版权来源链接单列，保留原作者与原出处证据。只在能确认资料内容对应时替换入口。已退役且暂无同份材料时，注明可读替代的覆盖和缺口。

课程事实更新在 `data/course-catalog.yaml`，附日期、版本、语言与访问条件。候选留在 `data/course-candidates.yaml`，网页会显示待审状态。通过审核并纳入课程库后，再去掉对应候选记录。生成两份派生清单并核对差异。

```bash
python tools/course-catalog/export_manifest.py
node scripts/check-course-catalog.mjs
```

## 素材来源

盘点范围为公开课程译文、可下载附件、自托管字体、站点背景和收藏库图片。2026-12-11 的 Git 跟踪清单里，`content/` 和 `static/` 下没有 PDF、EPUB、ZIP 或 Office 文档。新增附件时记录原文件链接、作者、版本和本站发布依据。

| 素材 | 来源和范围 |
| --- | --- |
| MIT 6.042J 中文读本 | 原书 2015-05-18 修订版，第 1–10 章中文翻译和排版改动。读本首页链接原书、列出三位作者并注明 CC BY-NC-SA 3.0。[MIT 教材](https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/resources/mit6_042js15_textbook_pdf/) |
| 时钟数字 | Playfair Display 600 的 11 个字符子集以 Rose Clock 名义发布，保留原版权及 OFL 1.1，生成方法见 [字体说明](../assets/fonts/README.md)。 |
| KaTeX 样式和字体 | 样式来自 0.16.22 发行版，MIT 声明在 [LICENSE.txt](../static/katex/LICENSE.txt)。20 个字体的嵌入元数据声明 OFL 1.1，版权与保留名称列在 [FONT-LICENSE.txt](../static/katex/FONT-LICENSE.txt)。 |
| 动态极光与程序生成封面 | 来源为仓库的渲染代码与生成器。图片来源和复跑入口见 [功能文档](features.md)。 |
| 城市与角色背景、站点图标 | 日间城市由 Carli Jean 的 Unsplash 照片生成。其余背景及部分同人图标有 Pixiv、Wallhaven 或作者记录，公开再发布的授权待逐项核实。[背景来源](features.md) · [图标来源](architecture.md) |
| 收藏库 | `data/home-cards.yaml` 记载 57 张卡的出处，其中 55 张有链接。转载页或聚合站的链接用于溯源。遇到报告 404 但本机可访问的链接，继续保留两种结果；取得原作者稳定入口后再替换。公开再发布的授权仍需按卡核实。 |

## 发布记录与回退

依赖升级单独发布。Hugo 和 KaTeX 一起演练，构建时复核公式和字体，更新 KaTeX 软件声明并按新包字体元数据复核字体声明。主题升级先对照 `AGENTS.md` 的覆盖清单。发布前跑共享校验，发布后记录当前 SHA、上一次成功的 SHA 与完整工作流结果。

```bash
bash scripts/upgrade-hugo.sh --dry-run <目标版本>
bash scripts/push-blog.sh --validate-only
gh run list --workflow deploy.yml --branch main --status success --limit 5 --json headSha,url,updatedAt
```

定位到单个问题提交时，在干净的 `main` 上用 `git revert --no-commit <问题提交 SHA>` 产生回退差异，通过管理页只选这批文件并审阅发布。核对新提交的 Pages 工作流通过构建、部署和线上入口检查，再复查受影响 URL。涉及多个提交时先用 `git log --oneline <上一正常 SHA>..HEAD` 缩小影响范围，保留其他已经验收的改动。

每月同时核对最近部署的体积预算、来源明确的访问数据和重复失败。访问数据缺失时，记录实际可验证的构建体积和 HTTP 状态。
