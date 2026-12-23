#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ITERLIGHT 2.7 课程质量证据门禁（course-quality-v1）。

这个模块不声称能自动证明数学或翻译正确。它只检查可确定的事实：
* 候选正文、来源快照、审查报告、全书报告与技术检查证据之间的哈希绑定；
* 每个已审章节有完整覆盖记录与三方向独立审查，且没有未解决的 P0–P2 问题；
* 试点课程必须有绑定同一候选包的所有者批准（不得用空值或自填布尔值绕过）；
* 2.7 之前已公开的旧课程按 legacy 基线兼容；旧正文一旦变化，不再享有兼容例外。

规则说明与人工签核边界见 docs/course-collection/quality-gate.md。
"""
from __future__ import annotations

import hashlib
import json
import re
import zipfile
from pathlib import Path
from typing import Any

import yaml

SCHEMA = "course-quality-v1"
LEGACY_SCHEMA = "course-legacy-publication-baseline-v1"
LEGACY_PATH = "docs/course-collection/legacy-publication-baseline.yaml"
DIRECTIONS = ("fidelity", "specialist", "language")
ISSUE_SEVERITIES = {"P0", "P1", "P2", "P3"}
ISSUE_STATUSES = {"open", "resolved", "verified", "closed", "accepted", "not_an_issue"}
SUBSTANTIVE = {"P0", "P1", "P2"}
RESOLVED_OR_NOT_ISSUE = {"resolved", "verified", "closed", "not_an_issue"}
COVERAGE_STATUSES = {"covered", "not_applicable"}
SHA_RE = re.compile(r"^[0-9a-f]{64}$")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def _read_yaml(path: Path) -> Any:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def _safe_repo_path(root: Path, rel: Any) -> Path | None:
    if not isinstance(rel, str) or not rel.strip():
        return None
    rel = rel.replace("\\", "/")
    if rel.startswith("/") or ".." in Path(rel).parts:
        return None
    p = (root / rel).resolve()
    try:
        p.relative_to(root.resolve())
    except ValueError:
        return None
    return p


def candidate_bundle_sha256(evidence: dict) -> str:
    """候选包指纹只取决于各章正文哈希（按章节 id 排序），不依赖人工填写的描述。"""
    chapters = evidence.get("chapters")
    if not isinstance(chapters, dict):
        return ""
    payload = [
        {"id": cid, "candidate_sha256": (c.get("candidate_sha256") if isinstance(c, dict) else None)}
        for cid, c in sorted(chapters.items())
    ]
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return sha256_bytes(encoded)


def load_legacy_baseline(root: Path) -> tuple[dict, list[str]]:
    path = root / LEGACY_PATH
    if not path.is_file():
        return {}, [f"缺少旧课程兼容基线 {LEGACY_PATH}；旧已发布章节不能视为已获 2.7 质量证据"]
    try:
        data = _read_yaml(path) or {}
    except Exception as exc:
        return {}, [f"读取旧课程兼容基线失败：{exc}"]
    errors: list[str] = []
    if data.get("schema") != LEGACY_SCHEMA:
        errors.append(f"旧课程兼容基线 schema 必须是 {LEGACY_SCHEMA}")
    readers = data.get("readers")
    if not isinstance(readers, dict):
        errors.append("旧课程兼容基线缺少 readers 映射")
        return {}, errors
    return readers, errors


def legacy_errors_for_chapters(
    root: Path,
    reader_id: str,
    chapter_hashes: dict[str, str],
    *,
    baseline: dict | None = None,
) -> tuple[list[str], list[str]]:
    """没有 course-quality-v1 证据的章节只允许等于旧基线哈希。"""
    if baseline is None:
        baseline, errors = load_legacy_baseline(root)
    else:
        errors = []
    entries = baseline.get(reader_id) if isinstance(baseline, dict) else None
    if not isinstance(entries, dict):
        if chapter_hashes:
            errors.append(
                f"{reader_id}: 缺少 2.7 质量证据且没有旧课程兼容基线，已发布章节不能通过"
            )
        return errors, []
    for chid, digest in chapter_hashes.items():
        old = entries.get(chid)
        if not isinstance(old, str) or not SHA_RE.fullmatch(old):
            errors.append(f"{reader_id}/{chid}: 没有旧课程兼容基线；须提供 course-quality-v1 证据")
        elif old != digest:
            errors.append(
                f"{reader_id}/{chid}: 正文已不同于 2.7 前的旧基线（{digest[:12]}… != {old[:12]}…），"
                "不能沿用旧版兼容例外；须提供当前候选的 course-quality-v1 证据"
            )
    return errors, []


def _archive_member_sha(local_archive: Path, locator: str) -> str | None:
    """返回 zip 内成员哈希；非 zip 或找不到时返回 None。"""
    if not local_archive.is_file() or not zipfile.is_zipfile(local_archive):
        return None
    with zipfile.ZipFile(local_archive) as zf:
        names = {n.replace("\\", "/"): n for n in zf.namelist()}
        name = locator.replace("\\", "/").lstrip("/")
        if name not in names:
            candidates = [n for n in names if n.endswith("/" + name)]
            if len(candidates) != 1:
                return None
            name = candidates[0]
        return sha256_bytes(zf.read(names[name]))


def validate_quality(
    root: Path,
    manifest: dict,
    reader_id: str,
    *,
    chapter_hashes: dict[str, str] | None = None,
    require_publish_ready: bool = True,
    target_chapter: str | None = None,
) -> tuple[list[str], list[str], list[str]]:
    """校验 manifest.quality_evidence 指向的课程质量证据。

    chapter_hashes 为当前实际正文哈希（manifest_id -> sha256）；缺省从 course-chapters 读取。
    target_chapter 仅用于 Course Studio 发布单个章节：仍校验整份证据的绑定与报告完整性，
    但把发布阻断聚焦在该章的证据/批准上。
    """
    errors: list[str] = []
    warnings: list[str] = []
    notes: list[str] = []
    rel = manifest.get("quality_evidence")
    path = _safe_repo_path(root, rel)
    if path is None:
        return [f"{reader_id}: manifest.quality_evidence 路径不合法或缺失"], warnings, notes
    if not path.is_file():
        return [f"{reader_id}: 找不到质量证据文件 {rel}"], warnings, notes
    try:
        evidence = _read_yaml(path)
    except Exception as exc:
        return [f"{reader_id}: 读取质量证据 {rel} 失败：{exc}"], warnings, notes
    if not isinstance(evidence, dict):
        return [f"{reader_id}: 质量证据顶层必须是映射"], warnings, notes
    if evidence.get("schema") != SCHEMA:
        errors.append(f"{reader_id}: 质量证据 schema 必须是 {SCHEMA}")
    if evidence.get("reader_id") != reader_id:
        errors.append(f"{reader_id}: 质量证据 reader_id 不匹配（{evidence.get('reader_id')!r}）")
    if evidence.get("course_id") != manifest.get("course_id"):
        errors.append(f"{reader_id}: 质量证据 course_id 与 manifest 不匹配")
    candidate_version = evidence.get("candidate_version")
    if not isinstance(candidate_version, str) or not candidate_version.strip():
        errors.append(f"{reader_id}: 质量证据缺少 candidate_version")
    captured_at = evidence.get("captured_at")
    if not isinstance(captured_at, str) or not captured_at.strip():
        errors.append(f"{reader_id}: 质量证据缺少 captured_at")

    manifest_chapters = {
        c.get("id"): c for c in (manifest.get("chapters") or []) if isinstance(c, dict) and c.get("id")
    }
    evidence_chapters = evidence.get("chapters")
    if not isinstance(evidence_chapters, dict) or not evidence_chapters:
        return errors + [f"{reader_id}: 质量证据缺少 chapters"], warnings, notes

    # 候选包指纹必须与证据内全部章节哈希一致。
    expected_bundle = candidate_bundle_sha256(evidence)
    declared_bundle = evidence.get("candidate_bundle_sha256")
    if declared_bundle != expected_bundle:
        errors.append(
            f"{reader_id}: 候选包指纹与章节哈希不一致（证据 {str(declared_bundle)[:12]}…，实际 {expected_bundle[:12]}…）"
        )

    # 来源快照绑定到 manifest 的主来源。
    source_info = evidence.get("source") if isinstance(evidence.get("source"), dict) else {}
    source_id = source_info.get("id")
    manifest_source = next(
        (s for s in (manifest.get("sources") or []) if isinstance(s, dict) and s.get("id") == source_id),
        None,
    )
    if manifest_source is None:
        errors.append(f"{reader_id}: 质量证据 source.id {source_id!r} 不在 manifest.sources")
    else:
        if source_info.get("archive_sha256") != str(manifest_source.get("sha256", "")).lower():
            errors.append(f"{reader_id}: 质量证据 archive_sha256 与 manifest 来源归档哈希不一致")
        if source_info.get("license") != (manifest_source.get("rights") or {}).get("license"):
            errors.append(f"{reader_id}: 质量证据 license 与 manifest 来源许可不一致")
        local = manifest_source.get("local_archive")
        local_archive = (root / str(local)).resolve() if local else None
        if local_archive and local_archive.is_file():
            got_archive = sha256_file(local_archive)
            if got_archive != str(manifest_source.get("sha256", "")).lower():
                errors.append(f"{reader_id}: 来源归档当前哈希与 manifest 不一致")
            for chid, ch in evidence_chapters.items():
                if not isinstance(ch, dict):
                    continue
                locator = ch.get("source_locator")
                if isinstance(locator, str) and locator:
                    got = _archive_member_sha(local_archive, locator)
                    if got is None:
                        errors.append(f"{reader_id}/{chid}: 来源归档中找不到 {locator!r}")
                    elif ch.get("source_sha256") != got:
                        errors.append(
                            f"{reader_id}/{chid}: source_sha256 与归档内 {locator} 不一致"
                        )
        else:
            warnings.append(f"{reader_id}: 本机无来源归档，跳过归档成员哈希复算（CI 正常口径）")

    producer = evidence.get("producer")
    if not isinstance(producer, str) or not producer.strip():
        errors.append(f"{reader_id}: 质量证据缺少 producer（用于判断审阅独立性）")

    # 逐章证据
    for chid, ch in evidence_chapters.items():
        if not isinstance(ch, dict):
            errors.append(f"{reader_id}/{chid}: 质量证据章节条目不是映射")
            continue
        prefix = f"{reader_id}/{chid}"
        if chid not in manifest_chapters:
            errors.append(f"{prefix}: 不在 manifest.chapters 中")
            continue
        mc = manifest_chapters[chid]
        # manifest 没有 slug；以 data/textbooks 同名的公开索引/正文文件路径为准，由调用方提供哈希。
        actual = (chapter_hashes or {}).get(chid)
        if actual is None:
            # 从公开读本索引找 slug；找不到时退回章节 id 同名文件。
            slug = chid
            book_path = root / "data" / "textbooks" / f"{reader_id}.yaml"
            if book_path.is_file():
                try:
                    book = _read_yaml(book_path) or {}
                    found = next((x for x in (book.get("chapters") or []) if isinstance(x, dict) and x.get("manifest_id") == chid), None)
                    if found and found.get("slug"):
                        slug = str(found["slug"])
                except Exception:
                    pass
            body_path = root / "course-chapters" / reader_id / f"{slug}.md"
            if body_path.is_file():
                actual = sha256_file(body_path)
        declared = ch.get("candidate_sha256")
        if not isinstance(declared, str) or not SHA_RE.fullmatch(declared):
            errors.append(f"{prefix}: candidate_sha256 缺失或格式不合法")
        if actual is not None and declared != actual:
            errors.append(f"{prefix}: 候选正文哈希与证据不一致（当前 {str(actual)[:12]}…，证据 {str(declared)[:12]}…）")
        tr_sha = ((mc.get("translation") or {}).get("manuscript_sha256"))
        if tr_sha and actual is not None and tr_sha != actual:
            errors.append(f"{prefix}: manifest 绑定哈希与当前正文不一致")
        if not isinstance(ch.get("source_locator"), str) or not ch.get("source_locator"):
            errors.append(f"{prefix}: 缺少 source_locator")
        if not isinstance(ch.get("source_sha256"), str) or not SHA_RE.fullmatch(ch["source_sha256"]):
            errors.append(f"{prefix}: source_sha256 缺失或格式不合法")

        coverage = ch.get("coverage")
        if not isinstance(coverage, list) or not coverage:
            errors.append(f"{prefix}: coverage 不能为空（须逐节登记覆盖）")
        else:
            covered = 0
            for i, item in enumerate(coverage):
                if not isinstance(item, dict):
                    errors.append(f"{prefix}: coverage[{i}] 不是映射")
                    continue
                for field in ("source_locator", "candidate_locator", "status", "evidence"):
                    if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                        errors.append(f"{prefix}: coverage[{i}] 缺少 {field}")
                status = item.get("status")
                if status not in COVERAGE_STATUSES:
                    errors.append(f"{prefix}: coverage[{i}].status 不合法：{status!r}")
                elif status == "not_applicable" and not item.get("reason"):
                    errors.append(f"{prefix}: coverage[{i}] 标 not_applicable 但缺少 reason")
                elif status == "covered":
                    covered += 1
            if covered == 0:
                errors.append(f"{prefix}: 没有任何 covered 的覆盖记录")
            if ch.get("coverage_complete") is not True:
                errors.append(f"{prefix}: 独立审查未确认覆盖完整（coverage_complete 必须为 true）")

        reviews = ch.get("reviews")
        if not isinstance(reviews, dict):
            errors.append(f"{prefix}: 缺少三方向 reviews")
        else:
            for direction in DIRECTIONS:
                rv = reviews.get(direction)
                if not isinstance(rv, dict):
                    errors.append(f"{prefix}: 缺少 {direction} 审阅记录")
                    continue
                if rv.get("status") != "passed":
                    errors.append(f"{prefix}: {direction} 审阅未通过")
                reviewer = rv.get("reviewer")
                if not isinstance(reviewer, str) or not reviewer.strip():
                    errors.append(f"{prefix}: {direction} 缺少 reviewer")
                elif isinstance(producer, str) and reviewer.strip() == producer.strip():
                    errors.append(f"{prefix}: {direction} 审阅者不能是生成者 {producer!r}")
                if not isinstance(rv.get("reviewed_at"), str) or not rv.get("reviewed_at"):
                    errors.append(f"{prefix}: {direction} 缺少 reviewed_at")
                if rv.get("candidate_sha256") != declared:
                    errors.append(f"{prefix}: {direction} 审阅绑定的候选哈希与证据不一致")
                report_path = _safe_repo_path(root, rv.get("report"))
                if report_path is None or not report_path.is_file():
                    errors.append(f"{prefix}: {direction} 审阅报告不存在：{rv.get('report')!r}")
                elif rv.get("report_sha256") != sha256_file(report_path):
                    errors.append(f"{prefix}: {direction} 审阅报告哈希不一致")

        issues = ch.get("issues", [])
        if not isinstance(issues, list):
            errors.append(f"{prefix}: issues 应为列表")
            issues = []
        seen_ids = set()
        for i, issue in enumerate(issues):
            if not isinstance(issue, dict):
                errors.append(f"{prefix}: issues[{i}] 不是映射")
                continue
            iid = issue.get("id")
            if not isinstance(iid, str) or not iid.strip():
                errors.append(f"{prefix}: issues[{i}] 缺少 id")
            elif iid in seen_ids:
                errors.append(f"{prefix}: issue id 重复 {iid}")
            else:
                seen_ids.add(iid)
            sev = issue.get("severity")
            status = issue.get("status")
            if sev not in ISSUE_SEVERITIES:
                errors.append(f"{prefix}: issue {iid} severity 不合法：{sev!r}")
            if status not in ISSUE_STATUSES:
                errors.append(f"{prefix}: issue {iid} status 不合法：{status!r}")
            for field in ("location", "source_locator", "finding", "evidence"):
                if not isinstance(issue.get(field), str) or not issue.get(field, "").strip():
                    errors.append(f"{prefix}: issue {iid} 缺少 {field}")
            if sev in SUBSTANTIVE and status not in RESOLVED_OR_NOT_ISSUE:
                errors.append(f"{prefix}: 仍有未解决的实质性问题 {iid}（{sev}/{status}）")
            if sev in SUBSTANTIVE and status in RESOLVED_OR_NOT_ISSUE and not issue.get("resolution"):
                errors.append(f"{prefix}: 已解决实质性问题 {iid} 缺少 resolution")
        notes.append(
            f"{prefix}: 覆盖 {len(coverage) if isinstance(coverage, list) else 0} 项，"
            f"问题 {len(issues)} 条，其中未解决实质性 "
            f"{sum(1 for x in issues if isinstance(x, dict) and x.get('severity') in SUBSTANTIVE and x.get('status') not in RESOLVED_OR_NOT_ISSUE)} 条"
        )

    # 全书终审绑定同一候选包
    book = evidence.get("book_review")
    if not isinstance(book, dict):
        errors.append(f"{reader_id}: 缺少 book_review（全书终审）")
    else:
        if book.get("status") != "passed":
            errors.append(f"{reader_id}: 全书终审未通过")
        if book.get("candidate_bundle_sha256") != expected_bundle:
            errors.append(f"{reader_id}: 全书终审未绑定当前候选包")
        if not isinstance(book.get("reviewer"), str) or not book.get("reviewer", "").strip():
            errors.append(f"{reader_id}: 全书终审缺少 reviewer")
        elif isinstance(producer, str) and book.get("reviewer", "").strip() == producer.strip():
            errors.append(f"{reader_id}: 全书终审者不能是生成者 {producer!r}")
        if not isinstance(book.get("reviewed_at"), str) or not book.get("reviewed_at"):
            errors.append(f"{reader_id}: 全书终审缺少 reviewed_at")
        brp = _safe_repo_path(root, book.get("report"))
        if brp is None or not brp.is_file():
            errors.append(f"{reader_id}: 全书终审报告不存在：{book.get('report')!r}")
        elif book.get("report_sha256") != sha256_file(brp):
            errors.append(f"{reader_id}: 全书终审报告哈希不一致")

    if require_publish_ready:
        checks = evidence.get("technical_checks")
        if not isinstance(checks, list) or not checks:
            errors.append(f"{reader_id}: 缺少技术检查证据 technical_checks")
        else:
            for i, item in enumerate(checks):
                if not isinstance(item, dict):
                    errors.append(f"{reader_id}: technical_checks[{i}] 不是映射")
                    continue
                for field in ("id", "command", "checked_at", "evidence"):
                    if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                        errors.append(f"{reader_id}: technical_checks[{i}] 缺少 {field}")
                if item.get("status") != "passed":
                    errors.append(f"{reader_id}: 技术检查 {item.get('id')!r} 未通过")
                ep = _safe_repo_path(root, item.get("evidence"))
                if ep is None or not ep.is_file():
                    errors.append(f"{reader_id}: 技术检查证据不存在：{item.get('evidence')!r}")
                elif item.get("sha256") != sha256_file(ep):
                    errors.append(f"{reader_id}: 技术检查证据哈希不一致：{item.get('evidence')!r}")
        if evidence.get("pilot") is True:
            approval = evidence.get("pilot_approval")
            if not isinstance(approval, dict):
                errors.append(f"{reader_id}: 首门试点尚未获得所有者明确批准（pilot_approval 缺失），不能发布")
            else:
                for field in ("approved_by", "approved_at", "quote"):
                    if not isinstance(approval.get(field), str) or not approval.get(field, "").strip():
                        errors.append(f"{reader_id}: pilot_approval 缺少 {field}")
                if approval.get("candidate_bundle_sha256") != expected_bundle:
                    errors.append(f"{reader_id}: pilot_approval 未绑定当前候选包")
                if approval.get("approved_by", "").strip() in {"", "agent", "lead", "system"}:
                    errors.append(f"{reader_id}: pilot_approval 必须由所有者明确作出，不能由执行代理自填")
        elif evidence.get("pilot") is not False:
            errors.append(f"{reader_id}: 质量证据必须明确 pilot 为 true 或 false")

    if target_chapter and target_chapter not in evidence_chapters:
        errors.append(f"{reader_id}/{target_chapter}: 质量证据未覆盖该章")
    return errors, warnings, notes


def validate_publication_gate(
    root: Path,
    manifest: dict,
    reader_id: str,
    chapter_hashes: dict[str, str],
    *,
    require_publish_ready: bool = True,
    target_chapter: str | None = None,
) -> tuple[list[str], list[str], list[str]]:
    """已发布（或待发布）章节的总门禁：2.7 证据优先，否则只允许旧基线原样兼容。"""
    if manifest.get("quality_evidence"):
        errors, warnings, notes = validate_quality(
            root, manifest, reader_id, chapter_hashes=chapter_hashes,
            require_publish_ready=require_publish_ready, target_chapter=target_chapter,
        )
        # 若证据只覆盖部分章节，其余已发布章节仍须匹配旧基线。
        try:
            evidence = _read_yaml(_safe_repo_path(root, manifest.get("quality_evidence")) or Path("__missing__"))
            covered = set((evidence or {}).get("chapters", {}).keys()) if isinstance(evidence, dict) else set()
        except Exception:
            covered = set()
        remaining = {k: v for k, v in chapter_hashes.items() if k not in covered}
        if remaining:
            le, lw = legacy_errors_for_chapters(root, reader_id, remaining)
            errors += le
            warnings += lw
        return errors, warnings, notes
    le, lw = legacy_errors_for_chapters(root, reader_id, chapter_hashes)
    return le, lw, []
