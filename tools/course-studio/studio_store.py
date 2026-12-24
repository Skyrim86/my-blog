"""Course Studio 的数据层：直接读写 Blog 的课程文件，并调用现有门禁复核。

它不复制内容规则：结构和发布校验由 tools/course-catalog/export_manifest.py 与
scripts/check-textbooks.mjs 负责。每次写入前保存回滚副本；任何门禁失败时还原。
"""
from __future__ import annotations

import copy
import hashlib
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import yaml

_CATALOG_TOOLS = Path(__file__).resolve().parents[1] / "course-catalog"
if str(_CATALOG_TOOLS) not in sys.path:
    sys.path.insert(0, str(_CATALOG_TOOLS))
from quality_gate import validate_publication_gate  # noqa: E402

STATUSES = {"draft", "reviewing", "published"}
KINDS = {"reader", "link", "download", "video"}
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
CATALOG_HEADER = (
    "# 课程目录的单一事实源（schema_version 2）。\n"
    "# 页面只展示 status: published 的课程和资源；草稿与审阅中内容不进入公开构建。\n"
    "# 每门课的 resources 顺序即页面显示顺序；空分组自动隐藏。\n"
)
BOOK_HEADER = "# 读本元数据与章节索引。章节正文在 course-chapters/<reader>/<slug>.md。\n"


def _now_date() -> str:
    return datetime.now(timezone.utc).astimezone().date().isoformat()


def _sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _read_yaml(path: Path):
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def _dump_catalog(catalog: dict) -> str:
    return CATALOG_HEADER + yaml.safe_dump(catalog, allow_unicode=True, sort_keys=False, width=100)


def _dump_book(book: dict) -> str:
    return BOOK_HEADER + yaml.safe_dump(book, allow_unicode=True, sort_keys=False, width=100)


def _dump_yaml(payload) -> str:
    return yaml.safe_dump(payload, allow_unicode=True, sort_keys=False, width=100)


class StoreError(Exception):
    def __init__(self, message: str, status: int = 400, code: str = "STUDIO_ERROR"):
        super().__init__(message)
        self.status = status
        self.code = code


