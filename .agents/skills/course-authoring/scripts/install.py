#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""将技能复制到明确的发现位置。当前目录已是发现位置时不做自我复制。

--dest指定位置，--project和--zcode保留对应宿主的路径选择，--dry-run仅预览。
同源同目标直接结束，相互包含的路径或另一技能的目标不覆盖。
--uninstall仅保留兼容入口并返回未执行；脚本不永久删除技能目录。
是否被客户端发现以实际宿主为准，不假定当前目录尚未加载。"""

from __future__ import annotations

import argparse
import re
import shutil
import sys
from pathlib import Path

from cli_utf8 import utf8_pipe

utf8_pipe()

SRC_ROOT = Path(__file__).resolve().parents[1]
INCLUDE = ["SKILL.md", "references", "scripts"]
EXCLUDE_DIRS = {"__pycache__", "_out", ".pytest_cache"}
EXCLUDE_FILES = {".DS_Store", "Thumbs.db"}
NAME_RE = re.compile(r"^name:\s*(\S+)\s*$", re.M)


def read_name(src: Path) -> str:
    text = (src / "SKILL.md").read_text(encoding="utf-8")
    if not text.startswith("---"):
        raise SystemExit("SKILL.md 缺 frontmatter（必须以 --- 开头）")
    front = text.split("---", 2)[1]
    m = NAME_RE.search(front)
    if not m:
        raise SystemExit("SKILL.md 的 frontmatter 缺 name")
    return m.group(1).strip().strip("\"'")


def iter_files(src: Path):
    for item in INCLUDE:
        path = src / item
        if not path.exists():
            continue
        if path.is_file():
            yield path, Path(item)
            continue
        for sub in sorted(path.rglob("*")):
            if not sub.is_file():
                continue
            if any(part in EXCLUDE_DIRS for part in sub.relative_to(src).parts):
                continue
            if sub.name in EXCLUDE_FILES:
                continue
            yield sub, sub.relative_to(src)


def resolve_dest(args) -> Path:
    if args.dest:
        return Path(args.dest).expanduser()
    name = read_name(SRC_ROOT)
    if args.project:
        return Path.cwd() / ".agents" / "skills" / name
    if args.zcode:
        return Path.home() / ".zcode" / "skills" / name
    return Path.home() / ".agents" / "skills" / name


def install(dest: Path, dry_run: bool) -> int:
    source_root = SRC_ROOT.resolve()
    destination = dest.resolve()
    if source_root == destination:
        print(f"当前目录已是该技能位置，无需自我复制：{destination}")
        return 0
    if destination.is_relative_to(source_root) or source_root.is_relative_to(destination):
        print("安装源与目标相互包含，拒绝复制。", file=sys.stderr)
        return 2
    if (dest / "SKILL.md").exists() and read_name(dest) != read_name(SRC_ROOT):
        print("目标属于另一技能，不覆盖。", file=sys.stderr)
        return 2
    files = list(iter_files(SRC_ROOT))
    if not files:
        print("没找到要安装的文件，确认在 skill 源码目录里运行。", file=sys.stderr)
        return 2
    print(f"源  : {SRC_ROOT}")
    print(f"目标: {dest}")
    print(f"文件: {len(files)} 个{'（已存在的同名文件会被覆盖）' if dest.exists() else ''}")
    if dry_run:
        for _src, rel in files:
            print(f"  + {rel.as_posix()}")
        print("\n--dry-run：未写入任何文件。")
        return 0
    for src, rel in files:
        target = dest / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, target)
    verify_name = read_name(dest)
    print(f"\n装好了：{dest}")
    print(f"frontmatter name = {verify_name}，目录名 = {dest.name}"
          + ("　✅ 一致" if verify_name == dest.name else "　⚠️ 不一致，请改名目录"))
    print("已复制；是否被发现以实际宿主加载结果为准。")
    return 0


def uninstall(dest: Path, dry_run: bool) -> int:
    print(f"此脚本不永久删除技能目录：{dest}。请按宿主或系统的可恢复删除方式处理。")
    return 2


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="将技能复制到指定发现位置")
    where = ap.add_mutually_exclusive_group()
    where.add_argument("--project", action="store_true", help="装到 <当前目录>/.agents/skills/")
    where.add_argument("--zcode", action="store_true", help="装到 ~/.zcode/skills/")
    ap.add_argument("--dest", default=None, help="指定目标目录")
    ap.add_argument("--dry-run", action="store_true", help="只打印计划")
    ap.add_argument("--uninstall", action="store_true", help="兼容入口；不执行永久删除")
    args = ap.parse_args(argv)

    dest = resolve_dest(args)
    src_name = read_name(SRC_ROOT)
    if SRC_ROOT.name != src_name:
        print(f"提示：源码目录名 `{SRC_ROOT.name}` 与 frontmatter name `{src_name}` 不一致。"
              f"安装后目录名会取 name，所以不影响加载；顺手把源码目录改名则更整洁。")

    return uninstall(dest, args.dry_run) if args.uninstall else install(dest, args.dry_run)


if __name__ == "__main__":
    raise SystemExit(main())
