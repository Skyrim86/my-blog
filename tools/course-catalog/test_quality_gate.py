#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""course-quality-v1 门禁回归测试（临时目录，不触碰真实课程）。"""
from __future__ import annotations

import copy
import hashlib
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import check_textbooks as ctb  # noqa: E402
import quality_gate as qg  # noqa: E402


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class QualityGateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="quality-gate-")
        self.root = Path(self.tmp.name)
        self._build_case()

    def tearDown(self):
        self.tmp.cleanup()

    def _build_case(self):
        r = self.root
        for d in [
            r / "data" / "textbooks",
            r / "docs" / "course-collection" / "manifests",
            r / "docs" / "course-collection" / "reviews",
            r / "course-chapters" / "demo",
        ]:
            d.mkdir(parents=True, exist_ok=True)
        m, d = ctb._fixture()
        self.old_body = d["chapters"][0]["body"]
        self.new_body = "2.7 新候选正文，含公式 $x^2$。\n"
        self.manifest = copy.deepcopy(m)
        self.data = copy.deepcopy(d)
        self.manifest["quality_evidence"] = "docs/course-collection/reviews/demo-quality.yaml"
        self.data["chapters"][0]["body"] = self.new_body
        # 真实仓库的 data/textbooks 不含正文；正文唯一来源是 course-chapters。
        self.data["chapters"][0].pop("body", None)
        self.manifest["chapters"][0]["translation"]["manuscript_sha256"] = sha(self.new_body.encode())
        self._write_base()
        self.evidence_path = r / "docs/course-collection/reviews/demo-quality.yaml"
        self.report_path = r / "docs/course-collection/reviews/lesson-review.md"
        self.book_report = r / "docs/course-collection/reviews/book-review.md"
        self.tech_log = r / "docs/course-collection/reviews/technical-checks.txt"
        self.report_path.write_text("# 独立审查\n\n逐节覆盖，无未解决实质问题。\n", encoding="utf-8")
        self.book_report.write_text("# 全书终审\n\n术语、编号、交叉引用一致。\n", encoding="utf-8")
        self.tech_log.write_text("check_textbooks: passed\nhugo build: passed\npdf: passed\n", encoding="utf-8")
        self._write_evidence()

    def _write_base(self):
        r = self.root
        (r / "data" / "course-catalog.yaml").write_text(yaml.safe_dump({
            "schema_version": 2,
            "meta": {"title": "课程", "intro": "fixture", "updated": "2026-12-23"},
            "subjects": [{"id": "statistics", "name": "统计学"}],
            "courses": [{
                "id": "demo", "title": "演示课", "subject": "statistics", "intro": "fixture",
                "status": "published",
                "resource_groups": [{"id": "main", "title": "主要学习资源"}],
                "resources": [{
                    "id": "demo-notes", "group": "main", "kind": "reader",
                    "title": "演示读本", "description": "fixture", "status": "published",
                    "reader": "demo", "primary": True,
                }],
            }],
        }, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (r / "docs/course-collection/manifests/demo.yaml").write_text(
            yaml.safe_dump(self.manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (r / "data/textbooks/demo.yaml").write_text(
            yaml.safe_dump(self.data, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (r / "course-chapters/demo/demo-chapter.md").write_bytes(self.new_body.encode("utf-8"))
        (r / "docs/course-collection/legacy-publication-baseline.yaml").write_text(
            yaml.safe_dump({
                "schema": "course-legacy-publication-baseline-v1", "captured_at": "2026-12-23",
                "readers": {"demo": {"ch01": sha(self.old_body.encode())}},
            }, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def _evidence(self, *, pilot=True, approval=False, issues=None):
        cand = sha(self.new_body.encode())
        ev = {
            "schema": "course-quality-v1", "course_id": "demo", "reader_id": "demo",
            "candidate_version": "2.7.0-candidate.1", "captured_at": "2026-12-23",
            "producer": "lead", "pilot": pilot,
            "source": {
                "id": "demo-src", "archive_sha256": "a" * 64,
                "license": "CC BY-NC-SA 4.0", "license_url": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
            },
            "chapters": {
                "ch01": {
                    "candidate_sha256": cand,
                    "source_locator": "stat501/Lesson01.html",
                    "source_sha256": "c" * 64,
                    "coverage_complete": True,
                    "coverage": [{
                        "source_locator": "Lesson01.html#1.1", "candidate_locator": "1.1",
                        "status": "covered", "evidence": "逐段对照，公式/图/表/练习均核对。",
                    }],
                    "reviews": {
                        direction: {
                            "status": "passed", "reviewer": "independent-reviewer",
                            "reviewed_at": "2026-12-23T10:00:00+08:00",
                            "candidate_sha256": cand,
                            "report": "docs/course-collection/reviews/lesson-review.md",
                            "report_sha256": sha(self.report_path.read_bytes()),
                        } for direction in qg.DIRECTIONS
                    },
                    "issues": issues or [],
                }
            },
            "book_review": {
                "status": "passed", "reviewer": "independent-book-reviewer",
                "reviewed_at": "2026-12-23T11:00:00+08:00",
                "report": "docs/course-collection/reviews/book-review.md",
                "report_sha256": sha(self.book_report.read_bytes()),
            },
            "technical_checks": [{
                "id": "static-gate", "command": "python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math",
                "status": "passed", "checked_at": "2026-12-23T10:30:00+08:00",
                "evidence": "docs/course-collection/reviews/technical-checks.txt",
                "sha256": sha(self.tech_log.read_bytes()),
            }],
        }
        bundle = qg.candidate_bundle_sha256(ev)
        ev["candidate_bundle_sha256"] = bundle
        ev["book_review"]["candidate_bundle_sha256"] = bundle
        if approval:
            ev["pilot_approval"] = {
                "approved_by": "owner", "approved_at": "2026-12-23T12:00:00+08:00",
                "quote": "同意发布本次候选", "candidate_bundle_sha256": bundle,
            }
        return ev

    def _write_evidence(self, **kwargs):
        ev = self._evidence(**kwargs)
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        return ev

    def _audit_errors(self):
        errors, _, _ = ctb.audit(self.root, check_site=False, check_math=False)
        return errors

    def test_valid_pilot_with_approval_passes(self):
        self._write_evidence(pilot=True, approval=True)
        self.assertEqual(self._audit_errors(), [])

    def test_valid_non_pilot_without_approval_passes(self):
        self._write_evidence(pilot=False)
        self.assertEqual(self._audit_errors(), [])

    def test_pilot_missing_approval_blocks(self):
        self._write_evidence(pilot=True, approval=False)
        errs = self._audit_errors()
        self.assertTrue(any("首门试点尚未获得所有者明确批准" in e for e in errs), errs)

    def test_pilot_approval_wrong_bundle_blocks(self):
        ev = self._write_evidence(pilot=True, approval=True)
        ev["pilot_approval"]["candidate_bundle_sha256"] = "0" * 64
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("pilot_approval 未绑定当前候选包" in e for e in errs), errs)

    def test_candidate_changed_after_evidence_blocks(self):
        self._write_evidence(pilot=False)
        (self.root / "course-chapters/demo/demo-chapter.md").write_bytes((self.new_body + "\n改动\n").encode("utf-8"))
        errs = self._audit_errors()
        self.assertTrue(any("候选正文哈希与证据不一致" in e for e in errs), errs)

    def test_missing_coverage_blocks(self):
        self._write_evidence(pilot=False)
        ev = yaml.safe_load(self.evidence_path.read_text(encoding="utf-8"))
        ev["chapters"]["ch01"]["coverage"] = []
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("coverage 不能为空" in e for e in errs), errs)

    def test_not_applicable_without_reason_blocks(self):
        self._write_evidence(pilot=False)
        ev = yaml.safe_load(self.evidence_path.read_text(encoding="utf-8"))
        ev["chapters"]["ch01"]["coverage"][0]["status"] = "not_applicable"
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("缺少 reason" in e for e in errs), errs)

    def test_tampered_report_blocks(self):
        self._write_evidence(pilot=False)
        self.report_path.write_text("被改动", encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("审阅报告哈希不一致" in e for e in errs), errs)

    def test_producer_cannot_be_reviewer(self):
        self._write_evidence(pilot=False)
        ev = yaml.safe_load(self.evidence_path.read_text(encoding="utf-8"))
        for rv in ev["chapters"]["ch01"]["reviews"].values():
            rv["reviewer"] = "lead"
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("审阅者不能是生成者" in e for e in errs), errs)

    def test_open_p1_blocks(self):
        issue = {"id": "D-1", "severity": "P1", "status": "open", "location": "1.1",
                 "source_locator": "Lesson01.html#1.1", "finding": "重要遗漏", "evidence": "对照原文"}
        self._write_evidence(pilot=False, issues=[issue])
        errs = self._audit_errors()
        self.assertTrue(any("未解决的实质性问题 D-1" in e for e in errs), errs)

    def test_refuted_finding_can_be_recorded_as_not_an_issue(self):
        issue = {"id": "D-1", "severity": "P2", "status": "not_an_issue", "location": "1.4",
                 "source_locator": "Lesson01.html#1.4", "finding": "审查者误判图内均值",
                 "evidence": "图内标签与点坐标复算确认原文正确", "resolution": "恢复审阅前正确正文并由独立复核确认"}
        self._write_evidence(pilot=False, issues=[issue])
        self.assertEqual(self._audit_errors(), [])

    def test_resolved_p1_requires_resolution(self):
        issue = {"id": "D-1", "severity": "P1", "status": "resolved", "location": "1.1",
                 "source_locator": "Lesson01.html#1.1", "finding": "重要遗漏", "evidence": "对照原文"}
        self._write_evidence(pilot=False, issues=[issue])
        errs = self._audit_errors()
        self.assertTrue(any("缺少 resolution" in e for e in errs), errs)

    def test_resolved_p1_with_resolution_passes(self):
        issue = {"id": "D-1", "severity": "P1", "status": "resolved", "location": "1.1",
                 "source_locator": "Lesson01.html#1.1", "finding": "重要遗漏", "evidence": "对照原文",
                 "resolution": "已补全并复验", "verified_at": "2026-12-23"}
        self._write_evidence(pilot=False, issues=[issue])
        self.assertEqual(self._audit_errors(), [])

    def test_missing_technical_evidence_blocks(self):
        self._write_evidence(pilot=False)
        ev = yaml.safe_load(self.evidence_path.read_text(encoding="utf-8"))
        ev["technical_checks"] = []
        self.evidence_path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("缺少技术检查证据" in e for e in errs), errs)

    def test_technical_log_hash_mismatch_blocks(self):
        self._write_evidence(pilot=False)
        self.tech_log.write_text("篡改日志", encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("技术检查证据哈希不一致" in e for e in errs), errs)

    def test_changed_legacy_without_quality_evidence_blocks(self):
        self.manifest.pop("quality_evidence")
        self.manifest["chapters"][0]["translation"]["manuscript_sha256"] = sha(self.new_body.encode())
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(
            yaml.safe_dump(self.manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")
        errs = self._audit_errors()
        self.assertTrue(any("旧基线" in e for e in errs), errs)

    def test_unchanged_legacy_still_passes(self):
        self.manifest.pop("quality_evidence")
        self.manifest["chapters"][0]["translation"]["manuscript_sha256"] = sha(self.old_body.encode())
        self.data["chapters"][0].pop("body", None)
        (self.root / "course-chapters/demo/demo-chapter.md").write_bytes(self.old_body.encode("utf-8"))
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(
            yaml.safe_dump(self.manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "data/textbooks/demo.yaml").write_text(
            yaml.safe_dump(self.data, allow_unicode=True, sort_keys=False), encoding="utf-8")
        self.assertEqual(self._audit_errors(), [])

    def test_reviewing_candidate_with_evidence_needs_no_pilot_approval_yet(self):
        # 审阅中候选：没有已发布章节，不应要求所有者批准或技术检查已完成；
        # 但候选/证据绑定与独立审阅仍必须有效。
        self._write_evidence(pilot=True, approval=False)
        self.data["chapters"][0]["status"] = "reviewing"
        self.manifest["chapters"][0]["translation"]["status"] = "reviewed"
        self.manifest["chapters"][0]["publication"]["status"] = "not_published"
        (self.root / "data/textbooks/demo.yaml").write_text(
            yaml.safe_dump(self.data, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(
            yaml.safe_dump(self.manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")
        self.assertEqual(self._audit_errors(), [])

    def test_reviewing_candidate_with_stale_evidence_still_blocks(self):
        self._write_evidence(pilot=True, approval=False)
        self.data["chapters"][0]["status"] = "reviewing"
        self.manifest["chapters"][0]["translation"]["status"] = "reviewed"
        self.manifest["chapters"][0]["publication"]["status"] = "not_published"
        (self.root / "data/textbooks/demo.yaml").write_text(
            yaml.safe_dump(self.data, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "docs/course-collection/manifests/demo.yaml").write_text(
            yaml.safe_dump(self.manifest, allow_unicode=True, sort_keys=False), encoding="utf-8")
        (self.root / "course-chapters/demo/demo-chapter.md").write_bytes((self.new_body + "\n未复审改动\n").encode("utf-8"))
        errs = self._audit_errors()
        self.assertTrue(any("候选正文哈希与证据不一致" in e for e in errs), errs)


if __name__ == "__main__":
    unittest.main(verbosity=2)
