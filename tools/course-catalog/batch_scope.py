#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""R2-2 批次/累计出版范围（publication_scope）的兼容导入入口。

纯解析/规范化实现位于 ``quality_gate.py``（顶层 ``validate_publication_scope``），
这样只复制 ``quality_gate.py`` 的隔离部署副本（例如 Studio 临时仓库、旧派生工具）
不需要额外模块文件；本模块用同一对象再导出，供偏好
``batch_scope.validate_publication_scope`` 的调用方使用。

字段、基线/delta 关联与 fail-closed 规则的完整说明见
``quality_gate.validate_publication_scope`` 的文档字符串与源码顶部 R2-2 注释。
"""
from __future__ import annotations

from quality_gate import (
    BOOK_REVIEW_SCOPES,
    BATCH_ID_RE,
    PUBLICATION_SCOPE_FIELDS,
    SCOPE_MODES,
    SHA256_RE,
    is_safe_batch_id,
    is_sha256,
    validate_publication_scope,
)

__all__ = [
    "BOOK_REVIEW_SCOPES",
    "BATCH_ID_RE",
    "PUBLICATION_SCOPE_FIELDS",
    "SCOPE_MODES",
    "SHA256_RE",
    "is_safe_batch_id",
    "is_sha256",
    "validate_publication_scope",
]
