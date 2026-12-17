"""Exercise the reader editor against copies of the published chapter data."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "lib/reader_body.py"
SOURCE = SCRIPT.parents[3] / "data/reader1801"


@unittest.skipUnless(SOURCE.is_dir(), "旧 18-01SC 读本已于 2026-12-17 下架，只有恢复归档后才运行")
class ReaderBodyTest(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.folder = self.root / "data/reader1801"
        shutil.copytree(SOURCE, self.folder)

    def call(self, payload=None, code=0):
        result = subprocess.run(
            [sys.executable, "-X", "utf8", SCRIPT] + (["--save"] if payload is not None else []),
            cwd=self.root, input=json.dumps(payload), capture_output=True, encoding="utf-8",
        )
        self.assertEqual(result.returncode, code, result.stderr)
        if not code:
            return json.loads(result.stdout)

    def test_all_chapters_roundtrip_and_conflict(self):
        pages = self.call()
        self.assertGreaterEqual(len(pages), 3)
        for page in pages:
            file = self.folder / (page["slug"] + ".yaml")
            old = file.read_bytes()
            body = page["body"] + "\n试验 $\\frac{1}{2}$\n"
            saved = self.call(dict(page, body=body))
            self.assertEqual(saved["body"], body)
            self.assertEqual(file.read_bytes().partition(b"body: |")[0], old.partition(b"body: |")[0])
            final = file.read_bytes()
            self.call(page, 2)
            self.assertEqual(file.read_bytes(), final)

    def test_bad_input_never_changes_source(self):
        page = self.call()[0]
        file = self.folder / (page["slug"] + ".yaml")
        raw = file.read_bytes()
        for invalid in ["", "## A\n{{< reader-block >}}", "## B\n{{< reader-exercise >}}\n{{< /reader-exercise >}}",
                        "## C\n<!-- solution -->", "## D\n{{< /reader-block >}}"]:
            self.call(dict(page, body=invalid), 1)
        self.call(dict(page, slug="../reader1801/" + page["slug"]), 1)
        self.assertEqual(file.read_bytes(), raw)


if __name__ == "__main__":
    unittest.main()
