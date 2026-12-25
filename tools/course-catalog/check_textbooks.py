#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""课程来源/章节清单、公开教材、数学与站点索引的一致性检查。

这是课程读本的技术发布门禁（与 `docs/course-collection/authoring.md` 的
“阶段 6 · 技术检查”对应）。它不代替人工/独立语义审校，只检查可确定的事实：

* manifest 结构、状态、引用、顺序、来源哈希（本地归档存在时）与授权状态；
* `data/textbooks/` 中的每一章都必须是 manifest 里已经 approved / published 的章节；
* 公开教材不得出现旧标准禁用标签、无来源的习题；
* 公开教材正文的公式按现有 KaTeX/Syntax 检查覆盖（存在公开教材时）；
* 构建后的正式页面、主搜索索引、教材全文索引与公开教材一致，旧读本路径不再可达。

用法：`python3 -X utf8 tools/course-catalog/check_textbooks.py`
      默认先跑内置反例自检（保证缺字段/越权/无来源/坏标签会被发现）。
      构建后检查站点；CI、push-blog.sh、管理页体检都走这个入口。
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import yaml

from quality_gate import (
    candidate_bundle_sha256,
    validate_publication_gate,
    validate_quality,
)

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = 'course-manifest-v1'
TRANS_STATUS = {'not_started', 'draft', 'in_review', 'reviewed', 'approved', 'withdrawn'}
REVIEW_STATUS = {'not_reviewed', 'in_review', 'passed', 'failed', 'withdrawn', 'not_applicable'}
PUB_STATUS = {'not_published', 'published', 'withdrawn'}
RIGHT_STATUS = {'UNKNOWN', 'PENDING', 'ALLOWED', 'RESTRICTED', 'DENIED'}
SHA_RE = re.compile(r'^[0-9a-f]{64}$')
ALLOWED_ADDITIONS = {'证明补全', '推导补充', '译者注'}
BANNED_ADDITION_WORDS = ('补充', '拓展', '扩展', '原创', '自编', '课堂', '另一种证法')
# 高信号词直接扫正文：这些词不应以普通标题、粗体等方式绕过 reader-block 标签。
BANNED_PHRASES = (
    '补充算例', '补充例题', '补充推导', '原创习题', '自编习题',
    '本站原创', '本站补写', '本站补充', '课堂补充', '另一种证法',
)
# Goldmark 默认 renderer.unsafe=false：YAML 正文里的原始 HTML 会被静默丢弃，
# 连 <sup> 脚注标记都不会出现在页面。脚注/强调等一律用 Markdown 语法。
RAW_HTML_TAG_RE = re.compile(
    r'</?(?:sup|sub|span|div|table|thead|tbody|tr|td|th|br|p|details|summary|'
    r'img|ul|ol|li|section|figure|figcaption|strong|em|a)\b[^>]*>',
    re.IGNORECASE,
)
class UniqueKeyLoader(yaml.SafeLoader):
    """PyYAML 默认静默覆盖重复键；清单里重复键必须当成损坏。"""


def _construct_mapping(loader, node, deep=False):
    loader.flatten_mapping(node)
    mapping = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if key in mapping:
            raise yaml.constructor.ConstructorError(
                None, None, f'duplicate mapping key: {key!r}', key_node.start_mark
            )
        mapping[key] = loader.construct_object(value_node, deep=deep)
    return mapping


UniqueKeyLoader.add_constructor(
    yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _construct_mapping
)


