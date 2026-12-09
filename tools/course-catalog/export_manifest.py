#!/usr/bin/env python3
"""从 data/course-catalog.yaml 生成 docs/course-collection/course-resource-manifest.md。

用法（仓库根）：
  python tools/course-catalog/export_manifest.py
  python tools/course-catalog/export_manifest.py --check   # 只比对，不写盘

数据源是 JSON（由 yq 从 YAML 转出），页面也读同一份 YAML；
本脚本只负责把研究记录导出成可读的 Markdown，不新增事实。
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "docs" / "course-collection" / "course-resource-manifest.json"
OUT = ROOT / "docs" / "course-collection" / "course-resource-manifest.md"


def render_options(c: dict) -> list[str]:
    """课程类目页（options）的清单：类目事实 + 每个选项的材料 + 通用补充。"""
    lines: list[str] = []
    lines.append("#### 1. Course Information")
    lines.append("")
    lines.append(f"- Category: {c['category']}")
    if c.get("prerequisites"):
        lines.append(f"- Prerequisites: {c['prerequisites']}")
    if c.get("outcome"):
        lines.append(f"- Outcome: {c['outcome']}")
    lines.append("")
    lines.append("#### 2. Options")
    for opt in c["options"]:
        lines.append("")
        lines.append(f"##### {opt['provider']} {opt['code']} — {opt['title']}")
        lines.append("")
        lines.append(f"- Instructor: {opt['instructor']}")
        lines.append(f"- Course Year: {opt['year']}")
        lines.append(f"- Language: {opt['language']}")
        lines.append(f"- Status: {opt['status']}")
        lines.append(f"- Format: {opt['format']}")
        lines.append(f"- Workload: {opt['workload']}")
        lines.append(f"- Best for: {opt['best_for']}")
        lines.append("")
        p = opt["materials"]["primary"]
        lines.append(f"- Primary: {p['name']} — {p['url']}（{p['note']}）")
        o = opt["materials"]["official"]
        lines.append(f"- Official: {o['name']} — {o['url']}")
        for s in opt["materials"].get("supplements", []):
            lines.append(f"  - Supplement: {s['name']} — {s['url']}（{s['note']}）")
        lines.append("")
        lines.append(f"- Coverage: {opt['coverage']}")
        lines.append(f"- Audit: {opt['audit_note']}")
        lines.append(f"- Last Verified: {opt['verified']}")
    lines.append("")
    lines.append("#### 3. Shared Materials")
    lines.append("")
    for s in c.get("shared", []):
        lines.append(f"- {s['name']} — {s['url']}（{s['note']}）")
    lines.append("")
    lines.append("#### 4. Final Decision")
    lines.append("")
    decision = {
        "ACCEPT": "ACCEPT：正式推荐。",
        "ACCEPT_WITH_LIMITATIONS": "ACCEPT_WITH_LIMITATIONS：有限制地推荐。",
        "RESOURCE_GAP": "RESOURCE_GAP：没有找到合格资源。",
    }.get(c["audit"], c["audit"])
    lines.append(decision)
    lines.append("")
    lines.append(f"- 理由：{c['audit_note']}")
    lines.append(f"- 缺口：{c['missing']}")
    lines.append(f"- Last Verified: {c['verified']}")
    lines.append("")
    return lines


def render(data: dict) -> str:
    meta = data["meta"]
    lines: list[str] = []
    lines.append("# 国外名校课程资源清单")
    lines.append("")
    lines.append(f"> {meta['subtitle']}。核验日期：{meta['updated']}。")
    lines.append("")
    lines.append(meta["intro"])
    lines.append("")
    lines.append(
        f"- 课程总数：**{meta['total']}**"
        f"（正式推荐 {meta['accepted']} 门，有限推荐 {meta['limited']} 门，资源缺口 0 门，中文资源 {meta.get('zh_count', 0)} 门）"
    )
    lines.append("- 数据源：`data/course-catalog.yaml`（页面与本清单同源）")
    lines.append("- 审查记录：`docs/course-collection/course-resource-audit.md`")
    lines.append("")
    lines.append("## 分类索引")
    lines.append("")
    for cat in data["categories"]:
        items = [c for c in data["courses"] if c["category"] == cat["id"]]
        nums = "、".join(f"{c['num']:02d}" for c in items)
        lines.append(f"- **{cat['zh']}**（{cat['name']}，{cat['range']}）：{nums}")
    lines.append("")
    lines.append("---")
    lines.append("")

    for cat in data["categories"]:
        items = [c for c in data["courses"] if c["category"] == cat["id"]]
        lines.append(f"## {cat['zh']} · {cat['name']}")
        lines.append("")
        lines.append(cat["blurb"])
        lines.append("")
        for c in items:
            if c.get("options"):
                lines.append(f"### {c['num']:02d}. {c['title_zh']} — {c['title']}")
            else:
                lines.append(f"### {c['num']:02d}. {c['university']} {c['code']} — {c['title']}")
            lines.append("")
            lines.append(f"*{c['title_zh']}*")
            lines.append("")
            if c.get("options"):
                lines.extend(render_options(c))
                lines.append("---")
                lines.append("")
                continue
            lines.append("#### 1. Course Information")
            lines.append("")
            lines.append(f"- University: {c['university']}")
            lines.append(f"- Course Code: {c['code']}")
            lines.append(f"- Course Name: {c['title']}")
            lines.append(f"- Instructor: {c['instructor']}")
            lines.append(f"- Course Year: {c['year']}")
            lines.append(f"- Language: {c['language']}")
            lines.append("")
            p = c["primary"]
            lines.append("#### 2. Primary Study Notes")
            lines.append("")
            lines.append(f"- Name: {p['name']}")
            lines.append(f"- URL: {p['url']}")
            lines.append(f"- Author: {p['author']}")
            lines.append(f"- Type: {p['type']}")
            lines.append(f"- Language: {p['language']}")
            lines.append(f"- Access: {p['access']}")
            lines.append(f"- License: {p['license']}")
            lines.append("")
            if c.get("zh"):
                z = c["zh"]
                lines.append("#### 2b. Chinese Resource")
                lines.append("")
                lines.append(f"- Name: {z['name']}")
                lines.append(f"- URL: {z['url']}")
                lines.append(f"- Author: {z['author']}")
                lines.append(f"- Type: {z['type']}")
                lines.append(f"- Access: {z['access']}")
                lines.append(f"- Note: {z['note']}")
                lines.append("")
            if c.get("reader"):
                r = c["reader"]
                lines.append("#### 2c. Chinese Translation Reader")
                lines.append("")
                lines.append(f"- Name: {r['name']}")
                lines.append(f"- URL: {r['url']}")
                lines.append(f"- Note: {r['note']}")
                lines.append("")
            o = c["official"]
            lines.append("#### 3. Official Course")
            lines.append("")
            lines.append(f"- Name: {o['name']}")
            lines.append(f"- URL: {o['url']}")
            if o.get("access"):
                lines.append(f"- Access: {o['access']}")
            if c.get("supplements"):
                lines.append("- Supplements:")
                for s in c["supplements"]:
                    lines.append(f"  - {s['name']} — {s['url']}（{s['note']}）")
            lines.append("")
            lines.append("#### 4. Content Coverage")
            lines.append("")
            lines.append(c["coverage"])
            lines.append("")
            lines.append("#### 5. Quality Audit")
            lines.append("")
            lines.append(c["audit_note"])
            lines.append("")
            lines.append("#### 6. Access Audit")
            lines.append("")
            lines.append(f"- 主讲义：{p['access']}")
            lines.append(f"- 官方课程：{o.get('access', '免费 · 免注册')}")
            lines.append("- 账号 / 付费 / 地区限制：以本节与“缺口”字段为准")
            lines.append("")
            lines.append("#### 7. Final Decision")
            lines.append("")
            decision = {
                "ACCEPT": "ACCEPT：正式推荐。",
                "ACCEPT_WITH_LIMITATIONS": "ACCEPT_WITH_LIMITATIONS：有限制地推荐。",
                "RESOURCE_GAP": "RESOURCE_GAP：没有找到合格资源。",
            }.get(c["audit"], c["audit"])
            lines.append(decision)
            lines.append("")
            lines.append(f"- 理由：{c['audit_note']}")
            lines.append(f"- 缺口：{c['missing']}")
            lines.append(f"- Last Verified: {c['verified']}")
            lines.append("")
        lines.append("---")
        lines.append("")
    lines.append("## 维护约定")
    lines.append("")
    lines.append("1. 课程事实只改 `data/course-catalog.yaml`，页面自动跟随；")
    lines.append("2. 每门课的主讲义必须免费、免注册；受限项只能放在补充资源并写明条件；")
    lines.append("3. 第三方笔记只链接原站并注明作者，不转载全文；")
    lines.append("4. 每次改链接或版本，更新该课的 `verified` 与审查记录。")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="只比对，不写盘")
    args = ap.parse_args()

    data = json.loads(DATA.read_text(encoding="utf-8"))
    text = render(data)
    if args.check:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != text:
            print(f"FAIL {OUT} differs from data source; regenerate", file=sys.stderr)
            return 1
        print(f"OK {OUT} matches data source")
        return 0
    OUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"WROTE {OUT} ({len(text)} chars)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


