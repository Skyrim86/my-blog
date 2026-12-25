#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""course-quality-v2 返工门禁回归测试：独立可信政策、双层指纹、独立批准、覆盖与技术检查。"""
from __future__ import annotations

import copy
import hashlib
import json
import shutil
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import check_textbooks as ctb  # noqa: E402
import quality_gate as qg  # noqa: E402
import evidence_privacy as ep  # noqa: E402

DIRECTIONS = qg.DIRECTIONS
ARCHIVE_REL = "docs/course-collection/reviews/demo-source.zip"
APPROVAL_REL = "docs/course-collection/approvals/demo-pilot.yaml"
STANDING_REL = "docs/course-collection/owner-standing-authorization.yaml"
STANDING_SCHEMA = "course-owner-standing-authorization-v1"
STANDING_KIND = "standing_publication"
STANDING_QUOTE = "以后直接发布就行了，不要请求什么许可。"
STANDING_SCOPE = (
    "confirmed stage plans in task scope after implementation, quality acceptance and "
    "pre-publish checks; may commit/push/deploy without per-version human approval"
)
ABSENT = object()


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class EvidencePrivacyHelperTests(unittest.TestCase):
    """公开证据可移植性辅助：生成器净化到相对路径，扫描器只报类别/位置、不回显命中值。"""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="evidence-privacy-")
        self.workspace = Path(self.tmp.name) / "ws"
        self.root = self.workspace / "my-blog"
        self.review_dir = self.root / "docs/course-collection/reviews/stat501-2.8"
        (self.review_dir / "checks").mkdir(parents=True)
        self.evidence_path = self.review_dir / "checks/candidate-static-gate.json"
        self.evidence_path.write_text("{}\n", encoding="utf-8")
        self.raw_log = self.workspace / "work/iterlight-2.8/evidence/raw.log"
        self.raw_log.parent.mkdir(parents=True)
        self.raw_log.write_text("raw private executor log\n", encoding="utf-8")
        self.fake_email = "alice@example.com"
        self.fake_token = "ghp_" + "A1b2" * 9
        self.payload = {
            "schema": "candidate-technical-check",
            "command": f"{str(self.root)}\\venv\\Scripts\\python.exe -X utf8 tools/course-catalog/check_textbooks.py",
            "evidence": str(self.evidence_path),
            "workspace_raw": str(self.raw_log),
            "outside_drive": "C:\\Users\\alice\\miniconda3\\python.exe",
            "outside_unc": "\\\\fileserver\\alice\\private.txt",
            "outside_posix": "/home/alice/private/lesson-01.html",
            "contact": self.fake_email,
            "auth": "token=" + self.fake_token,
            "password": "password=hunter2hunter2",
            "content": "中文证据保留，哈希 " + "0123456789abcdef" * 4,
        }

    def tearDown(self):
        self.tmp.cleanup()

    def test_sanitize_public_evidence_removes_local_identity_before_fingerprint_or_review(self):
        dirty_kinds = {f.kind for f in ep.scan_public_evidence(self.payload)}
        self.assertTrue(
            {"windows-absolute-path", "unc-absolute-path", "user-profile-path", "email-address", "credential-token", "credential-assignment"} <= dirty_kinds,
            dirty_kinds,
        )
        clean = ep.sanitize_public_evidence(self.payload, repo_root=self.root, workspace_root=self.workspace)
        self.assertEqual(clean["evidence"], "docs/course-collection/reviews/stat501-2.8/checks/candidate-static-gate.json")
        self.assertEqual(clean["workspace_raw"], "work/iterlight-2.8/evidence/raw.log")
        self.assertEqual(clean["command"], "venv/Scripts/python.exe -X utf8 tools/course-catalog/check_textbooks.py")
        self.assertEqual(clean["outside_drive"], "<local-path>")
        self.assertEqual(clean["outside_unc"], "<local-path>")
        self.assertEqual(clean["outside_posix"], "<local-path>/private/lesson-01.html")
        self.assertEqual(clean["contact"], "<redacted-email>")
        self.assertEqual(clean["auth"], "token=<redacted-secret>")
        self.assertEqual(clean["password"], "password=<redacted-secret>")
        self.assertEqual(clean["content"], self.payload["content"])
        serialized = json.dumps(clean, ensure_ascii=False)
        self.assertNotIn("alice", serialized)
        self.assertNotIn(str(Path.home()), serialized)
        self.assertEqual(ep.scan_public_evidence(clean), [])
        self.assertEqual(ep.sanitize_public_evidence(clean, repo_root=self.root, workspace_root=self.workspace), clean)
        # 辅助函数不得就地改写调用者对象；已批准证据也绝不能被门禁自动“洗白”。
        self.assertEqual(self.payload["contact"], self.fake_email)

    def test_portable_environment_keeps_only_allowlisted_sanitized_fields(self):
        env = {
            "os": "Windows 11",
            "python_version": "3.14.6",
            "tool_versions": {"git": "2.51.0", "python": "3.14.6"},
            "cwd": str(self.root),
            "hostname": "alice-laptop",
            "username": "alice",
            "api_token": self.fake_token,
            "raw_log": str(self.raw_log),
        }
        out = ep.portable_environment(env, repo_root=self.root, workspace_root=self.workspace)
        self.assertEqual(set(out), {"os", "python_version", "tool_versions"})
        self.assertEqual(out["tool_versions"], {"git": "2.51.0", "python": "3.14.6"})
        self.assertNotIn("alice", json.dumps(out, ensure_ascii=False))
        self.assertNotIn(str(Path.home()), json.dumps(out, ensure_ascii=False))
        self.assertEqual(ep.scan_public_evidence(out), [])
        kept = ep.portable_environment(env, keep=("os", "raw_log"), repo_root=self.root, workspace_root=self.workspace)
        self.assertEqual(kept, {"os": "Windows 11", "raw_log": "work/iterlight-2.8/evidence/raw.log"})

    def test_scanner_does_not_misclassify_public_urls_latex_or_relative_paths(self):
        text = (
            "相对路径 docs/course-collection/reviews/x.json；"
            "公开许可 https://creativecommons.org/licenses/by-nc/4.0/；"
            "公开站点 https://example.org/home/page 与 https://example.org/Users/alice；"
            "量词 $\\forall i:\\ \\mu_i$ 与 $\\exists j:\\ x_j$。"
        )
        self.assertEqual(ep.scan_text(text, location="report.md"), [])
        self.assertEqual(ep.sanitize_text(text), text)

    def test_findings_expose_kind_and_location_but_never_echo_secret_values(self):
        findings = ep.scan_text("第一行\npassword=hunter2hunter2 C:\\Users\\alice\\x alice@example.com\n", location="report.md")
        self.assertTrue(findings)
        described = "\n".join(f.describe() for f in findings)
        self.assertNotIn("hunter2", described)
        self.assertNotIn("alice", described)
        self.assertNotIn("C:\\", described)
        self.assertTrue(all(f.location.startswith("report.md:") for f in findings))

    def test_document_scan_covers_raw_evidence_reports_and_check_files(self):
        ev_rel = "docs/course-collection/reviews/stat501-2.8/evidence/quality.yaml"
        ev_path = self.root / ev_rel
        ev_path.parent.mkdir(parents=True, exist_ok=True)
        ev_path.write_text("# local note: C:\\Users\\alice\\workspace\nschema: fixture\n", encoding="utf-8")
        report_rel = "docs/course-collection/reviews/stat501-2.8/review.md"
        (self.root / report_rel).write_text("clean review\n", encoding="utf-8")
        check_rel = "docs/course-collection/reviews/stat501-2.8/checks/static.json"
        (self.root / check_rel).write_text('{"status":"passed"}\n', encoding="utf-8")
        evidence = {
            "chapters": {"ch01": {"reviews": {"fidelity": {"report": report_rel}}}},
            "book_review": {"report": report_rel},
            "technical_checks": [{"id": "static-gate", "evidence": check_rel}],
        }
        kinds = {f.kind for f in ep.scan_public_evidence_document(self.root, ev_rel, evidence)}
        self.assertIn("windows-absolute-path", kinds)  # raw YAML comment, not just parsed structure
        (self.root / check_rel).write_text("contact alice@example.com\n", encoding="utf-8")
        locs = [f.location for f in ep.scan_public_evidence_document(self.root, ev_rel, evidence)]
        self.assertTrue(any(l.startswith(check_rel + ":") for l in locs), locs)
        (self.root / report_rel).write_text("token " + self.fake_token + "\n", encoding="utf-8")
        locs = [f.location for f in ep.scan_public_evidence_document(self.root, ev_rel, evidence)]
        self.assertTrue(any(l.startswith(report_rel + ":") for l in locs), locs)
        (self.root / check_rel).write_bytes(b"\xff\xfe\x00binary")
        kinds = {f.kind for f in ep.scan_public_evidence_document(self.root, ev_rel, evidence)}
        self.assertIn("unscannable-public-evidence", kinds)


