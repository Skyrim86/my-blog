#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""阅读器 PDF 下载链接回归测试（ITERLIGHT 2.3）。

缺陷：reader-search.html 用 `partialCached "reading-controls.html" .` 缓存阅读控件，
却没有按课程区分缓存键。Hugo 的 partialCached 只按「模板名 + variants」缓存，于是首个
渲染课程的 Aa 面板 HTML（含 PDF href）会被所有课程章节复用；多 worker 渲染时哪个课程
先渲染并不固定，线上就会出现任一门课程的下载链接串到另一门。

本测试不写死课程 id：
  1. RealSiteReaderPdfTest：对当前仓库跑一次生产构建到临时目录，按
     data/course-catalog.yaml 与 data/textbooks/*.yaml 的 published 状态推导每个公开
     页面应有的 PDF href，逐页核对 Aa 面板（reading-pdf）、课程页主按钮，以及全站所有
     课程 PDF 链接与目标文件。
  2. FixtureReaderPdfTest：用仓库里真实的两支 partial 构建最小 Hugo 站点，覆盖未来新增
     课程、无 published download、只有 draft/reviewing download、目录外课程、
     多个 download（仅首个 published 生效）等情形，确保没有跨课程回退。

用法（仓库根目录）：
  python -X utf8 tools/course-catalog/test_reader_pdf.py

依赖：Python 3.11+、PyYAML、PATH 上的 Hugo（仓库钉 0.165.0 extended）。
本文件是独立针对性回归测试；不改三处校验登记清单，也不修改任何内容/数据文件。
"""
from __future__ import annotations

import html
import os
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit

import yaml

ROOT = Path(__file__).resolve().parents[2]

ANCHOR_RE = re.compile(r"<a\b([^>]*)>", re.IGNORECASE)
ATTR_RE = re.compile(
    r"""([A-Za-z_:][-A-Za-z0-9_:.]*)"""
    r"""(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?"""
)
SCRIPT_STYLE_RE = re.compile(r"<(script|style)\b[^>]*>.*?</\1\s*>", re.IGNORECASE | re.DOTALL)


def load_yaml(path: Path):
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def run_hugo(root: Path, destination: Path) -> None:
    """用生产口径（--minify）在临时目录构建，不覆盖仓库的 public/。"""
    env = dict(os.environ)
    proc = subprocess.run(
        [
            "hugo",
            "--minify",
            "--cleanDestinationDir",
            "--destination",
            str(destination),
        ],
        cwd=str(root),
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if proc.returncode != 0:
        raise AssertionError(
            f"Hugo 构建失败（{root}，exit {proc.returncode}）：\n"
            f"{proc.stdout}\n{proc.stderr}"
        )


def base_url_prefix(root: Path) -> str:
    text = (root / "hugo.toml").read_text(encoding="utf-8")
    m = re.search(r"""^\s*baseURL\s*=\s*['"]([^'"]+)['"]""", text, re.MULTILINE)
    if not m:
        raise AssertionError(f"{root / 'hugo.toml'} 缺少 baseURL")
    return urlsplit(m.group(1)).path.rstrip("/")


def anchors(page_html: str) -> list[dict[str, str]]:
    cleaned = SCRIPT_STYLE_RE.sub("", page_html)
    out: list[dict[str, str]] = []
    for match in ANCHOR_RE.finditer(cleaned):
        attrs: dict[str, str] = {}
        for attr in ATTR_RE.finditer(match.group(1)):
            value = next((g for g in attr.groups()[1:] if g is not None), "")
            attrs[attr.group(1).lower()] = html.unescape(value)
        out.append(attrs)
    return out


def is_reading_pdf(anchor: dict[str, str]) -> bool:
    return (
        "reading-pdf" in anchor.get("class", "").split()
        or "data-pdf-download" in anchor
    )


def is_course_pdf_href(href: str, prefix: str) -> bool:
    path = href.split("#", 1)[0].split("?", 1)[0]
    if prefix and (path == prefix or path.startswith(prefix + "/")):
        path = path[len(prefix) :]
    return path.startswith("/downloads/courses/")


def target_relative(href: str, prefix: str) -> str:
    path = href.split("#", 1)[0].split("?", 1)[0]
    if prefix and path.startswith(prefix + "/"):
        path = path[len(prefix) :]
    return path.lstrip("/")


def expected_site_pages(catalog: dict, root: Path, prefix: str):
    """从当前统一元数据推导公开页面 → 应有 PDF href（没有则 None）。"""
    pages: dict[str, dict] = {}
    courses: list[tuple[str, str | None]] = []
    for course in catalog.get("courses", []) or []:
        if course.get("status") != "published":
            continue
        resources = course.get("resources", []) or []
        download = next(
            (
                r
                for r in resources
                if r.get("kind") == "download" and r.get("status") == "published"
            ),
            None,
        )
        expected_href = prefix + download["url"] if download else None
        courses.append((course["id"], expected_href))
        pages[f"courses/{course['id']}/index.html"] = {
            "course": course["id"],
            "kind": "home",
            "href": expected_href,
        }
        for resource in resources:
            if resource.get("kind") != "reader" or resource.get("status") != "published":
                continue
            reader = resource["reader"]
            book_path = root / "data" / "textbooks" / f"{reader}.yaml"
            if not book_path.is_file():
                raise AssertionError(f"缺少读本元数据：{book_path}")
            book = load_yaml(book_path) or {}
            for chapter in book.get("chapters", []) or []:
                if chapter.get("status") != "published":
                    continue
                slug = chapter["slug"]
                if resource.get("primary"):
                    rel = f"courses/{course['id']}/{slug}/index.html"
                else:
                    rel = f"courses/{course['id']}/read/{reader}/{slug}/index.html"
                pages[rel] = {
                    "course": course["id"],
                    "kind": "chapter",
                    "reader": reader,
                    "slug": slug,
                    "href": expected_href,
                }
    return pages, courses


class RealSiteReaderPdfTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp = tempfile.TemporaryDirectory(prefix="reader-pdf-real-")
        cls.addClassCleanup(cls._tmp.cleanup)
        cls.out = Path(cls._tmp.name) / "public"
        run_hugo(ROOT, cls.out)
        catalog = load_yaml(ROOT / "data" / "course-catalog.yaml")
        cls.prefix = base_url_prefix(ROOT)
        cls.expected, cls.courses = expected_site_pages(catalog, ROOT, cls.prefix)

    def test_published_chapters_show_own_course_pdf_in_reading_panel(self):
        errors: list[str] = []
        chapters = 0
        for rel, info in sorted(self.expected.items()):
            if info["kind"] != "chapter":
                continue
            chapters += 1
            page = self.out / rel
            if not page.is_file():
                errors.append(f"{rel}: 缺少公开章节页面")
                continue
            found = [a for a in anchors(page.read_text(encoding="utf-8")) if is_reading_pdf(a)]
            if info["href"] is None:
                if found:
                    errors.append(
                        f"{rel}: 课程无 published download，Aa 面板却输出 "
                        f"{[a.get('href') for a in found]}"
                    )
                continue
            if len(found) != 1:
                errors.append(
                    f"{rel}: Aa 面板 PDF 链接应恰好 1 条，实际 {len(found)} 条："
                    f"{[a.get('href') for a in found]}"
                )
                continue
            href = found[0].get("href", "")
            if href != info["href"]:
                errors.append(
                    f"{rel}: Aa 面板 href={href!r}，应为 {info['href']!r}（课程 {info['course']}）"
                )
            if "download" not in found[0]:
                errors.append(f"{rel}: Aa 面板 PDF 链接缺少 download 属性")
            target = target_relative(info["href"], self.prefix)
            if not (self.out / target).is_file():
                errors.append(f"{rel}: 下载目标文件不存在：{info['href']} → {target}")
        self.assertGreater(chapters, 0, "没有发现任何已发布章节页——数据或页面生成异常")
        self.assertFalse(errors, "\n".join(errors))
        print(f"  ✓ 真实站点 Aa 面板：{chapters} 个公开章节页逐一核对通过")

    def test_course_home_main_download_matches_own_course_pdf(self):
        errors: list[str] = []
        homes = 0
        for rel, info in sorted(self.expected.items()):
            if info["kind"] != "home":
                continue
            homes += 1
            page = self.out / rel
            if not page.is_file():
                errors.append(f"{rel}: 缺少公开课程页")
                continue
            found = [
                a
                for a in anchors(page.read_text(encoding="utf-8"))
                if is_course_pdf_href(a.get("href", ""), self.prefix)
            ]
            if info["href"] is None:
                if found:
                    errors.append(
                        f"{rel}: 课程无 published download，课程页却输出 "
                        f"{[a.get('href') for a in found]}"
                    )
                continue
            if len(found) != 1:
                errors.append(
                    f"{rel}: 课程页 PDF 下载按钮应恰好 1 条，实际 {len(found)} 条："
                    f"{[a.get('href') for a in found]}"
                )
            elif found[0].get("href") != info["href"]:
                errors.append(
                    f"{rel}: 课程页 PDF href={found[0].get('href')!r}，应为 {info['href']!r}"
                )
        self.assertGreater(homes, 0, "没有发现任何已发布课程页")
        self.assertFalse(errors, "\n".join(errors))
        print(f"  ✓ 真实站点课程页：{homes} 个课程页主下载按钮逐一核对通过")

    def test_every_site_course_pdf_link_is_owned_and_target_exists(self):
        errors: list[str] = []
        expected_by_course = {info["course"]: info["href"] for info in self.expected.values()}
        total_links = 0
        pages_scanned = 0
        for page in sorted(self.out.rglob("*.html")):
            rel = page.relative_to(self.out).as_posix()
            pages_scanned += 1
            text = page.read_text(encoding="utf-8")
            if "/downloads/courses/" not in text:
                continue
            for anchor in anchors(text):
                href = anchor.get("href", "")
                if not is_course_pdf_href(href, self.prefix):
                    continue
                total_links += 1
                match = re.match(r"courses/([^/]+)/", rel)
                owner = match.group(1) if match else None
                if owner is None:
                    errors.append(f"{rel}: 非课程页面出现课程 PDF 链接 {href}")
                    continue
                expected = expected_by_course.get(owner)
                if expected is None:
                    errors.append(
                        f"{rel}: 课程 {owner} 没有 published download，却出现链接 {href}"
                    )
                    continue
                if href != expected:
                    errors.append(
                        f"{rel}: 课程 {owner} 的 PDF 链接为 {href}，应为 {expected}"
                    )
                target = target_relative(href, self.prefix)
                if not (self.out / target).is_file():
                    errors.append(f"{rel}: 下载目标不存在：{href} → {target}")
        self.assertGreater(total_links, 0, "构建产物没有任何课程 PDF 链接")
        self.assertFalse(errors, "\n".join(errors))
        print(
            f"  ✓ 全站 PDF 链接核对：扫描 {pages_scanned} 个 HTML，{total_links} 条课程 PDF "
            "链接均属于所在课程、指向对应构建产物文件"
        )
        for course_id, href in self.courses:
            print(f"    · {course_id} → {href or '（无 published download，不显示链接）'}")


FIXTURE_PDF_URLS = {
    "alpha": "/downloads/courses/alpha-notes.pdf",
    "beta": "/downloads/courses/beta-notes.pdf",
    "epsilon": "/downloads/courses/epsilon-notes.pdf",
    "gamma": None,
    "delta": None,
    "no-such-course": None,
}

FIXTURE_PAGES = {
    "alpha-a": "alpha",
    "alpha-b": "alpha",
    "beta-a": "beta",
    "epsilon-a": "epsilon",
    "gamma-a": "gamma",
    "delta-a": "delta",
    "unknown-a": "no-such-course",
}


class FixtureReaderPdfTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls._tmp = tempfile.TemporaryDirectory(prefix="reader-pdf-fixture-")
        cls.addClassCleanup(cls._tmp.cleanup)
        root = Path(cls._tmp.name) / "site"
        partials = root / "layouts" / "_partials"
        partials.mkdir(parents=True)
        (root / "layouts" / "_default").mkdir(parents=True)
        (root / "assets" / "js").mkdir(parents=True)
        (root / "data" / "textbooks").mkdir(parents=True)
        (root / "content").mkdir(parents=True)

        # 被测的正是仓库当前模板：直接复制，不在夹具里另写一份逻辑。
        for name in ("reader-search.html", "reading-controls.html"):
            shutil.copyfile(ROOT / "layouts" / "_partials" / name, partials / name)
        # 仅替换与本回归无关的外部依赖：搜索索引与 reader.js。
        (partials / "book-search-index.html").write_text('{{- return "" -}}\n', encoding="utf-8")
        (root / "layouts" / "_default" / "single.html").write_text(
            '{{ partial "reader-search.html" . }}\n', encoding="utf-8"
        )
        (root / "assets" / "js" / "reader.js").write_text(
            "console.log('reader-pdf fixture');\n", encoding="utf-8"
        )
        (root / "hugo.toml").write_text(
            "baseURL = 'https://example.test/my-blog/'\n"
            "title = 'reader-pdf fixture'\n",
            encoding="utf-8",
        )
        catalog = {
            "schema_version": 2,
            "courses": [
                {
                    "id": cid,
                    "status": "published",
                    "resources": resources,
                }
                for cid, resources in {
                    "alpha": [
                        {
                            "id": "alpha-notes",
                            "kind": "download",
                            "status": "published",
                            "url": FIXTURE_PDF_URLS["alpha"],
                        }
                    ],
                    "beta": [
                        {
                            "id": "beta-notes",
                            "kind": "download",
                            "status": "published",
                            "url": FIXTURE_PDF_URLS["beta"],
                        }
                    ],
                    "gamma": [
                        {
                            "id": "gamma-notes",
                            "kind": "download",
                            "status": "reviewing",
                            "url": "/downloads/courses/gamma-notes.pdf",
                        }
                    ],
                    "delta": [],
                    "epsilon": [
                        {
                            "id": "epsilon-old",
                            "kind": "download",
                            "status": "draft",
                            "url": "/downloads/courses/epsilon-old.pdf",
                        },
                        {
                            "id": "epsilon-notes",
                            "kind": "download",
                            "status": "published",
                            "url": FIXTURE_PDF_URLS["epsilon"],
                        },
                        {
                            "id": "epsilon-second",
                            "kind": "download",
                            "status": "published",
                            "url": "/downloads/courses/epsilon-second.pdf",
                        },
                    ],
                }.items()
            ],
        }
        (root / "data" / "course-catalog.yaml").write_text(
            yaml.safe_dump(catalog, allow_unicode=True, sort_keys=False), encoding="utf-8"
        )
        for reader in FIXTURE_PDF_URLS:
            (root / "data" / "textbooks" / f"{reader}.yaml").write_text(
                yaml.safe_dump(
                    {"name": reader, "published": "2026-12-22", "chapters": []},
                    allow_unicode=True,
                    sort_keys=False,
                ),
                encoding="utf-8",
            )
        for page, course_id in FIXTURE_PAGES.items():
            (root / "content" / f"{page}.md").write_text(
                "---\n"
                f"title: {page}\n"
                f"courseId: {course_id}\n"
                f"readerId: {course_id}\n"
                "---\n"
                "fixture\n",
                encoding="utf-8",
            )

        cls.prefix = base_url_prefix(root)
        cls.out = Path(cls._tmp.name) / "public"
        run_hugo(root, cls.out)
        cls.expected = {
            page: (
                None
                if FIXTURE_PDF_URLS[course_id] is None
                else cls.prefix + FIXTURE_PDF_URLS[course_id]
            )
            for page, course_id in FIXTURE_PAGES.items()
        }

    def test_future_courses_without_published_download_do_not_leak_or_fallback(self):
        errors: list[str] = []
        for page, expected in sorted(self.expected.items()):
            path = self.out / page / "index.html"
            if not path.is_file():
                errors.append(f"{page}: 夹具页面未生成")
                continue
            text = path.read_text(encoding="utf-8")
            if 'id=reading-panel' not in text and 'id="reading-panel"' not in text:
                errors.append(f"{page}: 阅读设置面板未渲染")
                continue
            all_anchors = anchors(text)
            pdf_links = [
                a for a in all_anchors if is_course_pdf_href(a.get("href", ""), self.prefix)
            ]
            controls = [a for a in pdf_links if is_reading_pdf(a)]
            if len(controls) != len(pdf_links):
                errors.append(
                    f"{page}: 阅读控件之外出现课程 PDF 链接："
                    f"{[a.get('href') for a in pdf_links if a not in controls]}"
                )
            if expected is None:
                if pdf_links:
                    errors.append(
                        f"{page}: 不应输出 PDF 链接，实际 {[a.get('href') for a in pdf_links]}"
                    )
                continue
            if len(controls) != 1:
                errors.append(
                    f"{page}: 应恰好 1 条 Aa 面板 PDF 链接，实际 {len(controls)} 条："
                    f"{[a.get('href') for a in controls]}"
                )
                continue
            href = controls[0].get("href", "")
            if href != expected:
                errors.append(f"{page}: href={href!r}，应为 {expected!r}")
            if "download" not in controls[0]:
                errors.append(f"{page}: PDF 链接缺少 download 属性")
        self.assertFalse(errors, "\n".join(errors))
        print(
            f"  ✓ 夹具（{len(self.expected)} 页 / 未来课程、无 PDF、仅有未发布 PDF、目录外课程）："
            "各页只显示本课程首个 published download，无链接时不回退"
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