def load_yaml(path: Path):
    return yaml.load(path.read_text(encoding='utf-8'), Loader=UniqueKeyLoader)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as fh:
        for block in iter(lambda: fh.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def short_quote_args(text: str) -> list[str]:
    """从短代码参数里取带引号的字符串；只用于标签/来源这类可预期参数。"""
    out = []
    for m in re.finditer(r'"([^"]*)"|\'([^\']*)\'', text):
        out.append(m.group(1) if m.group(1) is not None else m.group(2))
    return out


def count_reader_exercises(body: str) -> int:
    """与 book-home.html、scan_provenance 同一口径：Hugo 允许 {{< 与名称间有任意空白。"""
    return len(re.findall(r'\{\{<\s*reader-exercise\b', body))


def _archived_batch_baseline(root: Path, reader_id: str, evidence_path: Path):
    """Resolve a non-first batch's baseline from the immutable review archive.

    The candidate evidence's own baseline declaration is never trusted on its
    own: a prior ``course-quality-v2`` document must exist in the repository's
    review archive and its content fingerprint must be recomputable from its
    own chapter bindings. Returns (fingerprint, chapter_digests, archive_path).
    """
    try:
        evidence = yaml.safe_load(evidence_path.read_text(encoding='utf-8')) or {}
    except Exception:
        return None, None, None
    if not isinstance(evidence, dict):
        return None, None, None
    scope = evidence.get('publication_scope')
    if not isinstance(scope, dict) or scope.get('mode') != 'batch':
        return None, None, None
    declared = scope.get('baseline_content_fingerprint')
    if declared is None:
        return None, None, None
    if not isinstance(declared, str) or not SHA_RE.fullmatch(declared):
        return None, None, None
    reviews_root = root / 'docs' / 'course-collection' / 'reviews'
    matches: list[tuple[Path, dict]] = []
    if reviews_root.is_dir():
        for path in sorted(reviews_root.rglob('*.yaml')):
            if path.resolve() == evidence_path.resolve():
                continue
            try:
                prior = yaml.safe_load(path.read_text(encoding='utf-8')) or {}
            except Exception:
                continue
            if not isinstance(prior, dict):
                continue
            if prior.get('schema') != 'course-quality-v2':
                continue
            if prior.get('reader_id') != reader_id or prior.get('course_id') != evidence.get('course_id'):
                continue
            if prior.get('content_fingerprint') != declared:
                continue
            recomputed = candidate_bundle_sha256({**prior, 'schema': 'course-quality-v2'})
            if recomputed != declared:
                continue
            matches.append((path, prior))
    if not matches:
        return None, None, None
    chapter_maps = [
        {
            str(chapter_id): str(chapter.get('chapter_content_sha256'))
            for chapter_id, chapter in (prior.get('chapters') or {}).items()
            if isinstance(chapter, dict) and chapter.get('chapter_content_sha256')
        }
        for _, prior in matches
    ]
    if any(mapping != chapter_maps[0] for mapping in chapter_maps[1:]):
        return None, None, None
    return declared, chapter_maps[0], matches[0][0]


def scan_provenance(body: str) -> list[str]:
    errs: list[str] = []
    # reader-block 的第二个位置参数是中文标签。
    for m in re.finditer(r'\{\{<\s*reader-block\s+(.*?)>\}\}', body, re.S):
        args = short_quote_args(m.group(1))
        if len(args) < 2:
            continue
        label = args[1].strip()
        if label in ALLOWED_ADDITIONS:
            continue
        if any(w in label for w in BANNED_ADDITION_WORDS) or label in {'补充'}:
            errs.append(f'reader-block 使用旧标准或未允许的补充标签「{label}」')
    # 防止绕过 reader-block：直接出现在标题、粗体、正文里的旧词。
    for phrase in BANNED_PHRASES:
        if phrase in body:
            errs.append(f'出现旧标准或禁止的补充/习题标记「{phrase}」')
    # 原文习题必须有来源；只有三类新增可以使用 reader-block。
    for m in re.finditer(r'\{\{<\s*reader-exercise\b(.*?)>\}\}', body, re.S):
        argstr = m.group(1)
        n = re.search(r'\bsource\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', argstr)
        source = (n.group(1) if n and n.group(1) is not None else n.group(2) if n else '')
        if not source:
            pos = short_quote_args(argstr)
            source = pos[0] if pos else ''
        source = source.strip()
        if not source:
            errs.append('reader-exercise 缺少来源（需要 source="…"）')
        elif any(w in source for w in ('原创', '自编', '本站')):
            errs.append(f'习题来源不能是本站原创/自编：{source!r}')
    # 原始 HTML 在 Goldmark 安全模式下会被丢掉（例如脚注 <sup> 消失）；只扫正文，
    # 跳过 fenced code 与行内 code，避免把代码里的泛型/比较写法误报为 HTML。
    outside_code = re.sub(r'(?ms)^(```|~~~).*?^\1\s*$', '', body)
    outside_code = re.sub(r'`[^`\n]*`', '', outside_code)
    for m in RAW_HTML_TAG_RE.finditer(outside_code):
        errs.append(f'公开正文含原始 HTML 标签 {m.group(0)!r}，Goldmark 会丢弃；请改用 Markdown')
    # CommonMark 的右翼定界规则：闭 ** 前是标点（如中文冒号、右括号、感叹号）且后接
    # 汉字/字母时不会解析成粗体，页面会显示字面 **（数学/代码区之外的粗体片段检查）。
    for line in outside_code.splitlines():
        for m in re.finditer(r'\*\*([^\n*]+?)\*\*', line):
            inner = m.group(1)
            nxt = line[m.end():m.end() + 1]
            if not inner or not nxt or nxt.isspace():
                continue
            if (unicodedata.category(inner[-1])[0] in 'PS'
                    and unicodedata.category(nxt)[0] not in 'PS'):
                sample = line[max(0, m.start() - 8):m.end() + 4]
                errs.append(f'公开正文粗体闭标记后紧跟文字，Goldmark 会按字面输出：…{sample}…')
    return errs


def _status_errors(value, allowed, text, errors):
    if value not in allowed:
        errors.append(f'{text} 状态不合法：{value!r}（允许：{", ".join(sorted(allowed))}）')


def validate_manifest(manifest, stem: str, known_courses: dict, root: Path, reader_courses: dict | None = None):
    errors: list[str] = []
    warnings: list[str] = []
    if not isinstance(manifest, dict):
        return ['manifest 顶层必须是映射'], warnings, {}
    if manifest.get('schema') != SCHEMA:
        errors.append(f'schema 必须是 {SCHEMA}')
    cid = manifest.get('course_id')
    expected_course = reader_courses.get(stem) if reader_courses is not None else stem
    if cid != expected_course:
        errors.append(
            f'course_id {cid!r} 与课程目录中读本 {stem} 所属的课程 {expected_course!r} 不一致'
        )
    if cid not in known_courses:
        errors.append(f'course_id {cid!r} 不在 data/course-catalog.yaml')
    for field in ('course', 'edition', 'sources', 'chapters'):
        if not manifest.get(field):
            errors.append(f'缺少字段 {field}')
    course = manifest.get('course') if isinstance(manifest.get('course'), dict) else {}
    for field in ('title', 'title_zh', 'institution', 'code', 'term', 'instructors'):
        if not course.get(field):
            errors.append(f'course.{field} 缺失')
    sources = manifest.get('sources') if isinstance(manifest.get('sources'), list) else []
    chapters = manifest.get('chapters') if isinstance(manifest.get('chapters'), list) else []
    smap = {}
    for i, source in enumerate(sources):
        if not isinstance(source, dict):
            errors.append(f'sources[{i}] 不是映射')
            continue
        sid = source.get('id')
        if not sid:
            errors.append(f'sources[{i}] 缺少 id')
            continue
        if sid in smap:
            errors.append(f'来源 id 重复：{sid}')
        smap[sid] = source
        for field in ('title', 'authors', 'edition', 'publication_date', 'accessed_at',
                      'official_url', 'file_name', 'sha256', 'rights'):
            if field not in source or source.get(field) in (None, '', []):
                errors.append(f'来源 {sid} 缺少 {field}')
        sha = str(source.get('sha256', '')).lower()
        if not SHA_RE.fullmatch(sha):
            errors.append(f'来源 {sid} 的 sha256 不是 64 位十六进制')
        nbytes = source.get('bytes')
        if not isinstance(nbytes, int) or nbytes <= 0:
            errors.append(f'来源 {sid} 的 bytes 应为正整数')
        local = source.get('local_archive')
        if local:
            p = (root / str(local)).resolve()
            if not p.exists():
                warnings.append(f'来源归档不在本机（CI 正常跳过）：{local}')
            else:
                try:
                    got = sha256_file(p)
                    size = p.stat().st_size
                    if got != sha:
                        errors.append(f'来源 {sid} 的 SHA-256 不匹配：{local}')
                    if isinstance(nbytes, int) and size != nbytes:
                        errors.append(f'来源 {sid} 的 bytes 不匹配：{local} 实际 {size}')
                except OSError as exc:
                    errors.append(f'无法读取来源归档 {local}: {exc}')
        else:
            errors.append(f'来源 {sid} 缺少 local_archive（过程区路径）')
        rights = source.get('rights')
        if not isinstance(rights, dict):
            errors.append(f'来源 {sid} 缺少 rights 映射')
            continue
        for field in ('license', 'evidence_url', 'evidence_note', 'reviewed_by', 'reviewed_at'):
            if not rights.get(field):
                errors.append(f'来源 {sid} 的 rights.{field} 缺失')
        for field in ('private_use', 'translation', 'public_distribution'):
            _status_errors(rights.get(field), RIGHT_STATUS, f'来源 {sid} 的 rights.{field}', errors)
    ids = set()
    numbers: dict[str, list[int]] = {}
    for i, ch in enumerate(chapters):
        if not isinstance(ch, dict):
            errors.append(f'chapters[{i}] 不是映射')
            continue
        chid = ch.get('id')
        if not chid:
            errors.append(f'chapters[{i}] 缺少 id')
            continue
        if chid in ids:
            errors.append(f'章节 id 重复：{chid}')
        ids.add(chid)
        for field in ('original_number', 'original_title', 'source_id'):
            if not ch.get(field):
                errors.append(f'章节 {chid} 缺少 {field}')
        sid = ch.get('source_id')
        src = smap.get(sid)
        if not sid or src is None:
            errors.append(f'章节 {chid} 引用了不存在的来源 {sid!r}')
        tr = ch.get('translation') if isinstance(ch.get('translation'), dict) else {}
        rv = ch.get('review') if isinstance(ch.get('review'), dict) else {}
        pub = ch.get('publication') if isinstance(ch.get('publication'), dict) else {}
        ts, ps = tr.get('status'), pub.get('status')
        _status_errors(ts, TRANS_STATUS, f'章节 {chid} 的 translation.status', errors)
        for field in ('fidelity', 'mathematics', 'language'):
            _status_errors(rv.get(field), REVIEW_STATUS, f'章节 {chid} 的 review.{field}', errors)
        _status_errors(ps, PUB_STATUS, f'章节 {chid} 的 publication.status', errors)
        sha = tr.get('manuscript_sha256')
        if ts in {'in_review', 'reviewed', 'approved'} and not (isinstance(sha, str) and SHA_RE.fullmatch(sha)):
            errors.append(f'章节 {chid} 处于 {ts}，必须绑定 64 位 translation.manuscript_sha256')
        rights = src.get('rights', {}) if isinstance(src, dict) else {}
        if ts not in {'not_started', 'withdrawn'} and rights.get('translation') != 'ALLOWED':
            errors.append(f'章节 {chid} 尚无翻译许可（rights.translation={rights.get("translation")!r}）')
        passed = all(rv.get(f) in {'passed', 'not_applicable'} for f in ('fidelity', 'mathematics', 'language'))
        if ts == 'approved' and not passed:
            errors.append(f'章节 {chid} 标 approved，但三个复核方向未全部通过')
        if ps == 'published':
            if ts != 'approved':
                errors.append(f'章节 {chid} 标 published，但 translation.status 不是 approved')
            if not passed:
                errors.append(f'章节 {chid} 标 published，但复核未通过')
            if rights.get('public_distribution') != 'ALLOWED':
                errors.append(f'章节 {chid} 标 published，但 public_distribution={rights.get("public_distribution")!r}')
        if ts == 'withdrawn' and ps == 'published':
            errors.append(f'章节 {chid} 已 withdrawn 却仍是 published')
        if ts not in {'not_started', 'withdrawn'} and rights.get('translation') != 'ALLOWED':
            errors.append(f'章节 {chid} 尚未允许翻译，不能进入 {ts}')
        kind = ch.get('kind') or 'chapter'
        m = re.match(r'^(?:Session |Problem Set )?(\d+)$', str(ch.get('original_number', '')).strip())
        if m:
            numbers.setdefault(kind, []).append(int(m.group(1)))
    for kind, nums in numbers.items():
        if nums != sorted(nums) or len(nums) != len(set(nums)):
            errors.append(f'{kind} 顺序或编号异常：{nums}')
    legacy = manifest.get('legacy') or {}
    if legacy and not isinstance(legacy, dict):
        errors.append('legacy 必须是映射')
    for p in (legacy.get('paths') or []):
        if not isinstance(p, str) or not p.startswith('/courses/'):
            errors.append(f'legacy.paths 条目不合法：{p!r}')
    return errors, warnings, {'sources': smap, 'chapters': {ch.get('id'): ch for ch in chapters if isinstance(ch, dict)}}


def audit(root: Path, *, check_site: bool = True, check_math: bool = True):
    errors: list[str] = []
    warnings: list[str] = []
    notes: list[str] = []
    manifest_dir = root / 'docs' / 'course-collection' / 'manifests'
    data_dir = root / 'data' / 'textbooks'
    catalog_path = root / 'data' / 'course-catalog.yaml'
    if not catalog_path.exists():
        return [f'找不到 {catalog_path}'], warnings, notes
    try:
        catalog = load_yaml(catalog_path) or {}
    except Exception as exc:
        return [f'读取课程目录失败：{exc}'], warnings, notes
    known_courses = {c.get('id'): c for c in (catalog.get('courses') or []) if isinstance(c, dict)}
    readers: dict[str, tuple[dict, dict]] = {}
    for course in catalog.get('courses') or []:
        if not isinstance(course, dict):
            continue
        for resource in course.get('resources') or []:
            if isinstance(resource, dict) and resource.get('kind') == 'reader' and resource.get('reader'):
                readers[str(resource['reader'])] = (course, resource)
    reader_courses = {rid: owner[0].get('id') for rid, owner in readers.items()}
    published_readers = {
        rid for rid, (course, resource) in readers.items()
        if course.get('status') == 'published' and resource.get('status') == 'published'
    }
    manifests = {}
    infos = {}
    mfiles = sorted(p for p in manifest_dir.glob('*.yaml') if p.name != 'README.yaml')
    if not mfiles and published_readers:
        errors.append('没有找到任何课程 manifest')
    for p in mfiles:
        if p.stem not in readers:
            errors.append(f'{p.name}: 未在课程目录中登记为读本（reader id）')
            continue
        if p.stem not in published_readers:
            continue
        try:
            m = load_yaml(p)
        except Exception as exc:
            errors.append(f'{p.name}: YAML 读取失败：{exc}')
            continue
        e, w, info = validate_manifest(m, p.stem, known_courses, root, reader_courses)
        errors += [f'{p.name}: {x}' for x in e]
        warnings += [f'{p.name}: {x}' for x in w]
        if isinstance(m, dict):
            manifests[p.stem] = m
            infos[p.stem] = info
    for rid in sorted(published_readers):
        if not (manifest_dir / f'{rid}.yaml').is_file():
            errors.append(f'{rid}: 已发布读本缺少章节清单 docs/course-collection/manifests/{rid}.yaml')
        if not (data_dir / f'{rid}.yaml').is_file():
            errors.append(f'{rid}: 已发布读本缺少公开正文 data/textbooks/{rid}.yaml')
    # ---- data/textbooks ----
    data_books: dict[str, dict] = {}
    data_chapters: list[dict] = []
    if data_dir.exists():
        for p in sorted(data_dir.glob('*.yaml')):
            cid = p.stem
            try:
                book = load_yaml(p)
            except Exception as exc:
                errors.append(f'{p.name}: YAML 读取失败：{exc}')
                continue
            if not isinstance(book, dict):
                errors.append(f'{p.name}: 顶层必须是映射')
                continue
            if cid not in readers:
                errors.append(f'{p.name}: 未在课程目录中登记为读本资源（reader id）')
                continue
            if cid not in published_readers:
                errors.append(f'{p.name}: 对应课程或读本资源不是 published，不能存在公开正文')
                continue
            if cid not in manifests:
                errors.append(f'{p.name}: 没有同名读本 manifest')
                continue
            if not isinstance(book.get('name'), str) or not book.get('name'):
                errors.append(f'{p.name}: 缺少 name')
            if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(book.get('published', ''))):
                errors.append(f'{p.name}: published 应为 YYYY-MM-DD')
            chs = book.get('chapters')
            if not isinstance(chs, list) or not chs:
                errors.append(f'{p.name}: 没有 chapters')
                continue
            data_books[cid] = book
            owner_course, owner_resource = readers[cid]
            is_primary = bool(owner_resource.get('primary'))
            base = f'/courses/{owner_course.get("id")}/'
            if not is_primary:
                base = f'/courses/{owner_course.get("id")}/read/{cid}/'
            section_title = owner_course.get('title') or ''
            mch = infos.get(cid, {}).get('chapters', {})
            seen_mid = set()
            seen_slug = set()
            for i, ch in enumerate(chs):
                if not isinstance(ch, dict):
                    errors.append(f'{p.name}: chapters[{i}] 不是映射')
                    continue
                label = f'{cid}/{ch.get("slug") or i}'
                chapter_status = ch.get('status', 'published')
                if chapter_status not in {'draft', 'reviewing', 'published'}:
                    errors.append(f'{label}: status 应为 draft / reviewing / published，当前 {chapter_status!r}')
                    continue
                if chapter_status != 'published':
                    # 审阅中的章节只存在本地文件，不进入公开页面/搜索；清单状态由下面已发布核对拦住。
                    for field in ('slug', 'title'):
                        if not isinstance(ch.get(field), str) or not ch.get(field).strip():
                            errors.append(f'{label}: 未发布章节也必须有非空 {field}')
                    continue
                mid = ch.get('manifest_id')
                if not mid:
                    errors.append(f'{label}: 缺少 manifest_id（不能与 manifest 章节对应）')
                    continue
                if mid in seen_mid:
                    errors.append(f'{label}: manifest_id 重复：{mid}')
                seen_mid.add(mid)
                mc = mch.get(mid)
                if not mc:
                    errors.append(f'{label}: manifest_id {mid!r} 不在 {cid}.yaml')
                    continue
                tr = mc.get('translation') or {}
                rv = mc.get('review') or {}
                pub = mc.get('publication') or {}
                if pub.get('status') != 'published' or tr.get('status') != 'approved':
                    errors.append(f'{label}: {mid} 未 approved/published，不能写入公开教材')
                if not all(rv.get(f) in {'passed', 'not_applicable'} for f in ('fidelity', 'mathematics', 'language')):
                    errors.append(f'{label}: {mid} 复核未通过，不能写入公开教材')
                src = infos.get(cid, {}).get('sources', {}).get(mc.get('source_id'), {})
                if (src.get('rights') or {}).get('public_distribution') != 'ALLOWED':
                    errors.append(f'{label}: {mid} 的来源没有 public_distribution 许可')
                for field in ('slug', 'title', 'description'):
                    if not isinstance(ch.get(field), str) or not ch.get(field).strip():
                        errors.append(f'{label}: 缺少非空 {field}')
                slug = ch.get('slug')
                if isinstance(slug, str):
                    if slug in seen_slug:
                        errors.append(f'{label}: slug 重复：{slug}')
                    seen_slug.add(slug)
                    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', slug):
                        errors.append(f'{label}: slug 应只用小写字母、数字和连字符')
                body = ch.get('body')
                if body is None:
                    chapter_path = root / 'course-chapters' / cid / f'{slug}.md'
                    if chapter_path.is_file():
                        body = chapter_path.read_bytes().decode('utf-8')
                    else:
                        errors.append(f'{label}: 缺少章节正文 course-chapters/{cid}/{slug}.md')
                        body = ''
                elif not isinstance(body, str):
                    errors.append(f'{label}: 章节正文 body 应为文本')
                    body = ''
                if not body.strip():
                    errors.append(f'{label}: 缺少非空章节正文')
                if isinstance(body, str):
                    for x in scan_provenance(body):
                        errors.append(f'{label}: {x}')
                    body_sha = hashlib.sha256(body.encode('utf-8')).hexdigest()
                    if tr.get('manuscript_sha256') != body_sha:
                        errors.append(
                            f'{label}: 公开正文 SHA-256 与 manifest 绑定的审校稿不一致'
                            f'（当前 {body_sha[:12]}…，manifest {str(tr.get("manuscript_sha256"))[:12]}…）'
                        )
                data_chapters.append({
                    'course_id': owner_course.get('id'), 'reader_id': cid,
                    'base': base, 'slug': slug, 'title': ch.get('title'),
                    'manifest_id': mid, 'body': body,
                    'section': section_title,
                })
            # manifest 里标记已发布的章节必须全部出现在公开教材里
            for mid, mc in mch.items():
                if (mc.get('publication') or {}).get('status') == 'published' and mid not in seen_mid:
                    errors.append(f'{cid}.yaml: {mid} 已 published，但 data/textbooks/{cid}.yaml 中没有该章')
            # 防重复上架/错配：公开正文中的 manifest_id 必须来自本课
    # ---- ITERLIGHT 2.7 课程质量证据 / 旧版兼容基线 ----
    # 公开正文逐章哈希已在上方验证与 manifest 绑定一致。旧课程只有在正文仍等于
    # legacy 基线时才能沿用兼容；任何新正文或改动过的旧正文都必须有 course-quality-v2 与可信政策证据。
    for cid, m in manifests.items():
        hashes = {
            c['manifest_id']: hashlib.sha256(c['body'].encode('utf-8')).hexdigest()
            for c in data_chapters if c['reader_id'] == cid
        }
        if hashes:
            # 有已发布章节：执行完整发布门禁（含技术检查证据与试点批准）。
            baseline_fp = None
            baseline_chapters = None
            if m.get('quality_evidence'):
                qpath = (root / str(m['quality_evidence'])).resolve()
                try:
                    qpath.relative_to(root.resolve())
                except Exception:
                    qpath = Path('__outside_repo__')
                if qpath.is_file():
                    baseline_fp, baseline_chapters, _ = _archived_batch_baseline(
                        root, cid, qpath
                    )
            q_errors, q_warnings, q_notes = validate_publication_gate(
                root, m, cid, hashes, require_publish_ready=True,
                baseline_content_fingerprint=baseline_fp,
                baseline_chapter_content_sha256=baseline_chapters,
            )
        elif m.get('quality_evidence'):
            # 全是草稿/审阅中：只校验候选证据结构，不要求技术检查或所有者批准。
            q_errors, q_warnings, q_notes = validate_quality(
                root, m, cid, chapter_hashes={}, require_publish_ready=False
            )
        else:
            q_errors, q_warnings, q_notes = [], [], []
        errors += [f'{cid}.yaml: {x}' for x in q_errors]
        warnings += [f'{cid}.yaml: {x}' for x in q_warnings]
        notes += q_notes
    # ---- public data / index ----
    old_paths = []
    for cid, m in manifests.items():
        for path in ((m.get('legacy') or {}).get('paths') or []):
            old_paths.append(path)
    if check_site:
        public = root / 'public'
        index_path = public / 'index.json'
        search_html = public / 'search' / 'index.html'
        if not index_path.exists():
            errors.append('缺少 public/index.json；请先执行生产构建')
        if not search_html.exists():
            errors.append('缺少 public/search/index.html；请先执行生产构建')
        if index_path.exists() and search_html.exists():
            try:
                main = json.loads(index_path.read_text(encoding='utf-8'))
            except Exception as exc:
                errors.append(f'public/index.json 解析失败：{exc}')
                main = []
            html = search_html.read_text(encoding='utf-8')
            m = re.search(r'data-books-index=["\']?([^"\'>\s]+)', html)
            book_file = None
            if m:
                book_file = public / 'search' / Path(m.group(1)).name
            if not book_file or not book_file.exists():
                hits = list((public / 'search').glob('textbooks-reader.*.json'))
                if len(hits) == 1:
                    book_file = hits[0]
            if not book_file or not book_file.exists():
                errors.append('构建产物没有教材全文索引 search/textbooks-reader.*.json')
                books = []
            else:
                try:
                    books = json.loads(book_file.read_text(encoding='utf-8'))
                except Exception as exc:
                    errors.append(f'{book_file.name} 解析失败：{exc}')
                    books = []
            def canonical(u: str) -> str:
                i = str(u).find('/courses/')
                return str(u)[i:] if i >= 0 else str(u)
            expected = {f'{c["base"]}{c["slug"]}/' for c in data_chapters}
            got_books = [canonical(p.get('permalink', '')) for p in books if isinstance(p, dict)]
            if set(got_books) != expected:
                missing = sorted(expected - set(got_books))
                extra = sorted(set(got_books) - expected)
                if missing:
                    errors.append('教材全文索引缺少：' + ', '.join(missing[:8]) + ('…' if len(missing) > 8 else ''))
                if extra:
                    errors.append('教材全文索引含未批准页面：' + ', '.join(extra[:8]) + ('…' if len(extra) > 8 else ''))
            if len(got_books) != len(set(got_books)):
                errors.append('教材全文索引存在重复页面')
            main_by = {}
            for item in main:
                if isinstance(item, dict):
                    main_by.setdefault(canonical(item.get('permalink', '')), item)
            for c in data_chapters:
                suffix = f'{c["base"]}{c["slug"]}/'
                page = public / c['base'].lstrip('/') / c['slug'] / 'index.html'
                if not page.exists():
                    errors.append(f'缺少正式页面：{suffix}')
                else:
                    page_html = page.read_text(encoding='utf-8')
                    expected_exercises = count_reader_exercises(c['body'])
                    exercise_re = r'class=(?:"reading-exercise"|reading-exercise)(?=[\s>])'
                    rendered_exercises = len(re.findall(exercise_re, page_html))
                    if rendered_exercises != expected_exercises:
                        errors.append(
                            f'{suffix}: 正式页面练习数与公开正文不一致（页面 {rendered_exercises}，'
                            f'正文 {expected_exercises}）'
                        )
                    if expected_exercises:
                        required = {
                            'data-practice-index': '练习编号',
                            'practice-answer': '折叠解答',
                            'data-practice-mark': '自评按钮',
                            'studyPractice': '随堂实践面板',
                            'js/reader-practice.min.': '随堂实践脚本',
                        }
                        for needle, label in required.items():
                            if needle not in page_html:
                                errors.append(f'{suffix}: 正文有练习但缺少{label}（{needle}）')
                    elif re.search(r'id=(?:"studyPractice"|studyPractice)(?=[\s>])', page_html):
                        errors.append(f'{suffix}: 正文无练习却输出随堂实践面板')
                    # 课程页明确不接入讨论：Blog 手记仍可使用 Giscus，但读本
                    # 不得再输出讨论锚点、评论区容器或第三方评论脚本。
                    for forbidden, label in {
                        'reader-discussion': '课程讨论区',
                        'giscus-wrapper': 'Giscus 评论区',
                        'giscus.app/client.js': 'Giscus 脚本',
                        'id="discussion"': '讨论锚点',
                    }.items():
                        if forbidden in page_html:
                            errors.append(f'{suffix}: 课程讨论已停用，页面却仍含{label}（{forbidden}）')
                if suffix not in main_by:
                    errors.append(f'主搜索索引缺少公开教材章节：{suffix}')
                else:
                    sec = main_by[suffix].get('section')
                    if not sec or sec == '课程目录':
                        errors.append(f'主搜索索引的章节归属无效：{suffix} → {sec!r}')
            for old in old_paths:
                if old in main_by or (public / old.lstrip('/') / 'index.html').exists():
                    errors.append(f'已下架旧读本路径仍可达：{old}')
            notes.append(f'站点核对：教材 {len(data_books)} 本，公开章节 {len(data_chapters)}，旧路径 {len(old_paths)}')
    # ---- math through the existing checkers ----
    if check_math:
        if not data_chapters:
            notes.append('数学检查：data/textbooks 暂无公开教材，跳过（尚无对象）')
        else:
            with tempfile.TemporaryDirectory(prefix='course-textbook-math-') as td:
                by_book: dict[str, list[dict]] = {}
                for c in data_chapters:
                    by_book.setdefault(c['reader_id'], []).append(c)
                node = 'node'
                for cid, chs in by_book.items():
                    tmp = Path(td) / f'{cid}.md'
                    pieces = []
                    for c in chs:
                        pieces.append(f'<!-- {cid} / {c["manifest_id"]} / {c["slug"]} -->\n\n{c["body"]}')
                    tmp.write_text('\n\n'.join(pieces) + '\n', encoding='utf-8')
                    for script, label in [('check-math-syntax.mjs', '公式内容预检'),
                                          ('check-math-katex.mjs', '公式真检')]:
                        try:
                            r = subprocess.run(
                                [node, f'scripts/{script}', str(tmp)],
                                cwd=str(root), capture_output=True, text=True, encoding='utf-8',
                                timeout=600,
                            )
                        except Exception as exc:
                            errors.append(f'{cid} {label} 无法运行：{exc}')
                            continue
                        if r.returncode != 0:
                            errors.append(f'{cid} {label} 未通过（输出见下）')
                            print((r.stdout or '') + (r.stderr or ''))
                        elif '跳过公式真检' in (r.stdout or ''):
                            errors.append(f'{cid} {label} 跳过（诊断工具未运行，不能视为通过）')
                        else:
                            tail = [line for line in (r.stdout or '').splitlines() if line.strip()]
                            if tail:
                                notes.append(f'{cid} {label}：{tail[-1].strip()}')
    notes.insert(0, f'清单 {len(manifests)} 份，来源 {sum(len(i.get("sources", {})) for i in infos.values())} 份，'
                    f'章节/单元 {sum(len(i.get("chapters", {})) for i in infos.values())} 条')
    return errors, warnings, notes