class StudioStore:
    def __init__(self, root: Path | str, state_dir: Path | str | None = None):
        self.root = Path(root).resolve()
        self.catalog_path = self.root / "data" / "course-catalog.yaml"
        self.books_dir = self.root / "data" / "textbooks"
        self.chapters_dir = self.root / "course-chapters"
        self.manifests_dir = self.root / "docs" / "course-collection" / "manifests"
        self.state_dir = Path(state_dir) if state_dir else self.root / ".course-studio"
        self.backups_dir = self.state_dir / "backups"

    # ---------- low level ----------
    def _ensure_ready(self) -> None:
        if not self.catalog_path.is_file():
            raise StoreError("找不到 data/course-catalog.yaml", 500, "CATALOG_MISSING")

    def load_catalog(self) -> dict:
        self._ensure_ready()
        try:
            data = _read_yaml(self.catalog_path)
        except Exception as exc:
            raise StoreError(f"课程目录读取失败：{exc}", 500, "CATALOG_INVALID") from exc
        if not isinstance(data, dict):
            raise StoreError("课程目录顶层不是映射", 500, "CATALOG_INVALID")
        return data

    def catalog_version(self) -> str:
        return _sha256_bytes(self.catalog_path.read_bytes())

    def load_book(self, reader: str) -> dict | None:
        path = self.books_dir / f"{reader}.yaml"
        if not path.is_file():
            return None
        data = _read_yaml(path)
        return data if isinstance(data, dict) else None

    def load_manifest(self, reader: str) -> dict | None:
        path = self.manifests_dir / f"{reader}.yaml"
        if not path.is_file():
            return None
        data = _read_yaml(path)
        return data if isinstance(data, dict) else None

    def path_for(self, relative: str) -> Path:
        candidate = (self.root / relative).resolve()
        if not candidate.is_relative_to(self.root):
            raise StoreError("路径越界", 400, "PATH_ESCAPE")
        return candidate

    def backup(self, paths: list[Path]) -> Path:
        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%f")
        target = self.backups_dir / stamp
        target.mkdir(parents=True, exist_ok=True)
        for path in paths:
            if path.is_file():
                rel = path.resolve().relative_to(self.root)
                dest = target / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, dest)
        return target

    def restore(self, backup_dir: Path, paths: list[Path]) -> None:
        for path in paths:
            source = backup_dir / path.resolve().relative_to(self.root)
            if source.is_file():
                path.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, path)

    def write_atomic(self, path: Path, text: str) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_name(path.name + f".{os.getpid()}.tmp")
        tmp.write_text(text, encoding="utf-8", newline="\n")
        os.replace(tmp, path)

    def run_check(self, *args: str, check: bool = True, timeout: int = 180) -> subprocess.CompletedProcess:
        cmd = [sys.executable, "-X", "utf8", *args]
        completed = subprocess.run(
            cmd, cwd=self.root, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout
        )
        if check and completed.returncode != 0:
            detail = (completed.stderr or completed.stdout or "").strip()
            raise StoreError("门禁校验未通过：" + detail[-1600:], 422, "GATE_FAILED")
        return completed

    def run_export(self) -> None:
        self.run_check("tools/course-catalog/export_manifest.py", timeout=90)

    def run_export_check(self) -> None:
        # Read-only form for no-op saves: validate without refreshing snapshots.
        self.run_check("tools/course-catalog/export_manifest.py", "--check", timeout=90)

    def run_textbook_source_check(self) -> None:
        # check-textbooks.mjs 自己寻找带 PyYAML 的 Python；--no-site 不需要先构建。
        cmd = ["node", "scripts/check-textbooks.mjs", "--no-site", "--no-math", "--no-self-test"]
        completed = subprocess.run(
            cmd, cwd=self.root, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=180
        )
        if completed.returncode != 0:
            detail = (completed.stderr or completed.stdout or "").strip()
            raise StoreError("课程门禁未通过：" + detail[-2200:], 422, "GATE_FAILED")

    # ---------- helpers ----------
    def _reader_resource(self, catalog: dict, reader: str):
        for course in catalog.get("courses", []):
            for index, resource in enumerate(course.get("resources", [])):
                if resource.get("kind") == "reader" and resource.get("reader") == reader:
                    return course, index, resource
        return None, None, None

    def _find_course(self, catalog: dict, course_id: str):
        for index, course in enumerate(catalog.get("courses", [])):
            if course.get("id") == course_id:
                return index, course
        return None, None

    def _reader_route(self, course: dict, resource: dict) -> str:
        base = f"/courses/{course['id']}/"
        if not resource.get("primary"):
            base += f"read/{resource['reader']}/"
        return base

    def _manifest_chapter_state(self, mc: dict | None) -> dict:
        if not mc:
            return {"translation": "missing", "publication": "missing", "review": {}}
        tr = mc.get("translation") or {}
        pub = mc.get("publication") or {}
        return {
            "translation": tr.get("status", "unknown"),
            "publication": pub.get("status", "unknown"),
            "review": mc.get("review") or {},
        }

    def reader_summary(self, course: dict, resource: dict) -> dict:
        reader = resource["reader"]
        book = self.load_book(reader) or {}
        manifest = self.load_manifest(reader) or {}
        chapters = []
        by_slug = {c.get("slug"): c for c in book.get("chapters", []) if isinstance(c, dict)}
        for chapter in book.get("chapters", []):
            if not isinstance(chapter, dict):
                continue
            mc = next(
                (item for item in manifest.get("chapters", []) if item.get("id") == chapter.get("manifest_id")),
                None,
            )
            chapters.append(
                {
                    "slug": chapter.get("slug"),
                    "manifest_id": chapter.get("manifest_id"),
                    "title": chapter.get("title"),
                    "description": chapter.get("description"),
                    "published": str(chapter.get("published", "")),
                    "status": chapter.get("status", "published"),
                    "has_body": (self.chapters_dir / reader / f"{chapter.get('slug')}.md").is_file(),
                    "manifest": self._manifest_chapter_state(mc),
                }
            )
        manifest_only = [
            {
                "id": mc.get("id"),
                "original_number": mc.get("original_number"),
                "original_title": mc.get("original_title"),
                "status": (mc.get("translation") or {}).get("status", "not_started"),
                "publication": (mc.get("publication") or {}).get("status", "not_published"),
            }
            for mc in manifest.get("chapters", [])
            if isinstance(mc, dict) and mc.get("id") not in by_slug
        ]
        return {
            "reader": reader,
            "courseId": course["id"],
            "resourceId": resource.get("id"),
            "title": resource.get("title"),
            "description": resource.get("description"),
            "resourceStatus": resource.get("status"),
            "primary": bool(resource.get("primary")),
            "route": self._reader_route(course, resource),
            "hasBook": bool(book),
            "hasManifest": bool(manifest),
            "book": {k: book.get(k) for k in ("name", "published", "credit", "intro", "source") if k in book},
            "chapters": chapters,
            "manifestOnly": manifest_only,
            "sourceCount": len(manifest.get("sources") or []),
        }

    def overview(self) -> dict:
        catalog = self.load_catalog()
        subjects = {s.get("id"): s.get("name") for s in catalog.get("subjects", []) if isinstance(s, dict)}
        courses = []
        for course in catalog.get("courses", []):
            reader_res = [r for r in course.get("resources", []) if r.get("kind") == "reader"]
            published = 0
            for r in reader_res:
                if r.get("status") == "published":
                    book = self.load_book(r["reader"]) or {}
                    published += len([c for c in book.get("chapters", []) if c.get("status", "published") == "published"])
            courses.append(
                {
                    "id": course.get("id"),
                    "title": course.get("title"),
                    "subject": course.get("subject"),
                    "subjectName": subjects.get(course.get("subject"), course.get("subject")),
                    "status": course.get("status"),
                    "intro": course.get("intro"),
                    "readerCount": len(reader_res),
                    "publishedChapters": published,
                }
            )
        return {
            "repo": str(self.root),
            "schemaVersion": catalog.get("schema_version"),
            "version": self.catalog_version(),
            "subjects": [{"id": s.get("id"), "name": s.get("name")} for s in catalog.get("subjects", []) if isinstance(s, dict)],
            "courses": courses,
        }

    def course_detail(self, course_id: str) -> dict:
        catalog = self.load_catalog()
        _, course = self._find_course(catalog, course_id)
        if not course:
            raise StoreError(f"未知课程：{course_id}", 404, "COURSE_NOT_FOUND")
        subjects = {s.get("id"): s.get("name") for s in catalog.get("subjects", []) if isinstance(s, dict)}
        readers = [
            self.reader_summary(course, r)
            for r in course.get("resources", [])
            if r.get("kind") == "reader"
        ]
        return {
            "version": self.catalog_version(),
            "course": copy.deepcopy(course),
            "subjects": [{"id": s.get("id"), "name": s.get("name")} for s in catalog.get("subjects", []) if isinstance(s, dict)],
            "subjectName": subjects.get(course.get("subject"), ""),
            "readers": readers,
        }

    def _normalise_course(self, payload: dict, existing: dict | None = None) -> dict:
        if not isinstance(payload, dict):
            raise StoreError("课程数据必须是对象")
        base = copy.deepcopy(existing) if existing else {
            "id": payload.get("id"),
            "title": "",
            "subject": "",
            "intro": "",
            "status": "draft",
            "resource_groups": [
                {"id": "main", "title": "主要学习资源"},
                {"id": "reference", "title": "官方资料与参考书"},
            ],
            "resources": [],
        }
        for field in ("title", "subject", "intro", "status"):
            if not isinstance(payload.get(field), str) or not payload.get(field, "").strip():
                raise StoreError(f"字段 {field} 不能为空")
        out = copy.deepcopy(base)
        for field in ("id", "title", "subject", "intro", "status"):
            out[field] = payload[field].strip()
        if not SLUG.fullmatch(out["id"]):
            raise StoreError("课程标识只能使用小写字母、数字和连字符")
        if out["status"] not in STATUSES:
            raise StoreError("课程状态只能是 draft / reviewing / published")
        groups = payload.get("resource_groups")
        if not isinstance(groups, list) or not groups:
            raise StoreError("至少保留一个资源分组")
        seen_groups = set()
        clean_groups = []
        for group in groups:
            if not isinstance(group, dict) or not isinstance(group.get("id"), str) or not isinstance(group.get("title"), str):
                raise StoreError("资源分组格式无效")
            gid = group["id"].strip()
            if not SLUG.fullmatch(gid) or gid in seen_groups or not group["title"].strip():
                raise StoreError("资源分组 id 无效或重复，标题不能为空")
            seen_groups.add(gid)
            clean_groups.append({"id": gid, "title": group["title"].strip()})
        out["resource_groups"] = clean_groups
        resources = payload.get("resources", [])
        if not isinstance(resources, list):
            raise StoreError("resources 应为数组")
        seen_res = set()
        clean_res = []
        primary_count = 0
        for resource in resources:
            if not isinstance(resource, dict):
                raise StoreError("资源格式无效")
            rid = resource.get("id")
            if not isinstance(rid, str) or not SLUG.fullmatch(rid) or rid in seen_res:
                raise StoreError(f"资源 id 无效或重复：{rid!r}")
            seen_res.add(rid)
            kind = resource.get("kind")
            if kind not in KINDS:
                raise StoreError(f"资源 {rid} 的类型无效")
            group = resource.get("group")
            if group not in seen_groups:
                raise StoreError(f"资源 {rid} 引用了不存在的分组")
            if not isinstance(resource.get("title"), str) or not resource["title"].strip():
                raise StoreError(f"资源 {rid} 缺少标题")
            status = resource.get("status", "draft")
            if status not in STATUSES:
                raise StoreError(f"资源 {rid} 的状态无效")
            item = {
                "id": rid,
                "group": group,
                "kind": kind,
                "title": resource["title"].strip(),
                "description": str(resource.get("description") or "").strip(),
                "status": status,
            }
            if kind == "reader":
                reader = resource.get("reader")
                if not isinstance(reader, str) or not SLUG.fullmatch(reader):
                    raise StoreError(f"资源 {rid} 缺少合法 reader 标识")
                item["reader"] = reader
                if resource.get("primary"):
                    item["primary"] = True
                    primary_count += 1
            else:
                url = resource.get("url")
                if not isinstance(url, str) or not url.strip():
                    raise StoreError(f"资源 {rid} 缺少地址")
                item["url"] = url.strip()
                if resource.get("official"):
                    item["official"] = True
                if resource.get("primary"):
                    raise StoreError(f"资源 {rid} 不是 reader，不能标为主要读本")
            clean_res.append(item)
        if primary_count > 1:
            raise StoreError("一门课程最多只能有一个 primary 读本")
        out["resources"] = clean_res
        return out

    def new_course(self, payload: dict) -> dict:
        catalog = self.load_catalog()
        if self._find_course(catalog, payload.get("id", ""))[1] is not None:
            raise StoreError("课程标识已存在", 409, "COURSE_EXISTS")
        defaults = {
            "status": "draft",
            "resource_groups": [
                {"id": "main", "title": "主要学习资源"},
                {"id": "reference", "title": "官方资料与参考书"},
            ],
            "resources": [],
        }
        course = self._normalise_course({**defaults, **payload, "status": "draft"})
        course["updated"] = _now_date()
        candidate = copy.deepcopy(catalog)
        candidate.setdefault("courses", []).append(course)
        backup = self.backup([self.catalog_path, self.root / "docs/course-collection/course-resource-manifest.json", self.root / "docs/course-collection/course-resource-manifest.md"])
        try:
            self.write_atomic(self.catalog_path, _dump_catalog(candidate))
            self.run_export()
        except Exception:
            self.restore(backup, [self.catalog_path, self.root / "docs/course-collection/course-resource-manifest.json", self.root / "docs/course-collection/course-resource-manifest.md"])
            raise
        return self.course_detail(course["id"])

    def save_course(self, payload: dict) -> dict:
        if not isinstance(payload, dict) or not isinstance(payload.get("course"), dict):
            raise StoreError("缺少课程数据")
        expected = payload.get("expected_version")
        if expected != self.catalog_version():
            raise StoreError("课程目录已被其他程序修改，请重新加载后再保存", 409, "VERSION_CONFLICT")
        catalog = self.load_catalog()
        index, existing = self._find_course(catalog, payload["course"].get("id", ""))
        if existing is None:
            raise StoreError("未知课程", 404, "COURSE_NOT_FOUND")
        course = self._normalise_course(payload["course"], existing)
        # Course content belongs to this course only; the shared meta.updated is
        # the fallback for legacy courses without their own date.
        if {key: value for key, value in course.items() if key != "updated"} == {
            key: value for key, value in existing.items() if key != "updated"
        }:
            self.run_export_check()
            if course["status"] == "published":
                self.run_textbook_source_check()
            return self.course_detail(course["id"])
        course["updated"] = _now_date()
        candidate = copy.deepcopy(catalog)
        candidate["courses"][index] = course
        paths = [self.catalog_path, self.root / "docs/course-collection/course-resource-manifest.json", self.root / "docs/course-collection/course-resource-manifest.md"]
        backup = self.backup(paths)
        try:
            self.write_atomic(self.catalog_path, _dump_catalog(candidate))
            self.run_export()
            if course["status"] == "published":
                self.run_textbook_source_check()
        except Exception:
            self.restore(backup, paths)
            raise
        return self.course_detail(course["id"])

    def register_pdf(self, payload: dict) -> dict:
        """Copy a built PDF and register it as the course's download resource.

        The PDF must already exist (usually produced by CourseForge's approved
        build). This method only manages Blog files: it backs up the catalog,
        download files and generated snapshots, replaces the PDF atomically,
        updates the resource, then runs the same export/content gates.
        """

        if not isinstance(payload, dict):
            raise StoreError("缺少 PDF 登记数据")
        course_id = str(payload.get("courseId") or "").strip()
        source_value = str(payload.get("pdfPath") or "").strip()
        if not SLUG.fullmatch(course_id) or not source_value:
            raise StoreError("缺少课程或 PDF 路径")
        source = Path(source_value).expanduser().resolve()
        if not source.is_file() or source.suffix.lower() != ".pdf":
            raise StoreError("找不到 PDF 构建产物", 404, "PDF_NOT_FOUND")
        size = source.stat().st_size
        if size < 1024 or size > 100 * 1024 * 1024:
            raise StoreError("PDF 文件大小异常（需 1 KB–100 MB）", 400, "PDF_INVALID")

        catalog = self.load_catalog()
        index, existing_course = self._find_course(catalog, course_id)
        if existing_course is None:
            raise StoreError("未知课程", 404, "COURSE_NOT_FOUND")
        course = copy.deepcopy(existing_course)
        resources = copy.deepcopy(course.get("resources", []))
        download_index = next(
            (
                i
                for i, item in enumerate(resources)
                if item.get("kind") == "download" and str(item.get("url", "")).startswith("/downloads/courses/")
            ),
            None,
        )
        if download_index is None:
            groups = course.get("resource_groups") or []
            if not groups:
                raise StoreError("课程没有资源分组，不能登记下载资源")
            resource_id = f"{course_id}-pdf"
            suffix = 2
            while any(item.get("id") == resource_id for item in resources):
                resource_id = f"{course_id}-pdf-{suffix}"
                suffix += 1
            target_relative = f"downloads/courses/{course_id}.pdf"
            title = str(payload.get("title") or f"{course.get('title', course_id)} 读本 PDF").strip()
            description = str(payload.get("description") or "由 CourseForge 构建的 A4 打印版。").strip()
            resource = {
                "id": resource_id,
                "group": groups[0]["id"],
                "kind": "download",
                "title": title,
                "description": description,
                "status": "published" if payload.get("publish") else "reviewing",
                "url": "/" + target_relative,
            }
            resources.append(resource)
        else:
            resource = resources[download_index]
            url = str(resource.get("url", ""))
            target_relative = url.lstrip("/")
            if not target_relative.startswith("downloads/courses/"):
                raise StoreError("已有下载资源的地址不在 downloads/courses 下", 400, "PDF_PATH_INVALID")
            if payload.get("title"):
                resource["title"] = str(payload["title"]).strip()
            if payload.get("description"):
                resource["description"] = str(payload["description"]).strip()
            if not resource.get("title"):
                raise StoreError("下载资源缺少标题")
            resource["status"] = "published" if payload.get("publish") else "reviewing"
        target = (self.root / "static" / target_relative).resolve()
        if not target.is_relative_to((self.root / "static" / "downloads" / "courses").resolve()):
            raise StoreError("PDF 目标路径越界", 400, "PDF_PATH_INVALID")
        if target.suffix.lower() != ".pdf":
            raise StoreError("PDF 目标必须以 .pdf 结尾", 400, "PDF_PATH_INVALID")

        course["resources"] = resources
        pdf_changed = not target.is_file()
        if not pdf_changed:
            pdf_changed = (
                target.stat().st_size != size
                or _sha256_bytes(target.read_bytes()) != _sha256_bytes(source.read_bytes())
            )
        content_changed = resources != existing_course.get("resources", []) or pdf_changed
        if content_changed:
            # A single-course registration moves only this course's own date;
            # repeated identical registrations are a true no-op.
            course["updated"] = _now_date()
            candidate = copy.deepcopy(catalog)
            candidate["courses"][index] = course
            paths = [
                self.catalog_path,
                self.root / "docs/course-collection/course-resource-manifest.json",
                self.root / "docs/course-collection/course-resource-manifest.md",
                target,
            ]
            backup = self.backup(paths)
            try:
                target.parent.mkdir(parents=True, exist_ok=True)
                tmp = target.with_name(target.name + f".{os.getpid()}.tmp")
                shutil.copyfile(source, tmp)
                os.replace(tmp, target)
                self.write_atomic(self.catalog_path, _dump_catalog(candidate))
                self.run_export()
                if course.get("status") == "published":
                    self.run_textbook_source_check()
            except Exception:
                self.restore(backup, paths)
                raise
        else:
            # A no-op still proves the existing catalog/snapshots pass the same
            # gates, but is read-only and never refreshes any date.
            self.run_export_check()
            if course.get("status") == "published":
                self.run_textbook_source_check()
        detail = self.course_detail(course_id)
        return {
            **detail,
            "pdf": {
                "path": target_relative,
                "url": "/" + target_relative,
                "bytes": target.stat().st_size,
                "sha256": _sha256_bytes(target.read_bytes()),
                "status": resource["status"],
                "resourceId": resource["id"],
            },
        }

    def new_reader(self, payload: dict) -> dict:
        if not isinstance(payload, dict) or not isinstance(payload.get("courseId"), str):
            raise StoreError("缺少课程")
        reader = payload.get("reader") or ""
        title = payload.get("title") or ""
        description = payload.get("description") or ""
        if not SLUG.fullmatch(reader):
            raise StoreError("读本标识只能使用小写字母、数字和连字符")
        if not isinstance(title, str) or not title.strip():
            raise StoreError("读本标题不能为空")
        catalog = self.load_catalog()
        index, course = self._find_course(catalog, payload["courseId"])
        if course is None:
            raise StoreError("未知课程", 404, "COURSE_NOT_FOUND")
        if any(r.get("kind") == "reader" and r.get("reader") == reader for c in catalog.get("courses", []) for r in c.get("resources", [])):
            raise StoreError("读本标识已被使用", 409, "READER_EXISTS")
        if (self.books_dir / f"{reader}.yaml").exists() or (self.chapters_dir / reader).exists():
            raise StoreError("读本文件已存在", 409, "READER_EXISTS")
        if (self.manifests_dir / f"{reader}.yaml").exists():
            raise StoreError("读本清单已存在", 409, "READER_EXISTS")
        has_primary = any(r.get("kind") == "reader" and r.get("primary") for r in course.get("resources", []))
        group_id = (course.get("resource_groups") or [{"id": "main"}])[0]["id"]
        rid = payload.get("resourceId") or f"reader-{reader}"
        if any(r.get("id") == rid for r in course.get("resources", [])):
            rid = f"reader-{reader}-{len(course.get('resources', [])) + 1}"
        resource = {
            "id": rid,
            "group": group_id,
            "kind": "reader",
            "title": title.strip(),
            "description": description.strip(),
            "status": "draft",
            "reader": reader,
        }
        if not has_primary:
            resource["primary"] = True
        book = {
            "name": title.strip(),
            "published": _now_date(),
            "byline": [],
            "credit": "",
            "intro": description.strip(),
            "source": "",
            "links": [],
            "chapters": [],
        }
        manifest = {
            "schema": "course-manifest-v1",
            "course_id": course["id"],
            "course": {
                "title": course.get("title", ""),
                "title_zh": course.get("title", ""),
                "institution": "",
                "code": "",
                "term": "",
                "instructors": [],
            },
            "edition": "待补",
            "sources": [],
            "chapters": [],
        }
        candidate = copy.deepcopy(catalog)
        candidate["courses"][index].setdefault("resources", []).append(resource)
        book_path = self.books_dir / f"{reader}.yaml"
        manifest_path = self.manifests_dir / f"{reader}.yaml"
        chapter_root = self.chapters_dir / reader
        paths = [self.catalog_path, self.root / "docs/course-collection/course-resource-manifest.json", self.root / "docs/course-collection/course-resource-manifest.md", book_path, manifest_path]
        backup = self.backup(paths)
        try:
            self.write_atomic(self.catalog_path, _dump_catalog(candidate))
            self.write_atomic(book_path, _dump_book(book))
            self.write_atomic(manifest_path, _dump_yaml(manifest))
            chapter_root.mkdir(parents=True, exist_ok=True)
            self.run_export()
        except Exception:
            self.restore(backup, paths)
            for created in (book_path, manifest_path):
                created.unlink(missing_ok=True)
            if chapter_root.exists() and not any(chapter_root.iterdir()):
                chapter_root.rmdir()
            raise
        return self.course_detail(course["id"])

    # ---------- chapters ----------
    def _chapter_body_path(self, reader: str, slug: str) -> Path:
        return self.chapters_dir / reader / f"{slug}.md"

    def _find_book_chapter(self, book: dict, slug: str):
        for index, chapter in enumerate(book.get("chapters", [])):
            if chapter.get("slug") == slug:
                return index, chapter
        return None, None

    def _find_manifest_chapter(self, manifest: dict, manifest_id: str):
        for index, chapter in enumerate(manifest.get("chapters", [])):
            if chapter.get("id") == manifest_id:
                return index, chapter
        return None, None

    def chapter_detail(self, reader: str, slug: str) -> dict:
        book = self.load_book(reader)
        if book is None:
            raise StoreError("找不到读本", 404, "BOOK_NOT_FOUND")
        index, chapter = self._find_book_chapter(book, slug)
        if chapter is None:
            raise StoreError("找不到章节", 404, "CHAPTER_NOT_FOUND")
        body_path = self._chapter_body_path(reader, slug)
        body = body_path.read_text(encoding="utf-8") if body_path.is_file() else ""
        manifest = self.load_manifest(reader) or {}
        mc = next((c for c in manifest.get("chapters", []) if c.get("id") == chapter.get("manifest_id")), None)
        catalog = self.load_catalog()
        owner_course, _, owner_resource = self._reader_resource(catalog, reader)
        route = self._reader_route(owner_course, owner_resource) if owner_course and owner_resource else "/courses/"
        return {
            "reader": reader,
            "courseId": owner_course.get("id") if owner_course else "",
            "route": route,
            "slug": slug,
            "title": chapter.get("title", ""),
            "description": chapter.get("description", ""),
            "published": str(chapter.get("published", "")),
            "status": chapter.get("status", "published"),
            "body": body,
            "bodyVersion": _sha256_bytes(body_path.read_bytes()) if body_path.is_file() else "",
            "metaVersion": _sha256_bytes((self.manifests_dir / f"{reader}.yaml").read_bytes()) if (self.manifests_dir / f"{reader}.yaml").is_file() else "",
            "manifest": mc,
            "manifestState": self._manifest_chapter_state(mc),
        }

    def _assert_chapter_versions(self, reader: str, slug: str, body_version: str, meta_version: str) -> None:
        body_path = self._chapter_body_path(reader, slug)
        current_body = _sha256_bytes(body_path.read_bytes()) if body_path.is_file() else ""
        manifest_path = self.manifests_dir / f"{reader}.yaml"
        current_meta = _sha256_bytes(manifest_path.read_bytes()) if manifest_path.is_file() else ""
        if body_version != current_body or meta_version != current_meta:
            raise StoreError("章节或章节清单已被其他程序修改，请重新加载后再保存", 409, "VERSION_CONFLICT")

    def save_chapter(self, payload: dict) -> dict:
        reader = payload.get("reader", "")
        slug = payload.get("slug", "")
        mode = payload.get("mode", "reviewing")
        if mode not in {"draft", "reviewing"}:
            raise StoreError("mode 只能是 draft / reviewing")
        title = (payload.get("title") or "").strip()
        description = (payload.get("description") or "").strip()
        body = payload.get("body")
        if not title or not isinstance(body, str) or not body.strip():
            raise StoreError("章节标题与正文不能为空")
        if not SLUG.fullmatch(reader) or not SLUG.fullmatch(slug):
            raise StoreError("读本或章节标识无效")
        book_path = self.books_dir / f"{reader}.yaml"
        manifest_path = self.manifests_dir / f"{reader}.yaml"
        body_path = self._chapter_body_path(reader, slug)
        if not book_path.is_file() or not manifest_path.is_file():
            raise StoreError("读本或章节清单不存在", 404, "BOOK_NOT_FOUND")
        self._assert_chapter_versions(reader, slug, payload.get("bodyVersion", ""), payload.get("metaVersion", ""))
        book = _read_yaml(book_path)
        _, chapter = self._find_book_chapter(book, slug)
        if chapter is None:
            raise StoreError("找不到章节", 404, "CHAPTER_NOT_FOUND")
        manifest = _read_yaml(manifest_path)
        mc_index, mc = self._find_manifest_chapter(manifest, chapter.get("manifest_id"))
        if mc is None:
            raise StoreError("章节尚未登记到章节清单，不能从此处保存", 422, "CHAPTER_NOT_IN_MANIFEST")
        new_body = body if body.endswith("\n") else body + "\n"
        new_body_bytes = new_body.encode("utf-8")
        sha = _sha256_bytes(new_body_bytes)
        new_book = copy.deepcopy(book)
        _, new_chapter = self._find_book_chapter(new_book, slug)
        new_chapter["title"] = title
        new_chapter["description"] = description
        new_chapter["status"] = mode
        new_manifest = copy.deepcopy(manifest)
        _, new_mc = self._find_manifest_chapter(new_manifest, chapter.get("manifest_id"))
        new_mc["translation"] = {
            **(new_mc.get("translation") or {}),
            "status": "in_review" if mode == "reviewing" else "draft",
            "manuscript_sha256": sha,
        }
        review_state = "in_review" if mode == "reviewing" else "not_reviewed"
        new_mc["review"] = {**({"fidelity": review_state, "mathematics": review_state, "language": review_state})}
        new_mc["publication"] = {**(new_mc.get("publication") or {}), "status": "not_published"}
        paths = [body_path, book_path, manifest_path]
        backup = self.backup(paths)
        try:
            self.write_atomic(body_path, new_body)
            self.write_atomic(book_path, _dump_book(new_book))
            self.write_atomic(manifest_path, _dump_yaml(new_manifest))
            self.run_textbook_source_check()
        except Exception:
            self.restore(backup, paths)
            raise
        return self.chapter_detail(reader, slug)

    def publish_chapter(self, payload: dict) -> dict:
        reader = payload.get("reader", "")
        slug = payload.get("slug", "")
        if not payload.get("confirm_review"):
            raise StoreError("发布前必须确认已完成对照原稿的忠实度、数学与中文复核", 422, "REVIEW_CONFIRM_REQUIRED")
        book_path = self.books_dir / f"{reader}.yaml"
        manifest_path = self.manifests_dir / f"{reader}.yaml"
        body_path = self._chapter_body_path(reader, slug)
        if not book_path.is_file() or not manifest_path.is_file() or not body_path.is_file():
            raise StoreError("章节文件不完整", 404, "CHAPTER_NOT_FOUND")
        self._assert_chapter_versions(reader, slug, payload.get("bodyVersion", ""), payload.get("metaVersion", ""))
        book = _read_yaml(book_path)
        _, chapter = self._find_book_chapter(book, slug)
        if chapter is None:
            raise StoreError("找不到章节", 404, "CHAPTER_NOT_FOUND")
        manifest = _read_yaml(manifest_path)
        _, mc = self._find_manifest_chapter(manifest, chapter.get("manifest_id"))
        if mc is None:
            raise StoreError("章节尚未登记到章节清单", 422, "CHAPTER_NOT_IN_MANIFEST")
        body = body_path.read_bytes().decode("utf-8")
        sha = _sha256_bytes(body.encode("utf-8"))
        # 2.7：不得再用 confirm_review 自填 passed 绕过独立审查。旧课只有正文仍等于
        # legacy 基线时才能沿用兼容；新/改正文必须有绑定当前哈希的 course-quality-v1。
        q_errors, _, _ = validate_publication_gate(
            self.root, manifest, reader, {mc["id"]: sha},
            require_publish_ready=True, target_chapter=mc["id"],
        )
        if q_errors:
            code = "PILOT_APPROVAL_REQUIRED" if any("首门试点" in e for e in q_errors) else "QUALITY_GATE_FAILED"
            raise StoreError("2.7 课程质量门禁未通过：" + "；".join(q_errors[:8]), 422, code)
        new_book = copy.deepcopy(book)
        _, new_chapter = self._find_book_chapter(new_book, slug)
        new_chapter["status"] = "published"
        new_chapter.setdefault("published", _now_date())
        new_manifest = copy.deepcopy(manifest)
        _, new_mc = self._find_manifest_chapter(new_manifest, chapter.get("manifest_id"))
        new_mc["translation"] = {**(new_mc.get("translation") or {}), "status": "approved", "manuscript_sha256": sha}
        new_mc["review"] = {"fidelity": "passed", "mathematics": "passed", "language": "passed"}
        new_mc["publication"] = {**(new_mc.get("publication") or {}), "status": "published"}
        paths = [book_path, manifest_path]
        backup = self.backup(paths)
        try:
            self.write_atomic(book_path, _dump_book(new_book))
            self.write_atomic(manifest_path, _dump_yaml(new_manifest))
            self.run_textbook_source_check()
        except Exception:
            self.restore(backup, paths)
            raise
        return self.chapter_detail(reader, slug)

    def new_chapter(self, payload: dict) -> dict:
        reader = payload.get("reader", "")
        slug = (payload.get("slug") or "").strip()
        title = (payload.get("title") or "").strip()
        description = (payload.get("description") or "").strip()
        body = payload.get("body")
        if not SLUG.fullmatch(reader) or not SLUG.fullmatch(slug):
            raise StoreError("读本或章节标识只能使用小写字母、数字和连字符")
        if not title or not isinstance(body, str) or not body.strip():
            raise StoreError("章节标题与正文不能为空")
        book_path = self.books_dir / f"{reader}.yaml"
        manifest_path = self.manifests_dir / f"{reader}.yaml"
        body_path = self._chapter_body_path(reader, slug)
        if not book_path.is_file() or not manifest_path.is_file():
            raise StoreError("读本或章节清单不存在", 404, "BOOK_NOT_FOUND")
        if body_path.exists():
            raise StoreError("章节文件已存在", 409, "CHAPTER_EXISTS")
        book = _read_yaml(book_path)
        if any(c.get("slug") == slug for c in book.get("chapters", [])):
            raise StoreError("章节 slug 已存在", 409, "CHAPTER_EXISTS")
        manifest = _read_yaml(manifest_path)
        sources = manifest.get("sources") or []
        if not sources:
            raise StoreError("该读本还没有来源记录。请先用 CourseForge 补齐 sources 后再新增章节。", 422, "SOURCES_REQUIRED")
        source_id = payload.get("sourceId") or sources[0].get("id")
        if not any(s.get("id") == source_id for s in sources):
            raise StoreError("sourceId 不存在", 422, "SOURCE_UNKNOWN")
        numbers = []
        for c in manifest.get("chapters", []):
            m = re.match(r"^\d+$", str(c.get("original_number", "")))
            if m:
                numbers.append(int(m.group(0)))
        next_number = str(max(numbers, default=0) + 1)
        new_body = body if body.endswith("\n") else body + "\n"
        sha = _sha256_bytes(new_body.encode("utf-8"))
        new_book = copy.deepcopy(book)
        new_book.setdefault("chapters", []).append(
            {
                "slug": slug,
                "manifest_id": slug,
                "status": "draft",
                "published": _now_date(),
                "title": title,
                "description": description,
            }
        )
        new_manifest = copy.deepcopy(manifest)
        new_manifest.setdefault("chapters", []).append(
            {
                "id": slug,
                "kind": "lesson",
                "original_number": next_number,
                "original_title": title,
                "source_id": source_id,
                "source_locator": "",
                "source_url": "",
                "translation": {"status": "draft", "manuscript_sha256": sha},
                "review": {"fidelity": "not_reviewed", "mathematics": "not_reviewed", "language": "not_reviewed"},
                "publication": {"status": "not_published"},
            }
        )
        paths = [body_path, book_path, manifest_path]
        backup = self.backup([book_path, manifest_path])
        try:
            self.write_atomic(body_path, new_body)
            self.write_atomic(book_path, _dump_book(new_book))
            self.write_atomic(manifest_path, _dump_yaml(new_manifest))
            self.run_textbook_source_check()
        except Exception:
            self.restore(backup, [book_path, manifest_path])
            if body_path.exists():
                body_path.unlink()
            if (body_path.parent).exists() and not any(body_path.parent.iterdir()):
                body_path.parent.rmdir()
            raise
        return self.chapter_detail(reader, slug)
