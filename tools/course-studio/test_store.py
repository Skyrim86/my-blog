"""Course Studio 数据层测试：在临时副本上走真实文件、真实门禁与回滚。"""
from __future__ import annotations

import shutil
import tempfile
import unittest
from pathlib import Path

import yaml

from studio_store import StoreError, StudioStore

REPO = Path(__file__).resolve().parents[2]
COPY_DIRS = ("course-chapters",)
COPY_FILES = (
    "data/course-catalog.yaml",
    "tools/course-catalog/export_manifest.py",
    "tools/course-catalog/check_textbooks.py",
    "scripts/check-textbooks.mjs",
)
COPY_GLOBS = (
    "data/textbooks/*.yaml",
    "docs/course-collection/manifests/*.yaml",
)


class StudioStoreTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="course-studio-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "repo"
        for relative in COPY_DIRS:
            shutil.copytree(REPO / relative, self.root / relative)
        for relative in COPY_FILES:
            target = self.root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(REPO / relative, target)
        # 夹具跟着仓库当前课程库走：有几门在架课程就复制几份读本与清单。
        for pattern in COPY_GLOBS:
            for source in sorted(REPO.glob(pattern)):
                target = self.root / source.relative_to(REPO)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, target)
        catalog = yaml.safe_load((self.root / "data/course-catalog.yaml").read_text(encoding="utf-8"))
        for course in catalog.get("courses", []):
            for resource in course.get("resources", []):
                url = resource.get("url", "")
                if resource.get("kind") == "download" and url.startswith("/"):
                    placeholder = self.root / "static" / url.lstrip("/")
                    placeholder.parent.mkdir(parents=True, exist_ok=True)
                    placeholder.write_bytes(b"%PDF-1.4\n% test fixture\n")
        self.store = StudioStore(self.root, self.root / ".course-studio")

    def course_summary(self, course_id="regression-analysis"):
        return next(course for course in self.store.overview()["courses"] if course["id"] == course_id)

    def test_overview_detail_and_chapter_versions(self):
        overview = self.store.overview()
        self.assertGreaterEqual(len(overview["courses"]), 1)
        self.assertEqual(self.course_summary()["publishedChapters"], 4)
        detail = self.store.course_detail("regression-analysis")
        reader = detail["readers"][0]
        self.assertEqual(reader["reader"], "regression-analysis")
        self.assertEqual(len(reader["chapters"]), 4)
        self.assertTrue(reader["primary"])
        chapter = self.store.chapter_detail("regression-analysis", "lesson-03")
        self.assertIn("## 概述", chapter["body"])
        self.assertEqual(len(chapter["bodyVersion"]), 64)
        self.assertEqual(len(chapter["metaVersion"]), 64)
        self.assertEqual(chapter["route"], "/courses/regression-analysis/")

    def test_save_course_writes_catalog_snapshot_and_checks_version(self):
        detail = self.store.course_detail("regression-analysis")
        course = detail["course"]
        course["intro"] = course["intro"] + "（测试修改）"
        saved = self.store.save_course({"expected_version": detail["version"], "course": course})
        self.assertIn("（测试修改）", saved["course"]["intro"])
        self.assertNotEqual(saved["version"], detail["version"])
        snapshot = (self.root / "docs/course-collection/course-resource-manifest.md").read_text(encoding="utf-8")
        self.assertIn("（测试修改）", snapshot)
        with self.assertRaises(StoreError) as caught:
            self.store.save_course({"expected_version": detail["version"], "course": course})
        self.assertEqual(caught.exception.code, "VERSION_CONFLICT")

    def test_save_chapter_invalidates_review_and_publish_restores_it(self):
        original = self.store.chapter_detail("regression-analysis", "lesson-03")
        changed_body = original["body"] + "\n\n本段用于测试保存与发布流程。\n"
        saved = self.store.save_chapter({
            "reader": "regression-analysis", "slug": "lesson-03",
            "title": original["title"], "description": original["description"],
            "body": changed_body, "mode": "reviewing",
            "bodyVersion": original["bodyVersion"], "metaVersion": original["metaVersion"],
        })
        self.assertEqual(saved["status"], "reviewing")
        self.assertEqual(saved["manifestState"]["translation"], "in_review")
        self.assertEqual(saved["manifestState"]["publication"], "not_published")
        self.assertEqual(self.course_summary()["publishedChapters"], 3)
        # A stale pre-save version must be rejected.
        with self.assertRaises(StoreError) as caught:
            self.store.save_chapter({
                "reader": "regression-analysis", "slug": "lesson-03",
                "title": original["title"], "description": original["description"],
                "body": changed_body, "mode": "reviewing",
                "bodyVersion": original["bodyVersion"], "metaVersion": original["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "VERSION_CONFLICT")
        published = self.store.publish_chapter({
            "reader": "regression-analysis", "slug": "lesson-03", "confirm_review": True,
            "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
        })
        self.assertEqual(published["status"], "published")
        self.assertEqual(published["manifestState"]["translation"], "approved")
        self.assertEqual(published["manifestState"]["publication"], "published")
        self.assertEqual(published["manifestState"]["review"], {"fidelity": "passed", "mathematics": "passed", "language": "passed"})
        self.assertEqual(self.course_summary()["publishedChapters"], 4)
        manifest = self.store.load_manifest("regression-analysis")
        chapter = next(c for c in manifest["chapters"] if c["id"] == "lesson-03")
        self.assertEqual(chapter["translation"]["manuscript_sha256"], published["bodyVersion"])

    def test_publish_requires_review_confirmation(self):
        chapter = self.store.chapter_detail("regression-analysis", "lesson-03")
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-03",
                "confirm_review": False,
                "bodyVersion": chapter["bodyVersion"], "metaVersion": chapter["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "REVIEW_CONFIRM_REQUIRED")

    def test_new_course_and_new_reader_are_drafts_and_do_not_leak_public(self):
        created = self.store.new_course({"id": "demo-course", "title": "演示课程", "subject": "statistics", "intro": "较短说明。"})
        self.assertEqual(created["course"]["status"], "draft")
        self.assertEqual(created["course"]["resources"], [])
        with self.assertRaises(StoreError) as caught:
            self.store.new_chapter({"reader": "demo-course-notes", "slug": "ch-1", "title": "一", "body": "正文"})
        self.assertEqual(caught.exception.code, "BOOK_NOT_FOUND")
        detail = self.store.new_reader({"courseId": "demo-course", "reader": "demo-notes", "title": "演示读本", "description": "说明。"})
        self.assertTrue((self.root / "data/textbooks/demo-notes.yaml").is_file())
        self.assertTrue((self.root / "docs/course-collection/manifests/demo-notes.yaml").is_file())
        reader = detail["readers"][0]
        self.assertEqual(reader["resourceStatus"], "draft")
        self.assertTrue(reader["primary"])
        self.assertEqual(reader["sourceCount"], 0)
        with self.assertRaises(StoreError) as caught:
            self.store.new_chapter({"reader": "demo-notes", "slug": "ch-1", "title": "一", "body": "正文"})
        self.assertEqual(caught.exception.code, "SOURCES_REQUIRED")
        # A draft resource is not public, and trying to publish the incomplete reader is blocked.
        course = detail["course"]
        course["resources"][0]["status"] = "published"
        course["status"] = "published"
        with self.assertRaises(StoreError) as caught:
            self.store.save_course({"expected_version": detail["version"], "course": course})
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        rolled = self.store.course_detail("demo-course")
        self.assertEqual(rolled["course"]["status"], "draft")
        self.assertEqual(rolled["course"]["resources"][0]["status"], "draft")

    def test_new_chapter_uses_existing_manifest_source_and_publishes(self):
        created = self.store.new_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "title": "测试新章",
            "description": "测试用新章节。", "body": "## 测试新章\n\n这是新增的测试正文。\n",
        })
        self.assertEqual(created["status"], "draft")
        manifest = self.store.load_manifest("regression-analysis")
        mc = next(c for c in manifest["chapters"] if c["id"] == "lesson-test")
        self.assertEqual(mc["translation"]["status"], "draft")
        # Draft chapters are not counted or published.
        self.assertEqual(self.course_summary()["publishedChapters"], 4)
        saved = self.store.save_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "title": "测试新章",
            "description": created["description"], "body": created["body"], "mode": "reviewing",
            "bodyVersion": created["bodyVersion"], "metaVersion": created["metaVersion"],
        })
        published = self.store.publish_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
            "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
        })
        self.assertEqual(published["status"], "published")
        self.assertEqual(self.course_summary()["publishedChapters"], 5)

    def test_register_pdf_replaces_download_and_can_unpublish_it(self):
        source = Path(self.temp.name) / "built.pdf"
        source.write_bytes(b"%PDF-1.7\n" + b"built pdf payload " * 200)
        detail = self.store.register_pdf(
            {
                "courseId": "regression-analysis",
                "pdfPath": str(source),
                "title": "回归分析读本 PDF · 测试构建",
                "description": "更新后的下载说明。",
                "publish": True,
            }
        )
        self.assertEqual(detail["pdf"]["url"], "/downloads/courses/regression-analysis-notes.pdf")
        self.assertEqual(detail["pdf"]["status"], "published")
        self.assertTrue(detail["pdf"]["sha256"])
        resource = next(r for r in detail["course"]["resources"] if r["id"] == detail["pdf"]["resourceId"])
        self.assertEqual(resource["title"], "回归分析读本 PDF · 测试构建")
        self.assertEqual(resource["status"], "published")
        target = self.root / "static/downloads/courses/regression-analysis-notes.pdf"
        self.assertEqual(target.read_bytes(), source.read_bytes())
        snapshot = (self.root / "docs/course-collection/course-resource-manifest.md").read_text(encoding="utf-8")
        self.assertIn("测试构建", snapshot)
        after = self.store.register_pdf(
            {
                "courseId": "regression-analysis",
                "pdfPath": str(source),
                "publish": False,
            }
        )
        self.assertEqual(after["pdf"]["status"], "reviewing")
        # A second registration without an explicit title keeps the previous title.
        resource = next(r for r in after["course"]["resources"] if r["id"] == after["pdf"]["resourceId"])
        self.assertEqual(resource["title"], "回归分析读本 PDF · 测试构建")


if __name__ == "__main__":
    unittest.main(verbosity=2)
