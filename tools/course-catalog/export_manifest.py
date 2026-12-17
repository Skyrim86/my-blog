#!/usr/bin/env python3
"""从课程 YAML 生成供工具读取的 JSON 和供维护者阅读的 Markdown。

用法（仓库根）：
  python tools/course-catalog/export_manifest.py
  python tools/course-catalog/export_manifest.py --check   # 只比对，不写盘

"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

try:
    import yaml
except ImportError:
    sys.exit("✗ 需要 PyYAML：python -m pip install PyYAML==6.0.3")

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data" / "course-catalog.yaml"
MANIFEST = ROOT / "docs" / "course-collection" / "course-resource-manifest"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
DECISIONS = {
    "ACCEPT": "ACCEPT：正式推荐。",
    "ACCEPT_WITH_LIMITATIONS": "ACCEPT_WITH_LIMITATIONS：有限制地推荐。",
    "RESOURCE_GAP": "RESOURCE_GAP：没有找到合格资源。",
}


def fields(obj, keys, where):
    if not isinstance(obj, dict):
        raise ValueError(f"{where} 应为映射")
    for key in keys.split():
        if not isinstance(obj.get(key), str) or not obj[key].strip():
            raise ValueError(f"{where}.{key} 缺失或不是非空文本")


def rows(obj, key, where, *, required=False):
    value = obj.get(key, [])
    if not isinstance(value, list) or (required and not value):
        raise ValueError(f"{where}.{key} 应为{'非空' if required else ''}列表")
    return value


def claim_id(item, seen, where):
    slug = item["id"]
    if not SLUG.fullmatch(slug) or slug in seen:
        raise ValueError(f"{where}.id 无效或重复：{slug}")
    seen.add(slug)
    return slug


def verify_date(value, where):
    try:
        date.fromisoformat(value)
    except ValueError:
        raise ValueError(f"{where} 应为有效的 ISO 日期：{value}") from None


def resource(item, where, extra="", *, reader=False):
    fields(item, f"name url {extra}", where)
    url = urlsplit(item["url"])
    if not reader:
        if url.scheme not in {"http", "https"} or not url.hostname or re.search(r"\s", item["url"]):
            raise ValueError(f"{where}.url 应为有效的 HTTP(S) 入口")
        return
    route = url.path.strip("/").split("/")
    if (not item["url"].startswith("/courses/") or url.scheme or url.netloc
            or any(not SLUG.fullmatch(part) for part in route)
            or not any((ROOT / "content" / Path(*route) / filename).is_file()
                       for filename in ("_index.md", "index.md"))):
        raise ValueError(f"{where}.url 未指向现有课程读本：{item['url']}")


def resources(obj, key, where, extra="note"):
    for i, item in enumerate(rows(obj, key, where), 1):
        resource(item, f"{where}.{key}[{i}]", extra)


def audit(item, where):
    if item["audit"] not in DECISIONS:
        raise ValueError(f"{where}.audit 无效：{item['audit']}")
    verify_date(item["verified"], f"{where}.verified")


def validate(data):
    fields(data, "", "目录")
    meta = data.get("meta")
    fields(meta, "title subtitle intro updated", "meta")
    verify_date(meta["updated"], "meta.updated")
    categories, course_ids, numbers = set(), set(), set()
    for i, cat in enumerate(rows(data, "categories", "目录", required=True), 1):
        where = f"categories[{i}]"
        fields(cat, "id name zh blurb", where)
        if cat["id"] in ("directory", "collections-title", "top", "main-content") or re.fullmatch(r"course-[0-9]+", cat["id"]):
            raise ValueError(f"{where}.id 与课程目录保留锚点冲突")
        claim_id(cat, categories, where)

    courses = rows(data, "courses", "目录", required=True)
    for i, course in enumerate(courses, 1):
        where = f"courses[{i}]"
        fields(course, "id category branch title title_zh intro audit audit_note missing verified", where)
        cid = claim_id(course, course_ids, where)
        where = f"courses.{cid}"
        num = course.get("num")
        if type(num) is not int or num < 1 or num in numbers:
            raise ValueError(f"{where}.num 应为唯一的正整数：{num}")
        numbers.add(num)
        if course["category"] not in categories:
            raise ValueError(f"{where}.category 未在 categories 声明")
        audit(course, where)
        route = ROOT / "content" / "courses" / cid
        if cid != "regression-analysis" and (route.is_dir() or route.with_suffix(".md").is_file()):
            raise ValueError(f"{where}.id 与现有课程路径冲突：/courses/{cid}/")

        if "options" in course:
            if cid == "regression-analysis":
                raise ValueError(f"{where}.options 需要先为手工课程页接入选项适配器")
            option_ids = set()
            for j, option in enumerate(rows(course, "options", where, required=True), 1):
                loc = f"{where}.options[{j}]"
                fields(option, "id provider code title instructor year language status format workload "
                               "best_for intro coverage audit audit_note verified", loc)
                claim_id(option, option_ids, loc)
                audit(option, loc)
                materials = option.get("materials")
                fields(materials, "", f"{loc}.materials")
                resource(materials.get("primary"), f"{loc}.materials.primary", "note")
                resource(materials.get("official"), f"{loc}.materials.official")
                resources(materials, "supplements", f"{loc}.materials")
            resources(course, "shared", where)
            continue

        fields(course, "university code instructor year language coverage", where)
        resource(course.get("primary"), f"{where}.primary", "author type language access license")
        resource(course.get("official"), f"{where}.official")
        if "start" in course["official"]:
            fields(course["official"], "start", f"{where}.official")
            fields(course["primary"], "note", f"{where}.primary")
        if "study" in course:
            study = course["study"]
            fields(study, "name url", f"{where}.study")
            if not re.fullmatch(r"/courses/[a-z0-9-]+/", study["url"]) or not course["official"].get("start"):
                raise ValueError(f"{where}.study 需要站内读本路径与核心课程")
        if "zh" in course:
            resource(course["zh"], f"{where}.zh", "author type access note")
        if "reader" in course:
            resource(course["reader"], f"{where}.reader", "note", reader=True)
        resources(course, "supplements", where)

    prerequisites = {}
    for course in courses:
        cid = course["id"]
        for key, valid, own in (("needs", course_ids, cid), ("also", categories, course["category"])):
            values = course.get(key, [] if key == "also" else None)
            if not isinstance(values, list) or len(values) != len(set(values)) or own in values or set(values) - valid:
                raise ValueError(f"{cid}.{key} 需要有效、无重复且不指向自身的 ID 列表")
        prerequisites[cid] = course["needs"]
    done, visiting = set(), set()

    def visit(cid):
        if cid in visiting:
            raise ValueError(f"先修关系存在循环：{cid}")
        if cid not in done:
            visiting.add(cid)
            for parent in prerequisites[cid]:
                visit(parent)
            visiting.remove(cid)
            done.add(cid)

    for cid in prerequisites:
        visit(cid)

    resources(data, "collections", "目录", "type coverage language access note")
    counts = Counter(course["audit"] for course in courses)
    chinese = sum(bool(course.get("zh") or course.get("reader") or course.get("language") == "中文"
                       or any(option["language"] == "中文" for option in course.get("options", [])))
                  for course in courses)
    for key, expected in (("total", len(courses)), ("accepted", counts["ACCEPT"]),
                          ("limited", counts["ACCEPT_WITH_LIMITATIONS"]), ("zh_count", chinese)):
        if type(meta.get(key)) is not int or meta[key] != expected:
            raise ValueError(f"meta.{key} 应为 {expected}（按 courses 统计）")


def render_options(c: dict) -> list[str]:
    """课程类目页（options）的清单：类目事实 + 每个选项的材料 + 通用补充。"""
    lines: list[str] = []
    lines.append("#### 1. Course Information")
    lines.append("")
    lines.append(f"- Category: {c['category']}")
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
    lines.append(DECISIONS[c["audit"]])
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
        f"（正式推荐 {meta['accepted']} 门，有限推荐 {meta['limited']} 门，"
        f"资源缺口 {meta['total'] - meta['accepted'] - meta['limited']} 门，中文资源 {meta.get('zh_count', 0)} 门）"
    )
    lines.append("- 数据源：`data/course-catalog.yaml`（页面与本清单同源）")
    lines.append("- 审查记录：各课程条目的 Quality Audit 字段与 `docs/course-collection/regression-analysis.md`")
    lines.append("")
    lines.append("## 分类索引")
    lines.append("")
    for cat in data["categories"]:
        items = [c for c in data["courses"] if c["category"] == cat["id"]]
        if not items:
            continue
        nums = "、".join(f"{c['num']:02d}" for c in items)
        lines.append(f"- **{cat['zh']}**（{cat['name']}）：{nums}")
    lines.append("")
    lines.append("---")
    lines.append("")

    for cat in data["categories"]:
        items = [c for c in data["courses"] if c["category"] == cat["id"]]
        if not items:
            continue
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
            o = c["official"]
            lines.append("#### 2. Companion Reading" if o.get("start") else "#### 2. Primary Study Notes")
            lines.append("")
            lines.append(f"- Name: {p['name']}")
            lines.append(f"- URL: {p['url']}")
            lines.append(f"- Author: {p['author']}")
            lines.append(f"- Type: {p['type']}")
            lines.append(f"- Language: {p['language']}")
            lines.append(f"- Access: {p['access']}")
            lines.append(f"- License: {p['license']}")
            if p.get("note"):
                lines.append(f"- Note: {p['note']}")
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
            lines.append("#### 3. Core Course" if o.get("start") else "#### 3. Official Course")
            lines.append("")
            lines.append(f"- Name: {o['name']}")
            lines.append(f"- URL: {o['url']}")
            if o.get("access"):
                lines.append(f"- Access: {o['access']}")
            if o.get("start"):
                lines.append(f"- Study sequence: {o['start']}")
            if c.get("study"):
                study = c["study"]
                lines.append(f"- Study reader: {study['name']} — {study['url']}")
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
            reading_label = "阅读材料" if o.get("start") else "主讲义"
            course_label = "核心课程" if o.get("start") else "官方课程"
            lines.append(f"- {reading_label}：{p['access']}")
            lines.append(f"- {course_label}：{o.get('access', '免费 · 免注册')}")
            lines.append("- 账号 / 付费 / 地区限制：以本节与“缺口”字段为准")
            lines.append("")
            lines.append("#### 7. Final Decision")
            lines.append("")
            lines.append(DECISIONS[c["audit"]])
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

    try:
        data = yaml.safe_load(SOURCE.read_text(encoding="utf-8"))
        validate(data)
        rendered = {
            MANIFEST.with_suffix(".json"): json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
            MANIFEST.with_suffix(".md"): render(data),
        }
    except (OSError, ValueError, TypeError, yaml.YAMLError) as err:
        print(f"✗ data/course-catalog.yaml：{err}", file=sys.stderr)
        return 1

    stale = [path for path, content in rendered.items()
             if not path.is_file() or path.read_text(encoding="utf-8") != content]
    if args.check and stale:
        for path in stale:
            print(f"✗ {path.relative_to(ROOT).as_posix()} 与 data/course-catalog.yaml 不一致", file=sys.stderr)
        print("  运行 python tools/course-catalog/export_manifest.py 重新生成。", file=sys.stderr)
        return 1
    for path in stale:
        path.write_text(rendered[path], encoding="utf-8", newline="\n")
        print(f"  生成 {path.relative_to(ROOT).as_posix()}")
    print(f"✓ YAML、JSON 与 Markdown 一致（{len(data['courses'])} 门课）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

