"""Read or update only the catalog shortcut array in the current repository."""
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile
import tomllib

import yaml

LIMIT = 7
CONFIG = Path("hugo.toml")
CATALOG = Path("data/course-catalog.yaml")


def version(config, catalog):
    return hashlib.sha256(config + b"\0" + catalog).hexdigest()


def shortcuts(payload=None):
    raw, catalog = CONFIG.read_bytes(), CATALOG.read_bytes()
    text = raw.decode("utf-8")
    parsed = tomllib.loads(text)
    ids = parsed["params"]["catalog"]["shortcuts"]
    courses = {c["id"]: c["title_zh"] for c in yaml.safe_load(catalog)["courses"]}
    if not isinstance(ids, list) or not all(isinstance(i, str) for i in ids):
        raise ValueError("课程快捷入口应为课程 ID 列表")
    if payload is not None:
        if not isinstance(payload, dict) or payload.get("version") != version(raw, catalog):
            raise RuntimeError("站点配置或课程目录已变更，请重新加载后再编辑")
        ids = payload.get("ids")
        if not isinstance(ids, list) or len(ids) > LIMIT:
            raise ValueError(f"最多选择 {LIMIT} 门课程")
        if not all(isinstance(i, str) and i in courses and re.fullmatch(r"[a-z0-9-]+", i) for i in ids):
            raise ValueError("只能选择课程目录中的课程")
        if len(ids) != len(set(ids)):
            raise ValueError("同一门课程不能重复选择")
        # Only edit the supported single-line array. Keep all other bytes intact,
        # including comments, indentation, CRLF, and unrelated shortcuts keys.
        match = re.search(r"(?m)^[ \t]*\[params\.catalog\][ \t]*(?:#[^\n]*)?\r?\n"
                          r"(?:[ \t]*(?:#[^\n]*)?\r?\n)*[ \t]*shortcuts[ \t]*=[ \t]*(\[[^\r\n]*?\])"
                          r"(?=[ \t]*(?:#[^\n]*)?\r?$)", text)
        if not match:
            raise ValueError("请在 [params.catalog] 下用单行 shortcuts 数组配置快捷入口")
        updated = text[:match.start(1)] + repr(ids) + text[match.end(1):]
        parsed["params"]["catalog"]["shortcuts"] = ids
        if tomllib.loads(updated) != parsed:
            raise ValueError("配置格式不符合预期，已取消保存")
        with tempfile.NamedTemporaryFile(dir=".", prefix=".shortcuts-", delete=False) as tmp:
            dest = Path(tmp.name)
            tmp.write(updated.encode("utf-8"))
        try:
            if CONFIG.is_symlink() or CONFIG.read_bytes() != raw or CATALOG.read_bytes() != catalog:
                raise RuntimeError("文件已变化或使用了链接，请检查后重新加载")
            dest.chmod(CONFIG.stat().st_mode)
            dest.replace(CONFIG)
        finally:
            dest.unlink(missing_ok=True)
        raw = updated.encode("utf-8")
    return {"version": version(raw, catalog), "ids": ids, "courses": courses, "limit": LIMIT}


if __name__ == "__main__":
    try:
        payload = None
        if "--save" in sys.argv:
            payload = json.load(sys.stdin)
            if not isinstance(payload, dict):
                raise ValueError("请提交课程 ID 列表和版本号")
        result = shortcuts(payload)
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(2)
    except (ValueError, KeyError, OSError, TypeError, yaml.YAMLError) as exc:
        sys.exit(f"课程入口配置错误：{exc}")
    print(json.dumps(result, ensure_ascii=False))
