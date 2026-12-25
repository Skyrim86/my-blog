#!/usr/bin/env python3
"""Unit checks for resolving non-first batch baselines from the archived evidence.

Run: python -X utf8 tools/course-catalog/test_batch_baseline_archive.py
"""
from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

import yaml

import check_textbooks
import quality_gate as qg


def prior_evidence() -> dict:
    chapter = {
        "candidate_sha256": "a" * 64,
        "source_locator": "source/lesson-01.html",
        "source_sha256": "b" * 64,
        "assets": [],
        "chapter_content_sha256": qg.chapter_content_sha256(
            "lesson-01", "a" * 64, "source/lesson-01.html", "b" * 64, []
        ),
    }
    evidence = {
        "schema": "course-quality-v2",
        "course_id": "reader",
        "reader_id": "reader",
        "source": {
            "id": "source",
            "archive_sha256": "c" * 64,
            "license": "CC BY 4.0",
            "license_url": "https://example.test/license",
        },
        "chapters": {"lesson-01": chapter},
    }
    evidence["content_fingerprint"] = qg.candidate_bundle_sha256(evidence)
    return evidence


class BatchBaselineArchiveTests(unittest.TestCase):
    def test_resolves_recomputable_archived_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            old_dir = root / "docs/course-collection/reviews/demo-2.8"
            new_dir = root / "docs/course-collection/reviews/demo-3.0"
            old_dir.mkdir(parents=True)
            new_dir.mkdir(parents=True)
            old = prior_evidence()
            (old_dir / "demo-2.8.yaml").write_text(
                yaml.safe_dump(old, allow_unicode=True, sort_keys=False), encoding="utf-8"
            )
            new = {
                "schema": "course-quality-v2",
                "course_id": "reader",
                "reader_id": "reader",
                "publication_scope": {
                    "mode": "batch",
                    "batch_id": "batch-next",
                    "units": ["lesson-02"],
                    "cumulative_units": ["lesson-01", "lesson-02"],
                    "baseline_content_fingerprint": old["content_fingerprint"],
                },
            }
            new_path = new_dir / "demo-3.0.yaml"
            new_path.write_text(
                yaml.safe_dump(new, allow_unicode=True, sort_keys=False), encoding="utf-8"
            )
            fp, chapters, found = check_textbooks._archived_batch_baseline(
                root, "reader", new_path
            )
            self.assertEqual(fp, old["content_fingerprint"])
            self.assertEqual(
                chapters,
                {"lesson-01": old["chapters"]["lesson-01"]["chapter_content_sha256"]},
            )
            self.assertEqual(found, (old_dir / "demo-2.8.yaml").resolve())

            # First batch (null baseline) never resolves an old document.
            new["publication_scope"]["baseline_content_fingerprint"] = None
            new_path.write_text(yaml.safe_dump(new), encoding="utf-8")
            self.assertEqual(
                check_textbooks._archived_batch_baseline(root, "reader", new_path),
                (None, None, None),
            )

            # A tampered archived binding that no longer recomputes is ignored.
            new["publication_scope"]["baseline_content_fingerprint"] = old["content_fingerprint"]
            new_path.write_text(yaml.safe_dump(new), encoding="utf-8")
            old["chapters"]["lesson-01"]["candidate_sha256"] = "d" * 64
            (old_dir / "demo-2.8.yaml").write_text(
                yaml.safe_dump(old), encoding="utf-8"
            )
            self.assertEqual(
                check_textbooks._archived_batch_baseline(root, "reader", new_path),
                (None, None, None),
            )

    def test_old_full_book_evidence_has_no_batch_baseline(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            old_dir = root / "docs/course-collection/reviews/demo-2.8"
            old_dir.mkdir(parents=True)
            old = prior_evidence()
            old_path = old_dir / "demo-2.8.yaml"
            old_path.write_text(yaml.safe_dump(old), encoding="utf-8")
            self.assertEqual(
                check_textbooks._archived_batch_baseline(root, "reader", old_path),
                (None, None, None),
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
