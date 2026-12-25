#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""R2-2 批次/累计出版范围语义测试（course-quality-v2 publication_scope）。

覆盖：
* batch_scope.validate_publication_scope 纯函数：规范化、fail-closed 结构校验；
* quality_gate.validate_quality / validate_publication_gate：可信政策 opt-in、
  首批/后批基线、累计范围、三向审阅（full/delta）、book_review 批次终审与整书终审、
  既有技术检查/交付物/双层指纹/standing 授权强门禁在批次范围内仍全部适用。

所有夹具只存在于 tempfile.TemporaryDirectory 内；不读写真实课程证据、政策或批准。
"""
from __future__ import annotations

import copy
import hashlib
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import batch_scope as bs  # noqa: E402
import quality_gate as qg  # noqa: E402

ABSENT = object()
AUTO = object()
REMOVE = object()
UNITS = ("lesson-01", "lesson-02", "lesson-03")
SHA_A = "a" * 64
SHA_B = "b" * 64


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class PublicationScopePureTests(unittest.TestCase):
    """Pure scope parser/normalizer; no filesystem or policy I/O."""

    ALLOWED = list(UNITS)

    def test_quality_gate_reexports_the_same_scope_validator(self):
        self.assertIs(qg.validate_publication_scope, bs.validate_publication_scope)

    def _scope(self, **overrides):
        scope = {
            "mode": "batch",
            "batch_id": "batch-001",
            "units": ["lesson-01"],
            "cumulative_units": ["lesson-01", "lesson-02"],
            "baseline_content_fingerprint": None,
        }
        scope.update(overrides)
        return scope

    def _book(self, cumulative=("lesson-01", "lesson-02"), *, scope="batch", batch_id="batch-001"):
        book = {"review_scope": scope}
        if scope == "batch":
            book["batch_id"] = batch_id
            book["cumulative_units"] = list(cumulative)
        return book

    def _evidence(self, scope=ABSENT, *, cumulative=("lesson-01", "lesson-02"), chapters=None, book=AUTO):
        ev = {
            "chapters": {u: {} for u in (cumulative if chapters is None else chapters)},
        }
        if scope is not ABSENT:
            ev["publication_scope"] = scope
        if book is AUTO:
            ev["book_review"] = self._book(cumulative)
        elif book is not ABSENT:
            ev["book_review"] = book
        return ev

    def _validate(self, ev, **kwargs):
        kwargs.setdefault("allowed_publish_units", self.ALLOWED)
        kwargs.setdefault("allow_scoped_batches", True)
        try:
            return bs.validate_publication_scope(ev, **kwargs)
        except Exception as exc:  # malformed facts must never raise through the parser
            self.fail(f"validate_publication_scope 抛出未捕获异常 {type(exc).__name__}: {exc}")

    def test_legacy_absent_scope_normalizes_to_full_book(self):
        scope, errors = self._validate(self._evidence(ABSENT, cumulative=tuple(UNITS), book=ABSENT))
        self.assertEqual(errors, [])
        self.assertIsNotNone(scope)
        self.assertFalse(scope["declared"])
        self.assertEqual(scope["mode"], "full_book")
        self.assertEqual(scope["units"], sorted(UNITS))
        self.assertEqual(scope["cumulative_units"], sorted(UNITS))
        self.assertEqual(scope["book_review_scope"], "full_book")
        self.assertTrue(scope["full_book_completed"])

    def test_valid_batch_scope_is_normalized(self):
        ev = self._evidence(
            self._scope(
                units=["lesson-02", "lesson-01"],
                cumulative_units=["lesson-02", "lesson-01"],
                baseline_chapter_content_sha256={"lesson-01": SHA_A, "lesson-02": SHA_B},
            ),
            cumulative=("lesson-01", "lesson-02"),
        )
        scope, errors = self._validate(ev)
        self.assertEqual(errors, [])
        self.assertIsNotNone(scope)
        self.assertTrue(scope["declared"])
        self.assertEqual(scope["mode"], "batch")
        self.assertEqual(scope["batch_id"], "batch-001")
        self.assertEqual(scope["units"], ["lesson-01", "lesson-02"])
        self.assertEqual(scope["cumulative_units"], ["lesson-01", "lesson-02"])
        self.assertIsNone(scope["baseline_content_fingerprint"])
        self.assertEqual(
            scope["baseline_chapter_content_sha256"],
            {"lesson-01": SHA_A, "lesson-02": SHA_B},
        )
        self.assertEqual(scope["book_review_scope"], "batch")
        self.assertEqual(scope["book_review_batch_id"], "batch-001")
        self.assertEqual(scope["book_review_cumulative_units"], ["lesson-01", "lesson-02"])
        self.assertFalse(scope["full_book_completed"])

    def test_non_opt_in_policy_rejects_publication_scope_as_unsupported(self):
        for name, scope in (
            ("batch", self._scope()),
            (
                "full_book",
                {
                    "mode": "full_book",
                    "units": list(UNITS),
                    "cumulative_units": list(UNITS),
                },
            ),
        ):
            with self.subTest(name=name):
                ev = self._evidence(scope, cumulative=tuple(UNITS) if name == "full_book" else ("lesson-01", "lesson-02"))
                _, errors = self._validate(ev, allow_scoped_batches=False)
                self.assertTrue(any("unsupported" in e and "allow_scoped_batches" in e for e in errors), errors)

    def test_non_boolean_policy_opt_in_fails_closed(self):
        for value in ("true", 1, None, [], {}):
            with self.subTest(value=value):
                _, errors = self._validate(
                    self._evidence(ABSENT, cumulative=tuple(UNITS), book=ABSENT),
                    allow_scoped_batches=value,
                )
                self.assertTrue(any("allow_scoped_batches" in e and "必须是布尔值" in e for e in errors), errors)

    def test_malformed_scope_fails_closed_without_exceptions(self):
        def with_scope(**changes):
            scope = self._scope(**changes.pop("scope_updates", {}))
            for key in changes.pop("remove", ()):  # pragma: no branch - explicit removes
                scope.pop(key, None)
            return self._evidence(scope, **changes)

        cases = [
            ("scope-string", {"publication_scope": "batch", "chapters": {"lesson-01": {}}}, {}, "publication_scope"),
            ("scope-list", {"publication_scope": ["batch"], "chapters": {"lesson-01": {}}}, {}, "publication_scope"),
            ("scope-null", {"publication_scope": None, "chapters": {"lesson-01": {}}}, {}, "publication_scope"),
            ("unknown-field", with_scope(scope_updates={"extra": 1}), {}, "未知字段"),
            ("unknown-mode", with_scope(scope_updates={"mode": "partial"}), {}, "mode"),
            ("mode-null", with_scope(scope_updates={"mode": None}), {}, "mode"),
            ("missing-batch-id", with_scope(remove=("batch_id",)), {}, "batch_id"),
            ("empty-batch-id", with_scope(scope_updates={"batch_id": ""}), {}, "batch_id"),
            ("blank-batch-id", with_scope(scope_updates={"batch_id": "  "}), {}, "batch_id"),
            ("unsafe-batch-id-space", with_scope(scope_updates={"batch_id": "batch 01"}), {}, "batch_id"),
            ("unsafe-batch-id-slash", with_scope(scope_updates={"batch_id": "../batch-01"}), {}, "batch_id"),
            ("long-batch-id", with_scope(scope_updates={"batch_id": "a" * 129}), {}, "batch_id"),
            ("non-string-batch-id", with_scope(scope_updates={"batch_id": 7}), {}, "batch_id"),
            ("units-empty", with_scope(scope_updates={"units": []}, book=self._book(("lesson-01",))), {}, "units"),
            ("units-not-list", with_scope(scope_updates={"units": "lesson-01"}), {}, "units"),
            ("units-non-string", with_scope(scope_updates={"units": ["lesson-01", 2]}), {}, "units"),
            ("units-duplicate", with_scope(scope_updates={"units": ["lesson-01", "lesson-01"]}), {}, "重复"),
            ("units-unknown", with_scope(scope_updates={"units": ["lesson-99"]}), {}, "allowed_publish_units"),
            ("cumulative-empty", with_scope(scope_updates={"cumulative_units": []}), {}, "cumulative_units"),
            ("cumulative-not-list", with_scope(scope_updates={"cumulative_units": "lesson-01"}), {}, "cumulative_units"),
            ("cumulative-duplicate", with_scope(scope_updates={"cumulative_units": ["lesson-01", "lesson-01", "lesson-02"]}), {}, "重复"),
            ("cumulative-unknown", with_scope(scope_updates={"cumulative_units": ["lesson-01", "lesson-99"]}), {}, "allowed_publish_units"),
            ("cumulative-missing-batch-unit", with_scope(scope_updates={"units": ["lesson-02"], "cumulative_units": ["lesson-01"]}), {}, "包含"),
            ("chapters-missing", with_scope(chapters=("lesson-01",)), {}, "chapters"),
            ("chapters-extra", with_scope(chapters=("lesson-01", "lesson-02", "lesson-03")), {}, "chapters"),
            ("baseline-field-missing", with_scope(remove=("baseline_content_fingerprint",)), {}, "baseline_content_fingerprint"),
            ("baseline-bad-hex", with_scope(scope_updates={"baseline_content_fingerprint": "xyz"}), {}, "baseline_content_fingerprint"),
            ("baseline-uppercase", with_scope(scope_updates={"baseline_content_fingerprint": "A" * 64}), {}, "baseline_content_fingerprint"),
            ("baseline-number", with_scope(scope_updates={"baseline_content_fingerprint": 42}), {}, "baseline_content_fingerprint"),
            ("baseline-map-bad-type", with_scope(scope_updates={"baseline_chapter_content_sha256": ["x"]}), {}, "baseline_chapter_content_sha256"),
            ("baseline-map-bad-hash", with_scope(scope_updates={"baseline_chapter_content_sha256": {"lesson-01": "bad"}}), {}, "baseline_chapter_content_sha256"),
            ("baseline-map-unknown-unit", with_scope(scope_updates={"baseline_chapter_content_sha256": {"lesson-99": SHA_A}}), {}, "baseline_chapter_content_sha256"),
            ("review-scope-invalid", with_scope(book=self._book(scope="full")), {}, "review_scope"),
            ("batch-review-missing-batch-id", with_scope(book={"review_scope": "batch", "cumulative_units": ["lesson-01", "lesson-02"]}), {}, "batch_id"),
            ("batch-review-wrong-batch-id", with_scope(book=self._book(batch_id="batch-999")), {}, "batch_id"),
            ("batch-review-bad-batch-id-type", with_scope(book={"review_scope": "batch", "batch_id": 12, "cumulative_units": ["lesson-01", "lesson-02"]}), {}, "batch_id"),
            ("batch-review-missing-cumulative", with_scope(book={"review_scope": "batch", "batch_id": "batch-001"}), {}, "cumulative_units"),
            ("batch-review-wrong-cumulative", with_scope(book=self._book(("lesson-01", "lesson-02", "lesson-03"))), {}, "cumulative_units"),
            ("batch-review-duplicate-cumulative", with_scope(book=self._book(("lesson-01", "lesson-02", "lesson-02"))), {}, "cumulative_units"),
            ("partial-claims-full-book", with_scope(book=self._book(scope="full_book")), {}, "full_book"),
            ("partial-defaults-full-book", with_scope(book=ABSENT), {}, "full_book"),
            ("full-book-baseline-non-null", self._evidence({"mode": "full_book", "units": list(UNITS), "cumulative_units": list(UNITS), "baseline_content_fingerprint": SHA_A}, cumulative=tuple(UNITS), book=self._book(scope="full_book")), {}, "baseline_content_fingerprint"),
            ("full-book-batch-review", self._evidence({"mode": "full_book", "units": list(UNITS), "cumulative_units": list(UNITS), "batch_id": "batch-001"}, cumulative=tuple(UNITS), book=self._book(tuple(UNITS))), {}, "full_book"),
            ("full-book-missing-units", self._evidence({"mode": "full_book", "cumulative_units": list(UNITS)}, cumulative=tuple(UNITS), book=self._book(scope="full_book")), {}, "units"),
            ("full-book-missing-cumulative", self._evidence({"mode": "full_book", "units": list(UNITS)}, cumulative=tuple(UNITS), book=self._book(scope="full_book")), {}, "cumulative_units"),
            ("full-book-wrong-units", self._evidence({"mode": "full_book", "units": ["lesson-01", "lesson-02"], "cumulative_units": list(UNITS)}, cumulative=tuple(UNITS), book=self._book(scope="full_book")), {}, "full_book"),
            ("full-book-wrong-cumulative", self._evidence({"mode": "full_book", "units": list(UNITS), "cumulative_units": ["lesson-01", "lesson-02"]}, cumulative=tuple(UNITS), book=self._book(scope="full_book")), {}, "full_book"),
            ("mode-missing-partial", self._evidence({"units": ["lesson-01"], "cumulative_units": ["lesson-01", "lesson-02"]}, cumulative=("lesson-01", "lesson-02"), book=ABSENT), {}, "full_book"),
            ("legacy-batch-review-without-scope", self._evidence(ABSENT, cumulative=tuple(UNITS), book={"review_scope": "batch", "batch_id": "batch-001", "cumulative_units": list(UNITS)}), {}, "review_scope"),
            ("legacy-extra-batch-fields", self._evidence(ABSENT, cumulative=tuple(UNITS), book={"batch_id": "batch-001"}), {}, "book_review"),
        ]
        for name, ev, kwargs, needle in cases:
            with self.subTest(name=name):
                _, errors = self._validate(ev, **kwargs)
                self.assertTrue(errors, name)
                self.assertTrue(any(needle in e for e in errors), (name, errors))
                self.assertIsInstance(errors, list)

    def test_caller_baseline_rules(self):
        # non-first batch requires a caller-provided previous content_fingerprint
        non_first = self._evidence(self._scope(baseline_content_fingerprint=SHA_A))
        _, errors = self._validate(non_first)
        self.assertTrue(any("调用方未提供" in e or "未提供" in e and "baseline_content_fingerprint" in e for e in errors), errors)
        _, errors = self._validate(non_first, baseline_content_fingerprint=SHA_B)
        self.assertTrue(any("不一致" in e and "baseline_content_fingerprint" in e for e in errors), errors)
        _, errors = self._validate(non_first, baseline_content_fingerprint="not-a-sha")
        self.assertTrue(any("baseline_content_fingerprint" in e for e in errors), errors)
        scope, errors = self._validate(non_first, baseline_content_fingerprint=SHA_A)
        self.assertEqual(errors, [])
        self.assertEqual(scope["baseline_content_fingerprint"], SHA_A)
        self.assertFalse(scope["first_batch"])

        # first batch (null) must not be paired with a caller-provided previous fingerprint
        first = self._evidence(self._scope(baseline_content_fingerprint=None))
        scope, errors = self._validate(first)
        self.assertEqual(errors, [])
        self.assertTrue(scope["first_batch"])
        _, errors = self._validate(first, baseline_content_fingerprint=SHA_A)
        self.assertTrue(any("首批" in e and "baseline_content_fingerprint" in e for e in errors), errors)

    def test_mode_missing_defaults_to_full_book_when_complete(self):
        scope_without_mode = {"units": list(UNITS), "cumulative_units": list(UNITS)}
        ev = self._evidence(scope_without_mode, cumulative=tuple(UNITS), book={})
        scope, errors = self._validate(ev)
        self.assertEqual(errors, [])
        self.assertEqual(scope["mode"], "full_book")
        self.assertEqual(scope["book_review_scope"], "full_book")
        self.assertTrue(scope["full_book_completed"])

    def test_caller_baseline_chapter_mapping_strengthens_and_must_match_declared(self):
        ev = self._evidence(
            self._scope(baseline_chapter_content_sha256={"lesson-01": SHA_A}),
            cumulative=("lesson-01", "lesson-02"),
        )
        scope, errors = self._validate(ev, baseline_chapter_content_sha256={"lesson-01": SHA_A})
        self.assertEqual(errors, [])
        self.assertEqual(scope["baseline_chapter_content_sha256"], {"lesson-01": SHA_A})
        _, errors = self._validate(ev, baseline_chapter_content_sha256={"lesson-01": SHA_B})
        self.assertTrue(any("baseline_chapter_content_sha256" in e for e in errors), errors)
        _, errors = self._validate(ev, baseline_chapter_content_sha256={"lesson-99": SHA_A})
        self.assertTrue(any("baseline_chapter_content_sha256" in e for e in errors), errors)
        _, errors = self._validate(ev, baseline_chapter_content_sha256={"lesson-01": "bad"})
        self.assertTrue(any("baseline_chapter_content_sha256" in e for e in errors), errors)

    def test_full_book_completion_requires_explicit_or_default_full_book_on_complete_cumulative(self):
        # batch cumulative reaches all allowed units, but book_review is explicitly batch -> NOT full book
        batch_all = self._evidence(
            self._scope(units=["lesson-03"], cumulative_units=list(UNITS)),
            cumulative=tuple(UNITS),
            book=self._book(tuple(UNITS), scope="batch"),
        )
        scope, errors = self._validate(batch_all)
        self.assertEqual(errors, [])
        self.assertFalse(scope["full_book_completed"])
        self.assertEqual(scope["book_review_scope"], "batch")

        # cumulative all + explicit full_book -> full book completed
        full_all = self._evidence(
            self._scope(units=["lesson-03"], cumulative_units=list(UNITS)),
            cumulative=tuple(UNITS),
            book=self._book(tuple(UNITS), scope="full_book"),
        )
        scope, errors = self._validate(full_all)
        self.assertEqual(errors, [])
        self.assertTrue(scope["full_book_completed"])
        self.assertEqual(scope["book_review_scope"], "full_book")

        # book_review.review_scope absent defaults to full_book; on partial cumulative it must fail
        partial_default = self._evidence(
            self._scope(units=["lesson-01"], cumulative_units=["lesson-01", "lesson-02"]),
            cumulative=("lesson-01", "lesson-02"),
            book={},
        )
        scope, errors = self._validate(partial_default)
        self.assertTrue(any("full_book" in e for e in errors), errors)
        self.assertFalse(scope["full_book_completed"])

        # invalid full_book scope claiming full_book review but batch-mode review -> not completed
        invalid_full = self._evidence(
            {"mode": "full_book", "units": list(UNITS), "cumulative_units": list(UNITS), "batch_id": "batch-001"},
            cumulative=tuple(UNITS),
            book=self._book(tuple(UNITS), scope="batch"),
        )
        scope, errors = self._validate(invalid_full)
        self.assertTrue(errors)
        self.assertFalse(scope["full_book_completed"])


class ScopeFixture:
    """Temp-only multi-unit course fixture (3 units) with real files, hashes and standing record."""

    UNITS = ("lesson-01", "lesson-02", "lesson-03")

    def __init__(self, tmpdir):
        self.root = Path(tmpdir)
        r = self.root
        for d in (
            "docs/course-collection/reviews",
            "docs/course-collection/manifests",
            "course-chapters/demo",
            "assets/images/course-reader",
            "artifacts",
            "data/textbooks",
        ):
            (r / d).mkdir(parents=True, exist_ok=True)
        self.archive_rel = "docs/course-collection/reviews/demo-source.zip"
        self.archive = r / self.archive_rel
        self.member_contents = {u: f"<html>source {u} v1</html>" for u in self.UNITS}
        self._write_archive(self.member_contents)
        self.asset = r / "assets/images/course-reader/fig-one.png"
        self.asset.write_bytes(b"\x89PNG\r\n\x1a\nfixture-figure-v1")
        self.report_rel = "docs/course-collection/reviews/review-full.md"
        self.report_path = r / self.report_rel
        self.report_path.write_text("# 独立审查\n\n完整三方向审查，无未解决实质问题。\n", encoding="utf-8")
        self.baseline_report_rel = "docs/course-collection/reviews/review-baseline.md"
        self.baseline_report_path = r / self.baseline_report_rel
        self.baseline_report_path.write_text("# 基线审核\n\n上一版本完整三方向审查。\n", encoding="utf-8")
        self.book_report_rel = "docs/course-collection/reviews/book-review.md"
        self.book_report_path = r / self.book_report_rel
        self.book_report_path.write_text("# 整书终审\n\n术语、编号、引用一致。\n", encoding="utf-8")
        self.checks_rel = "docs/course-collection/reviews/static-gate.txt"
        self.checks_path = r / self.checks_rel
        self.checks_path.write_text("static gate passed\n", encoding="utf-8")
        self.pdf = r / "artifacts/book.pdf"
        self.pdf.write_bytes(b"%PDF-1.4\nfixture candidate pdf\n")
        self.html = r / "artifacts/book.html"
        self.html.write_text("<!doctype html><title>candidate</title>\n", encoding="utf-8")
        self.source_pkg = r / "artifacts/source.zip"
        with zipfile.ZipFile(self.source_pkg, "w") as zf:
            zf.writestr("chapters/lesson-01/manuscript.md", "fixture source\n")
        self.bodies = {
            "lesson-01": 'Lesson 01 v1.\n\n{{< reader-figure src="fig-one.png" caption="图 1.1" >}}\n',
            "lesson-02": "Lesson 02 v1.\n",
            "lesson-03": "Lesson 03 v1.\n",
        }
        for unit in self.UNITS:
            (r / "course-chapters/demo" / f"{unit}.md").write_text(self.bodies[unit], encoding="utf-8")
        self.hashes = {u: sha(self.bodies[u].encode("utf-8")) for u in self.UNITS}
        self.standing_rel = "docs/course-collection/owner-standing-authorization.yaml"
        self._write_standing()
        self.manifest = {
            "schema": "course-manifest-v1",
            "course_id": "demo",
            "quality_evidence": "docs/course-collection/reviews/demo-quality.yaml",
            "sources": [{
                "id": "demo-src",
                "sha256": sha(self.archive.read_bytes()),
                "rights": {
                    "license": "CC BY-NC 4.0",
                    "license_url": "https://creativecommons.org/licenses/by-nc/4.0/",
                },
                "local_archive": self.archive_rel,
            }],
            "chapters": [{"id": u, "translation": {"manuscript_sha256": self.hashes[u]}} for u in self.UNITS],
        }
        self.policy = None
        self.configure_policy()

    def _write_archive(self, members):
        with zipfile.ZipFile(self.archive, "w") as zf:
            for unit, text in members.items():
                zf.writestr(f"src/{unit}.html", text)

    def default_policy(self):
        return {
            "schema": qg.POLICY_SCHEMA,
            "policy_version": 1,
            "require_owner_approval": True,
            "owner_authorization_mode": "standing",
            "standing_authorization_kind": qg.STANDING_AUTHORIZATION_KIND,
            "standing_authorization_file": self.standing_rel,
            "pilots": {
                "demo": {
                    "course_id": "demo",
                    "registered_units": len(self.UNITS),
                    "allowed_publish_units": list(self.UNITS),
                    "require_full_reviews": True,
                    "allow_scoped_batches": True,
                    "required_technical_checks": ["static-gate"],
                    "required_deliverable_kinds": ["pdf", "html", "source"],
                    "required_coverage": {
                        u: [{"id": f"sec-{u}", "label": f"Section {u}", "allow_not_applicable": False}]
                        for u in self.UNITS
                    },
                }
            },
        }

    def _write_standing(self):
        record = {
            "schema": qg.STANDING_AUTHORIZATION_SCHEMA,
            "authorization_kind": qg.STANDING_AUTHORIZATION_KIND,
            "status": "active",
            "authorized_by": "owner",
            "recorded_by": "lead",
            "recorded_at": "2026-12-24",
            "effective_from": "2026-12-24",
            "quote": qg.STANDING_AUTHORIZATION_QUOTE,
            "scope": qg.STANDING_AUTHORIZATION_SCOPE,
            "per_version_approval_required": False,
            "conditions": [
                "Applies only to confirmed stage plans in task scope.",
                "Every implementation, quality and pre-publish gate remains mandatory.",
            ],
        }
        path = self.root / self.standing_rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(yaml.safe_dump(record, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def configure_policy(
        self,
        *,
        scoped=AUTO,
        delta=AUTO,
        remove_scoped=False,
        remove_delta=False,
        top_level_scoped=AUTO,
        top_level_delta=AUTO,
    ):
        policy = self.default_policy()
        pilot = policy["pilots"]["demo"]
        if remove_scoped:
            pilot.pop("allow_scoped_batches", None)
        elif scoped is not AUTO:
            pilot["allow_scoped_batches"] = scoped
        if remove_delta:
            pilot.pop("allow_delta_batch_reviews", None)
        elif delta is not AUTO:
            pilot["allow_delta_batch_reviews"] = delta
        if top_level_scoped is not AUTO:
            policy["allow_scoped_batches"] = top_level_scoped
        if top_level_delta is not AUTO:
            policy["allow_delta_batch_reviews"] = top_level_delta
        self.policy = policy
        path = self.root / qg.POLICY_PATH
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(yaml.safe_dump(policy, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def set_body(self, unit, text):
        (self.root / "course-chapters/demo" / f"{unit}.md").write_text(text, encoding="utf-8")
        self.bodies[unit] = text
        self.hashes[unit] = sha(text.encode("utf-8"))
        for ch in self.manifest["chapters"]:
            if ch["id"] == unit:
                ch["translation"]["manuscript_sha256"] = self.hashes[unit]

    def chapter_record(self, unit, *, delta=False, delta_baseline=None):
        body_sha = self.hashes[unit]
        assets = []
        if "reader-figure" in self.bodies[unit]:
            assets = [{
                "ref": "fig-one.png",
                "path": "assets/images/course-reader/fig-one.png",
                "sha256": sha(self.asset.read_bytes()),
            }]
        locator = f"src/{unit}.html"
        source_sha = sha(self.member_contents[unit].encode("utf-8"))
        digest = qg.chapter_content_sha256(unit, body_sha, locator, source_sha, assets)
        reviews = {}
        for direction in qg.DIRECTIONS:
            rv = {
                "status": "passed",
                "reviewer": "independent-reviewer",
                "reviewed_at": "2026-12-24T10:00:00+08:00",
                "scope": "full_chapter",
                "candidate_sha256": body_sha,
                "candidate_content_sha256": digest,
                "report": self.report_rel,
                "report_sha256": sha(self.report_path.read_bytes()),
            }
            if delta:
                rv.update({
                    "scope": "delta",
                    "baseline_content_sha256": delta_baseline,
                    "baseline_report": self.baseline_report_rel,
                    "baseline_report_sha256": sha(self.baseline_report_path.read_bytes()),
                    "changed_scope": "本批仅修订该章新增段落并复核受影响语境",
                })
            reviews[direction] = rv
        return {
            "candidate_sha256": body_sha,
            "source_locator": locator,
            "source_sha256": source_sha,
            "assets": assets,
            "chapter_content_sha256": digest,
            "coverage_complete": True,
            "coverage": [{
                "section_id": f"sec-{unit}",
                "source_locator": f"{locator}#1",
                "candidate_locator": "1",
                "status": "covered",
                "evidence": "逐段核对",
            }],
            "reviews": reviews,
            "issues": [],
        }

    def evidence(
        self,
        *,
        include_scope=True,
        mode="batch",
        units=None,
        cumulative=None,
        batch_id=AUTO,
        baseline=AUTO,
        baseline_map=ABSENT,
        omit_scope_fields=(),
        extra_scope=None,
        chapters=None,
        book_scope=AUTO,
        book_batch_id=AUTO,
        book_cumulative=AUTO,
        delta_units=(),
        delta_baselines=None,
    ):
        units_list = list(self.UNITS if units is None else units)
        cumulative_list = list(units_list if cumulative is None else cumulative)
        chapter_list = list(cumulative_list if chapters is None else chapters)
        chapters_obj = {
            u: self.chapter_record(
                u,
                delta=(u in delta_units),
                delta_baseline=(delta_baselines or {}).get(u),
            )
            for u in chapter_list
        }
        ev = {
            "schema": qg.SCHEMA,
            "course_id": "demo",
            "reader_id": "demo",
            "candidate_version": "2.8.0-batch.1",
            "captured_at": "2026-12-24",
            "producer": "lead",
            "pilot": True,
            "source": {
                "id": "demo-src",
                "archive_sha256": sha(self.archive.read_bytes()),
                "license": "CC BY-NC 4.0",
                "license_url": "https://creativecommons.org/licenses/by-nc/4.0/",
            },
            "chapters": chapters_obj,
        }
        scope = None
        if include_scope:
            scope = {"mode": mode}
            if batch_id is not AUTO:
                scope["batch_id"] = batch_id
            elif mode == "batch":
                scope["batch_id"] = "batch-001"
            scope["units"] = units_list
            scope["cumulative_units"] = cumulative_list
            if mode == "batch":
                scope["baseline_content_fingerprint"] = None if baseline is AUTO else baseline
            elif baseline is not AUTO:
                scope["baseline_content_fingerprint"] = baseline
            if baseline_map is not ABSENT:
                scope["baseline_chapter_content_sha256"] = copy.deepcopy(baseline_map)
            if extra_scope:
                scope.update(copy.deepcopy(extra_scope))
            for field in omit_scope_fields:
                scope.pop(field, None)
            ev["publication_scope"] = scope

        if book_scope is AUTO:
            effective_book_scope = "batch" if (include_scope and mode == "batch") else ABSENT
        else:
            effective_book_scope = book_scope
        book = {
            "status": "passed",
            "reviewer": "independent-book-reviewer",
            "reviewed_at": "2026-12-24T11:00:00+08:00",
            "report": self.book_report_rel,
            "report_sha256": sha(self.book_report_path.read_bytes()),
        }
        if effective_book_scope is not ABSENT:
            book["review_scope"] = effective_book_scope
        if book_batch_id is ABSENT:
            pass
        elif book_batch_id is not AUTO:
            book["batch_id"] = book_batch_id
        elif effective_book_scope == "batch":
            book["batch_id"] = scope.get("batch_id") if isinstance(scope, dict) else None
        if book_cumulative is ABSENT:
            pass
        elif book_cumulative is not AUTO:
            book["cumulative_units"] = copy.deepcopy(book_cumulative)
        elif effective_book_scope == "batch":
            book["cumulative_units"] = list(cumulative_list)
        ev["book_review"] = book
        ev["technical_checks"] = [{
            "id": "static-gate",
            "command": "python -X utf8 tools/course-catalog/check_textbooks.py --no-self-test --no-site --no-math",
            "status": "passed",
            "checked_at": "2026-12-24T10:30:00+08:00",
            "evidence": self.checks_rel,
            "sha256": sha(self.checks_path.read_bytes()),
        }]
        ev["deliverables"] = [
            {"kind": "pdf", "path": "artifacts/book.pdf", "sha256": sha(self.pdf.read_bytes()), "bytes": self.pdf.stat().st_size},
            {"kind": "html", "path": "artifacts/book.html", "sha256": sha(self.html.read_bytes()), "bytes": self.html.stat().st_size},
            {"kind": "source", "path": "artifacts/source.zip", "sha256": sha(self.source_pkg.read_bytes()), "bytes": self.source_pkg.stat().st_size},
        ]
        ev["content_fingerprint"] = qg.candidate_bundle_sha256(ev)
        ev["book_review"]["content_fingerprint"] = ev["content_fingerprint"]
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        return ev

    @staticmethod
    def resign(ev):
        ev = copy.deepcopy(ev)
        ev.pop("release_fingerprint", None)
        ev.pop("content_fingerprint", None)
        if isinstance(ev.get("book_review"), dict):
            ev["book_review"].pop("content_fingerprint", None)
        ev["content_fingerprint"] = qg.candidate_bundle_sha256(ev)
        if isinstance(ev.get("book_review"), dict):
            ev["book_review"]["content_fingerprint"] = ev["content_fingerprint"]
        ev["release_fingerprint"] = qg.release_fingerprint(ev)
        return ev

    def write_evidence(self, ev):
        path = self.root / "docs/course-collection/reviews/demo-quality.yaml"
        path.write_text(yaml.safe_dump(ev, allow_unicode=True, sort_keys=False), encoding="utf-8")

    def validate(
        self,
        ev,
        *,
        baseline=None,
        baseline_map=None,
        require_publish_ready=True,
        target_chapter=None,
        via_gate=False,
        chapter_hashes=None,
    ):
        self.write_evidence(ev)
        if chapter_hashes is None:
            if via_gate:
                chapter_hashes = {u: self.hashes[u] for u in ev.get("chapters", {}) if u in self.hashes}
            else:
                chapter_hashes = dict(self.hashes)
        if via_gate:
            return qg.validate_publication_gate(
                self.root,
                self.manifest,
                "demo",
                chapter_hashes,
                require_publish_ready=require_publish_ready,
                target_chapter=target_chapter,
                baseline_content_fingerprint=baseline,
                baseline_chapter_content_sha256=baseline_map,
            )
        return qg.validate_quality(
            self.root,
            self.manifest,
            "demo",
            chapter_hashes=chapter_hashes,
            require_publish_ready=require_publish_ready,
            target_chapter=target_chapter,
            baseline_content_fingerprint=baseline,
            baseline_chapter_content_sha256=baseline_map,
        )


class BatchScopeGateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="batch-scope-")
        self.fx = ScopeFixture(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def assertError(self, errors, needle):
        self.assertTrue(any(needle in e for e in errors), (needle, errors))

    # ---- positive paths -------------------------------------------------
    def test_valid_first_batch_partial_scope_with_batch_review_passes(self):
        ev = self.fx.evidence(units=["lesson-02"], cumulative=["lesson-01", "lesson-02"])
        errors, warnings, notes = self.fx.validate(ev)
        self.assertEqual(errors, [])
        joined = "\n".join(notes)
        self.assertIn("本证据覆盖批次范围 2/3 单元", joined)
        self.assertIn("累计已出版 2/3", joined)
        self.assertIn("未声明整书终审", joined)
        self.assertIn("batch_id=batch-001", joined)
        self.assertIn("book_review_scope=batch", joined)
        self.assertIn('units=["lesson-02"]', joined)
        self.assertIn('cumulative_units=["lesson-01", "lesson-02"]', joined)
        self.assertNotIn("全书完成", joined)

        # validate_publication_gate must pass the same facts/baseline through
        errors, _, notes = self.fx.validate(ev, via_gate=True, baseline=None)
        self.assertEqual(errors, [])
        self.assertTrue(any("本证据覆盖批次范围 2/3 单元" in n for n in notes), notes)

        # pure scope parser agrees with the gate's normalized view
        scope, scope_errors = bs.validate_publication_scope(
            ev, allowed_publish_units=list(UNITS), allow_scoped_batches=True
        )
        self.assertEqual(scope_errors, [])
        self.assertEqual(scope["book_review_scope"], "batch")
        self.assertFalse(scope["full_book_completed"])

    def test_full_book_scope_and_legacy_evidence_remain_compatible_with_opt_in(self):
        # legacy evidence without publication_scope keeps old full-book semantics under opt-in
        legacy = self.fx.evidence(include_scope=False)
        errors, _, notes = self.fx.validate(legacy)
        self.assertEqual(errors, [])

        # explicit full_book scope, units/cumulative order-insensitive and complete
        explicit = self.fx.evidence(
            mode="full_book",
            units=list(reversed(UNITS)),
            cumulative=list(UNITS),
            batch_id="batch-full",
            book_scope=ABSENT,
        )
        errors, _, notes = self.fx.validate(explicit)
        self.assertEqual(errors, [])
        joined = "\n".join(notes)
        self.assertIn("book_review_scope=full_book", joined)
        self.assertIn("full_book", joined)

        # explicit full_book with review_scope=full_book also fine
        explicit2 = self.fx.evidence(mode="full_book", book_scope="full_book")
        self.assertEqual(self.fx.validate(explicit2)[0], [])

    def test_full_book_scope_rejects_mismatched_units_or_cumulative(self):
        for name, kwargs in (
            ("units-missing", {"units": ["lesson-01", "lesson-02"]}),
            ("cumulative-missing", {"cumulative": ["lesson-01", "lesson-02"]}),
            ("units-extra", {"units": ["lesson-01", "lesson-02", "lesson-03", "lesson-99"], "cumulative": list(UNITS)}),
        ):
            with self.subTest(name=name):
                ev = self.fx.evidence(mode="full_book", **kwargs)
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(errors, name)
                self.assertTrue(any("full_book" in e or "allowed_publish_units" in e for e in errors), errors)

    def test_batch_cumulative_all_with_batch_review_is_not_full_book_but_full_book_scope_is(self):
        baseline_ev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = baseline_ev["content_fingerprint"]
        ev = self.fx.evidence(
            units=["lesson-03"],
            cumulative=list(UNITS),
            baseline=prev_fp,
            book_scope="batch",
        )
        errors, warnings, notes = self.fx.validate(ev, baseline=prev_fp)
        self.assertEqual(errors, [])
        joined = "\n".join(notes)
        self.assertIn("本证据覆盖批次范围 3/3 单元", joined)
        self.assertIn("累计已出版 3/3", joined)
        self.assertIn("未声明整书终审", joined)
        self.assertIn("book_review_scope=batch", joined)
        self.assertNotIn("全书完成", joined)
        scope, se = bs.validate_publication_scope(
            ev, allowed_publish_units=list(UNITS), allow_scoped_batches=True, baseline_content_fingerprint=prev_fp
        )
        self.assertEqual(se, [])
        self.assertFalse(scope["full_book_completed"])

        # explicit book_review.review_scope=full_book on complete cumulative completes the whole book
        full = self.fx.evidence(
            units=["lesson-03"],
            cumulative=list(UNITS),
            baseline=prev_fp,
            book_scope="full_book",
        )
        errors, _, notes = self.fx.validate(full, baseline=prev_fp)
        self.assertEqual(errors, [])
        joined = "\n".join(notes)
        self.assertIn("book_review_scope=full_book", joined)
        self.assertIn("整书终审", joined)
        self.assertIn("全书完成", joined)
        scope, se = bs.validate_publication_scope(
            full, allowed_publish_units=list(UNITS), allow_scoped_batches=True, baseline_content_fingerprint=prev_fp
        )
        self.assertEqual(se, [])
        self.assertTrue(scope["full_book_completed"])

    def test_batch_reviewing_preview_allows_delta_but_publication_requires_policy_and_full_baseline(self):
        # previous published evidence: both lesson-01 and lesson-02
        prev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = prev["content_fingerprint"]
        old_digest = prev["chapters"]["lesson-02"]["chapter_content_sha256"]
        # change lesson-02 body -> v2, delta review structurally bound to old chapter digest
        self.fx.set_body("lesson-02", "Lesson 02 v2 changed paragraph.\n")
        delta_kwargs = dict(
            units=["lesson-02"],
            cumulative=["lesson-01", "lesson-02"],
            baseline=prev_fp,
            delta_units=("lesson-02",),
            delta_baselines={"lesson-02": old_digest},
        )
        # default policy: allow_delta_batch_reviews absent (false)
        ev = self.fx.evidence(**delta_kwargs, baseline_map={"lesson-02": old_digest})
        errors, _, _ = self.fx.validate(ev, baseline=prev_fp)
        self.assertError(errors, "要求全篇三方向复审")
        # reviewing/preview accepts delta without delta policy and without publishing gate fields
        preview = self.fx.resign(ev)
        preview.pop("technical_checks", None)
        preview.pop("deliverables", None)
        preview.pop("release_fingerprint", None)
        preview_errors, _, preview_notes = self.fx.validate(
            preview, baseline=prev_fp, require_publish_ready=False
        )
        self.assertEqual(preview_errors, [])
        self.assertTrue(any("未声明整书终审" in n for n in preview_notes), preview_notes)
        # same preview evidence is not publish-ready
        publish_errors, _, _ = self.fx.validate(preview, baseline=prev_fp)
        self.assertTrue(publish_errors)
        self.assertError(publish_errors, "缺少政策要求的必需技术检查")

        # policy explicitly allows delta batch reviews -> publication passes with valid baseline mapping
        self.fx.configure_policy(scoped=True, delta=True)
        errors, _, notes = self.fx.validate(ev, baseline=prev_fp)
        self.assertEqual(errors, [])
        # caller-provided trusted baseline chapter mapping also passes
        errors, _, _ = self.fx.validate(ev, baseline=prev_fp, baseline_map={"lesson-02": old_digest})
        self.assertEqual(errors, [])
        # validate_publication_gate passes both baseline params through
        errors, _, _ = self.fx.validate(
            ev, via_gate=True, baseline=prev_fp, baseline_map={"lesson-02": old_digest}
        )
        self.assertEqual(errors, [])

        # missing declared mapping for the delta-reviewed unit fails closed at publication
        ev_no_map = self.fx.evidence(**delta_kwargs)
        errors, _, _ = self.fx.validate(ev_no_map, baseline=prev_fp)
        self.assertError(errors, "baseline_chapter_content_sha256")

        # wrong caller baseline chapter mapping fails closed
        errors, _, _ = self.fx.validate(ev, baseline=prev_fp, baseline_map={"lesson-02": SHA_A})
        self.assertError(errors, "baseline_chapter_content_sha256")

        # baseline report missing -> fails existing delta validation
        self.fx.baseline_report_path.unlink()
        errors, _, _ = self.fx.validate(ev, baseline=prev_fp)
        self.assertTrue(any("基线审核报告不存在" in e or "基线审核报告" in e for e in errors), errors)
        self.fx.baseline_report_path.write_text("# 基线审核\n\n上一版本完整三方向审查。\n", encoding="utf-8")

        # rewrite review records for malformed delta variants (re-sign evidence afterwards)
        def mutate(mutator):
            bad = copy.deepcopy(ev)
            for rv in bad["chapters"]["lesson-02"]["reviews"].values():
                mutator(rv)
            return self.fx.resign(bad)

        # baseline report hash mismatch
        bad = mutate(lambda rv: rv.update({"baseline_report_sha256": "0" * 64}))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "基线审核报告哈希不一致")
        # baseline report is the same file as the current report
        bad = mutate(lambda rv: rv.update({
            "baseline_report": self.fx.report_rel,
            "baseline_report_sha256": sha(self.fx.report_path.read_bytes()),
        }))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "增量复核报告不能与基线审核报告")
        # baseline report is a different file with identical content -> also the same report semantically
        same_copy_rel = "docs/course-collection/reviews/review-copy.md"
        (self.fx.root / same_copy_rel).write_bytes(self.fx.report_path.read_bytes())
        bad = mutate(lambda rv: rv.update({
            "baseline_report": same_copy_rel,
            "baseline_report_sha256": sha(self.fx.report_path.read_bytes()),
        }))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "增量复核报告不能与基线审核报告")
        # changed_scope empty -> existing delta validation fails
        bad = mutate(lambda rv: rv.update({"changed_scope": "  "}))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "changed_scope")
        # baseline equals current chapter content digest -> fails (same content should be full_chapter)
        bad = mutate(lambda rv: rv.update({
            "baseline_content_sha256": bad["chapters"]["lesson-02"]["chapter_content_sha256"]
        }))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "基线与当前内容指纹相同")
        # malformed baseline hash in the delta record / mapping mismatch
        bad = mutate(lambda rv: rv.update({"baseline_content_sha256": "not-a-sha"}))
        errors, _, _ = self.fx.validate(bad, baseline=prev_fp)
        self.assertError(errors, "baseline_content_sha256")

    def test_later_batch_requires_matching_caller_supplied_previous_fingerprint(self):
        first = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01"])
        prev_fp = first["content_fingerprint"]
        self.assertEqual(self.fx.validate(first, baseline=None)[0], [])

        later = self.fx.evidence(
            units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=prev_fp
        )
        errors, _, _ = self.fx.validate(later, baseline=prev_fp)
        self.assertEqual(errors, [])

        # non-first batch without caller baseline fails closed (cannot rely on self-declared value)
        errors, _, _ = self.fx.validate(later, baseline=None)
        self.assertError(errors, "调用方")
        self.assertError(errors, "baseline_content_fingerprint")
        # mismatching caller baseline
        errors, _, _ = self.fx.validate(later, baseline=SHA_B)
        self.assertError(errors, "不一致")
        # malformed caller baseline
        errors, _, _ = self.fx.validate(later, baseline="stable")
        self.assertError(errors, "baseline_content_fingerprint")
        # caller provides previous fingerprint while scope claims first batch
        first_with_caller = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01"])
        errors, _, _ = self.fx.validate(first_with_caller, baseline=prev_fp)
        self.assertError(errors, "首批")
        # declared baseline differs from caller fingerprint
        wrong_declared = self.fx.evidence(
            units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=SHA_A
        )
        errors, _, _ = self.fx.validate(wrong_declared, baseline=prev_fp)
        self.assertError(errors, "不一致")
        # missing / non-null baseline field failures
        missing = self.fx.evidence(
            units=["lesson-02"],
            cumulative=["lesson-01", "lesson-02"],
            omit_scope_fields=("baseline_content_fingerprint",),
        )
        errors, _, _ = self.fx.validate(missing, baseline=prev_fp)
        self.assertError(errors, "baseline_content_fingerprint")
        self.assertEqual(self.fx.validate(first, baseline=prev_fp)[0] != [], True)

    def test_cumulative_old_units_must_be_reviewed_and_bound_without_requiring_new_batch_units(self):
        prev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = prev["content_fingerprint"]
        later = self.fx.evidence(
            units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=prev_fp
        )
        errors, _, _ = self.fx.validate(later, baseline=prev_fp)
        self.assertEqual(errors, [])

        # old cumulative unit (lesson-01, not in this batch's units) missing a review -> fails
        bad = copy.deepcopy(later)
        bad["chapters"]["lesson-01"]["reviews"].pop("fidelity")
        errors, _, _ = self.fx.validate(self.fx.resign(bad), baseline=prev_fp)
        self.assertError(errors, "缺少 fidelity 审阅记录")
        # old unit review failed -> fails
        bad = copy.deepcopy(later)
        bad["chapters"]["lesson-01"]["reviews"]["language"]["status"] = "failed"
        errors, _, _ = self.fx.validate(self.fx.resign(bad), baseline=prev_fp)
        self.assertError(errors, "审阅未通过")
        # old unit review not bound to current chapter content fingerprint -> fails
        bad = copy.deepcopy(later)
        bad["chapters"]["lesson-01"]["reviews"]["specialist"]["candidate_content_sha256"] = "0" * 64
        errors, _, _ = self.fx.validate(self.fx.resign(bad), baseline=prev_fp)
        self.assertError(errors, "未绑定当前章节内容指纹")

        # old cumulative unit body changes but evidence/review stays stale -> fails binding checks
        self.fx.set_body("lesson-01", 'Lesson 01 v2 changed but unreviewed.\n\n{{< reader-figure src="fig-one.png" caption="图 1.1" >}}\n')
        errors, _, _ = self.fx.validate(later, baseline=prev_fp)
        self.assertTrue(errors)
        self.assertTrue(any("候选正文哈希" in e or "未绑定当前章节正文哈希" in e or "未绑定当前章节内容指纹" in e for e in errors), errors)

    def test_delta_disallowed_by_policy_fails_only_at_publication_not_preview(self):
        prev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = prev["content_fingerprint"]
        old_digest = prev["chapters"]["lesson-02"]["chapter_content_sha256"]
        self.fx.set_body("lesson-02", "Lesson 02 v2 changed paragraph.\n")
        ev = self.fx.evidence(
            units=["lesson-02"],
            cumulative=["lesson-01", "lesson-02"],
            baseline=prev_fp,
            delta_units=("lesson-02",),
            delta_baselines={"lesson-02": old_digest},
            baseline_map={"lesson-02": old_digest},
        )
        for flag in (REMOVE, False):
            with self.subTest(flag=flag):
                if flag is REMOVE:
                    self.fx.configure_policy(scoped=True, remove_delta=True)
                else:
                    self.fx.configure_policy(scoped=True, delta=False)
                errors, _, _ = self.fx.validate(ev, baseline=prev_fp)
                self.assertError(errors, "要求全篇三方向复审")
                preview_errors, _, _ = self.fx.validate(ev, baseline=prev_fp, require_publish_ready=False)
                self.assertEqual(preview_errors, [])
        # top-level policy flag alone does not enable delta batch reviews (pilot entry only)
        self.fx.configure_policy(scoped=True, remove_delta=True, top_level_delta=True)
        errors, _, _ = self.fx.validate(ev, baseline=prev_fp)
        self.assertError(errors, "要求全篇三方向复审")
        # first batch has no previous published version -> delta cannot be used at publication
        self.fx.configure_policy(scoped=True, delta=True)
        self.fx.set_body("lesson-02", "Lesson 02 v1.\n")
        first_delta = self.fx.evidence(
            units=["lesson-02"],
            cumulative=["lesson-01", "lesson-02"],
            delta_units=("lesson-02",),
            delta_baselines={"lesson-02": SHA_A},
            baseline_map={"lesson-02": SHA_A},
        )
        errors, _, _ = self.fx.validate(first_delta)
        self.assertError(errors, "首批")

    # ---- policy gates ---------------------------------------------------
    def test_non_opt_in_policy_rejects_batch_scope(self):
        ev = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
        for name, configure in (
            ("absent", lambda: self.fx.configure_policy(remove_scoped=True)),
            ("false", lambda: self.fx.configure_policy(scoped=False)),
            ("top-level-true-only", lambda: self.fx.configure_policy(remove_scoped=True, top_level_scoped=True)),
        ):
            with self.subTest(name=name):
                configure()
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(any("unsupported" in e for e in errors), (name, errors))
                self.assertTrue(any("allow_scoped_batches" in e for e in errors), (name, errors))
        # non-opt-in with old legacy evidence still works exactly as before
        self.fx.configure_policy(remove_scoped=True)
        legacy = self.fx.evidence(include_scope=False)
        self.assertEqual(self.fx.validate(legacy)[0], [])
        # non-opt-in full_book explicit scope is also new scope evidence -> unsupported
        explicit_full = self.fx.evidence(mode="full_book", book_scope=ABSENT)
        errors, _, _ = self.fx.validate(explicit_full)
        self.assertTrue(any("unsupported" in e for e in errors), errors)
        # non-opt-in subset chapters without scope is not old full range -> unsupported
        subset_no_scope = copy.deepcopy(legacy)
        subset_no_scope["chapters"].pop("lesson-03")
        subset_no_scope = self.fx.resign(subset_no_scope)
        errors, _, _ = self.fx.validate(subset_no_scope)
        self.assertTrue(any("unsupported" in e for e in errors), errors)

    def test_non_boolean_policy_flags_fail_closed(self):
        ev = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
        for value in ("true", 1, 0, None, [], {}):
            with self.subTest(flag="allow_scoped_batches", value=value):
                self.fx.configure_policy(scoped=value)
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(any("allow_scoped_batches" in e and "必须是布尔值" in e for e in errors), (value, errors))
        # non-boolean allow_delta_batch_reviews fails closed even though scope facts are otherwise valid
        self.fx.configure_policy(scoped=True, delta="true")
        valid = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
        errors, _, _ = self.fx.validate(valid)
        self.assertTrue(any("allow_delta_batch_reviews" in e and "必须是布尔值" in e for e in errors), errors)

    def test_candidate_evidence_cannot_self_enable_policy_switches(self):
        for field in ("allow_scoped_batches", "allow_delta_batch_reviews"):
            with self.subTest(field=field):
                ev = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
                ev[field] = True
                ev = self.fx.resign(ev)
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(any(field in e for e in errors), errors)
                self.assertTrue(any("只能由" in e or "不得" in e for e in errors), errors)

    # ---- malformed scope / ranges --------------------------------------
    def test_batch_scope_invalid_units_and_cumulative_rejected(self):
        cases = (
            ("empty-units", {"units": [], "cumulative": ["lesson-01"]}),
            ("empty-both", {"units": [], "cumulative": []}),
            ("duplicate-units", {"units": ["lesson-01", "lesson-01"], "cumulative": ["lesson-01", "lesson-02"]}),
            ("unit-not-allowed", {"units": ["lesson-99"], "cumulative": ["lesson-01", "lesson-02"]}),
            ("units-not-in-cumulative", {"units": ["lesson-02"], "cumulative": ["lesson-01"]}),
            ("cumulative-unknown", {"units": ["lesson-01"], "cumulative": ["lesson-01", "lesson-99"], "chapters": ["lesson-01"]}),
            ("cumulative-duplicate", {"units": ["lesson-01"], "cumulative": ["lesson-01", "lesson-01", "lesson-02"]}),
        )
        for name, kwargs in cases:
            with self.subTest(name=name):
                chapter_keys = kwargs.get("chapters", list(kwargs["cumulative"]))
                build_kwargs = {k: v for k, v in kwargs.items() if k != "chapters"}
                ev = self.fx.evidence(chapters=chapter_keys, **build_kwargs)
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(errors, name)

    def test_batch_chapters_must_match_cumulative(self):
        # scope says cumulative 2 units, evidence only carries 1 -> missing
        missing = self.fx.evidence(
            units=["lesson-01"], cumulative=["lesson-01", "lesson-02"], chapters=["lesson-01"]
        )
        errors, _, _ = self.fx.validate(missing)
        self.assertTrue(any("chapters" in e or "缺少" in e for e in errors), errors)
        # evidence carries an extra chapter not in cumulative -> extra
        extra = self.fx.evidence(
            units=["lesson-01"], cumulative=["lesson-01", "lesson-02"],
            chapters=["lesson-01", "lesson-02", "lesson-03"],
        )
        errors, _, _ = self.fx.validate(extra)
        self.assertTrue(any("chapters" in e or "超出" in e for e in errors), errors)

    def test_malformed_publication_scope_fails_closed_without_exceptions(self):
        base = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
        variants = []
        for label, mutate in (
            ("scope-string", lambda ev: ev.update({"publication_scope": "batch"})),
            ("scope-list", lambda ev: ev.update({"publication_scope": []})),
            ("unknown-field", lambda ev: ev["publication_scope"].update({"mystery": 1})),
            ("unknown-mode", lambda ev: ev["publication_scope"].update({"mode": "incremental"})),
            ("bad-batch-id", lambda ev: ev["publication_scope"].update({"batch_id": "bad id/.."})),
            ("missing-batch-id", lambda ev: ev["publication_scope"].pop("batch_id")),
            ("bad-baseline-hash", lambda ev: ev["publication_scope"].update({"baseline_content_fingerprint": "xyz"})),
            ("bad-units-type", lambda ev: ev["publication_scope"].update({"units": "lesson-01"})),
            ("bad-cumulative-type", lambda ev: ev["publication_scope"].update({"cumulative_units": 12})),
            ("book-review-bad-scope", lambda ev: ev["book_review"].update({"review_scope": "partial"})),
            ("book-review-missing-batch-id", lambda ev: ev["book_review"].pop("batch_id")),
            ("book-review-wrong-cumulative", lambda ev: ev["book_review"].update({"cumulative_units": ["lesson-01"]})),
        ):
            ev = copy.deepcopy(base)
            mutate(ev)
            variants.append((label, ev))
        for label, ev in variants:
            with self.subTest(name=label):
                try:
                    errors, _, _ = self.fx.validate(self.fx.resign(ev))
                except Exception as exc:
                    self.fail(f"{label} 抛出未捕获异常 {type(exc).__name__}: {exc}")
                self.assertTrue(errors, label)

    def test_partial_batch_cannot_claim_full_book_review_scope(self):
        for label, book_scope in (("explicit-full-book", "full_book"), ("default-absent", ABSENT)):
            with self.subTest(name=label):
                ev = self.fx.evidence(
                    units=["lesson-01"], cumulative=["lesson-01", "lesson-02"], book_scope=book_scope
                )
                errors, _, _ = self.fx.validate(ev)
                self.assertTrue(any("full_book" in e and ("不得" in e or "allowed_publish_units" in e) for e in errors), errors)
                self.assertTrue(any("book_review" in e for e in errors), errors)

    def test_batch_review_extra_fields_are_type_and_consistency_checked(self):
        self.fx.configure_policy(scoped=True)
        # full complete cumulative with review_scope=full_book; optional batch fields must still be consistent if present
        base = self.fx.evidence(
            units=["lesson-03"], cumulative=list(UNITS), baseline=None, book_scope="full_book"
        )
        self.assertEqual(self.fx.validate(base)[0], [])

        def variant(**book_changes):
            ev = copy.deepcopy(base)
            for key, value in book_changes.items():
                if value is ABSENT:
                    ev["book_review"].pop(key, None)
                else:
                    ev["book_review"][key] = value
            return self.fx.resign(ev)

        bad_variants = (
            ("batch-id-number", {"batch_id": 123}),
            ("batch-id-mismatch", {"batch_id": "batch-other"}),
            ("cumulative-string", {"cumulative_units": "lesson-01"}),
            ("cumulative-missing-unit", {"cumulative_units": ["lesson-01"]}),
            ("cumulative-duplicate", {"cumulative_units": list(UNITS) + ["lesson-01"]}),
        )
        for label, changes in bad_variants:
            with self.subTest(name=label):
                errors, _, _ = self.fx.validate(variant(**changes))
                self.assertTrue(any("book_review" in e or "batch_id" in e or "cumulative_units" in e for e in errors), (label, errors))

        # review_scope=batch requires batch_id and cumulative_units fields present and equal to scope
        batch_base = self.fx.evidence(units=["lesson-03"], cumulative=list(UNITS), baseline=None, book_scope="batch")
        self.assertEqual(self.fx.validate(batch_base)[0], [])
        for label, changes in (
            ("missing-batch-id", {"batch_id": ABSENT}),
            ("missing-cumulative", {"cumulative_units": ABSENT}),
            ("wrong-batch-id", {"batch_id": "batch-other"}),
            ("wrong-cumulative", {"cumulative_units": ["lesson-01", "lesson-02"]}),
            ("batch-id-list", {"batch_id": ["batch-001"]}),
            ("cumulative-mapping", {"cumulative_units": {"units": list(UNITS)}}),
        ):
            with self.subTest(name=f"scope-batch-{label}"):
                ev = copy.deepcopy(batch_base)
                for key, value in changes.items():
                    if value is ABSENT:
                        ev["book_review"].pop(key, None)
                    else:
                        ev["book_review"][key] = value
                errors, _, _ = self.fx.validate(self.fx.resign(ev))
                self.assertTrue(errors, (label, errors))
                self.assertTrue(any("book_review" in e or key in e for e in errors for key in changes), (label, errors))

    # ---- targeting and preserved hard gates ----------------------------
    def test_target_chapter_can_be_old_cumulative_unit_or_batch_unit_but_not_outside(self):
        prev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = prev["content_fingerprint"]
        later = self.fx.evidence(
            units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=prev_fp
        )
        for target in ("lesson-01", "lesson-02"):
            with self.subTest(target=target):
                errors, _, _ = self.fx.validate(later, baseline=prev_fp, target_chapter=target)
                self.assertEqual(errors, [])
        errors, _, _ = self.fx.validate(later, baseline=prev_fp, target_chapter="lesson-03")
        self.assertTrue(errors, errors)
        self.assertTrue(any("lesson-03" in e for e in errors), errors)

    def test_batch_retains_hard_gates_for_cumulative_units(self):
        prev = self.fx.evidence(units=["lesson-01", "lesson-02"], cumulative=["lesson-01", "lesson-02"])
        prev_fp = prev["content_fingerprint"]
        valid = self.fx.evidence(
            units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=prev_fp
        )
        self.assertEqual(self.fx.validate(valid, baseline=prev_fp)[0], [])

        # file mutations (no re-sign): asset, review report, deliverable, archive
        self.fx.asset.write_bytes(b"\x89PNG\r\n\x1a\nfixture-figure-v2-changed")
        errors, _, _ = self.fx.validate(valid, baseline=prev_fp)
        self.assertError(errors, "引用资产 fig-one.png 哈希与证据不一致")
        self.assertTrue(any("chapter_content_sha256" in e for e in errors), errors)
        self.fx.asset.write_bytes(b"\x89PNG\r\n\x1a\nfixture-figure-v1")

        self.fx.report_path.write_text("tampered review report\n", encoding="utf-8")
        errors, _, _ = self.fx.validate(valid, baseline=prev_fp)
        self.assertError(errors, "审阅报告哈希不一致")
        self.fx.report_path.write_text("# 独立审查\n\n完整三方向审查，无未解决实质问题。\n", encoding="utf-8")

        self.fx.pdf.write_bytes(b"%PDF-1.7\nchanged after evidence\n")
        errors, _, _ = self.fx.validate(valid, baseline=prev_fp)
        self.assertError(errors, "最终交付物 pdf 哈希与证据不一致")
        self.fx.pdf.write_bytes(b"%PDF-1.4\nfixture candidate pdf\n")

        original_members = dict(self.fx.member_contents)
        self.fx.member_contents["lesson-01"] = "<html>tampered source member</html>"
        self.fx._write_archive(self.fx.member_contents)
        errors, _, _ = self.fx.validate(valid, baseline=prev_fp)
        self.assertTrue(any("来源归档当前哈希" in e or "source_sha256" in e for e in errors), errors)
        self.fx.member_contents = original_members
        self.fx._write_archive(original_members)
        # archive zip rewritten: refresh manifest/evidence hashes before continuing
        self.fx.manifest["sources"][0]["sha256"] = sha(self.fx.archive.read_bytes())
        self.fx.configure_policy(scoped=True)
        valid = self.fx.evidence(units=["lesson-02"], cumulative=["lesson-01", "lesson-02"], baseline=prev_fp)
        self.assertEqual(self.fx.validate(valid, baseline=prev_fp)[0], [])

        # evidence mutations (re-signed so only the targeted gate should fire)
        def mutated(mutator):
            ev = copy.deepcopy(valid)
            mutator(ev)
            return self.fx.resign(ev)

        cases = (
            ("missing-technical-checks", lambda ev: ev.update({"technical_checks": []}), "缺少政策要求的必需技术检查"),
            ("na-required-check", lambda ev: ev["technical_checks"][0].update({"status": "not_applicable", "reason": "x"}), "不得标 not_applicable"),
            ("missing-deliverables", lambda ev: ev.pop("deliverables", None), "缺少最终交付物"),
            ("missing-coverage", lambda ev: ev["chapters"]["lesson-01"].update({"coverage": []}), "coverage 不能为空"),
            ("missing-review", lambda ev: ev["chapters"]["lesson-02"]["reviews"].pop("fidelity"), "缺少 fidelity 审阅记录"),
            ("reviewer-producer", lambda ev: [rv.update({"reviewer": "lead"}) for rv in ev["chapters"]["lesson-02"]["reviews"].values()], "审阅者不能是生成者"),
            ("wrong-content-fp", lambda ev: ev.update({"content_fingerprint": "0" * 64}), "内容指纹与证据/实际不符"),
            ("book-fp-wrong", lambda ev: ev["book_review"].update({"content_fingerprint": "0" * 64}), "未绑定当前内容指纹"),
            ("wrong-release-fp", lambda ev: ev.update({"release_fingerprint": "0" * 64}), "发布清单指纹"),
            ("book-status-failed", lambda ev: ev["book_review"].update({"status": "failed"}), "批次终审未通过"),
            ("accepted-issue-standing", lambda ev: ev["chapters"]["lesson-02"]["issues"].append({
                "id": "D-ACC", "severity": "P2", "status": "accepted", "location": "1.1",
                "source_locator": "src/lesson-02.html#1", "finding": "限制", "evidence": "复算",
                "acceptance_basis": "候选自述接受",
            }), "不构成对 D-ACC 的明确接受"),
        )
        for name, mutator, needle in cases:
            with self.subTest(name=name):
                report = mutated(mutator)
                # The three fingerprint mutations must keep their intentionally broken fingerprint.
                if name == "wrong-content-fp":
                    report["content_fingerprint"] = "0" * 64
                elif name == "book-fp-wrong":
                    report["book_review"]["content_fingerprint"] = "0" * 64
                elif name == "wrong-release-fp":
                    report["release_fingerprint"] = "0" * 64
                errors, _, _ = self.fx.validate(report, baseline=prev_fp)
                self.assertError(errors, needle)

        # missing standing authorization still blocks batch publication
        (self.fx.root / self.fx.standing_rel).unlink()
        errors, _, _ = self.fx.validate(valid, baseline=prev_fp)
        self.assertError(errors, "长期所有者授权")
        self.assertError(errors, "缺失")
        self.fx._write_standing()
        self.assertEqual(self.fx.validate(valid, baseline=prev_fp)[0], [])

    def test_structural_failures_in_batch_evidence_do_not_raise(self):
        # malformed chapters / technical checks / deliverables / book review must stay controlled
        base = self.fx.evidence(units=["lesson-01"], cumulative=["lesson-01", "lesson-02"])
        variants = (
            ("chapters-list", lambda ev: ev.update({"chapters": []})),
            ("chapter-entry-string", lambda ev: ev["chapters"].update({"lesson-01": "bad"})),
            ("technical-checks-mapping", lambda ev: ev.update({"technical_checks": {"id": "static-gate"}})),
            ("deliverables-mapping", lambda ev: ev.update({"deliverables": {"kind": "pdf"}})),
            ("book-review-list", lambda ev: ev.update({"book_review": []})),
            ("publication-scope-number", lambda ev: ev.update({"publication_scope": 42})),
        )
        for name, mutator in variants:
            with self.subTest(name=name):
                ev = copy.deepcopy(base)
                mutator(ev)
                try:
                    errors, _, _ = self.fx.validate(ev)
                except Exception as exc:
                    self.fail(f"{name} 抛出未捕获异常 {type(exc).__name__}: {exc}")
                self.assertTrue(errors, name)


if __name__ == "__main__":
    unittest.main(verbosity=2)