def _fixture():
    source = {
        'id': 'demo-src', 'title': 'Demo Notes', 'authors': ['A. Author'],
        'edition': '1', 'publication_date': '2026-01-01', 'accessed_at': '2026-12-16',
        'official_url': 'https://example.org/demo.pdf', 'file_name': 'demo.pdf',
        'sha256': 'a' * 64, 'bytes': 1, 'local_archive': '../work/课程制作/demo/原始资料/demo.pdf',
        'rights': {
            'license': 'CC BY-NC-SA 4.0', 'evidence_url': 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
            'evidence_note': 'fixture', 'private_use': 'ALLOWED', 'translation': 'ALLOWED',
            'public_distribution': 'ALLOWED', 'reviewed_by': 'fixture', 'reviewed_at': '2026-12-16',
        },
    }
    manifest = {
        'schema': SCHEMA, 'course_id': 'demo',
        'course': {'title': 'Demo', 'title_zh': '演示课', 'institution': 'Test', 'code': 'DEMO 1',
                   'term': 'Test', 'instructors': ['A. Author']},
        'edition': 'demo', 'sources': [source],
        'chapters': [{
            'id': 'ch01', 'kind': 'chapter', 'original_number': '1', 'original_title': 'Demo chapter',
            'source_id': 'demo-src', 'pdf_pages': '1', 'printed_pages': '1',
            'translation': {'status': 'approved', 'manuscript_sha256': 'b' * 64},
            'review': {'fidelity': 'passed', 'mathematics': 'passed', 'language': 'passed'},
            'publication': {'status': 'published'},
        }],
    }
    data = {
        'name': '演示课', 'published': '2026-12-16', 'intro': 'fixture',
        'chapters': [{
            'manifest_id': 'ch01', 'slug': 'demo-chapter', 'title': '演示章节',
            'description': 'fixture', 'body': (
                '原文内容 $x^2$。\n\n'
                '{{< reader-block "Proof" "证明补全" "补全步骤" >}}\n补全内容。\n{{< /reader-block >}}\n\n'
                '{{< reader-exercise source="MIT 18.01SC Session 1 · Problem" >}}\n原题。\n'
                '<!-- solution -->\n原解答。\n{{< /reader-exercise >}}\n'
            ),
        }],
    }
    manifest['chapters'][0]['translation']['manuscript_sha256'] = hashlib.sha256(
        data['chapters'][0]['body'].encode('utf-8')
    ).hexdigest()
    return manifest, data


