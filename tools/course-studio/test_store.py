"""Course Studio 数据层测试：在临时副本上走真实文件、真实门禁与回滚。"""
from __future__ import annotations

import hashlib
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

import yaml

import server
import quality_gate as qg
from studio_store import StoreError, StudioStore

REPO = Path(__file__).resolve().parents[2]
COPY_DIRS = ("course-chapters",)
COPY_FILES = (
    "data/course-catalog.yaml",
    "docs/course-collection/legacy-publication-baseline.yaml",
    "tools/course-catalog/export_manifest.py",
    "tools/course-catalog/check_textbooks.py",
    "tools/course-catalog/quality_gate.py",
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

    def _install_quality_evidence(self, chapter_id, body_sha, *, approval=False):
        reviews = self.root / "docs/course-collection/reviews"
        reviews.mkdir(parents=True, exist_ok=True)
        report = reviews / f"{chapter_id}-review.md"
        report.write_text("# 独立审查\n\n完整三方向、逐节覆盖，无未解决实质问题。\n", encoding="utf-8")
        book_report = reviews / "book-review.md"
        book_report.write_text("# 全书终审\n\n一致。\n", encoding="utf-8")
        tech = reviews / "technical-checks.txt"
        tech.write_text("static gate passed\n", encoding="utf-8")
        artifacts = reviews / "artifacts"
        artifacts.mkdir(parents=True, exist_ok=True)
        pdf = artifacts / "book.pdf"; pdf.write_bytes(b"%PDF-1.4\nfixture pdf\n")
        html = artifacts / "book.html"; html.write_text("<!doctype html><title>fixture</title>\n", encoding="utf-8")
        source_zip = artifacts / "source.zip"; source_zip.write_bytes(b"PK\x05\x06" + b"\x00" * 18)
        # The temp copy gets its own fixture policy; the real my-blog policy is never changed by tests.
        policy = {
            "schema": qg.POLICY_SCHEMA, "policy_version": 1, "regime": "test_fixture",
            "require_owner_approval": True, "approval_kind": "pilot_publication",
            "pilots": {"regression-analysis": {
                "course_id": "regression-analysis", "registered_units": 18,
                "allowed_publish_units": [chapter_id],
                "approval_file": "docs/course-collection/approvals/regression-analysis-pilot.yaml",
                "require_full_reviews": True,
                "required_technical_checks": ["static-gate"],
                "required_deliverable_kinds": ["pdf", "html", "source"],
                "required_coverage": {chapter_id: [{"id": "sec-1", "label": "fixture section", "allow_not_applicable": False}]},
            }},
        }
        (self.root / "docs/course-collection/quality-policy.yaml").write_text(
            yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")
        manifest = self.store.load_manifest("regression-analysis")
        mc = next(c for c in manifest["chapters"] if c["id"] == chapter_id)
        source = manifest["sources"][0]
        cand = body_sha
        locator = mc.get("source_locator") or "stat501/Lesson01.html"
        member_sha = "b2c631a5de59a9f2a56ee46979d4bda6020db8862d270f78a942f07610749ad0"
        assets = []
        content_digest = qg.chapter_content_sha256(chapter_id, cand, locator, member_sha, assets)
        ev = {
            "schema": qg.SCHEMA, "course_id": "regression-analysis",
            "reader_id": "regression-analysis", "candidate_version": "2.7.0-test",
            "captured_at": "2026-12-23", "producer": "lead", "pilot": True,
            "source": {
                "id": source["id"], "archive_sha256": source["sha256"],
                "license": source["rights"]["license"], "license_url": source["rights"].get("license_url", ""),
            },
            "chapters": {
                chapter_id: {
                    "candidate_sha256": cand,
                    "source_locator": locator, "source_sha256": member_sha,
                    "assets": assets, "chapter_content_sha256": content_digest,
                    "coverage_complete": True,
                    "coverage": [{"section_id": "sec-1", "source_locator": "Lesson01.html#1.1",
                                  "candidate_locator": "1.1", "status": "covered", "evidence": "逐节对照。"}],
                    "reviews": {direction: {
                        "status": "passed", "reviewer": "independent-reviewer",
                        "reviewed_at": "2026-12-23T10:00:00+08:00",
                        "scope": "full_chapter", "candidate_sha256": cand,
                        "candidate_content_sha256": content_digest,
                        "report": f"docs/course-collection/reviews/{chapter_id}-review.md",
                        "report_sha256": hashlib.sha256(report.read_bytes()).hexdigest(),
                    } for direction in qg.DIRECTIONS},
                    "issues": [],
                }
            },
            "book_review": {
                "status": "passed", "reviewer": "independent-book-reviewer",
                "reviewed_at": "2026-12-23T11:00:00+08:00",
                "report": "docs/course-collection/reviews/book-review.md",
                "report_sha256": hashlib.sha256(book_report.read_bytes()).hexdigest(),
            },
            "technical_checks": [{
                "id": "static-gate", "command": "python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math",
                "status": "passed", "checked_at": "2026-12-23T10:30:00+08:00",
                "evidence": "docs/course-collection/reviews/technical-checks.txt",
                "sha256": hashlib.sha256(tech.read_bytes()).hexdigest(),
            }],
            "deliverables": [
                {"kind": "pdf", "path": "docs/course-collection/reviews/artifacts/book.pdf", "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest()},
                {"kind": "html", "path": "docs/course-collection/reviews/artifacts/book.html", "sha256": hashlib.sha256(html.read_bytes()).hexdigest()},
                {"kind": "source", "path": "docs/course-collection/reviews/artifacts/source.zip", "sha256": hashlib.sha256(source_zip.read_bytes()).hexdigest()},
            ],
        }
        bundle = qg.candidate_bundle_sha256(ev)
        ev["content_fingerprint"] = bundle
        ev["book_review"]["content_fingerprint"] = bundle
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        if approval:
            app = {
                "schema": qg.APPROVAL_SCHEMA, "approval_kind": "pilot_publication",
                "reader_id": "regression-analysis", "course_id": "regression-analysis",
                "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00",
                "quote": "fixture only: owner approval for temp test",
                "content_fingerprint": bundle, "release_fingerprint": ev["release_fingerprint"],
                "scope": {"chapters": [chapter_id], "deliverables": ["pdf", "html", "source"]},
            }
            app_path = self.root / "docs/course-collection/approvals/regression-analysis-pilot.yaml"
            app_path.parent.mkdir(parents=True, exist_ok=True)
            app_path.write_text(yaml.safe_dump(app, allow_unicode=True, sort_keys=False), encoding="utf-8")
        path = reviews / "regression-analysis-quality.yaml"
        path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        manifest["quality_evidence"] = "docs/course-collection/reviews/regression-analysis-quality.yaml"
        (self.root / "docs/course-collection/manifests/regression-analysis.yaml").write_text(
            yaml.safe_dump(manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")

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

    def test_save_chapter_invalidates_review_and_changed_legacy_cannot_publish(self):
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
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-03", "confirm_review": True,
                "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "QUALITY_GATE_FAILED")
        self.assertIn("旧基线", str(caught.exception))
        self.assertEqual(self.course_summary()["publishedChapters"], 3)
        manifest = self.store.load_manifest("regression-analysis")
        chapter = next(c for c in manifest["chapters"] if c["id"] == "lesson-03")
        self.assertEqual(chapter["translation"]["status"], "in_review")
        self.assertEqual(chapter["publication"]["status"], "not_published")
        self.assertEqual(chapter["translation"]["manuscript_sha256"], saved["bodyVersion"])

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

    def test_new_chapter_without_quality_evidence_cannot_publish(self):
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
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
                "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "QUALITY_GATE_FAILED")
        self.assertEqual(self.course_summary()["publishedChapters"], 4)

    def _new_quality_chapter(self, *, approval=False):
        created = self.store.new_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "title": "测试新章",
            "description": "测试用新章节。", "body": "## 测试新章\n\n这是新增的测试正文。\n",
        })
        saved = self.store.save_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "title": "测试新章",
            "description": created["description"], "body": created["body"], "mode": "reviewing",
            "bodyVersion": created["bodyVersion"], "metaVersion": created["metaVersion"],
        })
        self._install_quality_evidence("lesson-test", saved["bodyVersion"], approval=approval)
        # 清单新增 quality_evidence 后 metaVersion 会变化；发布请求须使用最新版本。
        return self.store.chapter_detail("regression-analysis", "lesson-test")

    def test_new_chapter_with_complete_quality_evidence_publishes(self):
        saved = self._new_quality_chapter(approval=True)
        published = self.store.publish_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
            "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
        })
        self.assertEqual(published["status"], "published")
        self.assertEqual(self.course_summary()["publishedChapters"], 5)

    def test_pilot_without_owner_approval_is_blocked(self):
        saved = self._new_quality_chapter(approval=False)
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
                "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "PILOT_APPROVAL_REQUIRED")
        self.assertIn("首门试点", str(caught.exception))
        self.assertEqual(self.course_summary()["publishedChapters"], 4)

    def test_pilot_with_bound_owner_approval_publishes(self):
        saved = self._new_quality_chapter(approval=True)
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


