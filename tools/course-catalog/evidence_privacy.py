#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ITERLIGHT 2.8 公开证据可移植性辅助与 Fail Closed 扫描。

本模块只判断“公开证据是否可移植、是否意外包含本机身份或凭据”，不证明课程内容
或数学正确。两类调用方：

* 候选/技术证据生成器：在 fingerprint、独立 review 与所有者批准**之前**调用
  ``sanitize_text`` / ``sanitize_public_evidence`` / ``portable_environment``，
  把 repo/workspace 内的绝对路径改成相对路径，把其他本机路径和凭据改成显式占位
  符。原始日志留在私有过程区，只公开其 sha256/bytes 与必要的去标识摘要。
* ``quality_gate.validate_quality``：对可信政策声明 ``require_portable_public_evidence``
  的新候选调用 ``scan_public_evidence_document``。发现即 Fail Closed；扫描失败
  也不放行。旧 2.7 政策没有这个标志，保持原有证据/哈希与行为不变。

命中结果只含类别与定位（JSON 路径或文件:行），不携带命中值，避免门禁日志二次
泄露。本模块的扫描是定向的正则启发式，不替代独立隐私审查；限制见 quality-gate.md。
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable, Mapping

PORTABLE_ENVIRONMENT_KEYS = ("os", "platform", "python_version", "tool_versions", "runner")

_KIND_LABELS = {
    "windows-absolute-path": "本机 Windows 绝对盘符路径",
    "unc-absolute-path": "本机 UNC 绝对路径",
    "user-profile-path": "本机用户目录/主目录路径",
    "email-address": "邮箱地址",
    "private-key": "私钥块",
    "credential-token": "凭据/API 令牌",
    "jwt-token": "JWT 令牌",
    "authorization-header": "Authorization 认证头",
    "bearer-token": "Bearer 凭据",
    "credential-url": "URL 内嵌账号/密码",
    "credential-assignment": "凭据赋值（password/token/secret/api_key 等）",
    "unscannable-public-evidence": "无法按 UTF-8 文本扫描的公开证据文件",
}

# 大写盘符始终视为本机绝对路径。小写盘符只在紧跟常见 Windows 根目录时命中，避免把
# LaTeX 的 "$i:\\ \\mu_i$" 之类的单字母变量误判为盘符（该误报已在 2.7 审阅里实测）。
_WIN_ROOTS = r"(?i:Users|Documents\ and\ Settings|Program\ Files(?: \(x86\))?|Windows|Workspace|Projects|home|tmp|dev|data|src|repos|Documents)"
_WIN_DRIVE = re.compile(r"(?<![A-Za-z0-9])(?:[A-Z]:[\\/]|[a-z]:[\\/](?=" + _WIN_ROOTS + r"[\\/]))")
_WIN_ABS_TOKEN = re.compile(
    r"(?<![A-Za-z0-9])(?:[A-Z]:[\\/]|[a-z]:[\\/](?=" + _WIN_ROOTS + r"[\\/]))[^\s\"'<>|]+"
)
_UNC_PATH = re.compile(r"(?<![A-Za-z0-9:\\])\\{2,}[A-Za-z0-9._-]+\\{1,}[^\s\"'<>|]*")
_USER_PROFILE = re.compile(
    r"(?i)(?<![A-Za-z0-9])[A-Za-z]:[\\/]+Users[\\/]+[^\\/\s\"'<>|]+"
    r"|(?<![\w.:/-])/(?:home|Users)/[^/\s\"'<>|]+"
    r"|(?<![\w.:/-])/root(?:/|(?![A-Za-z0-9_.-]))"
    r"|%USERPROFILE%|%LOCALAPPDATA%|%APPDATA%|(?<![A-Za-z0-9_])\$HOME(?![A-Za-z0-9_])"
    r"|(?<![\w])~[\\/][^\s\"'<>|]*"
)
_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
_PRIVATE_KEY = re.compile(
    r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|\Z)"
)
_CREDENTIAL_LITERAL = re.compile(
    r"\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}"
    r"|sk-(?:proj-)?[A-Za-z0-9_-]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b"
)
_JWT = re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b")
_AUTH_HEADER = re.compile(
    r"(?i)\bAuthorization\s*:\s*(?:Basic|Bearer)\s+[A-Za-z0-9._~+/-]{12,}=*"
)
_BEARER = re.compile(r"(?i)\bBearer\s+[A-Za-z0-9._~+/-]{12,}=*")
_CREDENTIAL_URL = re.compile(r"(?i)\b[a-z][a-z0-9+.-]*://[^\s/:@]+:[^\s/@]+@")
_CREDENTIAL_ASSIGNMENT = re.compile(
    r"(?i)(?P<head>\b(?:[A-Za-z0-9]+[_.-])*"
    r"(?:password|passwd|pwd|secret|client[_-]?secret|api[\s_-]?key|access[\s_-]?key"
    r"|secret[_-]?access[_-]?key|auth[_-]?token|access[_-]?token|refresh[_-]?token|token)\b"
    r"\s*[\"']?\s*[:=]\s*[\"']?)"
    r"(?!<|\[|redacted|placeholder|example|changeme|dummy|x{4,}|\*{3,})"
    r"(?P<value>[A-Za-z0-9._~+/=-]{8,})"
)

