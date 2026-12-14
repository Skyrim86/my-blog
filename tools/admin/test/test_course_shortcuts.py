"""Local admin tests. No repository config or course data is modified."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "lib/course_shortcuts.py"


class CourseShortcutsTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.config = self.root / "hugo.toml"
        self.initial = ("[params.catalog]\r\n  shortcuts = ['a', 'b'] # 课程\r\n"
                        "[other]\r\nshortcuts = ['b']\r\n").encode()
        self.config.write_bytes(self.initial)
        self.catalog = self.root / "data/course-catalog.yaml"
        self.catalog.parent.mkdir()
        self.catalog.write_text("courses:\n" + "".join(
            f"  - id: {i}\n    title_zh: 课程{i}\n" for i in "abcdefgh"
        ), encoding="utf-8")

    def call(self, payload=None, code=0):
        result = subprocess.run(
            [sys.executable, "-X", "utf8", SCRIPT] + (["--save"] if payload is not None else []),
            cwd=self.root, input=json.dumps(payload), capture_output=True, encoding="utf-8",
        )
        self.assertEqual(result.returncode, code, result.stderr)
        if not code:
            return json.loads(result.stdout)

    def test_reorder_hide_and_conflict(self):
        info = self.call()
        self.assertEqual(info["ids"], ["a", "b"])
        saved = self.call(dict(info, ids=["c", "a"]))
        self.assertEqual(self.config.read_bytes(), self.initial.replace(b"'a', 'b'", b"'c', 'a'"))
        self.call(info, 2)
        self.assertEqual(self.call(dict(saved, ids=[]))["ids"], [])

    def test_invalid_selection_or_changed_catalog_leaves_config_intact(self):
        info = self.call()
        for invalid in [["a", "a"], ["unknown"], list("abcdefgh"), [None], "b"]:
            self.call(dict(info, ids=invalid), 1)
        self.catalog.write_bytes(self.catalog.read_bytes() + b"\n")
        self.call(dict(info, ids=["b"]), 2)
        self.assertEqual(self.config.read_bytes(), self.initial)


if __name__ == "__main__":
    unittest.main()
