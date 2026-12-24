#!/usr/bin/env python3
"""校验课程目录（schema_version 2）并生成人类/机器可读快照。

用法（仓库根）：
  python tools/course-catalog/export_manifest.py
  python tools/course-catalog/export_manifest.py --check   # 只比对，不写盘

单一事实源是 data/course-catalog.yaml。本脚本只做确定性结构校验：
slug 唯一、学科/分组引用有效、发布状态与读本/章节清单文件存在、资源形态正确。
内容质量、来源权利与数学正确性仍由 check_textbooks.py 与外部审阅负责。
"""
from __future__ import annotations

import argparse
import json
import re
import sys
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
STATUSES = {"draft", "reviewing", "published"}
KINDS = {"reader", "link", "download", "video"}


def fields(obj, keys, where):
    if not isinstance(obj, dict):
        raise ValueError(f"{where} 应为映射")
    for key in keys.split():
        if not isinstance(obj.get(key), str) or not obj[key].strip():
            raise ValueError(f"{where}.{key} 缺失或不是非空文本")


def rows(obj, key, where, *, required=False, allow_empty=False):
    value = obj.get(key, [])
    if not isinstance(value, list) or (required and not value and not allow_empty):
        raise ValueError(f"{where}.{key} 应为{'非空' if required and not allow_empty else ''}列表")
    return value


def claim_id(item, seen, where):
    if not isinstance(item, dict):
        raise ValueError(f"{where} 应为映射")
    slug = item.get("id")
    if not isinstance(slug, str) or not SLUG.fullmatch(slug):
        raise ValueError(f"{where}.id 无效：{slug!r}")
    if slug in seen:
        raise ValueError(f"{where}.id 重复：{slug}")
    seen.add(slug)
    return slug


def verify_date(value, where):
    if isinstance(value, date) and not isinstance(value, str):
        value = value.isoformat()
    try:
        date.fromisoformat(str(value))
    except ValueError:
        raise ValueError(f"{where} 应为有效的 ISO 日期：{value!r}") from None


def check_url(value, where):
    if not isinstance(value, str) or not value.strip() or re.search(r"\s", value):
        raise ValueError(f"{where}.url 应为非空且不含空白的地址")
    parsed = urlsplit(value)
    if parsed.scheme in {"http", "https"}:
        if not parsed.hostname:
            raise ValueError(f"{where}.url 缺少主机名：{value}")
        return
    if parsed.scheme or parsed.netloc or not value.startswith("/"):
        raise ValueError(f"{where}.url 应为 HTTP(S) 地址或站内绝对路径：{value}")


def validate(data):
    if not isinstance(data, dict):
        raise ValueError("目录顶层应为映射")
    if data.get("schema_version") != 2:
        raise ValueError("schema_version 应为 2")
    meta = data.get("meta")
    fields(meta, "title intro updated", "meta")
    verify_date(meta["updated"], "meta.updated")

    subject_ids: set[str] = set()
    for i, subject in enumerate(rows(data, "subjects", "目录", required=True), 1):
        where = f"subjects[{i}]"
        fields(subject, "id name", where)
        claim_id(subject, subject_ids, where)

    courses = rows(data, "courses", "目录", required=True)
    course_ids: set[str] = set()
    reader_ids: dict[str, str] = {}
    published_courses = 0
    for i, course in enumerate(courses, 1):
        where = f"courses[{i}]"
        fields(course, "id title subject intro status", where)
        cid = claim_id(course, course_ids, where)
        where = f"courses.{cid}"
        if course["subject"] not in subject_ids:
            raise ValueError(f"{where}.subject 未在 subjects 声明：{course['subject']}")
        if course["status"] not in STATUSES:
            raise ValueError(f"{where}.status 应为 {'/'.join(sorted(STATUSES))}")
        if "updated" in course:
            verify_date(course["updated"], f"{where}.updated")
        if course["status"] == "published":
            published_courses += 1

        groups: set[str] = set()
        for j, group in enumerate(rows(course, "resource_groups", where, required=True), 1):
            loc = f"{where}.resource_groups[{j}]"
            fields(group, "id title", loc)
            gid = claim_id(group, groups, loc)

        resources = rows(course, "resources", where, required=course["status"] == "published")
        rids: set[str] = set()
        primary_count = 0
        published_readers = 0
        for j, resource in enumerate(resources, 1):
            loc = f"{where}.resources[{j}]"
            fields(resource, "id title group kind status", loc)
            rid = claim_id(resource, rids, loc)
            loc = f"{where}.resources.{rid}"
            if resource["group"] not in groups:
                raise ValueError(f"{loc}.group 未在 resource_groups 声明：{resource['group']}")
            if resource["kind"] not in KINDS:
                raise ValueError(f"{loc}.kind 应为 {'/'.join(sorted(KINDS))}")
            if resource["status"] not in STATUSES:
                raise ValueError(f"{loc}.status 应为 {'/'.join(sorted(STATUSES))}")
            if "official" in resource and not isinstance(resource["official"], bool):
                raise ValueError(f"{loc}.official 应为布尔值")
            if "primary" in resource and not isinstance(resource["primary"], bool):
                raise ValueError(f"{loc}.primary 应为布尔值")
            if resource["kind"] == "reader":
                fields(resource, "reader", loc)
                reader = resource["reader"]
                if not SLUG.fullmatch(reader):
                    raise ValueError(f"{loc}.reader 不是合法 slug：{reader}")
                if reader in reader_ids:
                    raise ValueError(f"{loc}.reader 重复：{reader}（已由 {reader_ids[reader]} 使用）")
                reader_ids[reader] = cid
                if resource.get("primary"):
                    primary_count += 1
                if course["status"] == "published" and resource["status"] == "published":
                    published_readers += 1
                    textbook = ROOT / "data" / "textbooks" / f"{reader}.yaml"
                    manifest = ROOT / "docs" / "course-collection" / "manifests" / f"{reader}.yaml"
                    if not textbook.is_file():
                        raise ValueError(f"{loc}: 缺少公开读本文件 data/textbooks/{reader}.yaml")
                    if not manifest.is_file():
                        raise ValueError(f"{loc}: 缺少章节清单 docs/course-collection/manifests/{reader}.yaml")
            else:
                fields(resource, "url", loc)
                check_url(resource["url"], loc)
                if resource.get("primary"):
                    raise ValueError(f"{loc}: 只有 reader 资源可以标 primary")
                if resource["kind"] == "download" and resource["url"].startswith("/"):
                    target = ROOT / "static" / resource["url"].lstrip("/")
                    if not target.is_file():
                        raise ValueError(f"{loc}: 站内下载文件不存在 static/{resource['url'].lstrip('/')}")

        if course["status"] == "published":
            if primary_count != 1:
                raise ValueError(f"{where}: 已发布课程必须有且只有一个 primary 读本（当前 {primary_count}）")
            if published_readers == 0:
                raise ValueError(f"{where}: 已发布课程至少需要一个 published 的 reader 资源")
            for resource in resources:
                if resource["kind"] == "reader" and resource.get("primary") and resource["status"] != "published":
                    raise ValueError(f"{where}: 已发布课程的 primary 读本必须是 published")
        elif primary_count > 1:
            raise ValueError(f"{where}: 最多只能有一个 primary 读本")

    return published_courses


