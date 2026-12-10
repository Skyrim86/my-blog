import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import ProxyHandler, build_opener


ROOT = Path(__file__).resolve().parents[2]
ITEMS = "http://127.0.0.1:23119/api/users/0/items"
CITATION = re.compile(
    r"\[Zotero(?: · ([^\]\r\n]+))?\]\(zotero://select/library/items/([A-Z0-9]{8})\)"
)
LOCAL_LINK = re.compile(
    r"(?:zotero|file)://|https?://(?:localhost|127(?:\.\d+){3}|\[::1\])\b"
    r"|(?<!\w)[A-Z]:[\\/]|\(\\\\",
    re.IGNORECASE,
)


def get_json(path, **params):
    # A loopback request must bypass any configured HTTP proxy.
    opener = build_opener(ProxyHandler({}))
    url = ITEMS + path + "?" + urlencode(params)
    try:
        with opener.open(url, timeout=4) as response:
            return json.load(response)
    except HTTPError as exc:
        if exc.code == 403:
            raise ValueError("请在 Zotero 的 设置 → 高级 中允许本机应用与 Zotero 通信。") from exc
        if exc.code == 404:
            raise ValueError(f"Zotero 条目不存在：{path.lstrip('/')}") from exc
        raise ValueError(f"Zotero 返回 HTTP {exc.code}") from exc
    except (URLError, TimeoutError) as exc:
        raise ValueError("无法连接 Zotero。请先打开 Zotero 桌面应用。") from exc


def search(query):
    return get_json("/top", q=query, qmode="titleCreatorYear", limit=50, sort="dateModified", direction="desc")


def citation(key, locator):
    if not re.fullmatch(r"[A-Z0-9]{8}", key):
        raise ValueError("Zotero 条目编号无效。")
    locator = locator.strip()
    if not re.fullmatch(r"[\w .–—,，-]{0,40}", locator):
        raise ValueError("请输入简短的页码或章节，例如 p. 12–14。")
    label = f"Zotero · {locator}" if locator else "Zotero"
    return f"[{label}](zotero://select/library/items/{key})"


def markdown_text(value):
    text = " ".join(str(value).split())
    return re.sub(r"([\\`*_[\]<>])", r"\\\1", text)


def bibliography_entry(data):
    creators = [
        person.get("name") or " ".join(filter(None, (person.get("firstName"), person.get("lastName"))))
        for person in data.get("creators", [])
    ]
    date = re.search(r"\b\d{4}\b", data.get("date", ""))
    parts = [
        "、".join(filter(None, creators)),
        f"({date.group()})" if date else "",
        data.get("title") or "未命名文献",
        data.get("publicationTitle") or data.get("proceedingsTitle") or data.get("publisher", ""),
    ]
    entry = " · ".join(markdown_text(part) for part in parts if part)
    doi = data.get("DOI", "").strip()
    if re.fullmatch(r"10\.\d{4,9}/\S+", doi):
        return f"{entry} · [DOI](<https://doi.org/{quote(doi, safe='/')}>)"
    url = data.get("url", "").strip()
    try:
        parsed = urlsplit(url)
        allowed = parsed.scheme in {"https", "http"} and parsed.hostname and "." in parsed.hostname and not parsed.username
    except ValueError:
        allowed = False
    if allowed and not LOCAL_LINK.search(url) and not re.search(r"[\s<>]", url):
        return f"{entry} · [原文](<{url}>)"
    return entry


def render(body, lookup):
    keys = {}

    def replace(match):
        locator, key = match.groups()
        number = keys.setdefault(key, len(keys) + 1)
        return f"[{number}, {locator}]" if locator else f"[{number}]"

    body = CITATION.sub(replace, body.strip())
    if not body or not keys:
        raise ValueError("请粘贴要公开的正文，并加入至少一条由本工具复制的 Zotero 引用。")
    if body.splitlines()[0] in {"---", "+++"}:
        raise ValueError("请只粘贴笔记正文，去掉开头的元数据。")
    if LOCAL_LINK.search(body):
        raise ValueError("正文仍有本地链接或路径。请改成读者可访问的公开链接。")
    entries = [f"{number}. {bibliography_entry(lookup(key))}" for key, number in keys.items()]
    return f"{body}\n\n## 参考文献\n\n" + "\n".join(entries) + "\n"


def find_bash():
    configured = os.environ.get("ADMIN_BASH")
    if configured:
        return configured
    if os.name != "nt":
        bash = shutil.which("bash")
        if bash:
            return bash
    else:
        # Windows PATH 上的 bash.exe 也可能是 WSL 启动器。用 Git 自己报告的安装目录。
        try:
            result = subprocess.run(["git", "--exec-path"], capture_output=True, text=True, timeout=5)
            if result.returncode == 0:
                bash = (Path(result.stdout.strip()) / "../../../bin/bash.exe").resolve()
                if bash.is_file():
                    return str(bash)
        except (OSError, subprocess.TimeoutExpired):
            pass
    raise ValueError("找不到 Git Bash，请将 Git 加入 PATH 或设置 ADMIN_BASH。")


def create_draft(slug, title, tags, body, root=ROOT):
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}", slug):
        raise ValueError("文章地址请用小写英文字母、数字和短横线。")
    title = title.strip()
    if not title or any(ord(char) < 32 for char in title + tags):
        raise ValueError("请填写标题，标题和标签须各在一行内。")
    target = root / "content" / "posts" / slug / "index.md"
    if target.exists():
        raise ValueError("该文章已经存在，请使用其他地址。")
    args = [find_bash(), "scripts/new-content.sh", "post", slug, "--title", title, "--body-stdin"]
    if tags.strip():
        args.extend(["--tags", tags])
    try:
        result = subprocess.run(
            args, cwd=root, input=body.encode("utf-8"), capture_output=True, timeout=45,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError("Hugo 草稿生成超时。请到博客管理页检查该文章地址。") from exc
    if result.returncode:
        output = (result.stderr + b"\n" + result.stdout).decode("utf-8", errors="replace").strip()
        raise ValueError(output or "博客脚手架执行失败。")
    if not target.is_file():
        raise ValueError("博客脚手架没有生成预期的草稿。")
    return target