def run_self_tests() -> bool:
    """用临时文件树确认四类反例会被挡住。"""
    cases = []
    original_body_sha = hashlib.sha256(
        _fixture()[1]['chapters'][0]['body'].encode('utf-8')
    ).hexdigest()
    def run_case(name, manifest, data, expect):
        with tempfile.TemporaryDirectory(prefix='course-textbook-selftest-') as td:
            root = Path(td)
            (root / 'data').mkdir(); (root / 'docs' / 'course-collection' / 'manifests').mkdir(parents=True)
            (root / 'data' / 'course-catalog.yaml').write_text(
                yaml.safe_dump({
                    'schema_version': 2,
                    'meta': {'title': '课程', 'intro': 'fixture', 'updated': '2026-12-16'},
                    'subjects': [{'id': 'statistics', 'name': '统计学'}],
                    'courses': [{
                        'id': 'demo', 'title': '演示课', 'subject': 'statistics', 'intro': 'fixture',
                        'status': 'published',
                        'resource_groups': [{'id': 'main', 'title': '主要学习资源'}],
                        'resources': [{
                            'id': 'demo-notes', 'group': 'main', 'kind': 'reader',
                            'title': '演示读本', 'description': 'fixture', 'status': 'published',
                            'reader': 'demo', 'primary': True,
                        }],
                    }],
                }, allow_unicode=True, sort_keys=False), encoding='utf-8')
            (root / 'docs' / 'course-collection' / 'manifests' / 'demo.yaml').write_text(
                yaml.safe_dump(manifest, allow_unicode=True, sort_keys=False), encoding='utf-8')
            (root / 'docs' / 'course-collection' / 'legacy-publication-baseline.yaml').write_text(
                yaml.safe_dump({
                    'schema': 'course-legacy-publication-baseline-v1',
                    'captured_at': '2026-12-23',
                    'readers': {'demo': {'ch01': original_body_sha}},
                }, allow_unicode=True, sort_keys=False), encoding='utf-8')
            (root / 'data' / 'textbooks').mkdir()
            (root / 'data' / 'textbooks' / 'demo.yaml').write_text(
                yaml.safe_dump(data, allow_unicode=True, sort_keys=False), encoding='utf-8')
            errs, _, _ = audit(root, check_site=False, check_math=False)
            if expect == 'pass':
                ok = not errs
            else:
                ok = any(expect in e for e in errs)
            cases.append((name, ok, errs))

    def mk():
        m, d = _fixture()
        return copy.deepcopy(m), copy.deepcopy(d)

    m, d = mk(); run_case('合规样例通过', m, d, 'pass')
    m, d = mk(); m['sources'][0]['rights']['public_distribution'] = 'UNKNOWN'
    run_case('未授权公开阻断', m, d, 'public_distribution')
    m, d = mk(); m['chapters'][0]['translation']['status'] = 'draft'
    run_case('草稿不能公开', m, d, 'approved/published')
    m, d = mk(); d['chapters'][0]['manifest_id'] = ''
    run_case('缺少 manifest_id 阻断', m, d, 'manifest_id')
    m, d = mk(); d['chapters'][0]['body'] += '\n未重新审校的改动。\n'
    run_case('正文改动未重新绑定审校阻断', m, d, 'SHA-256')
    m, d = mk(); d['chapters'][0]['body'] += '\n绕过新门禁的旧课改正文。\n'
    m['chapters'][0]['translation']['manuscript_sha256'] = hashlib.sha256(
        d['chapters'][0]['body'].encode('utf-8')
    ).hexdigest()
    run_case('旧课改正文且更新哈希仍被 2.7 门禁阻断', m, d, '旧基线')
    m, d = mk(); d['chapters'][0]['body'] += '\n{{< reader-block "Reasoning" "补充" "旧算例" >}}\n旧内容\n{{< /reader-block >}}\n'
    run_case('旧补充标签阻断', m, d, '补充标签')
    m, d = mk(); d['chapters'][0]['body'] = '{{< reader-exercise >}}\n题目\n<!-- solution -->\n答案\n{{< /reader-exercise >}}\n'
    run_case('无来源习题阻断', m, d, '缺少来源')
    m, d = mk(); d['chapters'][0]['body'] += '\n<sup>1</sup>原始 HTML 脚注标记。\n'
    m['chapters'][0]['translation']['manuscript_sha256'] = hashlib.sha256(
        d['chapters'][0]['body'].encode('utf-8')
    ).hexdigest()
    run_case('原始 HTML 会被 Goldmark 丢弃阻断', m, d, '原始 HTML')
    m, d = mk(); d['chapters'][0]['body'] += '\n**例：**紧跟汉字会让粗体退化成字面星号。\n'
    m['chapters'][0]['translation']['manuscript_sha256'] = hashlib.sha256(
        d['chapters'][0]['body'].encode('utf-8')
    ).hexdigest()
    run_case('紧跟汉字的闭粗体标记阻断', m, d, '粗体闭标记')
    spaced = (
        '{{< reader-exercise source="a" >}}题<!-- solution -->答{{< /reader-exercise >}}\n'
        '{{<reader-exercise source="b" >}}题<!-- solution -->答{{< /reader-exercise >}}\n'
        '{{<   reader-exercise source="c" >}}题<!-- solution -->答{{< /reader-exercise >}}\n'
    )
    cases.append(('练习短代码空白口径一致', count_reader_exercises(spaced) == 3, []))
    ok = all(ok for _, ok, _ in cases)
    for name, ok, errs in cases:
        print(f"  {'✓' if ok else '✗'} 自检：{name}" + ('' if ok else f' — {errs[:2]}'))
    return ok


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description='课程来源/章节清单与公开教材一致性检查')
    ap.add_argument('--self-test', action='store_true', help='只跑内置反例自检')
    ap.add_argument('--no-self-test', action='store_true', help='跳过内置反例自检')
    ap.add_argument('--no-site', action='store_true', help='只做静态检查（开发用）')
    ap.add_argument('--no-math', action='store_true', help='跳过公开教材公式检查（开发用）')
    args = ap.parse_args(argv)
    print('▸ 课程读本清单、内容与站点索引')
    if not args.no_self_test:
        if not run_self_tests():
            print('✗ 教材检查自检未通过；先修复检查器本身')
            return 1
        if args.self_test:
            return 0
    errors, warnings, notes = audit(ROOT, check_site=not args.no_site, check_math=not args.no_math)
    for x in notes:
        print('  · ' + x)
    for x in warnings[:20]:
        print('  ⚠ ' + x)
    if len(warnings) > 20:
        print(f'  ⚠ 另有 {len(warnings) - 20} 条警告')
    if errors:
        print(f'✗ 教材清单与发布检查未通过：{len(errors)} 项')
        for e in errors[:40]:
            print('  ✗ ' + e)
        if len(errors) > 40:
            print(f'  …另有 {len(errors) - 40} 项')
        return 1
    print('✓ 课程来源/章节清单、旧读本下架、公开数据与搜索索引一致')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