def _git(repo: Path, *args: str, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        check=check,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


class GitStatusPorcelainTest(unittest.TestCase):
    """`git status --porcelain=v1 -z` 的解析回归（首行/空格/引号/重命名）。"""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="course-studio-git-")
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name) / "repo"
        self.repo.mkdir()
        _git(self.repo, "init", "-q")
        self.files = {
            "course-chapters/regression-analysis/lesson-01.md": "# Lesson 1\n\nbody\n",
            "course-chapters/space name.md": "# Space\n",
            "course-chapters/it's a lesson.md": "# Apostrophe\n",
            "content/about.md": "# About\n",
        }
        for relative, text in self.files.items():
            target = self.repo / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(text, encoding="utf-8", newline="\n")
        _git(self.repo, "add", "-A")
        _git(
            self.repo,
            "-c", "user.name=Course Studio Test",
            "-c", "user.email=test@example.invalid",
            "-c", "commit.gpgsign=false",
            "commit", "-q", "-m", "fixture",
        )
        # 确保每个用例看到的都是已提交的干净仓库。
        self.addCleanup(lambda: _git(self.repo, "reset", "--hard", "-q", check=False))

    def test_parser_keeps_leading_space_quotes_spaces_and_rename_destination(self):
        raw = (
            " M course-chapters/regression-analysis/lesson-01.md\0"
            "?? course-chapters/space name.md\0"
            "?? course-chapters/it's a lesson.md\0"
            # 与真实 git 2.55 的 -z 输出一致：XY 记录里是目标路径，随后 NUL token 是原路径。
            "R  course-chapters/new name.md\0course-chapters/old name.md\0"
            " M content/about.md\0"
        )
        entries = server.parse_porcelain_z(raw.encode("utf-8"))
        self.assertEqual(entries, [
            (" M", "course-chapters/regression-analysis/lesson-01.md"),
            ("??", "course-chapters/space name.md"),
            ("??", "course-chapters/it's a lesson.md"),
            ("R ", "course-chapters/new name.md"),
            (" M", "content/about.md"),
        ])
        # 末尾没有 NUL 也不能丢条目。
        self.assertEqual(server.parse_porcelain_z("A  course-chapters/x.md"), [("A ", "course-chapters/x.md")])

    def test_first_line_course_path_is_kept_intact_and_allowed(self):
        target = self.repo / "course-chapters/regression-analysis/lesson-01.md"
        target.write_text(target.read_text(encoding="utf-8") + "changed\n", encoding="utf-8", newline="\n")
        state = server.git_status(self.repo)
        self.assertTrue(state["onlyCoursePaths"])
        self.assertEqual(state["changed"][0], {
            "code": " M",
            "path": "course-chapters/regression-analysis/lesson-01.md",
            "allowed": True,
        })
        self.assertIn("course-chapters/regression-analysis/lesson-01.md", state["output"])
        self.assertTrue(state["output"].startswith(" M course-chapters/"))
        self.assertNotIn(" M ourse-chapters", state["output"])

    def test_non_course_first_line_is_blocked_with_real_path(self):
        lesson = self.repo / "course-chapters/regression-analysis/lesson-01.md"
        lesson.write_text(lesson.read_text(encoding="utf-8") + "changed\n", encoding="utf-8", newline="\n")
        about = self.repo / "content/about.md"
        about.write_text(about.read_text(encoding="utf-8") + "changed\n", encoding="utf-8", newline="\n")
        space = self.repo / "course-chapters/space name.md"
        space.write_text(space.read_text(encoding="utf-8") + "changed\n", encoding="utf-8", newline="\n")
        apostrophe = self.repo / "course-chapters/it's a lesson.md"
        apostrophe.write_text(apostrophe.read_text(encoding="utf-8") + "changed\n", encoding="utf-8", newline="\n")
        state = server.git_status(self.repo)
        self.assertFalse(state["onlyCoursePaths"])
        # git 按路径排序：content/about.md 排在 course-chapters/ 之前，正好覆盖“首行非课程路径”。
        self.assertEqual(state["changed"][0], {"code": " M", "path": "content/about.md", "allowed": False})
        by_path = {item["path"]: item for item in state["changed"]}
        self.assertEqual(by_path["course-chapters/space name.md"]["allowed"], True)
        self.assertEqual(by_path["course-chapters/it's a lesson.md"]["allowed"], True)
        self.assertEqual(by_path["course-chapters/regression-analysis/lesson-01.md"]["allowed"], True)
        self.assertTrue(all(not path.startswith("ontent/") for path in by_path))

    def test_rename_uses_destination_and_keeps_course_allowance(self):
        _git(self.repo, "mv", "course-chapters/space name.md", "course-chapters/renamed space.md")
        state = server.git_status(self.repo)
        self.assertEqual(state["changed"], [{
            "code": "R ",
            "path": "course-chapters/renamed space.md",
            "allowed": True,
        }])
        self.assertTrue(state["onlyCoursePaths"])
        self.assertNotIn(" -> ", state["output"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
