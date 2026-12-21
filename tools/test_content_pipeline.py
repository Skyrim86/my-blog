"""用临时目录验证课程资源清单与两条卡片导入链。"""
import contextlib
import io
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[1]


class CatalogTest(unittest.TestCase):
    def test_check_reports_drift_in_both_outputs_and_invalid_options(self):
        with tempfile.TemporaryDirectory() as temp:
            repo = Path(temp)
            generator = "tools/course-catalog/export_manifest.py"
            source = "data/course-catalog.yaml"
            manifest = "docs/course-collection/course-resource-manifest"
            paths = [
                generator, source, f"{manifest}.json", f"{manifest}.md",
            ]
            for name in paths:
                target = repo / name
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / name, target)
            # Build a minimal copy of EVERY catalog course instead of naming
            # one course: the catalog schema supports multiple readers and
            # published downloads.  The generator checks that each referenced
            # textbook, manifest, course entry and static download exists;
            # actual content/math is checked by the other gates.
            catalog = yaml.safe_load((repo / source).read_text(encoding="utf-8"))
            for course in catalog.get("courses", []):
                course_id = course.get("id", "")
                course_entry = f"content/courses/{course_id}/_index.md"
                if (ROOT / course_entry).is_file():
                    target = repo / course_entry
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(ROOT / course_entry, target)
                for resource in course.get("resources", []):
                    reader = resource.get("reader")
                    if reader:
                        for name in (
                            f"data/textbooks/{reader}.yaml",
                            f"docs/course-collection/manifests/{reader}.yaml",
                        ):
                            if (ROOT / name).is_file():
                                target = repo / name
                                target.parent.mkdir(parents=True, exist_ok=True)
                                shutil.copyfile(ROOT / name, target)
                    url = str(resource.get("url") or "")
                    if resource.get("kind") == "download" and url.startswith("/"):
                        target = repo / "static" / url.lstrip("/")
                        target.parent.mkdir(parents=True, exist_ok=True)
                        target.write_bytes(b"%PDF-1.4\n")

            def run(*flags):
                return subprocess.run([sys.executable, "-X", "utf8", str(repo / generator), *flags],
                                      capture_output=True, text=True, encoding="utf-8", check=False)

            self.assertEqual(run("--check").returncode, 0)
            (repo / f"{manifest}.json").write_text("{}", encoding="utf-8")
            (repo / f"{manifest}.md").unlink()
            failed = run("--check")
            self.assertEqual(failed.returncode, 1)
            for suffix in (".json", ".md"):
                self.assertIn(manifest + suffix, failed.stderr)
            self.assertEqual((repo / f"{manifest}.json").read_text(encoding="utf-8"), "{}")
            self.assertEqual(run().returncode, 0)
            self.assertEqual(run("--check").returncode, 0)

            catalog = yaml.safe_load((repo / source).read_text(encoding="utf-8"))
            catalog["courses"][0]["subject"] = "not-a-declared-subject"
            (repo / source).write_text(yaml.safe_dump(catalog, allow_unicode=True), encoding="utf-8")
            failed = run()
            self.assertEqual(failed.returncode, 1)
            self.assertIn("subject", failed.stderr)
            for suffix in (".json", ".md"):
                name = manifest + suffix
                self.assertEqual((repo / name).read_text(encoding="utf-8"), (ROOT / name).read_text(encoding="utf-8"))


class ImportTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.repo = self.root / "博客副本"
        self.course = self.root / "课程源"
        self.wiki = self.root / "知识库"
        self.course_main = runpy.run_path(str(ROOT / "tools/course-import/import_course.py"))["main"]
        self.wiki_main = runpy.run_path(str(ROOT / "tools/wiki-publish/publish.py"))["main"]
        self.library = self.repo / "data/math-toolbox.json"
        self.toolbox = self.repo / "content/courses/regression-analysis/toolbox"
        self.notes = self.toolbox.parent / "chapter-01/notes/index.md"
        self.notes_source = self.course / "notes.md"
        self.manual = {"id": "tool-1-1", "title": "手工编辑", "edited": True, "kind": "定义",
                       "course": "regression-analysis", "body": "从管理页保存的正文"}
        self.foreign = {"id": "other-card", "title": "外部卡", "course": "other-course", "kind": "定义"}
        self.foreign_page = self.repo / "content/courses/other-course/toolbox/other-card/index.md"
        self.write(self.foreign_page, "其他课程的原始卡片页\n")
        self.write(self.library, json.dumps({
            "cards": [self.manual, self.foreign],
            "courses": [{"key": "other-course", "name": "其他课程"}],
        }))
        self.write(self.notes, "---\ntitle: Existing scaffold\n---\n\n旧正文\n")
        self.write(self.notes_source, "## §1 标题\n\n更新的课程笔记。\n")
        self.write(self.course / self.course_main.__globals__["TOOL_FILE_REL"],
                   "## 1 测试分组\n\n### 来源定义 {#tool-1-1}\n\n课程原文。\n")
        self.write(self.course / "cards.md", "**定义 1.1（新卡）** 新卡正文。\n")
        self.write(self.repo / "data/libraries.yaml", (ROOT / "data/libraries.yaml").read_text(encoding="utf-8"))
        branches = {"branches": [{"key": "branch", "name": "分支",
                                  "sections": [{"key": "section", "name": "分类"}]}], "default": "section"}
        self.write_yaml(self.repo / "data/math-branches.yaml", branches)
        self.write_yaml(self.wiki / "_meta/分类.yaml", {
            "大类": [{"key": "branch", "名": "分支", "库": "math", "细分": [{"key": "section", "名": "分类"}]}],
        })
        self.wiki_cards("tool-9-9", "draft-node")

    @staticmethod
    def write(path, text):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="\n")

    def write_yaml(self, path, data):
        self.write(path, yaml.safe_dump(data, allow_unicode=True))

    def wiki_cards(self, *ids):
        self.write_yaml(self.wiki / "maps/curriculum.yaml", {
            "课程": [{"标识": "regression-analysis", "节点": [
                {"标识": cid, "分类": {"细分": "section"}} for cid in ids
            ]}],
        })
        for cid in ids:
            state = "草稿" if cid == "draft-node" else "已验证"
            self.write(self.wiki / f"wiki/{cid}.card.md",
                       f"---\n标题: Wiki 卡\n状态: {state}\n---\n## 陈述\n\n知识库正文。\n")

    def run_main(self, main, settings, args, expected=0):
        output = io.StringIO()
        with (patch.dict(main.__globals__, settings), patch("sys.argv", [main.__name__, *map(str, args)]),
              contextlib.redirect_stdout(output), contextlib.redirect_stderr(output)):
            try:
                result = main()
            except SystemExit as err:
                print(err, file=output)
                result = 1
        log = output.getvalue()
        self.assertEqual(result, expected, log)
        return log

    def run_course(self, *flags, expected=0):
        return self.run_main(self.course_main, {
            "REPO": self.repo, "TOOL_JSON": self.library, "TOOLBOX_DIR": self.toolbox,
            "BRANCHES_FILE": self.repo / "data/math-branches.yaml",
            "PARENTS_FILE": self.repo / "data/card-parents.yaml",
            "MODULES": [{"chapter": "chapter-01", "module": "M1", "cards": "cards.md",
                         "notes": [{"src": "notes.md", "dir": "notes", "first": 1, "last": 999}],
                         "homework": [], "labs": []}],
        }, ["--project", self.course, *flags], expected)

    def run_wiki(self, *flags, expected=0):
        return self.run_main(self.wiki_main, {"REPO": self.repo}, ["--wiki", self.wiki, *flags], expected)

    def snapshot(self):
        return {p.relative_to(self.repo): p.read_bytes() for p in self.repo.rglob("*") if p.is_file()}

    def test_alternating_imports_preserve_cards_and_pages(self):
        before = self.snapshot()
        self.run_course("--dry-run")
        self.run_wiki("--check", expected=1)
        self.assertEqual(self.snapshot(), before)

        self.run_course()
        self.run_wiki()
        final = self.snapshot()
        self.run_course("--check")
        self.run_wiki("--check")
        self.run_course()
        self.run_wiki()
        self.assertEqual(self.snapshot(), final)

        cards = {c["id"]: c for c in json.loads(self.library.read_text(encoding="utf-8"))["cards"]}
        self.assertEqual(cards["tool-1-1"], self.manual)
        self.assertEqual(cards["other-card"], self.foreign)
        self.assertEqual(cards["tool-9-9"]["source"], "wiki")
        self.assertEqual(cards["thm-1-1"]["title"], "新卡")
        self.assertNotIn("draft-node", cards)
        self.assertTrue((self.toolbox / "tool-9-9/index.md").is_file())
        self.assertEqual(self.foreign_page.read_bytes(), before[self.foreign_page.relative_to(self.repo)])
        self.assertTrue(self.notes.read_text(encoding="utf-8").startswith("---\ntitle: Existing scaffold\n---"))
        self.assertIn("更新的课程笔记", self.notes.read_text(encoding="utf-8"))

    def test_id_collision_stops_wiki_before_writes(self):
        self.wiki_cards("tool-9-9", "tool-1-1", "draft-node")
        before = self.snapshot()
        self.assertIn("tool-1-1", self.run_wiki(expected=1))
        self.assertEqual(self.snapshot(), before)

    def test_course_stops_on_missing_source_or_foreign_id(self):
        self.run_wiki()
        before = self.snapshot()
        notes = self.notes_source.read_bytes()
        self.notes_source.unlink()
        self.assertIn("缺少源文件", self.run_course(expected=1))
        self.assertEqual(self.snapshot(), before)

        self.notes_source.write_bytes(notes)
        self.write(self.course / self.course_main.__globals__["TOOL_FILE_REL"],
                   "### ID 冲突 {#tool-9-9}\n\n正文。\n")
        self.assertIn("tool-9-9", self.run_course(expected=1))
        self.assertEqual(self.snapshot(), before)


if __name__ == "__main__":
    unittest.main()
