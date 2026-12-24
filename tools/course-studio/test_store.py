"""Course Studio 数据层测试：在临时副本上走真实文件、真实门禁与回滚。"""
from __future__ import annotations

import copy
import hashlib
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

import server
import quality_gate as qg
from studio_store import StoreError, StudioStore, _dump_catalog

REPO = Path(__file__).resolve().parents[2]
COPY_DIRS = ("course-chapters", "assets/images/course-reader", "docs/course-collection/reviews")
COPY_FILES = (
    "data/course-catalog.yaml",
    "docs/course-collection/legacy-publication-baseline.yaml",
    "docs/course-collection/quality-policy.yaml",
    "docs/course-collection/owner-standing-authorization.yaml",
    "tools/course-catalog/export_manifest.py",
    "tools/course-catalog/check_textbooks.py",
    "tools/course-catalog/quality_gate.py",
    "tools/course-catalog/evidence_privacy.py",
    "scripts/check-textbooks.mjs",
)
COPY_GLOBS = (
    "data/textbooks/*.yaml",
    "docs/course-collection/approvals/*.yaml",
    "docs/course-collection/manifests/*.yaml",
)
STANDING_REL = "docs/course-collection/owner-standing-authorization.yaml"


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
        # The live trusted policy now covers all 18 units under the owner's standing
        # publication authorization. The historical 2.7 evidence copied above was reviewed
        # only for its four published units, and its old approval must keep its exact bytes.
        # Pin an isolated legacy per-version fixture policy in this temporary copy so the
        # existing write/publish/rollback tests keep exercising that 2.7 evidence without
        # weakening the live gate or rewriting historical records. Standing-mode publish is
        # exercised separately below with the real owner standing record.
        policy_path = self.root / "docs/course-collection/quality-policy.yaml"
        policy = yaml.safe_load(policy_path.read_text(encoding="utf-8"))
        pilot = policy["pilots"]["regression-analysis"]
        evidence = yaml.safe_load(
            (self.root / "docs/course-collection/reviews/regression-analysis-2.7/regression-analysis-2.7.yaml")
            .read_text(encoding="utf-8")
        )
        reviewed_units = sorted(evidence["chapters"])
        pilot["allowed_publish_units"] = reviewed_units
        pilot["required_coverage"] = {unit: pilot["required_coverage"][unit] for unit in reviewed_units}
        pilot.pop("require_portable_public_evidence", None)
        pilot["approval_file"] = "docs/course-collection/approvals/regression-analysis-pilot.yaml"
        policy["approval_kind"] = "pilot_publication"
        policy["require_owner_approval"] = True
        for field in ("owner_authorization_mode", "standing_authorization_kind", "standing_authorization_file"):
            policy.pop(field, None)
        policy["note"] = (
            "Test fixture only: historical 2.7 per-version policy pinned over the copied four-unit "
            "2.7 evidence; this is not the live 18-unit standing-authorization policy."
        )
        policy["regime"] = "legacy_per_version_fixture"
        policy_path.write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")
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

    def _set_legacy_catalog_dates(self, old="2020-01-02"):
        """Build a pre-C2a catalog: no per-course dates, shared meta date only."""
        catalog = self.store.load_catalog()
        catalog.setdefault("meta", {})["updated"] = old
        for course in catalog.get("courses", []):
            course.pop("updated", None)
        self.store.write_atomic(self.store.catalog_path, _dump_catalog(catalog))
        self.store.run_export()
        return self.store.load_catalog()

    def _snapshot_section(self, title):
        text = (self.root / "docs/course-collection/course-resource-manifest.md").read_text(encoding="utf-8")
        start = text.index(f"### {title}\n")
        end = text.find("\n### ", start + 1)
        if end == -1:
            end = text.index("\n---\n", start)
        return text[start:end]

    def _build_minimal_courses_site(self, name):
        """Render the real content/courses/_content.gotmpl in a tiny Hugo site.

        The production course home is a manual page, so this fixture deliberately
        has no manual home: both courses are generated by the adapter and their
        page date comes from the catalog/template contract under test.
        """
        if shutil.which("hugo") is None:
            self.skipTest("hugo is required for the content-adapter date test")
        (self.root / "content" / "courses").mkdir(parents=True, exist_ok=True)
        shutil.copy2(REPO / "content/courses/_content.gotmpl", self.root / "content/courses/_content.gotmpl")
        shutil.copytree(REPO / "layouts/_shortcodes", self.root / "layouts/_shortcodes", dirs_exist_ok=True)
        (self.root / "layouts" / "courses").mkdir(parents=True, exist_ok=True)
        (self.root / "layouts/courses/book-home.html").write_text(
            '{{- printf "%s|%s|%s|%s" (.Date.Format "2006-01-02") (.Lastmod.Format "2006-01-02") .Title .Params.courseId -}}',
            encoding="utf-8",
        )
        (self.root / "layouts/courses/book-chapter.html").write_text(
            '{{- printf "%s|%s" (.Date.Format "2006-01-02") .Title -}}', encoding="utf-8"
        )
        (self.root / "layouts/index.html").write_text("fixture", encoding="utf-8")
        (self.root / "hugo.toml").write_text(
            "baseURL = 'https://example.invalid/'\ntitle = 'c2a fixture'\n"
            "defaultContentLanguage = 'zh'\ntimeZone = 'Asia/Shanghai'\n"
            "disableKinds = ['taxonomy', 'term', 'RSS', 'sitemap', 'robotsTXT', '404']\n",
            encoding="utf-8",
        )
        destination = Path(self.temp.name) / name
        completed = subprocess.run(
            ["hugo", "--source", str(self.root), "--destination", str(destination)],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120,
        )
        if completed.returncode != 0:
            self.fail("minimal course build failed:\n" + (completed.stdout + completed.stderr)[-3000:])
        pages = {}
        for course_id in ("regression-analysis", "time-series-analysis"):
            page = destination / "courses" / course_id / "index.html"
            self.assertTrue(page.is_file(), f"missing generated page for {course_id}")
            pages[course_id] = page.read_bytes()
        return pages

    def _install_quality_evidence(self, chapter_id, body_sha, *, approval=False):
        reviews = self.root / "docs/course-collection/reviews"
        reviews.mkdir(parents=True, exist_ok=True)
        report = reviews / f"{chapter_id}-review.md"
        report.write_text("# 独立审查\n\n完整三方向、逐节覆盖，无未解决实质问题。\n", encoding="utf-8")
        # Extend the temp copy's trusted policy and real 2.7 evidence with the
        # new test chapter. The already-published lessons keep their evidence.
        policy_path = self.root / "docs/course-collection/quality-policy.yaml"
        policy = yaml.safe_load(policy_path.read_text(encoding="utf-8"))
        pilot = policy["pilots"]["regression-analysis"]
        allowed = list(pilot.get("allowed_publish_units") or [])
        if chapter_id not in allowed:
            allowed.append(chapter_id)
        pilot["allowed_publish_units"] = allowed
        pilot.setdefault("required_coverage", {})[chapter_id] = [
            {"id": "sec-1", "label": "fixture section", "allow_not_applicable": False}
        ]
        policy_path.write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")
        manifest = self.store.load_manifest("regression-analysis")
        evidence_rel = manifest.get("quality_evidence")
        self.assertTrue(evidence_rel, "fixture needs the published 2.7 quality evidence")
        ev = copy.deepcopy(yaml.safe_load((self.root / evidence_rel).read_text(encoding="utf-8")))
        mc = next(c for c in manifest["chapters"] if c["id"] == chapter_id)
        cand = body_sha
        locator = mc.get("source_locator") or "stat501/Lesson01.html"
        member_sha = "b2c631a5de59a9f2a56ee46979d4bda6020db8862d270f78a942f07610749ad0"
        assets = []
        content_digest = qg.chapter_content_sha256(chapter_id, cand, locator, member_sha, assets)
        ev["chapters"][chapter_id] = {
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
        bundle = qg.candidate_bundle_sha256(ev)
        ev["content_fingerprint"] = bundle
        ev["book_review"]["content_fingerprint"] = bundle
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        approval_file = pilot.get("approval_file")
        if approval and not approval_file:
            raise AssertionError("a standing-authorization fixture must not generate a per-version owner approval")
        app_path = self.root / approval_file if approval_file else None
        if approval and app_path is not None:
            app = {
                "schema": qg.APPROVAL_SCHEMA, "approval_kind": "pilot_publication",
                "reader_id": "regression-analysis", "course_id": "regression-analysis",
                "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00",
                "quote": "fixture only: owner approval for temp test",
                "content_fingerprint": bundle, "release_fingerprint": ev["release_fingerprint"],
                "scope": {"chapters": sorted(allowed), "deliverables": sorted(pilot["required_deliverable_kinds"])},
            }
            app_path.parent.mkdir(parents=True, exist_ok=True)
            app_path.write_text(yaml.safe_dump(app, allow_unicode=True, sort_keys=False), encoding="utf-8")
        elif app_path is not None:
            app_path.unlink(missing_ok=True)
        path = reviews / "regression-analysis-quality.yaml"
        path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        manifest["quality_evidence"] = "docs/course-collection/reviews/regression-analysis-quality.yaml"
        (self.root / "docs/course-collection/manifests/regression-analysis.yaml").write_text(
            yaml.safe_dump(manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def _use_standing_policy(self, *, with_record=True):
        """Switch only the temporary copy from its pinned legacy fixture to standing mode."""
        policy_path = self.root / "docs/course-collection/quality-policy.yaml"
        policy = yaml.safe_load(policy_path.read_text(encoding="utf-8"))
        pilot = policy["pilots"]["regression-analysis"]
        policy.pop("approval_kind", None)
        pilot.pop("approval_file", None)
        policy["owner_authorization_mode"] = "standing"
        policy["standing_authorization_kind"] = "standing_publication"
        policy["standing_authorization_file"] = STANDING_REL
        policy["require_owner_approval"] = True
        policy["note"] = (
            "Test fixture only: standing owner authorization over the copied four-unit 2.7 evidence; "
            "the real owner standing record's bytes are copied unchanged."
        )
        policy["regime"] = "standing_owner_authorization_fixture"
        policy_path.write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")
        standing_path = self.root / STANDING_REL
        if with_record:
            standing_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(REPO / STANDING_REL, standing_path)
        else:
            standing_path.unlink(missing_ok=True)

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

    def test_save_chapter_on_approved_quality_v2_chapter_fails_closed_and_rolls_back(self):
        original = self.store.chapter_detail("regression-analysis", "lesson-03")
        paths = (
            self.root / "course-chapters/regression-analysis/lesson-03.md",
            self.root / "data/textbooks/regression-analysis.yaml",
            self.root / "docs/course-collection/manifests/regression-analysis.yaml",
        )
        before = {path: path.read_bytes() for path in paths}
        changed_body = original["body"] + "\n\n本段用于测试保存与发布流程。\n"
        # lesson-03 is already published under course-quality-v2. Editing its
        # body invalidates the approved evidence, so the save must fail closed
        # and restore the body, textbook metadata and manifest byte-for-byte.
        with self.assertRaises(StoreError) as caught:
            self.store.save_chapter({
                "reader": "regression-analysis", "slug": "lesson-03",
                "title": original["title"], "description": original["description"],
                "body": changed_body, "mode": "reviewing",
                "bodyVersion": original["bodyVersion"], "metaVersion": original["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        self.assertIn("lesson-03", str(caught.exception))
        for path in paths:
            self.assertEqual(path.read_bytes(), before[path])
        after = self.store.chapter_detail("regression-analysis", "lesson-03")
        self.assertEqual(after["body"], original["body"])
        self.assertEqual(after["bodyVersion"], original["bodyVersion"])
        self.assertEqual(after["metaVersion"], original["metaVersion"])
        self.assertEqual(after["status"], "published")
        self.assertEqual(after["manifestState"]["translation"], "approved")
        self.assertEqual(after["manifestState"]["publication"], "published")
        self.assertEqual(self.course_summary()["publishedChapters"], 4)

    def test_save_chapter_invalidates_review_for_unpublished_chapter_and_blocks_publish(self):
        created = self.store.new_chapter({
            "reader": "regression-analysis", "slug": "lesson-review", "title": "测试审阅章",
            "description": "测试用未发布章节。", "body": "## 测试审阅章\n\n这是新增的测试正文。\n",
        })
        self.assertEqual(created["status"], "draft")
        original = self.store.chapter_detail("regression-analysis", "lesson-review")
        changed_body = original["body"] + "\n\n本段用于测试保存与发布流程。\n"
        saved = self.store.save_chapter({
            "reader": "regression-analysis", "slug": "lesson-review",
            "title": original["title"], "description": original["description"],
            "body": changed_body, "mode": "reviewing",
            "bodyVersion": original["bodyVersion"], "metaVersion": original["metaVersion"],
        })
        self.assertEqual(saved["status"], "reviewing")
        self.assertEqual(saved["manifestState"]["translation"], "in_review")
        self.assertEqual(saved["manifestState"]["publication"], "not_published")
        self.assertEqual(self.course_summary()["publishedChapters"], 4)
        # A stale pre-save version must be rejected.
        with self.assertRaises(StoreError) as caught:
            self.store.save_chapter({
                "reader": "regression-analysis", "slug": "lesson-review",
                "title": original["title"], "description": original["description"],
                "body": changed_body, "mode": "reviewing",
                "bodyVersion": original["bodyVersion"], "metaVersion": original["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "VERSION_CONFLICT")
        # The saved revision has no quality evidence for the new chapter, so
        # publishing must remain blocked while the public count stays at four.
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-review", "confirm_review": True,
                "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "QUALITY_GATE_FAILED")
        self.assertEqual(self.course_summary()["publishedChapters"], 4)
        manifest = self.store.load_manifest("regression-analysis")
        chapter = next(c for c in manifest["chapters"] if c["id"] == "lesson-review")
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

    def test_pilot_publishes_under_standing_authorization_without_per_version_approval(self):
        self._use_standing_policy()
        legacy_approval = self.root / "docs/course-collection/approvals/regression-analysis-pilot.yaml"
        before = legacy_approval.read_bytes()  # copied historical 2.7 approval: remain byte-identical
        saved = self._new_quality_chapter(approval=False)
        published = self.store.publish_chapter({
            "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
            "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
        })
        self.assertEqual(published["status"], "published")
        self.assertEqual(self.course_summary()["publishedChapters"], 5)
        self.assertEqual(legacy_approval.read_bytes(), before)
        policy = yaml.safe_load(
            (self.root / "docs/course-collection/quality-policy.yaml").read_text(encoding="utf-8")
        )
        self.assertEqual(policy["owner_authorization_mode"], "standing")
        self.assertNotIn("approval_file", policy["pilots"]["regression-analysis"])

    def test_pilot_without_standing_authorization_is_blocked_in_standing_mode(self):
        self._use_standing_policy()
        saved = self._new_quality_chapter(approval=False)
        (self.root / STANDING_REL).unlink()
        with self.assertRaises(StoreError) as caught:
            self.store.publish_chapter({
                "reader": "regression-analysis", "slug": "lesson-test", "confirm_review": True,
                "bodyVersion": saved["bodyVersion"], "metaVersion": saved["metaVersion"],
            })
        self.assertEqual(caught.exception.code, "QUALITY_GATE_FAILED")
        self.assertIn("长期所有者授权", str(caught.exception))
        self.assertEqual(self.course_summary()["publishedChapters"], 4)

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

    def test_register_pdf_updates_only_target_course_date_and_pages(self):
        self._set_legacy_catalog_dates("2020-01-02")
        before = self.store.load_catalog()
        before_b = next(c for c in before["courses"] if c["id"] == "time-series-analysis")
        before_b_md = self._snapshot_section("时间序列分析")
        before_json = json.loads((self.root / "docs/course-collection/course-resource-manifest.json").read_text(encoding="utf-8"))
        before_b_json = next(c for c in before_json["courses"] if c["id"] == "time-series-analysis")
        pages_before = self._build_minimal_courses_site("site-before")
        self.assertTrue(pages_before["regression-analysis"].startswith(b"2020-01-02|2020-01-02|"))
        self.assertTrue(pages_before["time-series-analysis"].startswith(b"2020-01-02|2020-01-02|"))

        source = Path(self.temp.name) / "scope-built.pdf"
        source.write_bytes(b"%PDF-1.7\n" + b"scope regression pdf payload " * 120)
        payload = {"courseId": "regression-analysis", "pdfPath": str(source), "publish": True}
        with mock.patch("studio_store._now_date", return_value="2026-12-24"):
            detail = self.store.register_pdf(payload)
        self.assertEqual(detail["pdf"]["sha256"], hashlib.sha256(source.read_bytes()).hexdigest())
        after = self.store.load_catalog()
        self.assertEqual(after["meta"]["updated"], "2020-01-02")
        target_course = next(c for c in after["courses"] if c["id"] == "regression-analysis")
        other_course = next(c for c in after["courses"] if c["id"] == "time-series-analysis")
        self.assertEqual(target_course["updated"], "2026-12-24")
        self.assertNotIn("updated", other_course)
        self.assertEqual(other_course, before_b)

        # The generated course pages come from the real adapter: target's date
        # moves to its own updated date; the unrelated page stays byte-identical.
        pages_after = self._build_minimal_courses_site("site-after")
        self.assertTrue(pages_after["regression-analysis"].startswith(b"2026-12-24|2026-12-24|"))
        self.assertEqual(pages_after["time-series-analysis"], pages_before["time-series-analysis"])
        after_md = (self.root / "docs/course-collection/course-resource-manifest.md").read_text(encoding="utf-8")
        self.assertEqual(self._snapshot_section("时间序列分析"), before_b_md)
        self.assertIn("- 更新：2026-12-24", self._snapshot_section("回归分析"))
        after_json = json.loads((self.root / "docs/course-collection/course-resource-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(next(c for c in after_json["courses"] if c["id"] == "time-series-analysis"), before_b_json)
        self.assertEqual(after_json["meta"], before_json["meta"])

        # Repeating the identical registration is a true no-op: no file is
        # rewritten and the target's own date is not refreshed to "tomorrow".
        catalog_bytes = self.store.catalog_path.read_bytes()
        json_bytes = (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes()
        md_bytes = (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes()
        with mock.patch("studio_store._now_date", return_value="2026-12-25"):
            repeated = self.store.register_pdf(payload)
        self.assertEqual(repeated["pdf"]["sha256"], detail["pdf"]["sha256"])
        repeated_catalog = self.store.load_catalog()
        repeated_course = next(c for c in repeated_catalog["courses"] if c["id"] == "regression-analysis")
        self.assertEqual(repeated_course["updated"], "2026-12-24")
        self.assertEqual(self.store.catalog_path.read_bytes(), catalog_bytes)
        self.assertEqual((self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(), json_bytes)
        self.assertEqual((self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(), md_bytes)
        self.assertEqual(self._build_minimal_courses_site("site-repeated"), pages_after)

    def test_save_course_and_new_course_keep_shared_date_unchanged(self):
        self._set_legacy_catalog_dates("2020-01-03")
        before = self.store.load_catalog()
        before_b = next(c for c in before["courses"] if c["id"] == "time-series-analysis")
        before_b_md = self._snapshot_section("时间序列分析")
        detail = self.store.course_detail("regression-analysis")
        course = detail["course"]
        course["intro"] = course["intro"] + "（日期作用域测试）"
        with mock.patch("studio_store._now_date", return_value="2026-12-24"):
            saved = self.store.save_course({"expected_version": detail["version"], "course": course})
        after_save = self.store.load_catalog()
        self.assertEqual(after_save["meta"]["updated"], "2020-01-03")
        saved_course = next(c for c in after_save["courses"] if c["id"] == "regression-analysis")
        self.assertEqual(saved_course["updated"], "2026-12-24")
        self.assertIn("（日期作用域测试）", saved_course["intro"])
        self.assertEqual(next(c for c in after_save["courses"] if c["id"] == "time-series-analysis"), before_b)
        self.assertEqual(self._snapshot_section("时间序列分析"), before_b_md)

        # Saving the current record back without edits must not rewrite files or dates.
        state = (
            self.store.catalog_path.read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(),
        )
        with mock.patch("studio_store._now_date", return_value="2026-12-25"):
            no_op = self.store.save_course({"expected_version": saved["version"], "course": saved["course"]})
        self.assertEqual(no_op["version"], saved["version"])
        self.assertEqual(no_op["course"]["updated"], "2026-12-24")
        self.assertEqual(
            (
                self.store.catalog_path.read_bytes(),
                (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(),
                (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(),
            ),
            state,
        )

        with mock.patch("studio_store._now_date", return_value="2026-12-26"):
            created = self.store.new_course({"id": "date-demo", "title": "日期演示", "subject": "statistics", "intro": "演示。"})
        self.assertEqual(created["course"]["updated"], "2026-12-26")
        after_new = self.store.load_catalog()
        self.assertEqual(after_new["meta"]["updated"], "2020-01-03")
        self.assertEqual(next(c for c in after_new["courses"] if c["id"] == "date-demo")["updated"], "2026-12-26")
        self.assertEqual(next(c for c in after_new["courses"] if c["id"] == "regression-analysis")["updated"], "2026-12-24")
        self.assertEqual(next(c for c in after_new["courses"] if c["id"] == "time-series-analysis"), before_b)

    def test_export_manifest_validates_optional_course_updated(self):
        catalog = self.store.load_catalog()
        catalog["courses"][0]["updated"] = "not-an-iso-date"
        self.store.write_atomic(self.store.catalog_path, _dump_catalog(catalog))
        with self.assertRaises(StoreError) as caught:
            self.store.run_export()
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        self.assertIn("updated", str(caught.exception))

    def test_register_pdf_gate_failure_rolls_back_catalog_and_pdf(self):
        self._set_legacy_catalog_dates("2020-01-04")
        catalog_bytes = self.store.catalog_path.read_bytes()
        target = self.root / "static/downloads/courses/regression-analysis-notes.pdf"
        target_bytes = target.read_bytes()
        source = Path(self.temp.name) / "rollback-built.pdf"
        source.write_bytes(b"%PDF-1.7\n" + b"rollback payload " * 120)
        with mock.patch.object(
            self.store, "run_export", side_effect=StoreError("模拟门禁失败", 422, "GATE_FAILED")
        ):
            with self.assertRaises(StoreError) as caught:
                self.store.register_pdf(
                    {"courseId": "regression-analysis", "pdfPath": str(source), "publish": True}
                )
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        self.assertEqual(self.store.catalog_path.read_bytes(), catalog_bytes)
        self.assertEqual(target.read_bytes(), target_bytes)
        rolled = self.store.load_catalog()
        self.assertEqual(rolled["meta"]["updated"], "2020-01-04")
        self.assertNotIn("updated", next(c for c in rolled["courses"] if c["id"] == "regression-analysis"))

    def test_noop_save_and_repeat_pdf_registration_still_run_gates(self):
        self.store.run_export()
        detail = self.store.course_detail("regression-analysis")
        state = (
            self.store.catalog_path.read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(),
        )
        with mock.patch.object(
            self.store, "run_textbook_source_check", side_effect=StoreError("模拟门禁失败", 422, "GATE_FAILED")
        ):
            with self.assertRaises(StoreError) as caught:
                self.store.save_course({"expected_version": detail["version"], "course": detail["course"]})
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        self.assertEqual(self.store.catalog_path.read_bytes(), state[0])

        source = Path(self.temp.name) / "repeat-built.pdf"
        source.write_bytes(b"%PDF-1.7\n" + b"repeat gate payload " * 120)
        payload = {"courseId": "regression-analysis", "pdfPath": str(source), "publish": True}
        self.store.register_pdf(payload)
        state = (
            self.store.catalog_path.read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(),
            (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(),
            (self.root / "static/downloads/courses/regression-analysis-notes.pdf").read_bytes(),
        )
        with mock.patch.object(
            self.store, "run_textbook_source_check", side_effect=StoreError("模拟门禁失败", 422, "GATE_FAILED")
        ):
            with self.assertRaises(StoreError) as caught:
                self.store.register_pdf(payload)
        self.assertEqual(caught.exception.code, "GATE_FAILED")
        self.assertEqual(
            (
                self.store.catalog_path.read_bytes(),
                (self.root / "docs/course-collection/course-resource-manifest.json").read_bytes(),
                (self.root / "docs/course-collection/course-resource-manifest.md").read_bytes(),
                (self.root / "static/downloads/courses/regression-analysis-notes.pdf").read_bytes(),
            ),
            state,
        )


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