_SCANNERS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("windows-absolute-path", _WIN_DRIVE),
    ("unc-absolute-path", _UNC_PATH),
    ("user-profile-path", _USER_PROFILE),
    ("email-address", _EMAIL),
    ("private-key", _PRIVATE_KEY),
    ("credential-token", _CREDENTIAL_LITERAL),
    ("jwt-token", _JWT),
    ("authorization-header", _AUTH_HEADER),
    ("bearer-token", _BEARER),
    ("credential-url", _CREDENTIAL_URL),
    ("credential-assignment", _CREDENTIAL_ASSIGNMENT),
)


@dataclass(frozen=True)
class Finding:
    kind: str
    location: str

    def describe(self) -> str:
        """仅返回类别与定位；不回显命中值，可直接进入门禁错误。"""
        return f"{_KIND_LABELS.get(self.kind, self.kind)}（{self.location}）"


def scan_text(text: str, *, location: str = "text") -> list[Finding]:
    """扫描一段文本；每类模式每行最多报一次，不返回命中内容。"""
    if not isinstance(text, str) or not text:
        return []
    found: dict[tuple[str, int], Finding] = {}
    for kind, pattern in _SCANNERS:
        for match in pattern.finditer(text):
            line = text.count("\n", 0, match.start()) + 1
            if (kind, line) not in found:
                found[(kind, line)] = Finding(kind, f"{location}:{line}")
    return [found[k] for k in sorted(found, key=lambda item: (item[1], item[0]))]


def _walk_strings(value: Any, location: str):
    if isinstance(value, str):
        yield location, value
    elif isinstance(value, Mapping):
        for key, item in value.items():
            yield from _walk_strings(item, f"{location}.{key}")
    elif isinstance(value, (list, tuple)):
        for index, item in enumerate(value):
            yield from _walk_strings(item, f"{location}[{index}]")


def _dedupe(findings: Iterable[Finding]) -> list[Finding]:
    seen: set[Finding] = set()
    result: list[Finding] = []
    for finding in findings:
        if finding not in seen:
            seen.add(finding)
            result.append(finding)
    return result


def scan_public_evidence(value: Any, *, location: str = "evidence") -> list[Finding]:
    """递归扫描已解析的公开证据结构（字符串值；键名由原始文件扫描覆盖）。"""
    findings: list[Finding] = []
    for loc, text in _walk_strings(value, location):
        findings.extend(scan_text(text, location=loc))
    return _dedupe(findings)


def _root_regex(raw_root: str) -> re.Pattern[str]:
    raw = raw_root.rstrip("\\/")
    parts = re.split(r"[\\/]+", raw)
    body = r"[\\/]+".join(re.escape(part) for part in parts)
    return re.compile(
        r"(?<![A-Za-z0-9])" + body + r"(?![A-Za-z0-9_.-])(?:[\\/]+(?P<tail>[^\s\"'<>|]+)?)?",
        re.IGNORECASE,
    )


def _replace_known_root(text: str, root: Path | str | None) -> str:
    if root is None:
        return text
    variants = {str(root).rstrip("\\/"), str(Path(root).resolve()).rstrip("\\/")}
    for raw in sorted((item for item in variants if item), key=len, reverse=True):
        pattern = _root_regex(raw)

        def replace(match: re.Match[str]) -> str:
            tail = (match.group("tail") or "").replace("\\", "/")
            return tail if tail else "."

        text = pattern.sub(replace, text)
    return text


def sanitize_text(text: str, *, repo_root: Path | str | None = None, workspace_root: Path | str | None = None) -> str:
    """把生成的技术日志/证据文本净化成可公开形式。

    repo_root 内的路径 → repo 相对 POSIX 路径；workspace_root 内（repo 外）的路径 →
    workspace 相对路径；其他本机绝对路径/用户目录 → ``<local-path>``；邮箱 →
    ``<redacted-email>``；凭据 → ``<redacted-secret>``。只返回新字符串，不写文件。
    """
    if not isinstance(text, str):
        return text
    out = _replace_known_root(text, repo_root)
    out = _replace_known_root(out, workspace_root)
    out = _WIN_ABS_TOKEN.sub("<local-path>", out)
    out = _UNC_PATH.sub("<local-path>", out)
    out = _USER_PROFILE.sub("<local-path>", out)
    for pattern in (_PRIVATE_KEY, _AUTH_HEADER, _BEARER, _CREDENTIAL_URL, _CREDENTIAL_LITERAL, _JWT):
        out = pattern.sub("<redacted-secret>", out)
    out = _EMAIL.sub("<redacted-email>", out)
    out = _CREDENTIAL_ASSIGNMENT.sub(lambda m: m.group("head") + "<redacted-secret>", out)
    return out