def render(data: dict) -> str:
    subject_names = {s["id"]: s["name"] for s in data["subjects"]}
    published = [c for c in data["courses"] if c["status"] == "published"]
    lines = [
        "# 课程目录清单",
        "",
        f"> 由 `data/course-catalog.yaml`（schema_version 2）生成，最后更新：{data['meta']['updated']}。",
        "> 公开页面只展示 `status: published` 的课程与资源；本清单也仅列出它们。",
        "",
        data["meta"]["intro"],
        "",
        f"- 已发布课程：**{len(published)}** 门",
        f"- 已发布读本：**{sum(1 for c in published for r in c['resources'] if r['kind'] == 'reader' and r['status'] == 'published')}** 份",
        f"- 学科：{'、'.join(subject_names[s] for s in [c['subject'] for c in published] if s in subject_names)}",
        "",
        "## 课程",
        "",
    ]
    if not published:
        lines += ["（暂无已发布课程）", ""]
    for course in published:
        lines += [
            f"### {course['title']}",
            "",
            f"- 标识：`{course['id']}`",
            f"- 学科：{subject_names[course['subject']]}",
            f"- 简介：{course['intro']}",
        ]
        if course.get("updated"):
            lines.append(f"- 更新：{course['updated']}")
        lines.append("")
        groups = {g["id"]: g for g in course["resource_groups"]}
        for group_id, group in groups.items():
            items = [r for r in course["resources"] if r["group"] == group_id and r["status"] == "published"]
            if not items:
                continue
            lines += [f"**{group['title']}**", ""]
            for resource in items:
                if resource["kind"] == "reader":
                    target = f"/courses/{course['id']}/"
                    if not resource.get("primary"):
                        target += f"read/{resource['reader']}/"
                    kind = "站内读本（主资源）" if resource.get("primary") else "站内读本"
                    lines.append(f"- [{resource['title']}]({target}) · {kind} — {resource.get('description', '')}")
                else:
                    lines.append(f"- [{resource['title']}]({resource['url']}) · {resource['kind']} — {resource.get('description', '')}")
            lines.append("")
        lines += ["",]
    lines += [
        "---",
        "",
        "## 维护",
        "",
        "1. 仅修改 `data/course-catalog.yaml`，然后运行 `python tools/course-catalog/export_manifest.py` 同步本快照。",
        "2. 一门已发布课程必须有且只有一个 `primary: true` 的 `reader` 资源；补充读本用 `primary: false`，放在 `read/<reader>/`。",
        "3. 新增课程时为每份读本建立 `data/textbooks/<reader>.yaml` 与 `docs/course-collection/manifests/<reader>.yaml`。",
        "4. 发布状态只使用 `draft` / `reviewing` / `published`；未发布资源不会出现在公开目录和清单中。",
        "",
    ]
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="只比对，不写盘")
    args = ap.parse_args()

    try:
        data = yaml.safe_load(SOURCE.read_text(encoding="utf-8"))
        validate(data)
        rendered = {
            MANIFEST.with_suffix(".json"): json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False, default=str) + "\n",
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
    published = sum(1 for c in data["courses"] if c["status"] == "published")
    print(f"✓ 课程目录 schema_version 2 通过；已发布 {published} 门课；JSON 与 Markdown 一致")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
