#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ITERLIGHT 2.7 返工版课程质量证据门禁（course-quality-v2）。

不声称自动证明数学或翻译正确；只检查可确定的事实：
* 可信政策（quality-policy.yaml）确定试点身份、允许范围、必需覆盖/技术检查；
* 实际正文 + 引用资产 + 来源版本/成员计算内容指纹；资产变更使审查失效；
* 审查报告必须绑定章节内容指纹；完整复审或“基线审核+增量复核”显式区分；
* 待发布清单指纹绑定全部证据与最终交付物；所有者批准单独存放且绑定两层指纹；
* 旧课程仅按 legacy 基线原样兼容；旧正文改动必须走当前证据门禁。
身份说明：CI 仅能验证独立批准记录的结构及版本绑定，不能认证“是谁”在现实世界作出批准。
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
import zipfile
from datetime import date
from pathlib import Path
from typing import Any

import yaml

import evidence_privacy as evidence_privacy_helpers

SCHEMA = "course-quality-v2"
POLICY_SCHEMA = "course-quality-policy-v1"
POLICY_PATH = "docs/course-collection/quality-policy.yaml"
APPROVAL_SCHEMA = "course-owner-approval-v1"
STANDING_AUTHORIZATION_SCHEMA = "course-owner-standing-authorization-v1"
STANDING_AUTHORIZATION_KIND = "standing_publication"
STANDING_AUTHORIZATION_PATH = "docs/course-collection/owner-standing-authorization.yaml"
STANDING_AUTHORIZATION_QUOTE = "以后直接发布就行了，不要请求什么许可。"
STANDING_AUTHORIZATION_SCOPE = (
    "confirmed stage plans in task scope after implementation, quality acceptance and "
    "pre-publish checks; may commit/push/deploy without per-version human approval"
)
STANDING_AUTHORIZATION_FIELDS = frozenset({
    "schema", "authorization_kind", "status", "authorized_by", "recorded_by",
    "recorded_at", "effective_from", "quote", "scope", "per_version_approval_required",
    "conditions",
})
OWNER_AUTHORIZATION_MODES = {"per_version", "standing"}
LEGACY_SCHEMA = "course-legacy-publication-baseline-v1"
LEGACY_PATH = "docs/course-collection/legacy-publication-baseline.yaml"
DIRECTIONS = ("fidelity", "specialist", "language")
ISSUE_SEVERITIES = {"P0", "P1", "P2", "P3"}
ISSUE_STATUSES = {"open", "resolved", "verified", "closed", "accepted", "not_an_issue", "blocked"}
SUBSTANTIVE = {"P0", "P1", "P2"}
RESOLVED_OR_NOT_ISSUE = {"resolved", "verified", "closed", "not_an_issue"}
COVERAGE_STATUSES = {"covered", "not_applicable"}
REVIEW_SCOPES = {"full_chapter", "delta"}
SHA_RE = re.compile(r"^[0-9a-f]{64}$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FIG_REF_RE = re.compile(r"\{\{<\s*reader-figure\b[^>]*?\bsrc\s*=\s*[\"']([^\"']+)[\"']")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def canonical_sha(payload: Any) -> str:
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return sha256_bytes(encoded)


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


# ---------------------------------------------------------------------------
# R2-2 批次/累计出版范围（publication_scope）的纯解析与规范化
#
# 该逻辑放在 quality_gate.py 内而不是强依赖新模块，使只复制 quality_gate.py 的
# 隔离部署副本（如 Studio 临时仓库、旧派生工具）保持可用；batch_scope.py 仅作
# 同对象再导出的兼容入口。函数不读文件、不读政策、不写盘；候选 evidence 只能
# 声明范围事实，是否允许新语义由可信政策 pilots.<reader_id>.allow_scoped_batches
# 显式 true 决定。
#
# 证据顶层可选字段 publication_scope：
#   mode: batch | full_book        # 缺失 publication_scope 或 mode 缺失=旧全量 full_book
#   batch_id: batch-...            # mode=batch 必填；[A-Za-z0-9][A-Za-z0-9._-]{0,127}
#   units: [lesson-02, ...]        # 本批涉及/变更/新增单元；非空、无重复、⊆ allowed_publish_units
#   cumulative_units: [...]        # 本批后累计范围；非空、无重复、包含 units、⊆ allowed
#   baseline_content_fingerprint: <sha256|null>
#                                  # mode=batch 必填；首批 null，非首批=上一份已发布证据的
#                                  # content_fingerprint，且必须由调用方经
#                                  # validate_quality(..., baseline_content_fingerprint=...)
#                                  # 从不可变上一份证据/可信清单传入；不能靠证据自报。
#   baseline_chapter_content_sha256:   # 可选：单元 -> 上一版该章 chapter_content_sha256
#     lesson-02: <sha256>          # 仅 mode=batch；用于发布期 delta 复核的基线关联（见下）
#
# Delta 审阅基线（仅可信政策 allow_delta_batch_reviews: true 时可用于批次发布）：
# * 现有 _validate_review_record 继续校验 scope: delta 的 baseline_content_sha256、
#   baseline_report/baseline_report_sha256、changed_scope，且基线不得等于当前章节
#   内容指纹、报告不得与基线报告同一文件。
# * 批次发布期另要求 delta 的 baseline_content_sha256 与声明的上一版该章指纹
#   （publication_scope.baseline_chapter_content_sha256[unit]，可由调用方更可信的
#   baseline_chapter_content_sha256 参数补充/核对；同时存在时两者必须一致）逐字相等；
#   未声明对应映射就不放行 delta（fail closed）。这样 delta 不再只凭“不等于当前”
#   的自报哈希过关，而是与上一版该章内容指纹显式关联。
# * 首批（baseline_content_fingerprint=null）没有上一版已发布证据，发布期拒绝 delta。
#   审阅中/预览（require_publish_ready=False）保持原有结构性 delta 允许。
# * 本模块只校验范围事实，不判断“未列入 cumulative_units 的章节是否真的未公开”
#   （由上层公开目录/清单/构建门禁负责），也不认证现实身份。
# ---------------------------------------------------------------------------
SCOPE_MODES = ("batch", "full_book")
BOOK_REVIEW_SCOPES = ("full_book", "batch")
PUBLICATION_SCOPE_FIELDS = frozenset({
    "mode",
    "batch_id",
    "units",
    "cumulative_units",
    "baseline_content_fingerprint",
    "baseline_chapter_content_sha256",
})
BATCH_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")
SHA256_RE = re.compile(r"^[0-9a-f]{64}$")


def is_sha256(value: Any) -> bool:
    return isinstance(value, str) and bool(SHA256_RE.fullmatch(value))


def is_safe_batch_id(value: Any) -> bool:
    return isinstance(value, str) and bool(BATCH_ID_RE.fullmatch(value))


def _parse_unit_list(
    raw: Any,
    field: str,
    allowed: set[str],
    prefix: str,
    errors: list[str],
) -> list[str]:
    """Parse a non-empty unique unit-id list, rejecting unknown units and duplicates."""
    if not isinstance(raw, list):
        errors.append(f"{prefix}.{field} 必须是字符串列表（当前 {type(raw).__name__}）")
        return []
    if not raw:
        errors.append(f"{prefix}.{field} 不能为空（拒绝空范围/伪 full_book）")
        return []
    valid: list[str] = []
    seen: set[str] = set()
    duplicates: set[str] = set()
    for item in raw:
        if not isinstance(item, str) or not item.strip() or item != item.strip():
            errors.append(f"{prefix}.{field} 含非字符串、空白或首尾空白的单元标识 {item!r}")
            continue
        if item in seen:
            duplicates.add(item)
            continue
        seen.add(item)
        if item not in allowed:
            errors.append(
                f"{prefix}.{field} 含未登记/不允许发布的单元 {item!r}（必须在可信政策 allowed_publish_units 内）"
            )
            continue
        valid.append(item)
    if duplicates:
        errors.append(f"{prefix}.{field} 含重复单元 {sorted(duplicates)}")
    return sorted(valid)


def validate_publication_scope(
    evidence: Any,
    *,
    allowed_publish_units: list[str] | tuple[str, ...],
    allow_scoped_batches: bool = False,
    baseline_content_fingerprint: str | None = None,
    baseline_chapter_content_sha256: dict[str, str] | None = None,
) -> tuple[dict | None, list[str]]:
    """Validate/normalize publication scope facts fail-closed (pure, no I/O).

    Returns ``(scope, errors)``. ``scope`` is ``None`` only when the scope cannot be
    interpreted safely (non-mapping, invalid mode, or new scope evidence under a
    trusted policy without ``allow_scoped_batches=true``); the caller then must not
    ignore the errors or treat the evidence as accepted.

    Caller-supplied ``baseline_content_fingerprint`` is authoritative for non-first
    batches: it must be the previous published evidence's ``content_fingerprint``
    read from immutable evidence/trusted manifest, never from the current candidate
    evidence's self-declaration alone. A first batch declares null and must not be
    paired with a caller-supplied previous fingerprint.

    ``baseline_chapter_content_sha256`` is an optional caller-verified mapping from
    unit id to the previous published chapter's ``chapter_content_sha256``; when
    present it must agree with any evidence declaration and is exposed in the
    normalized scope for delta-review baseline linking in the gate.

    Normalized scope keys: declared, mode, batch_id, units (sorted), cumulative_units
    (sorted), baseline_content_fingerprint, first_batch,
    baseline_chapter_content_sha256, book_review_scope, book_review_batch_id,
    book_review_cumulative_units, full_book_completed, allowed_publish_units.
    ``full_book_completed`` is true only when the whole allowed scope is covered and
    book_review.review_scope is full_book (legacy/default full_book included); a
    batch reaching all units with review_scope=batch remains a batch-only final review.
    """
    errors: list[str] = []
    if not isinstance(evidence, dict):
        return None, ["publication_scope 校验要求质量证据顶层为映射"]

    if not isinstance(allow_scoped_batches, bool):
        errors.append(
            f"allow_scoped_batches 必须是布尔值（当前 {allow_scoped_batches!r}）；Fail Closed，按未启用处理"
        )
        allow_scoped_batches = False

    allowed_list: list[str] = []
    if not isinstance(allowed_publish_units, (list, tuple)) or not allowed_publish_units:
        errors.append("可信 allowed_publish_units 缺失或不是非空列表；不能校验 publication_scope")
    else:
        for item in allowed_publish_units:
            if not isinstance(item, str) or not item.strip() or item != item.strip():
                errors.append(f"allowed_publish_units 含非法单元标识 {item!r}")
            elif item not in allowed_list:
                allowed_list.append(item)
    allowed_sorted = sorted(allowed_list)
    allowed_set = set(allowed_list)

    declared = "publication_scope" in evidence
    raw_scope = evidence.get("publication_scope")

    if declared and not allow_scoped_batches:
        # Never silently ignore a candidate-declared scope: without trusted policy opt-in,
        # any new scope evidence (batch or explicit full_book) is unsupported.
        return None, errors + [
            "publication_scope unsupported：可信政策 pilots.<reader>.allow_scoped_batches 未显式设为 true；"
            "未启用批次/累计出版范围语义，不得忽略 publication_scope 或按旧全量放行新范围证据"
        ]

    # Legacy evidence without publication_scope: keep old full-book semantics.
    if not declared:
        scope = {
            "declared": False,
            "mode": "full_book",
            "batch_id": None,
            "units": list(allowed_sorted),
            "cumulative_units": list(allowed_sorted),
            "baseline_content_fingerprint": None,
            "first_batch": False,
            "baseline_chapter_content_sha256": {},
            "book_review_scope": "full_book",
            "book_review_batch_id": None,
            "book_review_cumulative_units": None,
            "full_book_completed": True,
            "allowed_publish_units": list(allowed_sorted),
        }
        book = evidence.get("book_review")
        if isinstance(book, dict):
            if "review_scope" in book:
                review_scope = book.get("review_scope")
                if review_scope != "full_book":
                    errors.append(
                        "publication_scope unsupported / book_review.review_scope：旧证据未声明 publication_scope 时 "
                        f"review_scope 只能缺省或为 'full_book'（当前 {review_scope!r}）；不得声明批次终审"
                    )
            for field in ("batch_id", "cumulative_units"):
                if field in book:
                    errors.append(
                        f"book_review.{field} 仅能与 publication_scope.mode=batch 一起使用；"
                        "旧证据/无 publication_scope 不得声明"
                    )
        return scope, errors

    if not isinstance(raw_scope, dict):
        return None, errors + [
            f"publication_scope 必须是映射（当前 {type(raw_scope).__name__}）；Fail Closed"
        ]

    prefix = "publication_scope"
    unknown = sorted(str(key) for key in raw_scope if key not in PUBLICATION_SCOPE_FIELDS)
    if unknown:
        errors.append(
            f"{prefix} 含未知字段 {unknown}；只接受 {sorted(PUBLICATION_SCOPE_FIELDS)}（Fail Closed）"
        )

    # ---- mode -----------------------------------------------------------
    if "mode" in raw_scope:
        raw_mode = raw_scope.get("mode")
        if not isinstance(raw_mode, str) or raw_mode not in SCOPE_MODES:
            errors.append(
                f"{prefix}.mode 只能是 'batch' 或 'full_book'（当前 {raw_mode!r}）；Fail Closed"
            )
            return None, errors
        mode = raw_mode
    else:
        # field omitted inside an explicit scope: compatible default = full_book
        mode = "full_book"

    # ---- batch_id -------------------------------------------------------
    batch_id: str | None = None
    if "batch_id" in raw_scope:
        raw_bid = raw_scope.get("batch_id")
        if is_safe_batch_id(raw_bid):
            batch_id = raw_bid
        else:
            errors.append(
                f"{prefix}.batch_id 必须是非空、仅含字母/数字/._- 的安全标识"
                f"（1..128 字符，当前 {raw_bid!r}）"
            )
    elif mode == "batch":
        errors.append(f"{prefix}.batch_id 在 mode=batch 时必填（非空、安全字符）；当前缺失")

    # ---- units / cumulative_units --------------------------------------
    if "units" not in raw_scope:
        errors.append(f"{prefix}.units 必填（非空字符串列表）")
        units: list[str] = []
    else:
        units = _parse_unit_list(raw_scope.get("units"), "units", allowed_set, prefix, errors)
    if "cumulative_units" not in raw_scope:
        errors.append(f"{prefix}.cumulative_units 必填（非空字符串列表）")
        cumulative: list[str] = []
    else:
        cumulative = _parse_unit_list(
            raw_scope.get("cumulative_units"), "cumulative_units", allowed_set, prefix, errors
        )
    units_set = set(units)
    cumulative_set = set(cumulative)

    if mode == "batch":
        if "units" in raw_scope and isinstance(raw_scope.get("units"), list) and not raw_scope.get("units"):
            errors.append(f"{prefix}.units 不能为空（拒绝空范围、全空或伪 full_book）")
        if "cumulative_units" in raw_scope and isinstance(raw_scope.get("cumulative_units"), list) and not raw_scope.get("cumulative_units"):
            errors.append(f"{prefix}.cumulative_units 不能为空（拒绝空累计范围）")
        missing_from_cumulative = sorted(units_set - cumulative_set)
        if missing_from_cumulative:
            errors.append(
                f"{prefix}: 本批 units 必须全部包含于 cumulative_units；缺少 {missing_from_cumulative}"
            )
    else:
        # explicit full_book scope must enumerate exactly allowed_publish_units in both fields
        if set(units) != allowed_set or len(units) != len(allowed_sorted):
            missing = sorted(allowed_set - set(units))
            extra = sorted(set(units) - allowed_set)
            errors.append(
                f"{prefix} mode=full_book 要求 units 等于 allowed_publish_units {allowed_sorted}"
                f"（缺少 {missing}，多余 {extra}，当前 {sorted(units)}）"
            )
        if set(cumulative) != allowed_set or len(cumulative) != len(allowed_sorted):
            missing = sorted(allowed_set - set(cumulative))
            extra = sorted(set(cumulative) - allowed_set)
            errors.append(
                f"{prefix} mode=full_book 要求 cumulative_units 等于 allowed_publish_units {allowed_sorted}"
                f"（缺少 {missing}，多余 {extra}，当前 {sorted(cumulative)}）"
            )

    # ---- baseline_content_fingerprint ----------------------------------
    declared_baseline: str | None = None
    first_batch = False
    if mode == "batch":
        if "baseline_content_fingerprint" not in raw_scope:
            errors.append(
                f"{prefix}.baseline_content_fingerprint 在 mode=batch 时必填（首批必须显式 null，非首批为上一版 content_fingerprint）"
            )
        else:
            baseline_value = raw_scope.get("baseline_content_fingerprint")
            if baseline_value is None:
                declared_baseline = None
                first_batch = True
            elif is_sha256(baseline_value):
                declared_baseline = baseline_value
            else:
                errors.append(
                    f"{prefix}.baseline_content_fingerprint 必须是 null 或 64 位小写十六进制 SHA-256"
                    f"（当前 {baseline_value!r}）"
                )

        caller_ok = True
        if baseline_content_fingerprint is not None and not is_sha256(baseline_content_fingerprint):
            errors.append(
                "调用方 baseline_content_fingerprint 必须是 64 位小写十六进制 SHA-256 或 None"
                f"（当前 {baseline_content_fingerprint!r}）"
            )
            caller_ok = False
        baseline_value = raw_scope.get("baseline_content_fingerprint")
        if "baseline_content_fingerprint" in raw_scope:
            if baseline_value is None:
                if baseline_content_fingerprint is not None and caller_ok:
                    errors.append(
                        f"{prefix} 声明首批（baseline_content_fingerprint=null），但调用方提供了上一版已发布证据内容指纹 "
                        f"{str(baseline_content_fingerprint)[:12]}…；两者矛盾，不能作为首批发布"
                    )
            elif is_sha256(baseline_value):
                if baseline_content_fingerprint is None:
                    errors.append(
                        f"{prefix} 为非首批（baseline_content_fingerprint={baseline_value[:12]}…），但调用方未提供"
                        "上一版已发布证据内容指纹 baseline_content_fingerprint；非首批不得靠证据自报，Fail Closed"
                    )
                elif caller_ok and baseline_content_fingerprint != baseline_value:
                    errors.append(
                        f"{prefix}.baseline_content_fingerprint 与调用方提供的上一版已发布证据内容指纹不一致"
                        f"（声明 {baseline_value[:12]}…，调用方 {baseline_content_fingerprint[:12]}…）"
                    )
    else:
        if "baseline_content_fingerprint" in raw_scope and raw_scope.get("baseline_content_fingerprint") is not None:
            errors.append(
                f"{prefix} mode=full_book 不使用批次基线，baseline_content_fingerprint 只能缺省或为 null"
                f"（当前 {raw_scope.get('baseline_content_fingerprint')!r}）"
            )

    # ---- baseline_chapter_content_sha256 (delta baseline linking) -------
    effective_baseline_map: dict[str, str] = {}
    if "baseline_chapter_content_sha256" in raw_scope:
        raw_map = raw_scope.get("baseline_chapter_content_sha256")
        if not isinstance(raw_map, dict):
            errors.append(
                f"{prefix}.baseline_chapter_content_sha256 必须是 单元->SHA-256 的映射"
                f"（当前 {type(raw_map).__name__}）"
            )
        else:
            for key, value in raw_map.items():
                if not isinstance(key, str) or key not in cumulative_set:
                    errors.append(
                        f"{prefix}.baseline_chapter_content_sha256 含不在 cumulative_units 内的单元 {key!r}"
                    )
                    continue
                if not is_sha256(value):
                    errors.append(
                        f"{prefix}.baseline_chapter_content_sha256[{key!r}] 必须是 64 位小写 SHA-256（当前 {value!r}）"
                    )
                    continue
                if mode != "batch":
                    errors.append(
                        f"{prefix}.baseline_chapter_content_sha256 仅用于 mode=batch 的 delta 审阅基线关联"
                    )
                    continue
                effective_baseline_map[key] = value
    if baseline_chapter_content_sha256 is not None:
        if not isinstance(baseline_chapter_content_sha256, dict):
            errors.append(
                "调用方 baseline_chapter_content_sha256 必须是 单元->SHA-256 的映射或 None"
                f"（当前 {type(baseline_chapter_content_sha256).__name__}）"
            )
        else:
            for key, value in baseline_chapter_content_sha256.items():
                if not isinstance(key, str) or key not in cumulative_set:
                    errors.append(
                        f"调用方 baseline_chapter_content_sha256 含不在 cumulative_units 内的单元 {key!r}"
                    )
                    continue
                if not is_sha256(value):
                    errors.append(
                        f"调用方 baseline_chapter_content_sha256[{key!r}] 必须是 64 位小写 SHA-256（当前 {value!r}）"
                    )
                    continue
                if mode != "batch":
                    errors.append("调用方 baseline_chapter_content_sha256 仅用于 mode=batch 的 delta 审阅基线关联")
                    continue
                if key in effective_baseline_map and effective_baseline_map[key] != value:
                    errors.append(
                        f"baseline_chapter_content_sha256[{key!r}] 证据声明 {effective_baseline_map[key][:12]}… "
                        f"与调用方可信基线 {value[:12]}… 不一致"
                    )
                    continue
                effective_baseline_map[key] = value

    # ---- chapters must exactly equal cumulative_units ------------------
    evidence_chapters = evidence.get("chapters")
    if isinstance(evidence_chapters, dict) and evidence_chapters:
        chapter_keys = set(evidence_chapters.keys())
        expected_keys = cumulative_set
        if chapter_keys != expected_keys:
            missing = sorted(str(x) for x in expected_keys - chapter_keys)
            extra = sorted(str(x) for x in chapter_keys - expected_keys)
            errors.append(
                f"{prefix} 要求证据 chapters 恰好等于 cumulative_units（缺少 {missing}，多余 {extra}）；不得缺/多列章节"
            )

    # ---- book_review.review_scope + batch fields -----------------------
    book = evidence.get("book_review")
    book_review_scope = "full_book"
    book_review_batch_id: str | None = None
    book_review_cumulative: list[str] | None = None
    if not isinstance(book, dict) and mode == "batch" and sorted(cumulative) != allowed_sorted:
        errors.append(
            "book_review.review_scope 缺省视为 full_book，但 cumulative_units 未覆盖全部 allowed_publish_units "
            f"{allowed_sorted}；部分范围必须显式 review_scope=batch（且须有合法 book_review 记录）"
        )
    if isinstance(book, dict):
        has_review_scope = "review_scope" in book
        raw_review_scope = book.get("review_scope", "full_book")
        if has_review_scope and (not isinstance(raw_review_scope, str) or raw_review_scope not in BOOK_REVIEW_SCOPES):
            errors.append(
                f"book_review.review_scope 只能是 'full_book' 或 'batch'（当前 {raw_review_scope!r}）；Fail Closed"
            )
            raw_review_scope = "full_book"
        book_review_scope = raw_review_scope

        has_book_batch_id = "batch_id" in book
        if has_book_batch_id:
            book_bid = book.get("batch_id")
            if is_safe_batch_id(book_bid):
                book_review_batch_id = book_bid
            else:
                errors.append(
                    f"book_review.batch_id 必须是非空安全标识（1..128 字符，当前 {book_bid!r}）"
                )
        has_book_cumulative = "cumulative_units" in book
        if has_book_cumulative:
            raw_book_cumulative = book.get("cumulative_units")
            if not isinstance(raw_book_cumulative, list) or not raw_book_cumulative or any(
                not isinstance(item, str) or not item.strip() or item != item.strip()
                for item in raw_book_cumulative
            ):
                errors.append("book_review.cumulative_units 必须是非空字符串列表")
            else:
                duplicate_units = sorted({item for item in raw_book_cumulative if raw_book_cumulative.count(item) > 1})
                if duplicate_units:
                    errors.append(f"book_review.cumulative_units 含重复单元 {duplicate_units}")
                unknown_units = sorted(set(raw_book_cumulative) - allowed_set)
                if unknown_units:
                    errors.append(
                        f"book_review.cumulative_units 含不在 allowed_publish_units 内的单元 {unknown_units}"
                    )
                book_review_cumulative = sorted(set(raw_book_cumulative))

        if book_review_scope == "batch":
            if not (declared and mode == "batch"):
                errors.append(
                    "book_review.review_scope=batch 仅适用于 publication_scope.mode=batch；"
                    "旧证据或 full_book 范围必须为 full_book，批次终审不得用于旧全量证据"
                )
            else:
                if not has_book_batch_id:
                    errors.append(
                        "book_review.review_scope=batch 时必须提供 batch_id 且与 publication_scope.batch_id 一致；当前缺失"
                    )
                elif book_review_batch_id is not None and batch_id is not None and book_review_batch_id != batch_id:
                    errors.append(
                        f"book_review.batch_id {book_review_batch_id!r} 与 publication_scope.batch_id {batch_id!r} 不一致"
                    )
                if not has_book_cumulative:
                    errors.append(
                        "book_review.review_scope=batch 时必须提供 cumulative_units 且与 publication_scope.cumulative_units 一致；当前缺失"
                    )
                elif book_review_cumulative is not None and book_review_cumulative != sorted(cumulative):
                    errors.append(
                        f"book_review.cumulative_units {book_review_cumulative} 与 publication_scope.cumulative_units "
                        f"{sorted(cumulative)} 不一致"
                    )
        else:  # review_scope == full_book
            if mode == "batch":
                if sorted(cumulative) != allowed_sorted:
                    errors.append(
                        "book_review.review_scope=full_book 只有在 cumulative_units 覆盖全部 allowed_publish_units "
                        f"{allowed_sorted} 时才可声明整书终审；当前 cumulative_units={sorted(cumulative)} 为部分范围，"
                        "不得声明 full_book（部分范围必须 review_scope=batch）"
                    )
                if has_book_batch_id and book_review_batch_id is not None:
                    if batch_id is None or book_review_batch_id != batch_id:
                        errors.append(
                            f"book_review.batch_id {book_review_batch_id!r} 与 publication_scope.batch_id {batch_id!r} 不一致"
                        )
                if (
                    has_book_cumulative
                    and book_review_cumulative is not None
                    and book_review_cumulative != sorted(cumulative)
                ):
                    errors.append(
                        f"book_review.cumulative_units {book_review_cumulative} 与 publication_scope.cumulative_units "
                        f"{sorted(cumulative)} 不一致"
                    )
            else:  # explicit full_book scope
                if has_book_batch_id and book_review_batch_id is not None:
                    if batch_id is None or book_review_batch_id != batch_id:
                        errors.append(
                            f"book_review.batch_id {book_review_batch_id!r} 与 publication_scope.batch_id {batch_id!r} 不一致"
                        )
                if (
                    has_book_cumulative
                    and book_review_cumulative is not None
                    and book_review_cumulative != allowed_sorted
                ):
                    errors.append(
                        f"book_review.cumulative_units {book_review_cumulative} 与 full_book 范围 {allowed_sorted} 不一致"
                    )

    if mode == "full_book":
        full_book_completed = (
            isinstance(book, dict)
            and book_review_scope == "full_book"
            and sorted(units) == allowed_sorted
            and len(units) == len(allowed_sorted)
            and sorted(cumulative) == allowed_sorted
            and len(cumulative) == len(allowed_sorted)
            and bool(allowed_sorted)
        )
    else:
        full_book_completed = (
            isinstance(book, dict)
            and book_review_scope == "full_book"
            and sorted(cumulative) == allowed_sorted
            and len(cumulative) == len(allowed_sorted)
            and bool(allowed_sorted)
        )

    scope = {
        "declared": True,
        "mode": mode,
        "batch_id": batch_id,
        "units": sorted(units),
        "cumulative_units": sorted(cumulative),
        "baseline_content_fingerprint": declared_baseline,
        "first_batch": first_batch,
        "baseline_chapter_content_sha256": {
            key: effective_baseline_map[key] for key in sorted(effective_baseline_map)
        },
        "book_review_scope": book_review_scope,
        "book_review_batch_id": book_review_batch_id,
        "book_review_cumulative_units": book_review_cumulative,
        "full_book_completed": full_book_completed,
        "allowed_publish_units": list(allowed_sorted),
    }
    return scope, errors


def load_policy(root: Path) -> tuple[dict, list[str]]:
    path = root / POLICY_PATH
    if not path.is_file():
        return {}, [f"缺少可信课程质量政策 {POLICY_PATH}；不能接受候选自声明的试点/范围/必需检查"]
    try:
        data = _read_yaml(path) or {}
    except Exception as exc:
        return {}, [f"读取可信质量政策失败：{exc}"]
    errors: list[str] = []
    if not isinstance(data, dict):
        return {}, ["可信质量政策顶层必须是映射"]
    if data.get("schema") != POLICY_SCHEMA:
        errors.append(f"可信质量政策 schema 必须是 {POLICY_SCHEMA}")
    if not isinstance(data.get("pilots"), dict):
        errors.append("可信质量政策缺少 pilots 映射")
    return data, errors


def _policy_pilot_bool(policy_entry: dict, field: str, reader_id: str) -> tuple[bool, list[str]]:
    """Read a trusted pilot-scoped boolean switch; absent/false = legacy, non-bool = fail closed."""
    if field not in policy_entry:
        return False, []
    value = policy_entry.get(field)
    if not isinstance(value, bool):
        return False, [
            f"{reader_id}: 可信政策 pilots.{reader_id}.{field} 必须是布尔值"
            f"（当前 {value!r}，{type(value).__name__}）；Fail Closed，不能静默按 false 处理"
        ]
    return value, []


def _registered_units_count(policy_entry: dict, allowed_units: list[str]) -> int:
    registered = policy_entry.get("registered_units")
    if isinstance(registered, int) and not isinstance(registered, bool):
        return registered
    if isinstance(registered, list):
        return len(registered)
    return len(allowed_units)


def _append_publication_scope_notes(
    notes: list[str],
    reader_id: str,
    scope: dict,
    policy_entry: dict,
    allowed_units: list[str],
    *,
    gate_ok: bool = True,
) -> None:
    """Expose machine-checkable normalized scope fields and an honest coverage summary."""
    units = list(scope.get("units") or [])
    cumulative = list(scope.get("cumulative_units") or [])
    book_scope = scope.get("book_review_scope", "full_book")
    notes.append(
        f"{reader_id}: publication_scope mode={scope.get('mode')} batch_id={scope.get('batch_id')!r} "
        f"units={json.dumps(units, ensure_ascii=False)} "
        f"cumulative_units={json.dumps(cumulative, ensure_ascii=False)} "
        f"book_review_scope={book_scope}"
    )
    registered = _registered_units_count(policy_entry, allowed_units)
    allowed_count = len(allowed_units)
    if scope.get("mode") == "batch":
        base = (
            f"{reader_id}: 本证据覆盖批次范围 {len(cumulative)}/{allowed_count} 单元"
            f"（本批 units {len(units)} 个，batch_id={scope.get('batch_id')}），"
            f"累计已出版 {len(cumulative)}/{registered}"
        )
        if scope.get("full_book_completed"):
            if gate_ok:
                notes.append(
                    base + "；book_review.review_scope=full_book 且累计覆盖全部 allowed_publish_units，"
                    "本证据声明整书终审（全书完成）"
                )
            else:
                notes.append(
                    base + "；book_review.review_scope=full_book 且累计覆盖全部 allowed_publish_units，"
                    "范围声明整书终审（其他门禁仍有错误，尚不能视为全书完成）"
                )
        elif book_scope == "full_book":
            notes.append(base + "；book_review.review_scope=full_book 与部分累计范围冲突，未声明有效整书终审")
        else:
            notes.append(base + f"；book_review.review_scope={book_scope}，未声明整书终审")
    else:
        notes.append(
            f"{reader_id}: 本证据为 full_book 全量范围 {len(cumulative)}/{allowed_count} 单元"
            f"（累计已出版 {len(cumulative)}/{registered}）；book_review.review_scope={book_scope}，整书范围"
        )


def candidate_bundle_sha256(evidence: dict) -> str:
    """v2 内容指纹：实际章节正文、引用资产、来源成员；由 validate_quality 基于实际文件重算。"""
    chapters = evidence.get("chapters")
    if not isinstance(chapters, dict):
        return ""
    source = evidence.get("source") if isinstance(evidence.get("source"), dict) else {}
    chapter_payload = []
    for cid, ch in sorted(chapters.items(), key=lambda item: str(item[0])):
        if not isinstance(ch, dict):
            continue
        assets = ch.get("assets") if isinstance(ch.get("assets"), list) else []
        normalized_assets = [
            {"ref": a.get("ref"), "sha256": a.get("sha256")}
            for a in assets if isinstance(a, dict)
        ]
        normalized_assets.sort(key=lambda a: str(a.get("ref")))
        chapter_payload.append({
            "id": cid,
            "candidate_sha256": ch.get("candidate_sha256"),
            "source_locator": ch.get("source_locator"),
            "source_sha256": ch.get("source_sha256"),
            "assets": normalized_assets,
        })
    payload = {
        "schema": "course-content-v1",
        "course_id": evidence.get("course_id"),
        "reader_id": evidence.get("reader_id"),
        "source": {
            "id": source.get("id"),
            "archive_sha256": source.get("archive_sha256"),
            "license": source.get("license"),
            "license_url": source.get("license_url"),
        },
        "chapters": chapter_payload,
    }
    return canonical_sha(payload)


def chapter_content_sha256(chapter_id: str, candidate_sha256: str, source_locator: str, source_sha256: str, assets: list[dict]) -> str:
    normalized_assets = sorted(
        [{"ref": a.get("ref"), "sha256": a.get("sha256")} for a in assets], key=lambda a: str(a.get("ref"))
    )
    return canonical_sha({
        "schema": "course-chapter-content-v1",
        "id": chapter_id,
        "candidate_sha256": candidate_sha256,
        "source_locator": source_locator,
        "source_sha256": source_sha256,
        "assets": normalized_assets,
    })


def release_fingerprint(evidence: dict) -> str:
    """最终批准绑定指纹：evidence 全文（除该派生字段）+ 其中声明且经实际校验的 deliverables 哈希。"""
    payload = copy.deepcopy(evidence)
    payload.pop("release_fingerprint", None)
    return canonical_sha(payload)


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


def legacy_errors_for_chapters(root: Path, reader_id: str, chapter_hashes: dict[str, str], *, baseline: dict | None = None) -> tuple[list[str], list[str]]:
    if baseline is None:
        baseline, errors = load_legacy_baseline(root)
    else:
        errors = []
    entries = baseline.get(reader_id) if isinstance(baseline, dict) else None
    if not isinstance(entries, dict):
        if chapter_hashes:
            errors.append(f"{reader_id}: 缺少 2.7 质量证据且没有旧课程兼容基线，已发布章节不能通过")
        return errors, []
    for chid, digest in chapter_hashes.items():
        old = entries.get(chid)
        if not isinstance(old, str) or not SHA_RE.fullmatch(old):
            errors.append(f"{reader_id}/{chid}: 没有旧课程兼容基线；须提供 {SCHEMA} 证据")
        elif old != digest:
            errors.append(
                f"{reader_id}/{chid}: 正文已不同于 2.7 前的旧基线（{digest[:12]}… != {old[:12]}…），不能沿用旧版兼容例外；须提供当前候选的 {SCHEMA} 证据"
            )
    return errors, []


def _archive_member_sha(local_archive: Path, locator: str) -> str | None:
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


def _extract_figure_refs(body: str) -> list[str]:
    refs = FIG_REF_RE.findall(body)
    return sorted(set(refs))


def _validate_review_record(root: Path, prefix: str, direction: str, rv: Any, *, producer: str, body_sha: str, chapter_digest: str, require_full: bool) -> list[str]:
    errors: list[str] = []
    if not isinstance(rv, dict):
        return [f"{prefix}: 缺少 {direction} 审阅记录"]
    label = f"{prefix}/{direction}"
    if rv.get("status") not in {"passed", "passed_with_minor"}:
        errors.append(f"{label}: 审阅未通过")
    reviewer = rv.get("reviewer")
    if not isinstance(reviewer, str) or not reviewer.strip():
        errors.append(f"{label}: 缺少 reviewer")
    elif reviewer.strip() == producer.strip():
        errors.append(f"{label}: 审阅者不能是生成者 {producer!r}")
    for field in ("reviewed_at", "scope", "report", "report_sha256"):
        if not isinstance(rv.get(field), str) or not rv.get(field, "").strip():
            errors.append(f"{label}: 缺少 {field}")
    if rv.get("report_sha256") not in (None, "") and not SHA_RE.fullmatch(str(rv.get("report_sha256"))):
        errors.append(f"{label}: report_sha256 格式不合法")
    scope = rv.get("scope")
    if scope not in REVIEW_SCOPES:
        errors.append(f"{label}: scope 必须为 full_chapter 或 delta，当前 {scope!r}")
    if rv.get("candidate_sha256") != body_sha:
        errors.append(f"{label}: 未绑定当前章节正文哈希")
    if rv.get("candidate_content_sha256") != chapter_digest:
        errors.append(f"{label}: 未绑定当前章节内容指纹（正文+资产+来源），须重新审查")
    report_path = _safe_repo_path(root, rv.get("report"))
    if report_path is None or not report_path.is_file():
        errors.append(f"{label}: 审阅报告不存在：{rv.get('report')!r}")
    elif rv.get("report_sha256") != sha256_file(report_path):
        errors.append(f"{label}: 审阅报告哈希不一致")
    if scope == "delta":
        for field in ("baseline_content_sha256", "baseline_report", "baseline_report_sha256", "changed_scope"):
            if not isinstance(rv.get(field), str) or not rv.get(field, "").strip():
                errors.append(f"{label}: 增量复核缺少 {field}")
        if rv.get("baseline_content_sha256") and rv.get("baseline_content_sha256") == chapter_digest:
            errors.append(f"{label}: delta 复核的基线与当前内容指纹相同；相同内容应走 full_chapter 审核而不是增量复核")
        brp = _safe_repo_path(root, rv.get("baseline_report"))
        if brp is None or not brp.is_file():
            errors.append(f"{label}: 基线审核报告不存在：{rv.get('baseline_report')!r}")
        elif rv.get("baseline_report_sha256") != sha256_file(brp):
            errors.append(f"{label}: 基线审核报告哈希不一致")
        if report_path is not None and brp is not None and report_path.resolve() == brp.resolve():
            errors.append(f"{label}: 增量复核报告不能与基线审核报告是同一文件")
    if require_full and scope != "full_chapter":
        errors.append(f"{label}: 关键发布门禁要求全篇三方向复审（scope=full_chapter），当前为 {scope!r}；不得用增量/基线报告替代全篇复审")
    return errors


def _validate_batch_delta_linkage(
    scope: dict,
    chapter_id: str,
    rv: Any,
    *,
    prefix: str,
    require_publish_ready: bool,
    allow_delta_batch_reviews: bool,
) -> list[str]:
    """Batch-mode delta review baseline association (see batch_scope.py docstring).

    A delta record is only an admissible substitute for a full_chapter review when the
    trusted policy explicitly allows delta batch reviews. At publication time its
    baseline_content_sha256 must equal the declared previous chapter content digest
    (publication_scope.baseline_chapter_content_sha256, optionally verified/overlaid by
    the caller's baseline_chapter_content_sha256 argument), must be a real SHA-256, and
    the baseline/current reports must not be the same file or the same content. The
    first batch has no previous published version, so delta cannot be used there.
    Reviewing/preview keeps the pre-existing structural delta allowance.
    """
    if not isinstance(rv, dict) or rv.get("scope") != "delta":
        return []
    errors: list[str] = []
    declared_map = scope.get("baseline_chapter_content_sha256") or {}
    baseline = rv.get("baseline_content_sha256")
    if chapter_id in declared_map and declared_map[chapter_id] != baseline:
        errors.append(
            f"{prefix}: delta baseline_content_sha256 与声明的上一版该章内容指纹"
            f"（publication_scope.baseline_chapter_content_sha256[{chapter_id!r}]）不一致"
        )
    if not require_publish_ready:
        return errors
    if not allow_delta_batch_reviews:
        # _validate_review_record(require_full=True) already reports the full_chapter requirement.
        return errors
    if scope.get("first_batch"):
        errors.append(
            f"{prefix}: 首批批次没有上一版已发布证据，不得使用 delta 复核；"
            "必须使用当前绑定的 full_chapter 三方向审阅"
        )
    if not isinstance(baseline, str) or not SHA_RE.fullmatch(baseline):
        errors.append(
            f"{prefix}: 发布期 delta baseline_content_sha256 必须是 64 位小写十六进制 SHA-256（当前 {baseline!r}）"
        )
    if chapter_id not in declared_map:
        errors.append(
            f"{prefix}: 发布期 delta 复核须在 publication_scope.baseline_chapter_content_sha256 声明上一版该章内容指纹"
            "（或由调用方 baseline_chapter_content_sha256 传入）；未关联上一版章节内容指纹的 delta 不能用于批次发布"
        )
    if (
        isinstance(rv.get("baseline_report_sha256"), str)
        and rv.get("baseline_report_sha256") == rv.get("report_sha256")
    ):
        errors.append(
            f"{prefix}: 增量复核报告不能与基线审核报告内容相同（report_sha256 == baseline_report_sha256）"
        )
    return errors


def _validate_owner_approval(
    approval: Any,
    *,
    reader_id: str,
    policy: dict,
    manifest: dict,
    expected_content: str,
    expected_release: str,
    expected_ids: list[str],
    required_kinds: list[str],
    evidence_chapters: dict,
) -> list[str]:
    """Validate a separate owner approval record fail-closed.

    This checks structure and version binding only. It does not authenticate the
    real-world identity of the owner named in the file.
    """
    prefix = f"{reader_id}: 独立所有者批准记录"
    if not isinstance(approval, dict) or not approval:
        actual = "空映射" if isinstance(approval, dict) else "空值" if approval is None else type(approval).__name__
        return [f"{prefix}必须是非空映射（实际 {actual}），不能作为有效发布批准"]

    errors: list[str] = []
    if approval.get("schema") != APPROVAL_SCHEMA:
        errors.append(f"{reader_id}: 批准记录 schema 必须是 {APPROVAL_SCHEMA}")
    if approval.get("approval_kind") != policy.get("approval_kind"):
        errors.append(f"{reader_id}: 批准记录 kind 与可信政策不符")
    if approval.get("reader_id") != reader_id or approval.get("course_id") != manifest.get("course_id"):
        errors.append(f"{reader_id}: 批准记录 reader/course 不匹配")
    for field in ("approved_by", "approved_at", "quote"):
        if not isinstance(approval.get(field), str) or not approval.get(field, "").strip():
            errors.append(f"{reader_id}: 独立批准记录缺少 {field}")

    content_fp = approval.get("content_fingerprint")
    if not isinstance(content_fp, str) or not SHA_RE.fullmatch(content_fp):
        errors.append(f"{reader_id}: 批准记录 content_fingerprint 缺失或格式不合法")
    elif content_fp != expected_content:
        errors.append(f"{reader_id}: 所有者批准未绑定当前内容指纹（正文/图像/来源/归档变化会使旧批准失效）")

    release_fp = approval.get("release_fingerprint")
    if not isinstance(release_fp, str) or not SHA_RE.fullmatch(release_fp):
        errors.append(f"{reader_id}: 批准记录 release_fingerprint 缺失或格式不合法")
    elif release_fp != expected_release:
        errors.append(f"{reader_id}: 所有者批准未绑定当前发布清单指纹（证据或交付物变化会使旧批准失效）")

    scope_obj = approval.get("scope")
    scope_chapters: list[str] | None = None
    scope_deliverables: list[str] | None = None
    if not isinstance(scope_obj, dict) or not scope_obj:
        errors.append(f"{reader_id}: 批准记录 scope 必须是非空映射")
    else:
        raw_chapters = scope_obj.get("chapters")
        if not isinstance(raw_chapters, list) or any(not isinstance(x, str) or not x.strip() for x in raw_chapters):
            errors.append(f"{reader_id}: 批准记录 scope.chapters 必须是字符串列表")
        else:
            scope_chapters = raw_chapters
        raw_deliverables = scope_obj.get("deliverables")
        if not isinstance(raw_deliverables, list) or any(not isinstance(x, str) or not x.strip() for x in raw_deliverables):
            errors.append(f"{reader_id}: 批准记录 scope.deliverables 必须是字符串列表")
        else:
            scope_deliverables = raw_deliverables
    if scope_chapters is not None and sorted(scope_chapters) != expected_ids:
        errors.append(f"{reader_id}: 批准范围 chapters 与政策允许/当前候选不一致")
    if scope_deliverables is not None and sorted(scope_deliverables) != sorted(required_kinds):
        errors.append(f"{reader_id}: 批准范围 deliverables 与政策要求不一致")

    accepted_ids: list[str] = []
    for ch in evidence_chapters.values():
        if not isinstance(ch, dict):
            continue
        issues = ch.get("issues")
        if not isinstance(issues, list):
            continue
        for issue in issues:
            if (
                isinstance(issue, dict)
                and issue.get("severity") in SUBSTANTIVE
                and issue.get("status") == "accepted"
                and isinstance(issue.get("id"), str)
            ):
                accepted_ids.append(issue["id"])
    accepted_ids.sort()

    if "accepted_issues" in approval:
        raw_accepted = approval.get("accepted_issues")
        if not isinstance(raw_accepted, list) or any(not isinstance(x, str) or not x.strip() for x in raw_accepted):
            errors.append(f"{reader_id}: 批准记录 accepted_issues 必须是字符串列表")
            approval_accepted: list[str] | None = None
        else:
            approval_accepted = sorted(raw_accepted)
    else:
        approval_accepted = []
    if approval_accepted is not None and approval_accepted != accepted_ids:
        errors.append(
            f"{reader_id}: 所有者批准接受的实质限制清单 {approval_accepted} 与证据 accepted 状态 {accepted_ids} 不一致"
        )
    return errors


def _owner_authorization_mode(policy: dict) -> tuple[str | None, list[str]]:
    """Resolve the trusted owner-authorization mode; absent mode keeps the legacy per-version flow."""
    errors: list[str] = []
    mode = policy.get("owner_authorization_mode", "per_version")
    standing_config_fields = [
        field for field in ("standing_authorization_kind", "standing_authorization_file")
        if field in policy
    ]
    if not isinstance(mode, str) or mode not in OWNER_AUTHORIZATION_MODES:
        errors.append(
            "可信政策 owner_authorization_mode 不合法："
            f"{mode!r}；只允许 per_version 或 standing（Fail Closed，拒绝未知值或非字符串值）"
        )
        return None, errors
    if mode == "per_version":
        if standing_config_fields:
            errors.append(
                "可信政策 owner_authorization_mode 为 per_version/未显式选择 standing，却配置了 "
                "standing_authorization_*；授权模式含糊，Fail Closed"
            )
            return None, errors
        return "per_version", errors

    # New standing mode: every selector and the trusted record must be present and consistent.
    if policy.get("require_owner_approval", True) is not True:
        errors.append(
            "可信政策 owner_authorization_mode 为 standing，但 require_owner_approval 不是 true；"
            "standing 仍是必须满足的所有者授权，拒绝关闭授权的配置（Fail Closed）"
        )
    kind = policy.get("standing_authorization_kind")
    if kind != STANDING_AUTHORIZATION_KIND:
        errors.append(
            f"可信政策 standing_authorization_kind 必须为 {STANDING_AUTHORIZATION_KIND}（当前 {kind!r}）；Fail Closed"
        )
    rel = policy.get("standing_authorization_file")
    if not isinstance(rel, str) or not rel.strip():
        errors.append(
            "可信政策 standing_authorization_file 必须配置非空文件路径；"
            f"预期 {STANDING_AUTHORIZATION_PATH}（Fail Closed）"
        )
    return "standing", errors


def _standing_authorization_date(value: Any) -> date | None:
    if not isinstance(value, str) or not ISO_DATE_RE.fullmatch(value):
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def _validate_standing_authorization(authorization: Any, *, reader_id: str) -> list[str]:
    """Validate the long-lived owner standing authorization record fail-closed.

    This is a project record of a direct owner directive. It is not a per-version approval
    and must not bind any content/release fingerprint. The check validates structure only;
    like the legacy approval record, it cannot authenticate the real-world owner identity.
    """
    prefix = f"{reader_id}: 长期所有者授权记录"
    if not isinstance(authorization, dict) or not authorization:
        actual = "空映射" if isinstance(authorization, dict) else "空值" if authorization is None else type(authorization).__name__
        return [f"{prefix}必须是非空映射（实际 {actual}），不能作为有效发布授权"]

    errors: list[str] = []
    for key in sorted(set(authorization) - STANDING_AUTHORIZATION_FIELDS, key=str):
        if "fingerprint" in str(key).lower():
            errors.append(
                f"{prefix}不得绑定内容/发布指纹（发现字段 {key!r}）；standing 授权是长期任务范围授权，"
                "不得写成逐版本批准"
            )
        else:
            errors.append(
                f"{prefix}包含未声明字段 {key!r}；必须使用 {STANDING_AUTHORIZATION_SCHEMA}（不得混入逐版本批准、"
                "机器生成发布验证或其他捷径）"
            )
    for field in sorted(STANDING_AUTHORIZATION_FIELDS):
        if field not in authorization:
            errors.append(f"{prefix}缺少 {field}")
    for field in (
        "schema", "authorization_kind", "status", "authorized_by", "recorded_by",
        "recorded_at", "effective_from", "quote", "scope",
    ):
        if field in authorization and (
            not isinstance(authorization[field], str) or not authorization[field].strip()
        ):
            errors.append(f"{prefix}的 {field} 必须是非空字符串")

    expected_text = {
        "schema": STANDING_AUTHORIZATION_SCHEMA,
        "authorization_kind": STANDING_AUTHORIZATION_KIND,
        "status": "active",
        "authorized_by": "owner",
        "recorded_by": "lead",
        "quote": STANDING_AUTHORIZATION_QUOTE,
        "scope": STANDING_AUTHORIZATION_SCOPE,
    }
    for field, expected in expected_text.items():
        value = authorization.get(field)
        if isinstance(value, str) and value.strip() and value != expected:
            errors.append(
                f"{prefix}的 {field} 与 {STANDING_AUTHORIZATION_SCHEMA} 的可信要求不符"
            )

    parsed_dates: dict[str, date] = {}
    for field in ("recorded_at", "effective_from"):
        value = authorization.get(field)
        if not isinstance(value, str) or not value.strip():
            continue
        parsed = _standing_authorization_date(value)
        if parsed is None:
            errors.append(f"{prefix}的 {field} 必须是真实有效的 YYYY-MM-DD 日期（当前 {value!r}）")
        else:
            parsed_dates[field] = parsed
    if len(parsed_dates) == 2 and parsed_dates["effective_from"] > parsed_dates["recorded_at"]:
        errors.append(f"{prefix}的 effective_from 不得晚于 recorded_at；尚未生效的记录不能授权发布")

    if "per_version_approval_required" in authorization:
        flag = authorization.get("per_version_approval_required")
        if flag is not False:
            errors.append(
                f"{prefix}的 per_version_approval_required 必须为布尔 false（当前 {flag!r}）；"
                "standing 授权不要求逐版本批准，拒绝 true 或字符串/数字等价物"
            )

    conditions = authorization.get("conditions")
    if "conditions" in authorization:
        if not isinstance(conditions, list) or not conditions:
            errors.append(f"{prefix}的 conditions 必须是非空字符串列表")
        else:
            for index, condition in enumerate(conditions):
                if not isinstance(condition, str) or not condition.strip():
                    errors.append(f"{prefix}的 conditions[{index}] 必须是非空字符串")
    return errors


def _validate_standing_authorization_file(root: Path, policy: dict, reader_id: str) -> list[str]:
    rel = policy.get("standing_authorization_file")
    path = _safe_repo_path(root, rel)
    if path is None:
        return [
            f"{reader_id}: 可信政策 standing_authorization_file 缺失或路径非法，不能发布；"
            f"长期授权记录必须位于 {STANDING_AUTHORIZATION_PATH}"
        ]
    if not path.is_file():
        return [
            f"{reader_id}: 长期所有者授权记录 {rel} 缺失，不能发布；standing 授权不是候选证据、"
            "逐版本批准或机器发布验证可以替代的"
        ]
    try:
        authorization = _read_yaml(path)
    except Exception as exc:
        return [
            f"{reader_id}: 读取长期所有者授权记录 {rel} 失败（Fail Closed，{type(exc).__name__}）；"
            "修复前不能发布"
        ]
    return _validate_standing_authorization(authorization, reader_id=reader_id)


def validate_quality(
    root: Path,
    manifest: dict,
    reader_id: str,
    *,
    chapter_hashes: dict[str, str] | None = None,
    require_publish_ready: bool = True,
    target_chapter: str | None = None,
    baseline_content_fingerprint: str | None = None,
    baseline_chapter_content_sha256: dict[str, str] | None = None,
) -> tuple[list[str], list[str], list[str]]:
    """Validate course-quality-v2 evidence.

    ``baseline_content_fingerprint`` is the previous published evidence's
    ``content_fingerprint`` supplied by the caller from immutable evidence/trusted
    manifest; non-first ``publication_scope.mode=batch`` evidence fails closed
    without it. ``baseline_chapter_content_sha256`` optionally supplies trusted
    previous per-chapter ``chapter_content_sha256`` values to verify/strengthen
    batch delta review baseline linkage. Return tuple shape is unchanged.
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

    policy, policy_errors = load_policy(root)
    errors.extend(policy_errors)
    pilots = policy.get("pilots") if isinstance(policy.get("pilots"), dict) else {}
    policy_entry = pilots.get(reader_id) if isinstance(pilots.get(reader_id), dict) else None
    if policy_entry is None:
        return errors + [f"{reader_id}: 未在可信质量政策中登记为试点；拒绝自声明试点/普通课程绕过"], warnings, notes

    # Trusted policy alone selects the owner-authorization regime. No mode means legacy per-version
    # approvals; standing mode must carry all its selector fields and must fail closed when invalid.
    authorization_mode, authorization_mode_errors = _owner_authorization_mode(policy)
    errors.extend(authorization_mode_errors)

    # Trusted policy, not candidate-supplied evidence, decides whether this reader is the first pilot.
    is_registered_pilot = True
    if evidence.get("pilot") is not True:
        errors.append(f"{reader_id}: 可信政策将本读本登记为首门试点；证据的 pilot={evidence.get('pilot')!r} 不能取消首门审批（禁止改 pilot=true 为 false 绕过）")
    if "pilot_approval" in evidence:
        errors.append(f"{reader_id}: 批准记录不得嵌入候选 evidence；必须存放在可信政策指定的独立所有者批准文件")
    for embedded_authorization in ("standing_authorization", "owner_authorization", "owner_approval"):
        if embedded_authorization in evidence:
            errors.append(
                f"{reader_id}: 长期所有者授权/批准不得嵌入候选 evidence（发现 {embedded_authorization}）；"
                "必须只在可信政策指定的独立文件中记录，机器生成验证或候选自述不能替代"
            )
    for policy_field in ("owner_authorization_mode", "standing_authorization_kind", "standing_authorization_file"):
        if policy_field in evidence:
            errors.append(
                f"{reader_id}: 可信授权配置只能由 quality-policy.yaml 设定；候选 evidence 不得声明 {policy_field}"
            )
    for policy_field in ("allow_scoped_batches", "allow_delta_batch_reviews"):
        if policy_field in evidence:
            errors.append(
                f"{reader_id}: 可信政策开关 {policy_field} 只能由 quality-policy.yaml 的 pilots.<reader_id> 设定；"
                "候选 evidence 不得声明或自启用批次/增量范围策略"
            )
    if evidence.get("schema") != SCHEMA:
        errors.append(f"{reader_id}: 质量证据 schema 必须是 {SCHEMA}")
    if evidence.get("reader_id") != reader_id:
        errors.append(f"{reader_id}: 质量证据 reader_id 不匹配（{evidence.get('reader_id')!r}）")
    if evidence.get("course_id") != manifest.get("course_id"):
        errors.append(f"{reader_id}: 质量证据 course_id 与 manifest 不匹配")
    for field in ("candidate_version", "captured_at", "producer"):
        if not isinstance(evidence.get(field), str) or not evidence.get(field, "").strip():
            errors.append(f"{reader_id}: 质量证据缺少 {field}")
    producer = str(evidence.get("producer") or "")

    # 2.8 new candidates may opt into portability/privacy scanning through trusted policy.
    # Any trusted scope setting it true enables scanning; legacy 2.7 policy omits the flag entirely,
    # so existing evidence and approval bindings are unaffected. Non-boolean values fail closed.
    portable_flag_values = [
        scope.get("require_portable_public_evidence")
        for scope in (policy_entry, policy)
        if isinstance(scope, dict) and "require_portable_public_evidence" in scope
    ]
    invalid_portability_flags = [value for value in portable_flag_values if not isinstance(value, bool)]
    portable_required = False
    if invalid_portability_flags:
        errors.append(
            f"{reader_id}: 可信政策 require_portable_public_evidence 必须是布尔值（当前 "
            f"{', '.join(type(value).__name__ for value in invalid_portability_flags)}）；Fail Closed"
        )
    else:
        portable_required = any(value is True for value in portable_flag_values)
    if portable_required:
        try:
            findings = evidence_privacy_helpers.scan_public_evidence_document(root, str(rel), evidence)
        except Exception as exc:  # fail closed; do not echo exception text/paths into gate output
            errors.append(
                f"{reader_id}: 公开证据可移植性扫描执行失败（Fail Closed，{type(exc).__name__}）；修复扫描错误前不能通过"
            )
        else:
            if findings:
                for finding in findings[:25]:
                    errors.append(f"{reader_id}: 公开证据可移植性扫描未通过（Fail Closed）：{finding.describe()}")
                if len(findings) > 25:
                    errors.append(f"{reader_id}: 公开证据可移植性扫描另有 {len(findings) - 25} 项未逐项列出")
            else:
                notes.append(
                    f"{reader_id}: 公开证据可移植性扫描通过（只接受相对 repo/workspace 路径；"
                    "未发现绝对盘符、用户目录、邮箱或凭据模式）"
                )

    allowed_units = policy_entry.get("allowed_publish_units")
    if not isinstance(allowed_units, list) or not allowed_units:
        errors.append(f"{reader_id}: 可信政策缺少 allowed_publish_units")
        allowed_units = []
    allowed_units = [unit for unit in allowed_units if isinstance(unit, str)]

    # R2-2: trusted policy opt-in is pilot-scoped and boolean-typed. Absent/false keeps
    # the legacy full-book semantics; non-boolean values fail closed (never silently false).
    allow_scoped_batches, batch_flag_errors = _policy_pilot_bool(policy_entry, "allow_scoped_batches", reader_id)
    allow_delta_batch_reviews, delta_flag_errors = _policy_pilot_bool(
        policy_entry, "allow_delta_batch_reviews", reader_id
    )
    errors.extend(batch_flag_errors)
    errors.extend(delta_flag_errors)
    scope, scope_errors = validate_publication_scope(
        evidence,
        allowed_publish_units=allowed_units,
        allow_scoped_batches=allow_scoped_batches,
        baseline_content_fingerprint=baseline_content_fingerprint,
        baseline_chapter_content_sha256=baseline_chapter_content_sha256,
    )
    errors.extend(scope_errors)
    batch_mode = bool(scope is not None and scope.get("declared") and scope.get("mode") == "batch")

    manifest_chapters = {c.get("id"): c for c in (manifest.get("chapters") or []) if isinstance(c, dict) and c.get("id")}
    evidence_chapters = evidence.get("chapters")
    if not isinstance(evidence_chapters, dict) or not evidence_chapters:
        return errors + [f"{reader_id}: 质量证据缺少 chapters"], warnings, notes
    expected_ids = sorted(allowed_units)
    actual_ids = sorted(evidence_chapters.keys(), key=str)
    if not (scope is not None and scope.get("declared")) and actual_ids != expected_ids:
        missing = sorted(set(expected_ids) - set(actual_ids))
        extra = sorted(str(item) for item in (set(actual_ids) - set(expected_ids)))
        if missing:
            errors.append(f"{reader_id}: 可信试点范围缺少批准单元 {missing}")
        if extra:
            errors.append(f"{reader_id}: 候选超出批准试点范围或包含未登记单元 {extra}")
        if not allow_scoped_batches:
            errors.append(
                f"{reader_id}: 章节范围不是旧全量 allowed_publish_units，但可信政策未显式 allow_scoped_batches=true；unsupported，不能按旧证据接受新范围"
            )

    source_info = evidence.get("source") if isinstance(evidence.get("source"), dict) else {}
    source_id = source_info.get("id")
    manifest_source = next((s for s in (manifest.get("sources") or []) if isinstance(s, dict) and s.get("id") == source_id), None)
    if manifest_source is None:
        errors.append(f"{reader_id}: 质量证据 source.id {source_id!r} 不在 manifest.sources")
    else:
        if source_info.get("archive_sha256") != str(manifest_source.get("sha256", "")).lower():
            errors.append(f"{reader_id}: 质量证据 archive_sha256 与 manifest 来源归档哈希不一致")
        if source_info.get("license") != (manifest_source.get("rights") or {}).get("license"):
            errors.append(f"{reader_id}: 质量证据 license 与 manifest 来源许可不一致")
        local = manifest_source.get("local_archive")
        # Read-only source archive may live in the trusted process zone (../work/... or ../source-archive).
        # Unlike candidate-written evidence/deliverables, this path comes from the manifest + trusted source id;
        # only a read/hash is performed, never a write.
        local_archive = None
        if isinstance(local, str) and local.strip():
            try:
                candidate_archive = (root / local).resolve()
                if candidate_archive.is_file():
                    local_archive = candidate_archive
            except Exception:
                local_archive = None
        archive_ok = bool(local_archive and local_archive.is_file())
        if archive_ok:
            got_archive = sha256_file(local_archive)
            if got_archive != str(manifest_source.get("sha256", "")).lower():
                errors.append(f"{reader_id}: 来源归档当前哈希与 manifest 不一致")
            notes.append(f"{reader_id}: 来源归档字节已在本机实际复算 sha256={got_archive[:12]}…")
        else:
            # CI lacks process-zone originals. Never claim we hashed them; release still needs local technical evidence.
            warnings.append(f"{reader_id}: 本机不可取得来源归档：未验证来源归档实际字节，仅校验 evidence 中已登记哈希与字段，不作实际复算")
        for chid, ch in evidence_chapters.items():
            if isinstance(ch, dict) and archive_ok:
                locator = ch.get("source_locator")
                if isinstance(locator, str) and locator:
                    got = _archive_member_sha(local_archive, locator)
                    if got is None:
                        errors.append(f"{reader_id}/{chid}: 来源归档中找不到 {locator!r}")
                    elif ch.get("source_sha256") != got:
                        errors.append(f"{reader_id}/{chid}: source_sha256 与归档内 {locator} 不一致")

    overall_content = candidate_bundle_sha256({**evidence, "schema": SCHEMA})
    if evidence.get("content_fingerprint") != overall_content:
        errors.append(
            f"{reader_id}: 内容指纹与证据/实际不符（证据 {str(evidence.get('content_fingerprint'))[:12]}…，按证据计算 {overall_content[:12]}…）"
        )

    actual_snapshot: dict[str, dict] = {}
    for chid in sorted(evidence_chapters, key=str):
        ch = evidence_chapters.get(chid)
        if not isinstance(ch, dict):
            errors.append(f"{reader_id}/{chid}: 质量证据章节条目不是映射")
            continue
        prefix = f"{reader_id}/{chid}"
        mc = manifest_chapters.get(chid)
        if mc is None:
            errors.append(f"{prefix}: 不在 manifest.chapters 中")
            continue
        actual = (chapter_hashes or {}).get(chid)
        if actual is None:
            book_path = root / "data" / "textbooks" / f"{reader_id}.yaml"
            slug = chid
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
        locator = ch.get("source_locator")
        if not isinstance(locator, str) or not locator:
            errors.append(f"{prefix}: 缺少 source_locator")
        source_sha = ch.get("source_sha256")
        if not isinstance(source_sha, str) or not SHA_RE.fullmatch(source_sha):
            errors.append(f"{prefix}: source_sha256 缺失或格式不合法")

        # Actual referenced assets (publication figures). Hashes are recomputed, never trusted from declarations.
        body = None
        if actual is not None:
            # Locate the same body file again for reference scanning.
            book_path = root / "data" / "textbooks" / f"{reader_id}.yaml"
            slug = chid
            if book_path.is_file():
                try:
                    book = _read_yaml(book_path) or {}
                    found = next((x for x in (book.get("chapters") or []) if isinstance(x, dict) and x.get("manifest_id") == chid), None)
                    if found and found.get("slug"):
                        slug = str(found["slug"])
                except Exception:
                    pass
            bp = root / "course-chapters" / reader_id / f"{slug}.md"
            if bp.is_file():
                body = bp.read_text(encoding="utf-8")
        if body is not None:
            refs = _extract_figure_refs(body)
            evidence_assets = ch.get("assets")
            actual_assets: list[dict] = []
            if not isinstance(evidence_assets, list):
                errors.append(f"{prefix}: 缺少 assets 清单（须逐个列出参与出版的引用资产及哈希）")
                evidence_assets = []
            seen_refs = set()
            by_ref = {}
            for item in evidence_assets:
                if not isinstance(item, dict) or not isinstance(item.get("ref"), str):
                    errors.append(f"{prefix}: assets 条目不合法")
                    continue
                ref = item["ref"]
                if ref in seen_refs:
                    errors.append(f"{prefix}: assets 引用重复 {ref}")
                    continue
                seen_refs.add(ref)
                if ref not in refs:
                    errors.append(f"{prefix}: assets 含正文未引用的资产 {ref}")
                    continue
                expected_rel = f"assets/images/course-reader/{ref}"
                apath = _safe_repo_path(root, item.get("path"))
                if apath is None or not apath.is_file():
                    errors.append(f"{prefix}: 引用资产不存在 {item.get('path')!r}")
                    continue
                try:
                    apath.relative_to((root / "assets/images/course-reader").resolve())
                except ValueError:
                    errors.append(f"{prefix}: 引用资产路径越界 {item.get('path')!r}")
                    continue
                if item.get("path") != expected_rel:
                    errors.append(f"{prefix}: 资产 {ref} 的登记路径应为 {expected_rel}，当前 {item.get('path')!r}")
                got = sha256_file(apath)
                if item.get("sha256") != got:
                    errors.append(f"{prefix}: 引用资产 {ref} 哈希与证据不一致（实际 {got[:12]}…）")
                by_ref[ref] = {"ref": ref, "path": expected_rel, "sha256": got}
                actual_assets.append(by_ref[ref])
            for ref in refs:
                if ref not in seen_refs:
                    errors.append(f"{prefix}: 正文引用的资产 {ref} 未登记在证据 assets；可能图像变化未经审查")
            actual_assets.sort(key=lambda a: a["ref"])
        else:
            actual_assets = []
            errors.append(f"{prefix}: 不能读取实际正文以复算引用资产")

        chapter_digest = chapter_content_sha256(chid, str(actual or declared or ""), str(locator or ""), str(source_sha or ""), actual_assets)
        if ch.get("chapter_content_sha256") != chapter_digest:
            errors.append(f"{prefix}: chapter_content_sha256 与当前正文/引用资产/来源不一致（实际 {chapter_digest[:12]}…）")

        # Trusted required sections: no omitted/duplicate section, no unsupported not_applicable.
        required_cov = policy_entry.get("required_coverage", {}).get(chid) if isinstance(policy_entry.get("required_coverage"), dict) else None
        if not isinstance(required_cov, list) or not required_cov:
            errors.append(f"{prefix}: 可信政策缺少该章的必需覆盖清单 required_coverage")
            required_cov = []
        required_map = {item.get("id"): item for item in required_cov if isinstance(item, dict) and item.get("id")}
        coverage = ch.get("coverage")
        seen_cov = set()
        cov_by_id: dict[str, dict] = {}
        coverage_list_for_notes = coverage if isinstance(coverage, list) else []
        if not isinstance(coverage, list) or not coverage:
            errors.append(f"{prefix}: coverage 不能为空（须逐节登记覆盖）")
        for i, item in enumerate(coverage_list_for_notes):
            if not isinstance(item, dict):
                errors.append(f"{prefix}: coverage[{i}] 不是映射")
                continue
            sid = item.get("section_id")
            if not isinstance(sid, str) or not sid:
                errors.append(f"{prefix}: coverage[{i}] 缺少 section_id（必须对应可信覆盖清单）")
                continue
            if sid in seen_cov:
                errors.append(f"{prefix}: coverage section_id 重复 {sid}")
                continue
            seen_cov.add(sid)
            cov_by_id[sid] = item
            for field in ("source_locator", "candidate_locator", "status", "evidence"):
                if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                    errors.append(f"{prefix}: coverage[{sid}] 缺少 {field}")
            status = item.get("status")
            if status not in COVERAGE_STATUSES:
                errors.append(f"{prefix}: coverage[{sid}].status 不合法：{status!r}")
            if sid not in required_map:
                # Optional extra granularity is allowed only when it is not replacing required entries.
                if status == "not_applicable" and not item.get("reason"):
                    errors.append(f"{prefix}: coverage[{sid}] 标 not_applicable 但缺少 reason")
                continue
            pol_item = required_map.get(sid) or {}
            if status == "not_applicable":
                if pol_item.get("allow_not_applicable") is not True:
                    errors.append(f"{prefix}: 必要小节 {sid} 不得标 not_applicable（可信政策未给例外依据）")
                if not isinstance(item.get("reason"), str) or not item.get("reason", "").strip():
                    errors.append(f"{prefix}: 必要小节 {sid} 标 not_applicable 但缺少 reason")
                if pol_item.get("allow_not_applicable") is True and pol_item.get("basis") and item.get("basis") != pol_item.get("basis"):
                    errors.append(f"{prefix}: 必要小节 {sid} 的 not_applicable 未引用政策依据 {pol_item.get('basis')!r}")
        missing_cov = [sid for sid in required_map if sid not in seen_cov]
        if missing_cov:
            errors.append(f"{prefix}: 缺少必要覆盖小节 {missing_cov[:8]}{'…' if len(missing_cov) > 8 else ''}（共 {len(missing_cov)}）")
        if ch.get("coverage_complete") is not True:
            errors.append(f"{prefix}: 独立审查未确认覆盖完整（coverage_complete 必须为 true）")

        reviews = ch.get("reviews")
        if batch_mode:
            # Batch publication: changed/new units need full_chapter unless the trusted policy
            # explicitly allows delta batch reviews; old cumulative units still need three-way
            # passed reviews bound to their current content (no automatic re-review required).
            # Reviewing/preview keeps the pre-existing structural delta allowance.
            require_full = bool(require_publish_ready and not allow_delta_batch_reviews)
        else:
            require_full = bool(policy_entry.get("require_full_reviews")) and require_publish_ready
        if not isinstance(reviews, dict):
            errors.append(f"{prefix}: 缺少三方向 reviews")
        else:
            for direction in DIRECTIONS:
                rv = reviews.get(direction)
                errors.extend(_validate_review_record(
                    root, prefix, direction, rv, producer=producer,
                    body_sha=str(actual or declared or ""), chapter_digest=chapter_digest, require_full=require_full,
                ))
                if batch_mode:
                    errors.extend(_validate_batch_delta_linkage(
                        scope, chid, rv, prefix=f"{prefix}/{direction}",
                        require_publish_ready=require_publish_ready,
                        allow_delta_batch_reviews=allow_delta_batch_reviews,
                    ))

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
            if sev in SUBSTANTIVE and status == "open":
                errors.append(f"{prefix}: 尚有未解决实质性问题 {iid}（{sev}/{status}）")
            elif sev in SUBSTANTIVE and status == "blocked":
                if not isinstance(issue.get("blocker"), str) or not issue.get("blocker", "").strip():
                    errors.append(f"{prefix}: 已登记外部阻断 {iid}（blocked）但缺少 blocker 说明与核查证据")
                if require_publish_ready:
                    errors.append(f"{prefix}: 实质问题 {iid} 处于真实外部阻断（blocked），当前不可发布；须解决或取得所有者明确接受的独立批准")
                else:
                    warnings.append(f"{prefix}: {iid}（{sev}）真实外部阻断，已登记且未静默通过；Reviewing 可交付，发布须解决或所有者明确接受")
            elif sev in SUBSTANTIVE and status == "accepted":
                if not isinstance(issue.get("acceptance_basis"), str) or not issue.get("acceptance_basis", "").strip():
                    errors.append(f"{prefix}: 实质问题 {iid} 标 accepted 但缺少 acceptance_basis")
                if not require_publish_ready:
                    if authorization_mode == "standing":
                        warnings.append(
                            f"{prefix}: {iid}（{sev}）由候选标为 accepted；standing 授权不是对该限制的明确接受，"
                            "发布前仍须取得对具体 id 的独立明确接受"
                        )
                    else:
                        warnings.append(f"{prefix}: {iid}（{sev}）由候选标为 accepted；Reviewing 阶段不认证接受身份，只有独立所有者批准文件明确列出该 id 才可在发布门禁接受")
                elif authorization_mode == "standing":
                    # The standing record authorizes publication for a task scope; it is not an
                    # explicit acceptance of content-specific substantive limitations and binds no
                    # fingerprint. Candidate-self-labeled "accepted" must therefore still block.
                    errors.append(
                        f"{prefix}: 实质问题 {iid}（{sev}）标 accepted，但长期所有者授权只授权发布，"
                        f"不构成对 {iid} 的明确接受；须另行取得对该实质性限制的明确接受，当前不可发布"
                    )
            if sev in SUBSTANTIVE and status in RESOLVED_OR_NOT_ISSUE and not issue.get("resolution"):
                errors.append(f"{prefix}: 已解决实质性问题 {iid} 缺少 resolution")
        actual_snapshot[chid] = {"content": chapter_digest, "assets": len(actual_assets), "coverage": len(coverage_list_for_notes), "issues": len(issues)}
        notes.append(
            f"{prefix}: 覆盖 {len(coverage_list_for_notes)}/{len(required_map)} 必需+可选，引用资产 {len(actual_assets)}，问题 {len(issues)}，未解决实质性问题 "
            f"{sum(1 for x in issues if isinstance(x, dict) and x.get('severity') in SUBSTANTIVE and x.get('status') not in RESOLVED_OR_NOT_ISSUE and x.get('status') not in {'blocked','accepted'})} 条未解决，"
            f"{sum(1 for x in issues if isinstance(x, dict) and x.get('severity') in SUBSTANTIVE and x.get('status')=='blocked')} 条外部阻断，"
            f"{sum(1 for x in issues if isinstance(x, dict) and x.get('severity') in SUBSTANTIVE and x.get('status')=='accepted')} 条待批准接受"
        )

    # Book-level final review binds the whole content fingerprint (body+assets+source), not just bodies.
    # In batch mode a book_review with review_scope=batch binds the cumulative evidence range/content
    # fingerprint but is only a batch final review; it is never described as a full-book final review.
    book_review_scope = (
        scope.get("book_review_scope", "full_book") if isinstance(scope, dict) else "full_book"
    )
    book_label = "批次终审" if book_review_scope == "batch" else "全书终审"
    book = evidence.get("book_review")
    if not isinstance(book, dict):
        errors.append(f"{reader_id}: 缺少 book_review（{book_label}）")
    else:
        if book.get("status") not in {"passed", "passed_with_minor"}:
            errors.append(f"{reader_id}: {book_label}未通过")
        if book.get("content_fingerprint") != overall_content:
            errors.append(f"{reader_id}: {book_label}未绑定当前内容指纹（正文+引用资产+来源）")
        if not isinstance(book.get("reviewer"), str) or not book.get("reviewer", "").strip():
            errors.append(f"{reader_id}: {book_label}缺少 reviewer")
        elif book.get("reviewer", "").strip() == producer.strip():
            errors.append(f"{reader_id}: {book_label}者不能是生成者 {producer!r}")
        if not isinstance(book.get("reviewed_at"), str) or not book.get("reviewed_at"):
            errors.append(f"{reader_id}: {book_label}缺少 reviewed_at")
        brp = _safe_repo_path(root, book.get("report"))
        if brp is None or not brp.is_file():
            errors.append(f"{reader_id}: {book_label}报告不存在：{book.get('report')!r}")
        elif book.get("report_sha256") != sha256_file(brp):
            errors.append(f"{reader_id}: {book_label}报告哈希不一致")

    if require_publish_ready:
        checks = evidence.get("technical_checks")
        required_checks = policy_entry.get("required_technical_checks")
        if not isinstance(required_checks, list) or not required_checks:
            errors.append(f"{reader_id}: 可信政策缺少 required_technical_checks")
            required_checks = []
        if not isinstance(checks, list) or not checks:
            errors.append(f"{reader_id}: 缺少技术检查证据 technical_checks")
            checks = []
        seen_check_ids: set[str] = set()
        for i, item in enumerate(checks):
            if not isinstance(item, dict):
                errors.append(f"{reader_id}: technical_checks[{i}] 不是映射")
                continue
            cid = item.get("id")
            if not isinstance(cid, str) or not cid.strip():
                errors.append(f"{reader_id}: technical_checks[{i}] 缺少 id")
            elif cid in seen_check_ids:
                errors.append(f"{reader_id}: technical_checks id 重复 {cid!r}")
            else:
                seen_check_ids.add(cid)
            for field in ("id", "command", "checked_at", "evidence"):
                if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                    errors.append(f"{reader_id}: technical_checks[{cid}] 缺少 {field}")
            status = item.get("status")
            if status == "passed":
                pass
            elif status == "not_applicable":
                if cid in required_checks:
                    errors.append(f"{reader_id}: 必需技术检查 {cid!r} 不得标 not_applicable")
                if not isinstance(item.get("reason"), str) or not item.get("reason", "").strip():
                    errors.append(f"{reader_id}: technical_check {cid!r} 标 not_applicable 但缺少 reason")
            else:
                errors.append(f"{reader_id}: 技术检查 {cid!r} 未通过（status={status!r}）")
            ep = _safe_repo_path(root, item.get("evidence"))
            if ep is None or not ep.is_file():
                errors.append(f"{reader_id}: 技术检查证据不存在：{item.get('evidence')!r}")
            elif item.get("sha256") != sha256_file(ep):
                errors.append(f"{reader_id}: 技术检查证据哈希不一致：{item.get('evidence')!r}")
        missing_checks = [c for c in required_checks if c not in seen_check_ids]
        if missing_checks:
            errors.append(f"{reader_id}: 缺少政策要求的必需技术检查 {missing_checks}")
        notes.append(f"{reader_id}: 必需技术检查 {len(required_checks)} 项：{', '.join(required_checks)}")

        # Final deliverables: exact content hashes are part of the release fingerprint.
        required_kinds = policy_entry.get("required_deliverable_kinds")
        if not isinstance(required_kinds, list) or not required_kinds:
            errors.append(f"{reader_id}: 可信政策缺少 required_deliverable_kinds")
            required_kinds = []
        deliverables = evidence.get("deliverables")
        if not isinstance(deliverables, list) or not deliverables:
            errors.append(f"{reader_id}: 缺少最终交付物 deliverables（PDF/HTML/源包哈希）")
            deliverables = []
        seen_kinds: set[str] = set()
        for i, item in enumerate(deliverables):
            if not isinstance(item, dict):
                errors.append(f"{reader_id}: deliverables[{i}] 不是映射")
                continue
            kind = item.get("kind")
            if not isinstance(kind, str) or not kind.strip():
                errors.append(f"{reader_id}: deliverables[{i}] 缺少 kind")
                continue
            if kind in seen_kinds:
                errors.append(f"{reader_id}: deliverables kind 重复 {kind!r}")
            seen_kinds.add(kind)
            for field in ("path", "sha256"):
                if not isinstance(item.get(field), str) or not item.get(field, "").strip():
                    errors.append(f"{reader_id}: deliverables[{kind}] 缺少 {field}")
            dp = _safe_repo_path(root, item.get("path"))
            if dp is None or not dp.is_file():
                errors.append(f"{reader_id}: 最终交付物 {kind} 不存在：{item.get('path')!r}")
                continue
            actual_sha = sha256_file(dp)
            if item.get("sha256") != actual_sha:
                errors.append(f"{reader_id}: 最终交付物 {kind} 哈希与证据不一致（实际 {actual_sha[:12]}…）")
            if isinstance(item.get("bytes"), int) and item["bytes"] != dp.stat().st_size:
                errors.append(f"{reader_id}: 最终交付物 {kind} bytes 与证据不一致")
        missing_kinds = [k for k in required_kinds if k not in seen_kinds]
        if missing_kinds:
            errors.append(f"{reader_id}: 缺少必需最终交付物 {missing_kinds}")

        expected_release = release_fingerprint(evidence)
        declared_release = evidence.get("release_fingerprint")
        if not isinstance(declared_release, str) or not SHA_RE.fullmatch(declared_release):
            errors.append(f"{reader_id}: release_fingerprint 缺失或格式不合法（须绑定全部证据+交付物）")
        elif declared_release != expected_release:
            errors.append(
                f"{reader_id}: 发布清单指纹与证据/交付物不一致（声明 {declared_release[:12]}…，重算 {expected_release[:12]}…）；证据或交付物变化后必须重新批准"
            )

        # Owner authorization lives outside candidate evidence. Trusted policy selects either the
        # legacy per-version approval record or the long-lived standing authorization record.
        if authorization_mode == "standing":
            standing_errors = _validate_standing_authorization_file(root, policy, reader_id)
            errors.extend(standing_errors)
            if not standing_errors:
                notes.append(
                    f"{reader_id}: 已见长期所有者授权记录（standing_publication，schema/字段/日期/范围有效）；"
                    "该记录由可信政策启用，不绑定内容或发布指纹、不需要逐版本批准文件；"
                    "本工具不认证现实身份，发布仍以任务范围与全部质量门禁通过为前提"
                )
        elif authorization_mode == "per_version":
            if policy.get("require_owner_approval", True) is True:
                approval_rel = policy_entry.get("approval_file")
                approval_path = _safe_repo_path(root, approval_rel)
                if approval_path is None:
                    errors.append(f"{reader_id}: 可信政策未配置有效的 owner approval_file")
                elif not approval_path.is_file():
                    errors.append(f"{reader_id}: 首门试点尚未获得所有者明确批准（独立批准记录 {approval_rel} 缺失），不能发布；不得由执行代理填写/生成批准")
                else:
                    try:
                        approval = _read_yaml(approval_path)
                    except Exception as exc:
                        errors.append(f"{reader_id}: 读取所有者批准记录失败：{exc}")
                    else:
                        approval_errors = _validate_owner_approval(
                            approval, reader_id=reader_id, policy=policy, manifest=manifest,
                            expected_content=overall_content, expected_release=expected_release,
                            expected_ids=expected_ids, required_kinds=required_kinds,
                            evidence_chapters=evidence_chapters,
                        )
                        errors.extend(approval_errors)
                        if not approval_errors:
                            notes.append(f"{reader_id}: 已见独立所有者批准记录（结构+版本绑定）；CI/本工具不认证现实身份，批准由所有者人工提供")
            elif evidence.get("pilot") is True:
                errors.append(f"{reader_id}: 可信政策未要求批准但证据自称 pilot；拒绝候选自声明试点")
        notes.append(f"{reader_id}: 发布清单指纹 {expected_release[:12]}…（绑定 {len(checks)} 项技术检查与 {len(deliverables)} 项交付物）")

    if scope is not None and scope.get("declared"):
        _append_publication_scope_notes(
            notes, reader_id, scope, policy_entry, allowed_units, gate_ok=not errors
        )

    if target_chapter:
        if scope is not None and scope.get("declared"):
            # Batch evidence may target a unit in cumulative_units even if it is not part of
            # this batch's newly changed units; it must never target outside cumulative scope.
            if target_chapter not in (scope.get("cumulative_units") or []):
                errors.append(
                    f"{reader_id}/{target_chapter}: 目标章节不在累计出版范围 cumulative_units 内，批次不能处理范围外章节"
                )
            elif target_chapter not in evidence_chapters:
                errors.append(f"{reader_id}/{target_chapter}: 质量证据未覆盖该章")
        elif target_chapter not in evidence_chapters:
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
    baseline_content_fingerprint: str | None = None,
    baseline_chapter_content_sha256: dict[str, str] | None = None,
) -> tuple[list[str], list[str], list[str]]:
    """已发布（或待发布）章节的总门禁：course-quality-v2 优先，否则只允许旧基线原样兼容。"""
    if manifest.get("quality_evidence"):
        errors, warnings, notes = validate_quality(
            root, manifest, reader_id, chapter_hashes=chapter_hashes,
            require_publish_ready=require_publish_ready, target_chapter=target_chapter,
            baseline_content_fingerprint=baseline_content_fingerprint,
            baseline_chapter_content_sha256=baseline_chapter_content_sha256,
        )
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
