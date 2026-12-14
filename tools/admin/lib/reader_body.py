"""Edit only the literal Markdown body of existing calculus supplements."""
import hashlib
import json
from pathlib import Path
import re
import sys
import tempfile

import yaml

ROOT = Path("data/reader1801")


def read_page(file):
    if file.resolve().parent != Path.cwd() / ROOT or file.is_symlink():
        raise ValueError("不可编辑链接文件")
    raw = file.read_bytes()
    data = yaml.safe_load(raw)
    if data["slug"] != file.stem or not isinstance(data["body"], str):
        raise ValueError("文件名与章节标识不符，或缺少正文")
    page = {key: data[key] for key in ("slug", "title", "order", "body")}
    page["version"] = hashlib.sha256(raw).hexdigest()
    return page, raw


def validate(body):
    if not isinstance(body, str) or not re.search(r"(?m)^## +\S", body):
        raise ValueError("请保留至少一个二级标题")
    block = None
    for n, line in enumerate(body.splitlines(), 1):
        line = line.strip()
        if line == "<!-- solution -->" and block == "exercise":
            block = "solution"
        elif line.startswith("{{< reader-block ") and not block and line.endswith(">}}"):
            block = "block"
        elif line == "{{< reader-exercise >}}" and not block:
            block = "exercise"
        elif (line == "{{< /reader-block >}}" and block == "block") or (
                line == "{{< /reader-exercise >}}" and block == "solution"):
            block = None
        elif line == "{{< reader-lab >}}" and not block:
            continue
        elif "{{<" in line or "<!-- solution" in line:
            raise ValueError(f"第 {n} 行附近的标记不匹配。每道题需要一个解答分隔符")
    if block:
        raise ValueError("正文末尾有未结束的内容块或练习")


def edit(payload):
    slug = payload.get("slug") if isinstance(payload, dict) else None
    if not isinstance(slug, str) or not re.fullmatch("[a-z0-9-]+", slug):
        raise ValueError("无效章节")
    file = ROOT / (slug + ".yaml")
    page, raw = read_page(file)
    if page["version"] != payload.get("version"):
        raise RuntimeError("原稿已变化，当前输入仍保留。请复制改动后重新加载并核对")
    validate(payload.get("body"))
    body = payload["body"].replace("\r\n", "\n").rstrip("\n") + "\n"
    header = re.match(rb"(?s).*?\nbody: \|(\r?\n)", raw)
    if not header:
        raise ValueError("需要以 body: | 开始的正文")
    newline = header[1]
    updated = header[0] + newline.join(("  " + s if s else "").encode() for s in body.split("\n"))
    if yaml.safe_load(updated) != {**yaml.safe_load(raw), "body": body}:
        raise ValueError("保存会改变正文之外的字段或缩进，请检查内容")
    with tempfile.NamedTemporaryFile(dir=ROOT, prefix=".reader-", delete=False) as tmp:
        dest = Path(tmp.name)
        tmp.write(updated)
    try:
        if read_page(file)[1] != raw:
            raise RuntimeError("写入前原稿已变化，请重新核对")
        dest.chmod(file.stat().st_mode)
        dest.replace(file)
    finally:
        dest.unlink(missing_ok=True)
    return read_page(file)[0]


if __name__ == "__main__":
    try:
        if "--save" in sys.argv:
            result = edit(json.load(sys.stdin))
        else:
            result = sorted([read_page(f)[0] for f in ROOT.glob("*.yaml")], key=lambda p: p["order"])
        print(json.dumps(result, ensure_ascii=False))
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(2)
    except (ValueError, KeyError, OSError, TypeError, yaml.YAMLError) as exc:
        sys.exit(f"课程正文处理失败，{exc}")
