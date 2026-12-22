#!/usr/bin/env python3
"""行间学社 · Course Studio：本地课程管理界面（仅 127.0.0.1）。

  python tools/course-studio/server.py [--port 1416] [--preview-port 1317] [--no-preview]

设计边界：
* 直接读写 data/course-catalog.yaml、data/textbooks/<reader>.yaml、
  course-chapters/<reader>/<slug>.md、docs/course-collection/manifests/<reader>.yaml；
* 写入前备份到 .course-studio/backups/，门禁失败自动回滚；
* 校验调用仓库已有脚本（export_manifest.py、check-textbooks.mjs、push-blog.sh）；
* 发布需要用户在界面确认，固定调用 scripts/push-blog.sh --all，且只允许课程相关路径有改动；
* 不提供远程访问、多用户、任意 shell 或任意文件写。

依赖：Python 3.11+、PyYAML（已有校验链同款）。内嵌预览需要本机 hugo。
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import mimetypes
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from studio_store import StoreError, StudioStore  # noqa: E402

UI_DIR = HERE / "ui"
STATE_DIR = ROOT / ".course-studio"
ALLOWED_PUBLISH_PREFIXES = (
    "data/course-catalog.yaml",
    "data/textbooks/",
    "course-chapters/",
    "docs/course-collection/",
    "static/downloads/courses/",
)


def _find_bash() -> str | None:
    configured = os.environ.get("COURSE_STUDIO_BASH")
    if configured and Path(configured).is_file():
        return configured
    found = shutil.which("bash")
    if found:
        return found
    git = shutil.which("git")
    if git:
        candidate = Path(git).resolve().parent.parent / "bin" / "bash.exe"
        if candidate.is_file():
            return str(candidate)
    for candidate in (Path(r"C:\Program Files\Git\bin\bash.exe"), Path(r"C:\Program Files\Git\usr\bin\bash.exe")):
        if candidate.is_file():
            return str(candidate)
    return None


def _run(argv: list[str], *, cwd: Path = ROOT, timeout: int = 300, env: dict | None = None) -> dict:
    full_env = os.environ.copy()
    full_env["PYTHONIOENCODING"] = "utf-8"
    if env:
        full_env.update(env)
    if argv and argv[0] == "bash":
        bash = _find_bash()
        if not bash:
            return {"ok": False, "code": 127, "output": "找不到 bash。请安装 Git for Windows 并设置 COURSE_STUDIO_BASH。", "seconds": 0}
        argv = [bash, *argv[1:]]
    started = time.time()
    try:
        completed = subprocess.run(
            argv,
            cwd=str(cwd),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            env=full_env,
        )
        output = ((completed.stdout or "") + ("\n" + completed.stderr if completed.stderr else "")).strip()
        return {
            "ok": completed.returncode == 0,
            "code": completed.returncode,
            "output": output[-12000:],
            "seconds": round(time.time() - started, 2),
        }
    except FileNotFoundError as exc:
        return {"ok": False, "code": 127, "output": f"命令不存在：{exc}", "seconds": round(time.time() - started, 2)}
    except subprocess.TimeoutExpired as exc:
        out = (exc.stdout or "") if isinstance(exc.stdout, str) else ""
        return {"ok": False, "code": 124, "output": (out + f"\n超时（{timeout}s）").strip(), "seconds": round(time.time() - started, 2)}
    except Exception as exc:  # pragma: no cover - defensive
        return {"ok": False, "code": 1, "output": str(exc), "seconds": round(time.time() - started, 2)}


def _git(args: list[str], timeout: int = 60, root: Path | None = None) -> dict:
    return _run(["git", "-C", str(root or ROOT), *args], timeout=timeout)


def _git_raw(args: list[str], root: Path, timeout: int = 60) -> bytes | None:
    """Run git without text decoding or stripping: porcelain -z needs exact bytes."""
    try:
        completed = subprocess.run(
            ["git", "-C", str(root), *args],
            capture_output=True,
            timeout=timeout,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    if completed.returncode != 0:
        return None
    return completed.stdout or b""


def parse_porcelain_z(raw: bytes | str) -> list[tuple[str, str]]:
    """Parse `git status --porcelain=v1 -z` into ``(XY, path)`` pairs.

    -z never C-quotes paths and separates records with NUL. The leading status
    space is data (" M" means a worktree modification), so callers must not
    strip the stream. A rename/copy record keeps the destination path in the
    XY record and puts the source path in the following NUL token (verified
    with git 2.55: ``R  new name\\0old name\\0``).
    """
    text = raw.decode("utf-8", "surrogateescape") if isinstance(raw, bytes) else raw
    tokens = text.split("\0")
    entries: list[tuple[str, str]] = []
    index = 0
    while index < len(tokens):
        token = tokens[index]
        index += 1
        if len(token) < 4:
            continue
        code = token[:2]
        path = token[3:]
        if code[0] in ("R", "C") or code[1] in ("R", "C"):
            index += 1  # skip the source-path token; `path` is the destination
        entries.append((code, path))
    return entries


def git_status(root: Path | None = None) -> dict:
    repo = Path(root) if root is not None else ROOT
    branch = _git(["rev-parse", "--abbrev-ref", "HEAD"], root=repo)
    raw = _git_raw(["status", "--porcelain=v1", "-z"], repo)
    entries = parse_porcelain_z(raw or b"")
    changed = []
    for code, path in entries:
        path = path.replace("\\", "/")
        allowed = any(path == p or (p.endswith("/") and path.startswith(p)) for p in ALLOWED_PUBLISH_PREFIXES)
        changed.append({"code": code, "path": path, "allowed": allowed})
    return {
        "branch": branch.get("output", "").strip(),
        "changed": changed,
        "clean": len(changed) == 0,
        "onlyCoursePaths": all(item["allowed"] for item in changed),
        "output": "\n".join(f"{code} {path}" for code, path in entries),
    }


COURSEFORGE_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
PDF_TARGETS = STATE_DIR / "pdf-targets.json"


def _find_courseforge() -> Path | None:
    """Locate the sibling CourseForge checkout (or COURSEFORGE_HOME)."""

    candidates: list[Path] = []
    configured = os.environ.get("COURSEFORGE_HOME")
    if configured:
        candidates.append(Path(configured).expanduser())
    candidates += [ROOT.parent.parent / "courseforge", ROOT.parent / "courseforge"]
    for candidate in candidates:
        candidate = candidate.resolve()
        if (candidate / "pyproject.toml").is_file() and (candidate / "src" / "courseforge").is_dir():
            return candidate
    return None


def _default_library(courseforge: Path | None) -> Path | None:
    candidates: list[Path] = []
    configured = os.environ.get("COURSEFORGE_LIBRARY")
    if configured:
        candidates.append(Path(configured).expanduser())
    if courseforge:
        candidates.append(courseforge.parent / "courseforge-library")
    for candidate in candidates:
        candidate = candidate.resolve()
        if (candidate / "courses").is_dir():
            return candidate
    return None


def _load_pdf_targets() -> dict:
    try:
        data = json.loads(PDF_TARGETS.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def _pdf_options(course_id: str) -> dict:
    courseforge = _find_courseforge()
    library = _default_library(courseforge)
    target = _load_pdf_targets().get(course_id) if isinstance(_load_pdf_targets().get(course_id), dict) else {}
    saved_library = target.get("library")
    if saved_library and (Path(saved_library) / "courses").is_dir():
        library = Path(saved_library).resolve()
    courses: list[dict] = []
    if library:
        for manifest in sorted((library / "courses").glob("*/course.yaml")):
            try:
                course = yaml.safe_load(manifest.read_text(encoding="utf-8")) or {}
            except (OSError, yaml.YAMLError):
                continue
            courses.append(
                {
                    "id": manifest.parent.name,
                    "title": str(course.get("title") or manifest.parent.name),
                    "stage": str(course.get("status") or course.get("stage") or ""),
                }
            )
    return {
        "courseforgeHome": str(courseforge) if courseforge else "",
        "library": str(library) if library else "",
        "courses": courses,
        "target": {
            "library": str(library) if library else "",
            "courseforgeCourse": str(target.get("courseforgeCourse") or ""),
        },
    }


def _courseforge_build_env(courseforge: Path) -> dict:
    env: dict[str, str] = {}
    tools = courseforge / ".tools"
    candidates = {
        "COURSEFORGE_PANDOC": tools / "pandoc-3.15" / "pandoc-3.15" / "pandoc.exe",
        "COURSEFORGE_PANDOC_CROSSREF": tools / "pandoc-crossref-0.3.27" / "pandoc-crossref.exe",
        "COURSEFORGE_FONT_DIR": tools / "fonts" / "noto-cjk",
    }
    for key, path in candidates.items():
        if path.exists():
            env[key] = str(path)
    return env


def _courseforge_build(course_id: str, payload: dict, store: StudioStore) -> dict:
    """Run the approved CourseForge build, then register its PDF in Blog."""

    courseforge = _find_courseforge()
    if courseforge is None:
        raise StoreError("找不到 CourseForge。设置 COURSEFORGE_HOME 后重试。", 503, "COURSEFORGE_NOT_FOUND")
    library_value = str(payload.get("library") or "").strip()
    cf_course = str(payload.get("courseforgeCourse") or "").strip()
    if not library_value or not COURSEFORGE_SLUG.fullmatch(cf_course):
        raise StoreError("请填写课程库路径并选择 CourseForge 课程", 400, "PDF_TARGET_REQUIRED")
    library = Path(library_value).expanduser().resolve()
    course_dir = library / "courses" / cf_course
    if not (course_dir / "course.yaml").is_file():
        raise StoreError("在课程库中找不到该 CourseForge 课程", 404, "COURSEFORGE_COURSE_NOT_FOUND")
    uv = shutil.which("uv")
    if uv:
        argv = [uv, "run", "--project", str(courseforge), "courseforge", "--library", str(library), "build", cf_course]
    else:
        python = courseforge / ".venv" / "Scripts" / "python.exe"
        if not python.is_file():
            raise StoreError("未找到 uv 或 CourseForge 的虚拟环境", 503, "COURSEFORGE_RUNTIME_MISSING")
        argv = [str(python), "-m", "courseforge", "--library", str(library), "build", cf_course]
    result = _run(argv, cwd=courseforge, timeout=900, env=_courseforge_build_env(courseforge))
    if not result["ok"]:
        raise StoreError("CourseForge 构建失败：" + result.get("output", "")[-1800:], 422, "PDF_BUILD_FAILED")
    try:
        latest = json.loads((course_dir / "builds" / "latest.json").read_text(encoding="utf-8"))
        pdf_relative = latest["targets"]["pdf"]
        pdf_path = (course_dir / pdf_relative).resolve()
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise StoreError("CourseForge 构建结束，但读取 latest.json 的 PDF 目标失败", 500, "PDF_TARGET_MISSING") from exc
    if not pdf_path.is_file() or not pdf_path.is_relative_to(course_dir.resolve()):
        raise StoreError("CourseForge 构建产出的 PDF 不存在", 500, "PDF_TARGET_MISSING")
    registered = store.register_pdf(
        {
            "courseId": course_id,
            "pdfPath": str(pdf_path),
            "title": payload.get("title"),
            "description": payload.get("description"),
            "publish": bool(payload.get("publish")),
        }
    )
    targets = _load_pdf_targets()
    targets[course_id] = {"library": str(library), "courseforgeCourse": cf_course}
    PDF_TARGETS.parent.mkdir(parents=True, exist_ok=True)
    temporary = PDF_TARGETS.with_name(PDF_TARGETS.name + ".tmp")
    temporary.write_text(json.dumps(targets, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(PDF_TARGETS)
    return {
        **registered,
        "buildOutput": result.get("output", ""),
        "buildSeconds": result.get("seconds", 0),
        "target": {"library": str(library), "courseforgeCourse": cf_course},
    }


class Preview:
    def __init__(self, root: Path, port: int, enabled: bool = True):
        self.root = root
        self.requested_port = port
        self.port = port
        self.enabled = enabled
        self.process: subprocess.Popen | None = None
        self.log_handle = None
        self.log_path = STATE_DIR / "preview.log"
        self.error = ""

    @staticmethod
    def _free(port: int) -> bool:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.3)
            return sock.connect_ex(("127.0.0.1", port)) != 0

    def _choose_port(self) -> int:
        for port in range(self.requested_port, self.requested_port + 20):
            if self._free(port):
                return port
        return self.requested_port

    def start(self) -> None:
        if not self.enabled or self.process and self.process.poll() is None:
            return
        self.port = self._choose_port()
        STATE_DIR.mkdir(parents=True, exist_ok=True)
        self.log_handle = self.log_path.open("ab")
        command = [
            "hugo", "server", "--bind", "127.0.0.1", "--port", str(self.port),
            "--disableFastRender", "--buildDrafts", "--buildFuture",
            "--baseURL", f"http://127.0.0.1:{self.port}/",
        ]
        try:
            self.process = subprocess.Popen(command, cwd=str(self.root), stdout=self.log_handle, stderr=subprocess.STDOUT)
        except FileNotFoundError:
            self.error = "找不到 hugo；请在 PATH 中安装 Hugo extended 0.165，或关闭预览。"
            return
        deadline = time.time() + 25
        url = f"http://127.0.0.1:{self.port}/courses/"
        while time.time() < deadline:
            if self.process.poll() is not None:
                self.error = f"hugo server 提前退出（code {self.process.returncode}），详见 {self.log_path}"
                return
            try:
                with urllib.request.urlopen(url, timeout=1) as resp:
                    if 200 <= resp.status < 500:
                        self.error = ""
                        return
            except (urllib.error.URLError, OSError):
                time.sleep(0.4)
        self.error = "hugo server 启动超时，详见 .course-studio/preview.log"

    def status(self) -> dict:
        running = bool(self.enabled and self.process and self.process.poll() is None)
        return {"enabled": self.enabled, "running": running, "port": self.port, "url": f"http://127.0.0.1:{self.port}", "error": self.error}

    def stop(self) -> None:
        if self.process and self.process.poll() is None:
            try:
                self.process.terminate()
                self.process.wait(timeout=5)
            except Exception:
                self.process.kill()
        self.process = None
        if self.log_handle:
            try:
                self.log_handle.close()
            except Exception:
                pass
            self.log_handle = None


def validate_commands(level: str) -> list[tuple[str, list[str], int]]:
    commands: list[tuple[str, list[str], int]] = [
        ("课程目录与清单快照", [sys.executable, "-X", "utf8", "tools/course-catalog/export_manifest.py", "--check"], 90),
        ("课程内容、来源与章节清单", ["node", "scripts/check-textbooks.mjs", "--no-site", "--no-self-test"], 240),
    ]
    if level == "full":
        commands.append(("完整构建与站点门禁", ["bash", "scripts/push-blog.sh", "--validate-only"], 600))
    return commands


def _json_size(payload) -> int:
    return len(json.dumps(payload, ensure_ascii=False))


def import_file(filename: str, data_base64: str) -> dict:
    raw = base64.b64decode(data_base64)
    if len(raw) > 25 * 1024 * 1024:
        raise StoreError("导入文件超过 25MB 限制", 413, "IMPORT_TOO_LARGE")
    name = Path(filename).name
    suffix = Path(name).suffix.lower()
    if suffix in {".md", ".mdx"}:
        try:
            text = raw.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise StoreError("导入的 Markdown 不是 UTF-8 文本", 422, "IMPORT_ENCODING") from exc
        title = ""
        description = ""
        body = text
        if text.startswith("---"):
            parts = text.split("---", 2)
            if len(parts) == 3:
                try:
                    front = yaml.safe_load(parts[1]) or {}
                except yaml.YAMLError:
                    front = {}
                if isinstance(front, dict):
                    title = str(front.get("title") or "")
                    description = str(front.get("description") or front.get("summary") or "")
                    body = parts[2].lstrip("\r\n")
        if not title:
            heading = re.search(r"^#\s+(.+)$", body, re.M)
            if heading:
                title = heading.group(1).strip()
        return {
            "kind": "chapter",
            "filename": name,
            "title": title or Path(name).stem,
            "description": description,
            "body": body.replace("\r\n", "\n"),
            "notes": "已按 UTF-8 读入；Markdown/MDX 按文本处理，不执行 MDX/JSX。",
        }
    if suffix == ".zip":
        try:
            archive = zipfile.ZipFile(io.BytesIO(raw))
        except zipfile.BadZipFile as exc:
            raise StoreError("ZIP 文件无法读取", 422, "IMPORT_ZIP") from exc
        items = []
        total = 0
        for info in archive.infolist():
            if info.is_dir() or info.filename.startswith("__MACOSX/") or "/." in info.filename:
                continue
            if Path(info.filename).suffix.lower() not in {".md", ".mdx"}:
                continue
            if info.file_size > 3 * 1024 * 1024:
                raise StoreError(f"ZIP 内单个 Markdown 超过 3MB：{info.filename}", 413, "IMPORT_TOO_LARGE")
            total += info.file_size
            if total > 20 * 1024 * 1024:
                raise StoreError("ZIP 内文本总量超过 20MB", 413, "IMPORT_TOO_LARGE")
            try:
                text = archive.read(info).decode("utf-8-sig").replace("\r\n", "\n")
            except UnicodeDecodeError:
                continue
            heading = re.search(r"^#\s+(.+)$", text, re.M)
            items.append(
                {
                    "path": info.filename,
                    "title": heading.group(1).strip() if heading else Path(info.filename).stem,
                    "body": text,
                    "bytes": info.file_size,
                }
            )
        if not items:
            raise StoreError("ZIP 内没有找到 UTF-8 Markdown/MDX 文件", 422, "IMPORT_EMPTY")
        if len(items) > 80:
            raise StoreError("ZIP 内 Markdown 超过 80 个，请先整理范围", 413, "IMPORT_TOO_MANY")
        return {"kind": "zip", "filename": name, "items": items, "notes": "ZIP 内只读取 Markdown/MDX 文本；图片等附件不会自动导入。"}
    raise StoreError("目前只支持导入 .md、.mdx 与文本型 .zip", 415, "IMPORT_TYPE")


class Handler(BaseHTTPRequestHandler):
    server_version = "CourseStudio/1.0"
    store: StudioStore = None  # type: ignore[assignment]
    preview: Preview = None  # type: ignore[assignment]
    verbose = False
    disable_publish = False

    def log_message(self, fmt, *args):  # noqa: N802
        if self.verbose:
            sys.stderr.write("[studio] " + (fmt % args) + "\n")

    # ---------- http helpers ----------
    def _headers(self, status: int, content_type: str, length: int | None = None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if length is not None:
            self.send_header("Content-Length", str(length))
        self.end_headers()

    def _json(self, payload, status: int = 200):
        raw = json.dumps(payload, ensure_ascii=False, default=str).encode("utf-8")
        self._headers(status, "application/json; charset=utf-8", len(raw))
        self.wfile.write(raw)

    def _error(self, exc: Exception):
        if isinstance(exc, StoreError):
            self._json({"ok": False, "code": exc.code, "error": str(exc)}, exc.status)
        else:
            self._json({"ok": False, "code": "INTERNAL", "error": str(exc)}, 500)

    def _host_allowed(self) -> bool:
        host = (self.headers.get("Host") or "").split(":")[0].lower()
        return host in {"127.0.0.1", "localhost"}

    def _body_json(self):
        if self.headers.get("X-Course-Studio") != "1":
            raise StoreError("写操作缺少 X-Course-Studio 请求头", 403, "CSRF_HEADER_REQUIRED")
        length = int(self.headers.get("Content-Length") or 0)
        if length > 6 * 1024 * 1024:
            raise StoreError("请求体过大", 413, "BODY_TOO_LARGE")
        try:
            return json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except Exception as exc:
            raise StoreError("请求体不是合法 JSON", 400, "BAD_JSON") from exc

    def _serve_static(self, relative: str):
        target = (UI_DIR / relative).resolve()
        if not target.is_relative_to(UI_DIR.resolve()) or not target.is_file():
            self._json({"ok": False, "error": "not found"}, 404)
            return
        mime = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if target.suffix in {".js", ".mjs"}:
            mime = "text/javascript; charset=utf-8"
        data = target.read_bytes()
        self._headers(200, mime, len(data))
        self.wfile.write(data)

    # ---------- routes ----------
    def do_GET(self):  # noqa: N802
        if not self._host_allowed():
            self._json({"ok": False, "error": "forbidden host"}, 403)
            return
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)
        try:
            if path == "/" or path == "/index.html":
                self._serve_static("index.html")
                return
            if path.startswith("/static/"):
                self._serve_static(path[len("/static/"):])
                return
            if path == "/favicon.ico":
                self._headers(204, "image/x-icon", 0)
                return
            if path == "/api/overview":
                data = self.store.overview()
                data["preview"] = self.preview.status()
                data["git"] = git_status()
                data["publishDisabled"] = bool(self.disable_publish)
                self._json({"ok": True, **data})
                return
            if path == "/api/course":
                self._json({"ok": True, **self.store.course_detail(query.get("id", [""])[0])})
                return
            if path == "/api/chapter":
                self._json({"ok": True, **self.store.chapter_detail(query.get("reader", [""])[0], query.get("slug", [""])[0])})
                return
            if path == "/api/preview/status":
                self._json({"ok": True, **self.preview.status()})
                return
            if path == "/api/git-status":
                self._json({"ok": True, **git_status()})
                return
            if path == "/api/pdf/options":
                self._json({"ok": True, **_pdf_options(query.get("course", [""])[0])})
                return
            if path == "/api/validate":
                level = query.get("level", ["source"])[0]
                if level not in {"source", "full"}:
                    raise StoreError("level 应为 source 或 full", 400, "BAD_LEVEL")
                results = []
                for name, argv, timeout in validate_commands(level):
                    result = _run(argv, timeout=timeout)
                    results.append({"name": name, "cmd": " ".join(argv), **result})
                self._json({"ok": all(item["ok"] for item in results), "level": level, "results": results})
                return
            self._json({"ok": False, "code": "NOT_FOUND", "error": "未知接口"}, 404)
        except Exception as exc:
            self._error(exc)

    def do_POST(self):  # noqa: N802
        if not self._host_allowed():
            self._json({"ok": False, "error": "forbidden host"}, 403)
            return
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path
        try:
            if path == "/api/course/new":
                self._json({"ok": True, **self.store.new_course(self._body_json())})
                return
            if path == "/api/course/save":
                self._json({"ok": True, **self.store.save_course(self._body_json())})
                return
            if path == "/api/reader/new":
                self._json({"ok": True, **self.store.new_reader(self._body_json())})
                return
            if path == "/api/chapter/save":
                self._json({"ok": True, "chapter": self.store.save_chapter(self._body_json())})
                return
            if path == "/api/chapter/publish":
                self._json({"ok": True, "chapter": self.store.publish_chapter(self._body_json())})
                return
            if path == "/api/chapter/new":
                self._json({"ok": True, "chapter": self.store.new_chapter(self._body_json())})
                return
            if path == "/api/import":
                body = self._body_json()
                self._json({"ok": True, "result": import_file(body.get("filename", ""), body.get("dataBase64", ""))})
                return
            if path == "/api/preview/start":
                self.preview.start()
                self._json({"ok": not self.preview.error, **self.preview.status()})
                return
            if path == "/api/publish":
                if self.disable_publish:
                    raise StoreError(
                        "课程工作台的直接发布已停用（--disable-publish）：请在 ITERLIGHT Studio 的「发布」工作区统一发布课程改动。",
                        403,
                        "PUBLISH_DISABLED",
                    )
                body = self._body_json()
                message = (body.get("message") or "").strip()
                if len(message) < 4:
                    raise StoreError("请填写不少于 4 个字符的提交说明", 400, "MESSAGE_REQUIRED")
                state = git_status()
                if state["clean"]:
                    raise StoreError("工作区没有可发布的改动", 409, "NOTHING_TO_PUBLISH")
                if not state["onlyCoursePaths"]:
                    bad = [item["path"] for item in state["changed"] if not item["allowed"]]
                    raise StoreError("工作区存在课程范围外的改动，请先处理：" + ", ".join(bad[:10]), 409, "UNRELATED_CHANGES")
                if not body.get("confirm"):
                    raise StoreError("发布前需要在界面确认", 400, "PUBLISH_CONFIRM_REQUIRED")
                result = _run(["bash", "scripts/push-blog.sh", "--all", message], timeout=900)
                self._json({"ok": result["ok"], **result})
                return
            if path == "/api/pdf/build":
                body = self._body_json()
                course_id = str(body.get("courseId") or "").strip()
                if not course_id:
                    raise StoreError("缺少课程标识", 400, "COURSE_REQUIRED")
                self._json({"ok": True, **_courseforge_build(course_id, body, self.store)})
                return
            self._json({"ok": False, "code": "NOT_FOUND", "error": "未知接口"}, 404)
        except Exception as exc:
            self._error(exc)


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description="行间学社 · Course Studio 本地课程管理")
    parser.add_argument("--port", type=int, default=1416)
    parser.add_argument("--preview-port", type=int, default=1317)
    parser.add_argument("--no-preview", action="store_true")
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument(
        "--disable-publish",
        action="store_true",
        help="停用 POST /api/publish（统一工作台用它阻止绕过已审阅发布；独立启动时不要传）",
    )
    return parser.parse_args(argv)


def main(argv=None) -> int:
    # Windows 上 stdout 被重定向到管道 / 日志时默认按控制台代码页（GBK）编码，
    # 打印 「▸」 会直接 UnicodeEncodeError 退出。统一改成 UTF-8 输出，不让启动死在日志上。
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = parse_args(argv)
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    store = StudioStore(ROOT, STATE_DIR)
    preview = Preview(ROOT, args.preview_port, enabled=not args.no_preview)
    Handler.store = store
    Handler.preview = preview
    Handler.verbose = args.verbose
    Handler.disable_publish = bool(args.disable_publish)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.daemon_threads = True
    url = f"http://127.0.0.1:{args.port}/"
    print(f"▸ Course Studio 已启动：{url}")
    print(f"  仓库：{ROOT}")
    print(f"  预览：{'启动中…' if not args.no_preview else '已关闭'}（日志 {preview.log_path}）")
    if not args.no_preview:
        threading.Thread(target=preview.start, daemon=True).start()
    if not args.no_browser:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        preview.stop()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