class QualityGateV2Tests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="quality-v2-")
        self.root = Path(self.tmp.name)
        self._base_tree()
        self.body = "2.7 返工候选正文，含公式 $x^2$。\n\n{{< reader-figure src=\"fig-one.png\" caption=\"图 1.1\" >}}\n"
        self.body_path.write_bytes(self.body.encode("utf-8"))
        self.asset = self.root / "assets/images/course-reader/fig-one.png"
        self.asset.parent.mkdir(parents=True, exist_ok=True)
        self.asset.write_bytes(b"\x89PNG\r\n\x1a\nfixture-figure-v1")
        self.report_path.write_text("# 独立审查\n\n完整三方向审查，无未解决实质问题。\n", encoding="utf-8")
        self.book_report.write_text("# 全书终审\n\n术语、编号、引用一致。\n", encoding="utf-8")
        self.tech_log.write_text("static gate passed\n", encoding="utf-8")
        self.pdf = self.artifacts / "book.pdf"; self.pdf.write_bytes(b"%PDF-1.4\nfixture candidate pdf\n")
        self.html = self.artifacts / "book.html"; self.html.write_text("<!doctype html><title>candidate</title>\n", encoding="utf-8")
        self.source = self.artifacts / "source.zip"
        with zipfile.ZipFile(self.source, "w") as zf:
            zf.writestr("chapters/ch01/manuscript.md", self.body)
        self.base = self._evidence()

    def tearDown(self):
        self.tmp.cleanup()

    def _base_tree(self):
        r = self.root
        for d in ["data/textbooks", "docs/course-collection/manifests", "docs/course-collection/reviews", "course-chapters/demo", "assets/images/course-reader", "artifacts"]:
            (r / d).mkdir(parents=True, exist_ok=True)
        self.body_path = r / "course-chapters/demo/demo-chapter.md"
        self.report_path = r / "docs/course-collection/reviews/demo-review.md"
        self.book_report = r / "docs/course-collection/reviews/demo-book.md"
        self.tech_log = r / "docs/course-collection/reviews/demo-checks.txt"
        self.artifacts = r / "artifacts"
        # actual zip source archive
        arch = r / ARCHIVE_REL
        arch.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(arch, "w") as zf:
            zf.writestr("stat501/Lesson01.html", "<html>official fixture source</html>")
        self.archive = arch
        # policy: trusted pilot identity/scope/required coverage/checks/deliverables/approval path
        policy = {
            "schema": qg.POLICY_SCHEMA, "policy_version": 1, "require_owner_approval": True,
            "approval_kind": "pilot_publication",
            "pilots": {"demo": {
                "course_id": "demo", "registered_units": 2, "allowed_publish_units": ["ch01"],
                "approval_file": APPROVAL_REL, "require_full_reviews": True,
                "required_technical_checks": ["static-gate"],
                "required_deliverable_kinds": ["pdf", "html", "source"],
                "required_coverage": {"ch01": [
                    {"id": "sec-1", "label": "1.1 first", "allow_not_applicable": False},
                    {"id": "sec-2", "label": "1.2 second", "allow_not_applicable": False},
                ]},
            }},
        }
        (r / qg.POLICY_PATH).write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")
        self.policy = policy
        self._manifest_base = {
            "schema": "course-manifest-v1", "course_id": "demo",
            "course": {"title": "Demo", "title_zh": "演示课", "institution": "Test", "code": "DEMO 1", "term": "Test", "instructors": ["A. Author"]},
            "edition": "demo",
            "sources": [{
                "id": "demo-src", "title": "Demo Notes", "authors": ["A. Author"], "edition": "1",
                "publication_date": "2026-01-01", "accessed_at": "2026-12-16",
                "official_url": "https://example.org/demo", "file_name": "demo-source.zip",
                "sha256": sha(arch.read_bytes()), "bytes": arch.stat().st_size, "local_archive": ARCHIVE_REL,
                "rights": {
                    "license": "CC BY-NC 4.0", "license_url": "https://creativecommons.org/licenses/by-nc/4.0/",
                    "evidence_url": "https://example.org/demo", "evidence_note": "fixture",
                    "private_use": "ALLOWED", "translation": "ALLOWED", "public_distribution": "ALLOWED",
                    "reviewed_by": "fixture", "reviewed_at": "2026-12-16",
                },
            }],
            "quality_evidence": "docs/course-collection/reviews/demo-quality.yaml",
            "chapters": [{
                "id": "ch01", "kind": "chapter", "original_number": "1", "original_title": "Demo chapter",
                "source_id": "demo-src", "source_locator": "stat501/Lesson01.html",
                "translation": {"status": "reviewed", "manuscript_sha256": "pending"},
                "review": {"fidelity": "passed", "mathematics": "passed", "language": "passed"},
                "publication": {"status": "not_published"},
            }],
        }
        self.manifest = copy.deepcopy(self._manifest_base)
        self.data = {
            "name": "演示课", "published": "2026-12-16", "intro": "fixture",
            "chapters": [{"manifest_id": "ch01", "slug": "demo-chapter", "title": "演示章节", "description": "fixture", "status": "reviewing"}],
        }

    def _evidence(self):
        body_sha = sha(self.body.encode("utf-8"))
        asset_sha = sha(self.asset.read_bytes())
        member_sha = sha(b"<html>official fixture source</html>")
        assets = [{"ref": "fig-one.png", "path": "assets/images/course-reader/fig-one.png", "sha256": asset_sha}]
        content_digest = qg.chapter_content_sha256("ch01", body_sha, "stat501/Lesson01.html", member_sha, assets)
        coverage = [
            {"section_id": "sec-1", "source_locator": "stat501/Lesson01.html#1.1", "candidate_locator": "1.1", "status": "covered", "evidence": "逐段核对"},
            {"section_id": "sec-2", "source_locator": "stat501/Lesson01.html#1.2", "candidate_locator": "1.2", "status": "covered", "evidence": "逐段核对"},
        ]
        reviews = {}
        for direction in DIRECTIONS:
            reviews[direction] = {
                "status": "passed", "reviewer": "independent-reviewer", "reviewed_at": "2026-12-23T10:00:00+08:00",
                "scope": "full_chapter", "candidate_sha256": body_sha, "candidate_content_sha256": content_digest,
                "report": "docs/course-collection/reviews/demo-review.md", "report_sha256": sha(self.report_path.read_bytes()),
            }
        ev = {
            "schema": qg.SCHEMA, "course_id": "demo", "reader_id": "demo", "candidate_version": "2.7.0-rework.1",
            "captured_at": "2026-12-23", "producer": "lead", "pilot": True,
            "source": {"id": "demo-src", "archive_sha256": sha(self.archive.read_bytes()), "license": "CC BY-NC 4.0", "license_url": "https://creativecommons.org/licenses/by-nc/4.0/"},
            "chapters": {"ch01": {
                "candidate_sha256": body_sha, "source_locator": "stat501/Lesson01.html", "source_sha256": member_sha,
                "assets": assets, "chapter_content_sha256": content_digest, "coverage_complete": True,
                "coverage": coverage, "reviews": reviews, "issues": [],
            }},
            "book_review": {"status": "passed", "reviewer": "independent-book-reviewer", "reviewed_at": "2026-12-23T11:00:00+08:00", "report": "docs/course-collection/reviews/demo-book.md", "report_sha256": sha(self.book_report.read_bytes())},
            "technical_checks": [{"id": "static-gate", "command": "python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math", "status": "passed", "checked_at": "2026-12-23T10:30:00+08:00", "evidence": "docs/course-collection/reviews/demo-checks.txt", "sha256": sha(self.tech_log.read_bytes())}],
            "deliverables": [
                {"kind": "pdf", "path": "artifacts/book.pdf", "sha256": sha(self.pdf.read_bytes())},
                {"kind": "html", "path": "artifacts/book.html", "sha256": sha(self.html.read_bytes())},
                {"kind": "source", "path": "artifacts/source.zip", "sha256": sha(self.source.read_bytes())},
            ],
        }
        ev["content_fingerprint"] = qg.candidate_bundle_sha256(ev)
        ev["book_review"]["content_fingerprint"] = ev["content_fingerprint"]
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        return ev

    def _write(self, ev, *, approval=False, published=False):
        ev = copy.deepcopy(ev)
        m = copy.deepcopy(self.manifest)
        m["chapters"][0]["translation"]["manuscript_sha256"] = ev["chapters"]["ch01"]["candidate_sha256"]
        if published:
            m["chapters"][0]["translation"]["status"] = "approved"
            m["chapters"][0]["publication"]["status"] = "published"
            data = copy.deepcopy(self.data); data["chapters"][0]["status"] = "published"
        else:
            data = copy.deepcopy(self.data)
        if approval:
            app = {
                "schema": qg.APPROVAL_SCHEMA, "approval_kind": "pilot_publication", "reader_id": "demo", "course_id": "demo",
                "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00", "quote": "fixture only: owner approves release",
                "content_fingerprint": ev["content_fingerprint"], "release_fingerprint": ev["release_fingerprint"],
                "scope": {"chapters": ["ch01"], "deliverables": ["pdf", "html", "source"]},
            }
            (self.root / APPROVAL_REL).parent.mkdir(parents=True, exist_ok=True)
            (self.root / APPROVAL_REL).write_text(yaml.safe_dump(app, allow_unicode=True, sort_keys=False), encoding="utf-8")
        elif (self.root / APPROVAL_REL).exists():
            (self.root / APPROVAL_REL).unlink()
        (self.root / "data/course-catalog.yaml").write_text(yaml.safe_dump({
            "schema_version": 2, "meta": {"title": "课程", "intro": "fixture", "updated": "2026-12-23"},
            "subjects": [{"id": "statistics", "name": "统计学"}],
            "courses": [{"id": "demo", "title": "演示课", "subject": "statistics", "intro": "fixture", "status": "published", "resource_groups": [{"id": "main", "title": "主要学习资源"}], "resources": [{"id": "demo-notes", "group": "main", "kind": "reader", "title": "演示读本", "description": "fixture", "status": "published", "reader": "demo", "primary": True}]}],
        }, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(yaml.safe_dump(m, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "data/textbooks/demo.yaml").write_text(yaml.safe_dump(data, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "docs/course-collection/reviews/demo-quality.yaml").write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        self.manifest = m
        self.data = data

    def _audit(self, ev, *, approval=False, published=False):
        self._write(ev, approval=approval, published=published)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        return errors

    def _set_portability_flag(self, value, *, level="pilot"):
        policy = copy.deepcopy(self.policy)
        target = policy["pilots"]["demo"] if level == "pilot" else policy
        if value is None:
            target.pop("require_portable_public_evidence", None)
        else:
            target["require_portable_public_evidence"] = value
        (self.root / qg.POLICY_PATH).write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")

    @staticmethod
    def _resign(ev):
        ev = copy.deepcopy(ev)
        ev.pop("release_fingerprint", None)
        ev.pop("content_fingerprint", None)
        ev["book_review"].pop("content_fingerprint", None)
        ev["content_fingerprint"] = qg.candidate_bundle_sha256(ev)
        ev["book_review"]["content_fingerprint"] = ev["content_fingerprint"]
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        return ev

    def _standing_record(self):
        return {
            "schema": STANDING_SCHEMA,
            "authorization_kind": STANDING_KIND,
            "status": "active",
            "authorized_by": "owner",
            "recorded_by": "lead",
            "recorded_at": "2026-12-24",
            "effective_from": "2026-12-24",
            "quote": STANDING_QUOTE,
            "scope": STANDING_SCOPE,
            "per_version_approval_required": False,
            "conditions": [
                "Applies only to confirmed stage plans in task scope.",
                "Every implementation, quality and pre-publish gate remains mandatory.",
                "This record is not a per-version approval and binds no fingerprint.",
                "Machine-generated verification or evidence is never owner authorization.",
            ],
        }

    def _write_policy(self, policy):
        self.policy = copy.deepcopy(policy)
        (self.root / qg.POLICY_PATH).write_text(
            yaml.safe_dump(self.policy, allow_unicode=True, sort_keys=False), encoding="utf-8"
        )

    def _enable_standing_policy(self):
        policy = copy.deepcopy(self.policy)
        policy.pop("approval_kind", None)
        policy["owner_authorization_mode"] = "standing"
        policy["standing_authorization_kind"] = STANDING_KIND
        policy["standing_authorization_file"] = STANDING_REL
        policy["pilots"]["demo"].pop("approval_file", None)
        self._write_policy(policy)

    def _write_standing(self, record):
        path = self.root / STANDING_REL
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(record, bytes):
            path.write_bytes(record)
        elif isinstance(record, str):
            path.write_text(record, encoding="utf-8")
        else:
            path.write_text(yaml.safe_dump(record, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def _audit_with_standing(self, record, ev=None):
        """Publish-ready audit with trusted standing mode and the supplied standing record/file."""
        self._enable_standing_policy()
        self._write(ev if ev is not None else self.base, approval=False, published=True)
        if record is not ABSENT:
            self._write_standing(record)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        return errors

    # C2b: 新候选的公开证据可移植性 Fail Closed；2.7 旧政策不声明标志时行为不变。
    def test_portability_flag_accepts_clean_candidate_evidence(self):
        self._set_portability_flag(True)
        self.assertEqual(self._audit(self.base, published=False), [])

    def test_portability_flag_rejects_absolute_profile_email_and_token_patterns(self):
        self._set_portability_flag(True)
        leaks = {
            "windows-drive": r"来源快照位于 D:\Workspace\02_Work\private\lesson-01.html",
            "windows-user-profile": r"运行环境 C:\Users\alice\miniconda3\python.exe",
            "posix-home": "原记录 /home/alice/private/lesson-01.html",
            "email": "可联系 alice@example.com",
            "github-token": "冒烟命令 token=ghp_" + "A1b2" * 9,
            "password-assignment": "调试快照 password=hunter2hunter2",
        }
        for name, leak in leaks.items():
            with self.subTest(name=name):
                ev = copy.deepcopy(self.base)
                ev["chapters"]["ch01"]["coverage"][0]["evidence"] = leak
                errors = self._audit(self._resign(ev), published=False)
                self.assertTrue(any("公开证据可移植性扫描未通过" in e for e in errors), (name, errors))
                joined = "\n".join(errors)
                self.assertNotIn("alice", joined)
                self.assertNotIn("hunter2", joined)
                self.assertNotIn("ghp_", joined)
                self.assertNotIn("D:\\Workspace", joined)

    def test_portability_flag_rejects_leaks_in_referenced_check_and_review_files(self):
        self._set_portability_flag(True)
        self.tech_log.write_text("run contact alice@example.com\n", encoding="utf-8")
        ev = copy.deepcopy(self.base)
        ev["technical_checks"][0]["sha256"] = sha(self.tech_log.read_bytes())
        errors = self._audit(self._resign(ev), published=False)
        self.assertTrue(any("公开证据可移植性扫描未通过" in e and "demo-checks.txt" in e for e in errors), errors)
        self.assertNotIn("alice", "\n".join(errors))

        self.tech_log.write_text("static gate passed\n", encoding="utf-8")
        self.report_path.write_text("reviewer notes mention /home/alice/private/source\n", encoding="utf-8")
        ev = copy.deepcopy(self.base)
        for review in ev["chapters"]["ch01"]["reviews"].values():
            review["report_sha256"] = sha(self.report_path.read_bytes())
        errors = self._audit(self._resign(ev), published=False)
        self.assertTrue(any("公开证据可移植性扫描未通过" in e and "demo-review.md" in e for e in errors), errors)
        self.assertNotIn("alice", "\n".join(errors))

    def test_portability_flag_fails_closed_on_unscannable_public_evidence(self):
        self._set_portability_flag(True)
        self.tech_log.write_bytes(b"\xff\xfe\x00\x01not-utf8\n")
        ev = copy.deepcopy(self.base)
        ev["technical_checks"][0]["sha256"] = sha(self.tech_log.read_bytes())
        errors = self._audit(self._resign(ev), published=False)
        self.assertTrue(any("无法按 UTF-8 文本扫描的公开证据文件" in e for e in errors), errors)

    def test_portability_flag_scans_raw_evidence_file_comments(self):
        self._set_portability_flag(True)
        self._write(self.base, published=False)
        evidence_path = self.root / "docs/course-collection/reviews/demo-quality.yaml"
        with evidence_path.open("a", encoding="utf-8") as handle:
            handle.write("# raw comment: local copy at C:\\Users\\alice\\private\\candidate.yaml\n")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("公开证据可移植性扫描未通过" in e for e in errors), errors)

    def test_portability_flag_absent_or_false_keeps_2_7_evidence_compatible(self):
        leak = r"D:\Workspace\02_Work\private\lesson-01.html；alice@example.com；token=ghp_" + "A1b2" * 9
        for name, flag in (("absent", None), ("false", False)):
            with self.subTest(name=name):
                self._set_portability_flag(flag)
                ev = copy.deepcopy(self.base)
                ev["chapters"]["ch01"]["coverage"][0]["evidence"] = leak
                errors = self._audit(self._resign(ev), published=False)
                self.assertEqual(errors, [], (name, errors))

    def test_top_level_portability_flag_applies_to_candidates(self):
        self._set_portability_flag(True, level="policy")
        self.assertEqual(self._audit(self.base, published=False), [])
        ev = copy.deepcopy(self.base)
        ev["chapters"]["ch01"]["coverage"][0]["evidence"] = "见 D:\\Workspace\\private\\lesson-01.html"
        errors = self._audit(self._resign(ev), published=False)
        self.assertTrue(any("公开证据可移植性扫描未通过" in e for e in errors), errors)

    def test_invalid_portability_flag_type_fails_closed(self):
        self._set_portability_flag("true")
        errors = self._audit(self.base, published=False)
        self.assertTrue(any("require_portable_public_evidence 必须是布尔值" in e for e in errors), errors)

    # positive fixtures / green paths
    def test_reviewing_candidate_passes_without_owner_approval(self):
        self.assertEqual(self._audit(self.base, published=False), [])

    def test_publish_ready_with_separate_bound_owner_approval_passes(self):
        self.assertEqual(self._audit(self.base, approval=True, published=True), [])

    # G1: trusted pilot identity cannot be cancelled by evidence flag / embedded approval
    def test_pilot_false_cannot_bypass_trusted_pilot_policy(self):
        ev = copy.deepcopy(self.base); ev["pilot"] = False
        errs = self._audit(ev, published=False)
        self.assertTrue(any("不能取消首门审批" in e for e in errs), errs)

    def test_embedded_pilot_approval_is_rejected_even_when_evidence_has_one(self):
        ev = copy.deepcopy(self.base); ev["pilot_approval"] = {"approved_by": "owner", "approved_at": "x", "quote": "self-filled"}
        errs = self._audit(ev)
        self.assertTrue(any("批准记录不得嵌入" in e for e in errs), errs)

    def test_missing_owner_approval_blocks_publication(self):
        errs = self._audit(self.base, approval=False, published=True)
        self.assertTrue(any("首门试点尚未获得所有者明确批准" in e for e in errs), errs)

    def test_approval_with_wrong_release_binding_blocks(self):
        ev = copy.deepcopy(self.base); self._write(ev, approval=True, published=True)
        path = self.root / APPROVAL_REL; app = yaml.safe_load(path.read_text(encoding="utf-8")); app["release_fingerprint"] = "0" * 64
        path.write_text(yaml.safe_dump(app, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("所有者批准未绑定当前发布清单指纹" in e for e in errors), errors)

    def _owner_approval_fixture(self, ev):
        return {
            "schema": qg.APPROVAL_SCHEMA, "approval_kind": "pilot_publication",
            "reader_id": "demo", "course_id": "demo",
            "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00",
            "quote": "fixture only: owner approves release",
            "content_fingerprint": ev["content_fingerprint"],
            "release_fingerprint": ev["release_fingerprint"],
            "scope": {"chapters": ["ch01"], "deliverables": ["pdf", "html", "source"]},
            "accepted_issues": [],
        }

    def _approval_errors(self, ev, approval):
        """Write approval-shaped YAML in the isolated fixture and audit the publication path."""
        self._write(ev, approval=False, published=True)
        path = self.root / APPROVAL_REL
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(approval, bytes):
            path.write_bytes(approval)
        elif isinstance(approval, str):
            path.write_text(approval, encoding="utf-8")
        else:
            path.write_text(yaml.safe_dump(approval, allow_unicode=True, sort_keys=False), encoding="utf-8")
        try:
            errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        except Exception as exc:  # a malformed approval must be a controlled rejection, never a traceback
            self.fail(f"审计因非法批准记录抛出未捕获异常 {type(exc).__name__}: {exc}")
        return errors

    # F1: independent owner approval must fail closed for empty/non-mapping/unreadable/malformed records.
    def test_empty_or_non_mapping_owner_approval_blocks_publication(self):
        raw_cases = {
            "blank": "  \n\t\n",
            "yaml-null": "null\n",
            "empty-mapping": "{}\n",
            "empty-sequence": "[]\n",
            "false": "false\n",
            "string": "owner approved\n",
            "number": "42\n",
            "malformed-yaml": "schema: [unterminated\n",
            "invalid-utf8": b"\xff\xfe\x00\x00",
        }
        for name, raw in raw_cases.items():
            with self.subTest(name=name):
                errors = self._approval_errors(self.base, raw)
                self.assertTrue(any("批准记录" in e for e in errors), errors)

    def test_approval_missing_or_invalid_required_fields_blocks_publication(self):
        required = (
            "schema", "approval_kind", "reader_id", "course_id", "approved_by",
            "approved_at", "quote", "content_fingerprint", "release_fingerprint", "scope",
        )
        for field in required:
            with self.subTest(field=field):
                app = self._owner_approval_fixture(self.base)
                app.pop(field)
                errors = self._approval_errors(self.base, app)
                self.assertTrue(any("批准" in e for e in errors), (field, errors))

    def test_approval_wrong_field_types_are_controlled_rejections(self):
        malformed = {
            "schema-list": ("schema", [qg.APPROVAL_SCHEMA]),
            "approval-kind-list": ("approval_kind", ["pilot_publication"]),
            "reader-id-number": ("reader_id", 123),
            "course-id-null": ("course_id", None),
            "approved-by-list": ("approved_by", ["owner"]),
            "approved-at-number": ("approved_at", 20261223),
            "quote-mapping": ("quote", {"text": "approved"}),
            "content-fingerprint-number": ("content_fingerprint", 123),
            "release-fingerprint-list": ("release_fingerprint", ["0" * 64]),
            "scope-sequence": ("scope", ["ch01"]),
            "scope-chapters-string": (("scope", "chapters"), "ch01"),
            "scope-chapters-non-string": (("scope", "chapters"), ["ch01", {"id": "ch02"}]),
            "scope-deliverables-mapping": (("scope", "deliverables"), {"kinds": ["pdf"]}),
            "scope-deliverables-non-string": (("scope", "deliverables"), ["pdf", 1]),
            "accepted-issues-null": ("accepted_issues", None),
            "accepted-issues-string": ("accepted_issues", "D-ACC"),
            "accepted-issues-mappings": ("accepted_issues", [{"id": "D-ACC"}, {"id": "D-OTHER"}]),
        }
        for name, (key, value) in malformed.items():
            with self.subTest(name=name):
                app = self._owner_approval_fixture(self.base)
                if isinstance(key, tuple):
                    app[key[0]][key[1]] = value
                else:
                    app[key] = value
                errors = self._approval_errors(self.base, app)
                self.assertTrue(errors, name)
                self.assertTrue(any("批准" in e for e in errors), (name, errors))

    def test_approval_wrong_scope_fingerprint_or_identity_rejects(self):
        mismatches = {
            "schema": ("schema", "course-owner-approval-v0"),
            "approval-kind": ("approval_kind", "publication"),
            "reader-id": ("reader_id", "other"),
            "course-id": ("course_id", "other"),
            "content-fingerprint": ("content_fingerprint", "0" * 64),
            "release-fingerprint": ("release_fingerprint", "f" * 64),
            "scope-chapters": (("scope", "chapters"), ["ch02"]),
            "scope-chapters-extra": (("scope", "chapters"), ["ch01", "ch02"]),
            "scope-chapters-duplicate": (("scope", "chapters"), ["ch01", "ch01"]),
            "scope-deliverables": (("scope", "deliverables"), ["pdf", "html"]),
            "scope-deliverables-extra": (("scope", "deliverables"), ["pdf", "html", "source", "extra"]),
            "scope-deliverables-duplicate": (("scope", "deliverables"), ["pdf", "pdf", "html", "source"]),
        }
        for name, (key, value) in mismatches.items():
            with self.subTest(name=name):
                app = self._owner_approval_fixture(self.base)
                if isinstance(key, tuple):
                    app[key[0]][key[1]] = value
                else:
                    app[key] = value
                errors = self._approval_errors(self.base, app)
                self.assertTrue(errors, (name, errors))

    def test_complete_approval_fixture_remains_valid(self):
        app = self._owner_approval_fixture(self.base)
        errors = self._approval_errors(self.base, app)
        self.assertEqual(errors, [])

    # Owner standing publication authorization (2026-12-24) is selected only by trusted policy.
    def test_standing_authorization_publishes_without_per_version_approval_file(self):
        record = self._standing_record()
        errors = self._audit_with_standing(record)
        self.assertEqual(errors, [])
        self.assertFalse((self.root / APPROVAL_REL).exists())
        self.assertEqual(set(record) & {"content_fingerprint", "release_fingerprint"}, set())

    def test_explicit_per_version_mode_keeps_legacy_approval_flow(self):
        policy = copy.deepcopy(self.policy)
        policy["owner_authorization_mode"] = "per_version"
        self._write_policy(policy)
        self._write(self.base, approval=True, published=True)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertEqual(errors, [])

    def test_missing_standing_authorization_blocks_even_with_per_version_approval_file(self):
        self._enable_standing_policy()
        self._write(self.base, approval=True, published=True)
        self.assertTrue((self.root / APPROVAL_REL).is_file())
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("长期所有者授权" in e and "缺失" in e for e in errors), errors)

    def test_empty_or_malformed_standing_authorization_blocks_controlled(self):
        raw_cases = {
            "blank": "  \n\t\n",
            "yaml-null": "null\n",
            "empty-mapping": "{}\n",
            "empty-sequence": "[]\n",
            "false": "false\n",
            "string": "owner authorized standing publication\n",
            "number": "42\n",
            "malformed-yaml": "scope: [unterminated\n",
            "invalid-utf8": b"\xff\xfe\x00\x00",
        }
        for name, raw in raw_cases.items():
            with self.subTest(name=name):
                try:
                    errors = self._audit_with_standing(raw)
                except Exception as exc:  # a malformed standing record must never produce a traceback
                    self.fail(f"审计因非法长期所有者授权抛出未捕获异常 {type(exc).__name__}: {exc}")
                self.assertTrue(any("长期所有者授权" in e for e in errors), (name, errors))

    def test_standing_authorization_required_fields_are_nonempty_and_typed(self):
        for field in tuple(self._standing_record()):
            with self.subTest(field=field):
                record = self._standing_record()
                record.pop(field)
                errors = self._audit_with_standing(record)
                self.assertTrue(any("长期所有者授权" in e for e in errors), (field, errors))

        required_strings = (
            "schema", "authorization_kind", "status", "authorized_by", "recorded_by",
            "recorded_at", "effective_from", "quote", "scope",
        )
        for field in required_strings:
            with self.subTest(field=f"{field}-as-number"):
                record = self._standing_record()
                record[field] = 42
                errors = self._audit_with_standing(record)
                self.assertTrue(any("长期所有者授权" in e for e in errors), (field, errors))

    def test_standing_authorization_wrong_values_and_types_block(self):
        invalid_values = {
            "schema-per-version": ("schema", qg.APPROVAL_SCHEMA),
            "authorization-kind": ("authorization_kind", "pilot_publication"),
            "authorization-kind-list": ("authorization_kind", ["standing_publication"]),
            "status-revoked": ("status", "revoked"),
            "authorized-by-lead": ("authorized_by", "lead"),
            "authorized-by-agent": ("authorized_by", "generated-agent"),
            "recorded-by-owner": ("recorded_by", "owner"),
            "recorded-at-invalid-date": ("recorded_at", "2026-13-40"),
            "recorded-at-number": ("recorded_at", 20261224),
            "effective-from-invalid-format": ("effective_from", "24/12/2026"),
            "effective-from-after-recorded": ("effective_from", "2026-12-25"),
            "quote-other-text": ("quote", "owner approves this release"),
            "quote-list": ("quote", [STANDING_QUOTE]),
            "scope-partial": ("scope", "confirmed stage plans in task scope"),
            "scope-list": ("scope", [STANDING_SCOPE]),
            "per-version-approval-required-true": ("per_version_approval_required", True),
            "per-version-approval-required-string": ("per_version_approval_required", "false"),
            "conditions-empty": ("conditions", []),
            "conditions-string": ("conditions", "conditions apply"),
            "conditions-blank-entry": ("conditions", ["gate remains mandatory", ""]),
            "conditions-mapping-entry": ("conditions", ["gate remains mandatory", {"text": "x"}]),
            "content-fingerprint-binding": ("content_fingerprint", "0" * 64),
            "release-fingerprint-binding": ("release_fingerprint", "0" * 64),
            "per-version-approved-at": ("approved_at", "2026-12-24T12:00:00+08:00"),
            "wrong-authorization-field": ("approval_kind", "pilot_publication"),
            "non-string-extra-key": (17, "not allowed"),
        }
        for name, (key, value) in invalid_values.items():
            with self.subTest(name=name):
                record = self._standing_record()
                record[key] = value
                errors = self._audit_with_standing(record)
                self.assertTrue(any("长期所有者授权" in e for e in errors), (name, errors))

    def test_invalid_owner_authorization_modes_and_incomplete_standing_config_block(self):
        for value in ("auto", "none", "", "standing ", "STANDING", None, ["standing"], {"mode": "standing"}):
            with self.subTest(mode=value):
                policy = copy.deepcopy(self.policy)
                policy["owner_authorization_mode"] = value
                self._write_policy(policy)
                self._write(self.base, approval=True, published=True)
                errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
                self.assertTrue(any("owner_authorization_mode" in e for e in errors), (value, errors))

        for field in ("standing_authorization_kind", "standing_authorization_file"):
            with self.subTest(missing_configuration=field):
                policy = copy.deepcopy(self.policy)
                policy.pop("approval_kind", None)
                policy["owner_authorization_mode"] = "standing"
                policy["standing_authorization_kind"] = STANDING_KIND
                policy["standing_authorization_file"] = STANDING_REL
                policy["pilots"]["demo"].pop("approval_file", None)
                policy.pop(field)
                self._write_policy(policy)
                self._write_standing(self._standing_record())
                self._write(self.base, approval=False, published=True)
                errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
                self.assertTrue(any(field in e for e in errors), (field, errors))

        policy = copy.deepcopy(self.policy)
        policy.pop("approval_kind", None)
        policy["owner_authorization_mode"] = "standing"
        policy["standing_authorization_kind"] = "pilot_publication"
        policy["standing_authorization_file"] = STANDING_REL
        policy["pilots"]["demo"].pop("approval_file", None)
        self._write_policy(policy)
        self._write_standing(self._standing_record())
        self._write(self.base, approval=False, published=True)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("standing_authorization_kind" in e for e in errors), errors)

    def test_standing_fields_without_mode_are_not_silently_ignored(self):
        policy = copy.deepcopy(self.policy)
        policy["standing_authorization_kind"] = STANDING_KIND
        policy["standing_authorization_file"] = STANDING_REL
        self._write_policy(policy)
        self._write(self.base, approval=True, published=True)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("owner_authorization_mode" in e for e in errors), errors)

    def test_standing_authorization_does_not_waive_substantive_publication_checks(self):
        def remove_technical_checks(ev):
            ev["technical_checks"] = []

        def remove_deliverables(ev):
            ev.pop("deliverables", None)

        def remove_coverage(ev):
            ev["chapters"]["ch01"]["coverage"] = []

        def remove_review(ev):
            ev["chapters"]["ch01"]["reviews"].pop("fidelity")

        def corrupt_release_fingerprint(ev):
            ev["release_fingerprint"] = "0" * 64

        def corrupt_review_binding(ev):
            ev["chapters"]["ch01"]["reviews"]["fidelity"]["candidate_sha256"] = "0" * 64

        cases = (
            ("technical-checks", remove_technical_checks, "缺少政策要求的必需技术检查"),
            ("deliverables", remove_deliverables, "缺少最终交付物"),
            ("coverage", remove_coverage, "coverage 不能为空"),
            ("missing-review", remove_review, "缺少 fidelity 审阅记录"),
            ("release-fingerprint", corrupt_release_fingerprint, "发布清单指纹"),
            ("review-binding", corrupt_review_binding, "未绑定当前章节正文哈希"),
        )
        for name, mutate, needle in cases:
            with self.subTest(name=name):
                ev = self._resign(copy.deepcopy(self.base))
                mutate(ev)
                errors = self._audit_with_standing(self._standing_record(), ev)
                self.assertTrue(any(needle in e for e in errors), (name, errors))

    def test_standing_authorization_cannot_implicitly_accept_substantive_limitations(self):
        issue = {
            "id": "D-ACC", "severity": "P2", "status": "accepted", "location": "1.3",
            "source_locator": "Lesson01.html#1.3", "finding": "原件显示值差异未解释，保留原显示并披露",
            "evidence": "独立复算", "acceptance_basis": "候选自述：由所有者决定接受为明示限制",
        }
        ev = copy.deepcopy(self.base)
        ev["chapters"]["ch01"]["issues"] = [issue]
        ev = self._resign(ev)
        errors = self._audit_with_standing(self._standing_record(), ev)
        self.assertTrue(any("长期所有者授权" in e and "D-ACC" in e for e in errors), errors)
        self.assertTrue(any("明确接受" in e for e in errors), errors)

    def test_standing_mode_does_not_accept_per_version_or_machine_generated_records(self):
        self._enable_standing_policy()
        self._write(self.base, approval=True, published=True)
        legacy_approval = yaml.safe_load((self.root / APPROVAL_REL).read_text(encoding="utf-8"))
        self._write_standing(legacy_approval)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("长期所有者授权" in e for e in errors), errors)

        machine = {
            "schema": "candidate-release-verification-v1",
            "generated_by": "release-bot",
            "verified_at": "2026-12-24",
            "status": "passed",
            "release_fingerprint": self.base["release_fingerprint"],
        }
        errors = self._audit_with_standing(machine)
        self.assertTrue(any("长期所有者授权" in e for e in errors), errors)

        # Candidate evidence cannot select or cancel the trusted owner-authorization mode.
        ev_selector = copy.deepcopy(self.base)
        ev_selector["owner_authorization_mode"] = "per_version"
        ev_selector["standing_authorization_file"] = APPROVAL_REL
        ev_selector = self._resign(ev_selector)
        errors = self._audit_with_standing(self._standing_record(), ev_selector)
        self.assertTrue(any("只能由 quality-policy.yaml 设定" in e for e in errors), errors)

        # A structurally valid standing record embedded in candidate evidence is still not the
        # separately stored project record named by trusted policy.
        ev = copy.deepcopy(self.base)
        ev["standing_authorization"] = self._standing_record()
        ev = self._resign(ev)
        self._enable_standing_policy()
        self._write(ev, approval=False, published=True)
        (self.root / STANDING_REL).unlink(missing_ok=True)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("长期所有者授权" in e and "缺失" in e for e in errors), errors)

    # G2: two-layer fingerprints cover assets/source/evidence/deliverables, and stale reviews/approval fail
    def test_referenced_image_change_invalidates_review_binding(self):
        self._write(self.base, published=False)
        self.asset.write_bytes(b"\x89PNG\r\n\x1a\nfixture-figure-v2-changed")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("引用资产 fig-one.png 哈希与证据不一致" in e for e in errors), errors)
        self.assertTrue(any("chapter_content_sha256" in e or "章节内容指纹" in e for e in errors), errors)

    def test_source_archive_or_member_change_blocks(self):
        self._write(self.base, published=False)
        with zipfile.ZipFile(self.archive, "w") as zf:
            zf.writestr("stat501/Lesson01.html", "tampered source")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("来源归档当前哈希" in e or "source_sha256" in e for e in errors), errors)

    def test_tampered_review_report_blocks(self):
        self._write(self.base, published=False)
        self.report_path.write_text("被改动", encoding="utf-8")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("审阅报告哈希不一致" in e for e in errors), errors)

    def test_changed_deliverable_breaks_hash_release_fp_and_approval(self):
        self._write(self.base, approval=True, published=True)
        self.pdf.write_bytes(b"%PDF-1.7\nchanged after approval\n")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("最终交付物 pdf 哈希与证据不一致" in e for e in errors), errors)
        # Updating the evidence's deliverable hash without a new release fingerprint/approval also fails.
        ev2 = copy.deepcopy(self.base); ev2["deliverables"][0]["sha256"] = sha(self.pdf.read_bytes())
        errors2 = self._audit(ev2, approval=True, published=True)
        self.assertTrue(any("发布清单指纹与证据/交付物不一致" in e for e in errors2), errors2)
        self.assertTrue(any("所有者批准未绑定当前发布清单指纹" in e for e in errors2), errors2)

    def test_evidence_change_breaks_release_fp_and_approval(self):
        ev = copy.deepcopy(self.base); ev["captured_at"] = "2026-12-24"
        errors = self._audit(ev, approval=True, published=True)
        self.assertTrue(any("发布清单指纹与证据/交付物不一致" in e for e in errors), errors)

    def test_delta_review_is_explicitly_supported_for_reviewing_but_not_full_release(self):
        # baseline = current fixture; change body+manifest+evidence and record a delta review with separate baseline report.
        old = copy.deepcopy(self.base); old_digest = old["chapters"]["ch01"]["chapter_content_sha256"]
        baseline_report = self.root / "docs/course-collection/reviews/demo-review-baseline.md"
        baseline_report.write_bytes(self.report_path.read_bytes())
        self.body = "2.7 返工候选正文，含公式 $x^2$。\n\n{{< reader-figure src=\"fig-one.png\" caption=\"图 1.1\" >}}\n\n新增已复核段落。\n"
        self.body_path.write_bytes(self.body.encode("utf-8")); self.report_path.write_text("# 增量复核\n\n仅复核新增段落。\n", encoding="utf-8")
        ev = self._evidence()
        old_sha = old["chapters"]["ch01"]["candidate_sha256"]
        for direction in DIRECTIONS:
            rv = ev["chapters"]["ch01"]["reviews"][direction]
            rv["scope"] = "delta"; rv["baseline_content_sha256"] = old_digest; rv["candidate_sha256"] = ev["chapters"]["ch01"]["candidate_sha256"]
            rv["changed_scope"] = "新增段落及受影响语境"; rv["baseline_report"] = "docs/course-collection/reviews/demo-review-baseline.md"
            rv["baseline_report_sha256"] = sha(baseline_report.read_bytes())
        # freeze new content / book verification values before rewriting evidence
        ev["chapters"]["ch01"]["candidate_sha256"] = sha(self.body.encode())
        ev.pop("content_fingerprint", None); ev.pop("release_fingerprint", None)
        for direction in DIRECTIONS:
            rv=ev["chapters"]["ch01"]["reviews"][direction]; rv["candidate_sha256"]=ev["chapters"]["ch01"]["candidate_sha256"]
        ev["content_fingerprint"] = qg.candidate_bundle_sha256(ev); ev["book_review"]["content_fingerprint"] = ev["content_fingerprint"]; ev["release_fingerprint"] = qg.release_fingerprint(ev)
        # reviewing structural check accepts explicit baseline+delta binding
        errors = self._audit(ev, published=False)
        self.assertFalse(any("要求全篇三方向复审" in e for e in errors), errors)
        # publication-ready check refuses delta for pilot final; requires full_chapter
        self._write(ev, approval=False, published=True)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("要求全篇三方向复审" in e for e in errors), errors)

    # G3: required checks and coverage are enforced from trusted policy
    def test_removing_required_technical_check_blocks(self):
        ev = copy.deepcopy(self.base); ev["technical_checks"] = []
        errors = self._audit(ev, approval=False, published=True)
        self.assertTrue(any("缺少政策要求的必需技术检查" in e for e in errors), errors)

    def test_required_technical_check_cannot_be_not_applicable(self):
        ev = copy.deepcopy(self.base); ev["technical_checks"][0].update({"status": "not_applicable", "reason": "省略"})
        errors = self._audit(ev, approval=False, published=True)
        self.assertTrue(any("不得标 not_applicable" in e for e in errors), errors)

    def test_missing_required_section_blocks(self):
        ev = copy.deepcopy(self.base); ev["chapters"]["ch01"]["coverage"] = ev["chapters"]["ch01"]["coverage"][:1]
        errors = self._audit(ev, published=False)
        self.assertTrue(any("缺少必要覆盖小节 ['sec-2']" in e for e in errors), errors)

    def test_duplicate_coverage_section_blocks(self):
        ev = copy.deepcopy(self.base); cov = ev["chapters"]["ch01"]["coverage"]; cov.append(copy.deepcopy(cov[0]))
        errors = self._audit(ev, published=False)
        self.assertTrue(any("coverage section_id 重复 sec-1" in e for e in errors), errors)

    def test_required_section_marked_not_applicable_without_policy_basis_blocks(self):
        ev = copy.deepcopy(self.base); item = ev["chapters"]["ch01"]["coverage"][1]; item["status"] = "not_applicable"; item["reason"] = "省略理由"
        errors = self._audit(ev, published=False)
        self.assertTrue(any("必要小节 sec-2 不得标 not_applicable" in e for e in errors), errors)

    def test_reviewer_cannot_be_producer(self):
        ev = copy.deepcopy(self.base)
        for rv in ev["chapters"]["ch01"]["reviews"].values(): rv["reviewer"] = "lead"
        errors = self._audit(ev, published=False)
        self.assertTrue(any("审阅者不能是生成者" in e for e in errors), errors)

    def test_open_p1_blocks_and_resolved_p1_requires_resolution(self):
        issue = {"id": "D-1", "severity": "P1", "status": "open", "location": "1.1", "source_locator": "Lesson01.html#1.1", "finding": "重要遗漏", "evidence": "对照原文"}
        ev = copy.deepcopy(self.base); ev["chapters"]["ch01"]["issues"] = [issue]
        errors = self._audit(ev, published=False); self.assertTrue(any("尚有未解决实质性问题 D-1" in e for e in errors), errors)
        issue2 = dict(issue, status="resolved"); ev["chapters"]["ch01"]["issues"] = [issue2]
        errors = self._audit(ev, published=False); self.assertTrue(any("缺少 resolution" in e for e in errors), errors)

    def test_documented_external_blocker_is_explicit_in_reviewing_but_blocks_publication(self):
        issue = {"id": "D-EXT", "severity": "P2", "status": "blocked", "location": "1.3", "source_locator": "Lesson01.html#1.3",
                 "finding": "官方原数据缺失，练习当前无法从官方来源完成", "evidence": "下载/尝试记录",
                 "blocker": "官方现行链接只返回 HTML；旧文件不可得，替代需所有者决定"}
        ev = copy.deepcopy(self.base); ev["chapters"]["ch01"]["issues"] = [issue]
        self.assertEqual(self._audit(ev, published=False), [])
        errors = self._audit(ev, published=True, approval=True)
        self.assertTrue(any("真实外部阻断（blocked）" in e for e in errors), errors)

    def test_owner_approval_must_explicitly_list_any_accepted_limitation(self):
        issue = {"id": "D-ACC", "severity": "P2", "status": "accepted", "location": "1.3", "source_locator": "Lesson01.html#1.3",
                 "finding": "原件显示值差异未解释，保留原显示并披露", "evidence": "独立复算", "acceptance_basis": "由所有者决定接受为明示限制"}
        ev = copy.deepcopy(self.base); ev["chapters"]["ch01"]["issues"] = [issue]
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        # without explicit owner accepted_issues list in approval -> blocked at publishing
        errors = self._audit(ev, published=True, approval=True)
        self.assertTrue(any("接受的实质限制清单" in e for e in errors), errors)
        # Fix approval binding (new release fp due issue change) and explicitly list accepted issue.
        self._write(ev, approval=False, published=True)
        path = self.root / APPROVAL_REL
        app = {"schema": qg.APPROVAL_SCHEMA, "approval_kind": "pilot_publication", "reader_id": "demo", "course_id": "demo",
               "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00", "quote": "fixture only: owner explicitly accepts D-ACC",
               "content_fingerprint": ev["content_fingerprint"], "release_fingerprint": ev["release_fingerprint"],
               "scope": {"chapters": ["ch01"], "deliverables": ["pdf", "html", "source"]}, "accepted_issues": ["D-ACC"]}
        path.parent.mkdir(parents=True, exist_ok=True); path.write_text(yaml.safe_dump(app, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertEqual(errors, [])

    # R2-2: publication_scope opt-in (batch/cumulative) on the original single-unit fixture.
    def _set_pilot_flag(self, key, value=ABSENT):
        policy = copy.deepcopy(self.policy)
        if value is ABSENT:
            policy["pilots"]["demo"].pop(key, None)
        else:
            policy["pilots"]["demo"][key] = value
        self._write_policy(policy)

    def _scoped(self, ev, *, mode="batch", batch_id=ABSENT, baseline=ABSENT, include_baseline=True,
                book_scope="batch", extra_book=None, baseline_map=ABSENT, omit_scope_fields=()):
        ev = copy.deepcopy(ev)
        scope = {"mode": mode, "units": ["ch01"], "cumulative_units": ["ch01"]}
        if batch_id is not ABSENT:
            scope["batch_id"] = batch_id
        elif mode == "batch":
            scope["batch_id"] = "batch-001"
        if include_baseline and (mode == "batch" or baseline is not ABSENT):
            scope["baseline_content_fingerprint"] = None if baseline is ABSENT else baseline
        if baseline_map is not ABSENT:
            scope["baseline_chapter_content_sha256"] = baseline_map
        for field in omit_scope_fields:
            scope.pop(field, None)
        ev["publication_scope"] = scope
        if book_scope == "batch":
            ev["book_review"].update({"review_scope": "batch", "batch_id": scope.get("batch_id"), "cumulative_units": ["ch01"]})
        elif book_scope == "full_book":
            ev["book_review"]["review_scope"] = "full_book"
        for key, value in (extra_book or {}).items():
            if value is ABSENT:
                ev["book_review"].pop(key, None)
            else:
                ev["book_review"][key] = value
        return self._resign(ev)

    def test_publication_scope_requires_trusted_policy_opt_in(self):
        batch = self._scoped(self.base)
        # absent / false pilot flag keeps legacy full-book semantics and rejects new scope as unsupported
        self._set_pilot_flag("allow_scoped_batches", ABSENT)
        errors = self._audit(batch, published=False)
        self.assertTrue(any("unsupported" in e and "allow_scoped_batches" in e for e in errors), errors)
        self._set_pilot_flag("allow_scoped_batches", False)
        errors = self._audit(batch, published=False)
        self.assertTrue(any("unsupported" in e and "allow_scoped_batches" in e for e in errors), errors)
        # top-level policy flag alone is not the pilot opt-in
        policy = copy.deepcopy(self.policy)
        policy["pilots"]["demo"].pop("allow_scoped_batches", None)
        policy["allow_scoped_batches"] = True
        self._write_policy(policy)
        errors = self._audit(batch, published=False)
        self.assertTrue(any("unsupported" in e for e in errors), errors)
        # non-boolean trusted flag fails closed, not silently false
        self._set_pilot_flag("allow_scoped_batches", "true")
        errors = self._audit(self.base, published=False)
        self.assertTrue(any("allow_scoped_batches" in e and "必须是布尔值" in e for e in errors), errors)
        # opt-in true accepts new scope and keeps old no-scope evidence on legacy full-book behavior
        self._set_pilot_flag("allow_scoped_batches", True)
        self.assertEqual(self._audit(self.base, published=False), [])

    def test_publication_scope_opt_in_full_book_and_batch_first_batch_pass(self):
        self._set_pilot_flag("allow_scoped_batches", True)
        # explicit full_book scope with complete units/cumulative
        full = self._scoped(self.base, mode="full_book", batch_id=ABSENT, include_baseline=False, book_scope="full_book")
        self.assertEqual(self._audit(full, published=False), [])
        # legacy no-scope evidence still passes unchanged under opt-in
        self.assertEqual(self._audit(self.base, published=False), [])
        # first batch with batch review passes and reports honest scope notes
        batch = self._scoped(self.base)
        self._write(batch, published=False)
        errors, _, notes = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertEqual(errors, [])
        joined = "\n".join(notes)
        self.assertIn("本证据覆盖批次范围 1/1 单元", joined)
        self.assertIn("未声明整书终审", joined)
        self.assertIn("batch_id=batch-001", joined)

    def test_publication_scope_opt_in_later_batch_requires_caller_baseline(self):
        self._set_pilot_flag("allow_scoped_batches", True)
        first = self._scoped(self.base)
        previous_fp = first["content_fingerprint"]
        later = self._scoped(self.base, baseline=previous_fp)
        # without caller-supplied previous fingerprint -> fail closed despite self-declared match
        errors = self._audit(later, published=False)
        self.assertTrue(any("调用方" in e and "baseline_content_fingerprint" in e for e in errors), errors)
        # with caller-supplied trusted previous fingerprint -> passes through validate_quality
        self._write(later, published=False)
        q_errors, _, q_notes = qg.validate_quality(
            self.root, self.manifest, "demo", chapter_hashes={"ch01": sha(self.body.encode())},
            require_publish_ready=False, baseline_content_fingerprint=previous_fp,
        )
        self.assertEqual(q_errors, [])
        self.assertTrue(any("本证据覆盖批次范围 1/1 单元" in n for n in q_notes), q_notes)
        # wrong caller baseline is rejected
        self._write(later, published=False)
        q_errors, _, _ = qg.validate_quality(
            self.root, self.manifest, "demo", chapter_hashes={"ch01": sha(self.body.encode())},
            require_publish_ready=False, baseline_content_fingerprint="0" * 64,
        )
        self.assertTrue(any("不一致" in e for e in q_errors), q_errors)

    def test_publication_scope_opt_in_book_review_batch_fields_are_checked(self):
        self._set_pilot_flag("allow_scoped_batches", True)
        for name, extra in (
            ("missing-batch-id", {"batch_id": ABSENT}),
            ("wrong-batch-id", {"batch_id": "batch-other"}),
            ("missing-cumulative", {"cumulative_units": ABSENT}),
            ("wrong-cumulative", {"cumulative_units": ["ch02"]}),
        ):
            with self.subTest(name=name):
                ev = self._scoped(self.base, extra_book=extra)
                errors = self._audit(ev, published=False)
                self.assertTrue(errors, (name, errors))
                self.assertTrue(any("book_review" in e or "batch_id" in e or "cumulative_units" in e for e in errors), (name, errors))

    def test_old_legacy_unchanged_still_passes_and_changed_legacy_blocks(self):
        # Remove quality evidence and restore old fixture body / legacy baseline hash.
        old_body = ctb._fixture()[1]["chapters"][0]["body"]
        self._write(self.base, published=True)
        m = copy.deepcopy(self.manifest); m.pop("quality_evidence")
        m["chapters"][0]["translation"]["status"] = "approved"
        m["chapters"][0]["translation"]["manuscript_sha256"] = sha(old_body.encode())
        m["chapters"][0]["publication"]["status"] = "published"
        (self.root / "docs/course-collection/legacy-publication-baseline.yaml").write_text(yaml.safe_dump({"schema": qg.LEGACY_SCHEMA, "captured_at": "2026-12-23", "readers": {"demo": {"ch01": sha(old_body.encode())}}}, allow_unicode=True, sort_keys=False), encoding="utf-8")
        data = copy.deepcopy(self.data); data["chapters"][0]["status"] = "published"; data["chapters"][0]["body"] = old_body
        (self.root / "data/course-collection").mkdir(exist_ok=True)
        self._write_manifest_data(m, data)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertEqual(errors, [])
        # changed old content + updated hash cannot keep legacy exemption
        data["chapters"][0]["body"] = old_body + "\n绕过门禁的改动\n"; m2=copy.deepcopy(m); m2["chapters"][0]["translation"]["manuscript_sha256"]=sha(data["chapters"][0]["body"].encode())
        self._write_manifest_data(m2, data)
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        self.assertTrue(any("旧基线" in e for e in errors), errors)

    def _write_manifest_data(self, m, data):
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(yaml.safe_dump(m, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "data/textbooks/demo.yaml").write_text(yaml.safe_dump(data, allow_unicode=True, sort_keys=False), encoding="utf-8")


if __name__ == "__main__":
    unittest.main(verbosity=2)