def sanitize_public_evidence(
    value: Any, *, repo_root: Path | str | None = None, workspace_root: Path | str | None = None
) -> Any:
    """递归净化待生成的证据/检查结构；返回新对象，不就地修改，不用于已批准证据。"""
    if isinstance(value, str):
        return sanitize_text(value, repo_root=repo_root, workspace_root=workspace_root)
    if isinstance(value, list):
        return [sanitize_public_evidence(item, repo_root=repo_root, workspace_root=workspace_root) for item in value]
    if isinstance(value, tuple):
        return tuple(sanitize_public_evidence(item, repo_root=repo_root, workspace_root=workspace_root) for item in value)
    if isinstance(value, Mapping):
        return {
            sanitize_text(key, repo_root=repo_root, workspace_root=workspace_root) if isinstance(key, str) else key:
            sanitize_public_evidence(item, repo_root=repo_root, workspace_root=workspace_root)
            for key, item in value.items()
        }
    return value


def portable_environment(
    environment: Mapping[str, Any],
    *,
    keep: Iterable[str] = PORTABLE_ENVIRONMENT_KEYS,
    repo_root: Path | str | None = None,
    workspace_root: Path | str | None = None,
) -> dict[str, Any]:
    """只保留必要环境字段并净化值；hostname/username/cwd/令牌等默认整项丢弃。"""
    if not isinstance(environment, Mapping):
        raise TypeError("environment 必须是映射")
    allowed = tuple(keep)
    return {
        key: sanitize_public_evidence(environment[key], repo_root=repo_root, workspace_root=workspace_root)
        for key in allowed
        if key in environment
    }


def _safe_public_path(root: Path, rel: str) -> Path | None:
    if not isinstance(rel, str) or not rel.strip():
        return None
    rel = rel.replace("\\", "/")
    if rel.startswith("/") or ".." in Path(rel).parts:
        return None
    path = (root / rel).resolve()
    try:
        path.relative_to(root.resolve())
    except ValueError:
        return None
    return path if path.is_file() else None


def _scan_public_file(path: Path, location: str) -> list[Finding]:
    try:
        data = path.read_bytes()
    except OSError:
        return [Finding("unscannable-public-evidence", location)]
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        return [Finding("unscannable-public-evidence", location)]
    if "\x00" in text:
        return [Finding("unscannable-public-evidence", location)]
    return scan_text(text, location=location)


def _referenced_public_evidence_refs(evidence: Mapping[str, Any]) -> set[str]:
    """从 quality evidence 结构中收集需要公开、且被 review/check 哈希绑定的文本文件。"""
    refs: set[str] = set()
    chapters = evidence.get("chapters")
    if isinstance(chapters, Mapping):
        for chapter in chapters.values():
            if not isinstance(chapter, Mapping):
                continue
            reviews = chapter.get("reviews")
            if isinstance(reviews, Mapping):
                for review in reviews.values():
                    if isinstance(review, Mapping):
                        for field in ("report", "baseline_report"):
                            value = review.get(field)
                            if isinstance(value, str) and value.strip():
                                refs.add(value)
    book_review = evidence.get("book_review")
    if isinstance(book_review, Mapping):
        value = book_review.get("report")
        if isinstance(value, str) and value.strip():
            refs.add(value)
    checks = evidence.get("technical_checks")
    if isinstance(checks, list):
        for check in checks:
            if isinstance(check, Mapping):
                value = check.get("evidence")
                if isinstance(value, str) and value.strip():
                    refs.add(value)
    return refs


def scan_public_evidence_document(root: Path, evidence_rel: str, evidence: Any) -> list[Finding]:
    """扫描 YAML 原文（含注释）、解析后的证据，以及引用的审查/技术检查文本文件。"""
    root = Path(root)
    rel = str(evidence_rel).replace("\\", "/")
    findings: list[Finding] = []
    evidence_path = _safe_public_path(root, rel)
    if evidence_path is not None:
        findings.extend(_scan_public_file(evidence_path, rel))
    findings.extend(scan_public_evidence(evidence, location=rel))
    if isinstance(evidence, Mapping):
        for ref in sorted(_referenced_public_evidence_refs(evidence)):
            normalized = ref.replace("\\", "/")
            path = _safe_public_path(root, normalized)
            if path is not None:
                findings.extend(_scan_public_file(path, normalized))
    return _dedupe(findings)
