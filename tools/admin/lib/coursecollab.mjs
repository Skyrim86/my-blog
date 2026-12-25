// CourseForge collaboration bridge for ITERLIGHT Studio.
// This module never reads or writes a second copy of course state: every read and
// every feedback write goes through the authoritative CourseForge CLI/schema.
import fs from 'node:fs';
import path from 'node:path';

import { run } from './exec.mjs';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COURSE_ID = /^[a-z][a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA256 = /^[0-9a-f]{64}$/;
const FEEDBACK_KINDS = new Set(['source', 'outline', 'sample', 'learning', 'correction', 'other']);
const TARGET_KINDS = new Map([
  ['source', new Set(['candidate', 'course'])],
  ['outline', new Set(['plan', 'course'])],
  ['sample', new Set(['chapter', 'plan'])],
  ['learning', new Set(['chapter', 'plan', 'course', 'build'])],
  ['correction', new Set(['chapter', 'plan', 'build', 'course'])],
  ['other', new Set(['course', 'candidate', 'plan', 'chapter', 'build'])],
]);
const ERROR_STATUS = new Map([
  ['COLLAB_TARGET_STALE', 409],
  ['COLLAB_TARGET_MISMATCH', 409],
  ['COLLAB_TARGET_NOT_FOUND', 404],
  ['COLLAB_TARGET_INVALID', 422],
  ['COLLAB_EXPECTED_HASH_REQUIRED', 400],
  ['COLLAB_FEEDBACK_QUOTE_REQUIRED', 400],
  ['COLLAB_FEEDBACK_TOO_LONG', 400],
  ['INVALID_FEEDBACK_KIND', 400],
  ['INVALID_COLLAB_TARGET', 400],
  ['INVALID_ID', 400],
  ['INVALID_DOCUMENT', 422],
  ['INVALID_YAML', 422],
  ['COLLAB_LOCK_TIMEOUT', 409],
  ['COLLAB_LOCK_FAILED', 503],
  ['COURSE_NOT_FOUND', 404],
  ['COURSEFORGE_NOT_FOUND', 503],
  ['COURSEFORGE_RUNTIME_MISSING', 503],
  ['LIBRARY_NOT_FOUND', 503],
  ['TASK_STALE', 409],
  ['TASK_BASE_MISMATCH', 409],
  ['TASK_ALREADY_COMPLETED', 409],
  ['TASK_ALREADY_SUBMITTED', 409],
  ['TASK_NOT_FOUND', 404],
  ['TASK_CONFLICT', 409],
  ['TASK_BRIEF_INCOMPLETE', 409],
  ['TASK_PLAN_NOT_CONFIRMED', 409],
  ['TASK_SCOPE_NOT_READY', 409],
  ['ISSUE_NOT_FOUND', 404],
  ['ISSUE_TARGET_STALE', 409],
  ['ISSUE_EVENT_ID_CONFLICT', 409],
  ['ISSUE_LOCK_TIMEOUT', 409],
  ['ISSUE_LOCK_FAILED', 503],
  ['BATCH_EXISTS', 409],
  ['BATCH_LOCK_TIMEOUT', 409],
  ['BATCH_LOCK_FAILED', 503],
  ['BATCH_PLAN_NOT_CONFIRMED', 409],
  ['BATCH_PLAN_REQUIRED', 409],
  ['BATCH_PLAN_INCOMPLETE', 409],
  ['BATCH_BASELINE_NOT_FOUND', 409],
  ['PUBLICATION_IDENTITY_CONFLICT', 409],
  ['PUBLICATION_IDENTITY_SOURCE_MISMATCH', 409],
  ['NOT_READY_TO_RELEASE', 409],
  ['BLOG_REPO_DIRTY', 409],
  ['BLOG_COURSE_EXISTS', 409],
  ['BLOG_PUBLIC_TARGET_MISSING', 409],
  ['BLOG_PUBLIC_MANIFEST_STALE', 409],
  ['BLOG_EXISTING_MANIFEST_STALE', 409],
  ['ALREADY_EXISTS', 409],
  ['INVALID_TITLE', 400],
  ['INVALID_ID', 400],
]);

export class CollaborationError extends Error {
  constructor(message, { code = 'COLLABORATION_ERROR', status = 400, hint = '' } = {}) {
    super(message);
    this.name = 'CollaborationError';
    this.code = code;
    this.status = status;
    this.hint = hint;
  }
}

function isDirectory(value) {
  try {
    return fs.statSync(value).isDirectory();
  } catch {
    return false;
  }
}

function isFile(value) {
  try {
    return fs.statSync(value).isFile();
  } catch {
    return false;
  }
}

export function resolveCourseForge({ repoRoot, env = process.env } = {}) {
  const root = path.resolve(repoRoot || process.cwd());
  const candidates = [
    env.COURSEFORGE_HOME,
    path.resolve(root, '..', '..', 'courseforge'),
    path.resolve(root, '..', 'courseforge'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (isFile(path.join(resolved, 'pyproject.toml')) && isDirectory(path.join(resolved, 'src', 'courseforge'))) {
      return resolved;
    }
  }
  throw new CollaborationError(
    '找不到 CourseForge 源码目录。请设置 COURSEFORGE_HOME，或把 courseforge 与 my-blog 放在同一项目父目录。',
    { code: 'COURSEFORGE_NOT_FOUND', status: 503 }
  );
}

export function resolveCourseLibrary(courseforge, { repoRoot, env = process.env } = {}) {
  const root = path.resolve(repoRoot || process.cwd());
  const candidates = [
    env.COURSEFORGE_LIBRARY,
    path.join(path.dirname(courseforge), 'courseforge-library'),
    path.resolve(root, '..', '..', 'courseforge-library'),
    path.resolve(root, '..', 'courseforge-library'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (isDirectory(path.join(resolved, 'courses'))) return resolved;
  }
  throw new CollaborationError(
    '找不到 CourseForge 真实课程库（需要包含 courses/）。请设置 COURSEFORGE_LIBRARY。',
    { code: 'LIBRARY_NOT_FOUND', status: 503 }
  );
}

function resolveInterpreter(courseforge, env = process.env) {
  const candidates = [
    env.COURSEFORGE_PYTHON,
    path.join(courseforge, '.venv', 'Scripts', 'python.exe'),
    path.join(courseforge, '.venv', 'bin', 'python'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (isFile(candidate)) return candidate;
  }
  throw new CollaborationError(
    '找不到 CourseForge 的 Python 环境（.venv）。请先按项目文档创建环境，或用 COURSEFORGE_PYTHON 指定解释器。',
    { code: 'COURSEFORGE_RUNTIME_MISSING', status: 503 }
  );
}

function parseError(output, exitCode) {
  const text = String(output || '').trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const coded = [...text.matchAll(/^([A-Z][A-Z0-9_]+):\s*(.+)$/gm)];
  if (coded.length) {
    const match = coded[coded.length - 1];
    const code = match[1];
    return new CollaborationError(match[2], {
      code,
      status: ERROR_STATUS.get(code) || 422,
      hint: lines.find((line) => line.startsWith('提示：')) || '',
    });
  }
  return new CollaborationError(
    lines.length ? lines[lines.length - 1] : `CourseForge 命令失败（exit ${exitCode}）。`,
    { code: 'COURSEFORGE_COMMAND_FAILED', status: 502 }
  );
}

export async function runCourseForge(args, { repoRoot, env = process.env, timeoutMs = 20000 } = {}) {
  const courseforge = resolveCourseForge({ repoRoot, env });
  const library = resolveCourseLibrary(courseforge, { repoRoot, env });
  const interpreter = resolveInterpreter(courseforge, env);
  const childEnv = { ...process.env, ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' };
  let result;
  try {
    result = await run(
      interpreter,
      ['-m', 'courseforge', '--library', library, ...args],
      { cwd: courseforge, env: childEnv, timeoutMs }
    );
  } catch (error) {
    throw new CollaborationError(`无法启动或等待 CourseForge：${error.message}`, {
      code: 'COURSEFORGE_RUNTIME_FAILED', status: 503,
    });
  }
  if (result.timedOut) {
    throw new CollaborationError('CourseForge 读取课程库超时；未确认写入，请稍后重试。', {
      code: 'COURSEFORGE_TIMEOUT', status: 504,
    });
  }
  if (result.code !== 0) {
    throw parseError(result.stderr || result.stdout, result.code);
  }
  return { courseforge, library, stdout: result.stdout };
}

export async function collaborationOverview({ repoRoot, env = process.env } = {}) {
  const { stdout, library } = await runCourseForge(['collab', 'overview', '--json'], { repoRoot, env });
  let payload;
  try {
    payload = JSON.parse(stdout);
  } catch {
    throw new CollaborationError('CourseForge 返回的课程库概览不是合法 JSON。', {
      code: 'COLLABORATION_INVALID_RESPONSE', status: 502,
    });
  }
  if (!payload || payload.ok !== true || !Array.isArray(payload.courses)) {
    throw new CollaborationError('CourseForge 返回的课程库概览缺少课程数组。', {
      code: 'COLLABORATION_INVALID_RESPONSE', status: 502,
    });
  }
  return { ...payload, library: payload.library || library };
}

function cleanText(value, name, maxLength) {
  if (typeof value !== 'string') {
    throw new CollaborationError(`${name} 必须是文本。`, { code: 'INVALID_COLLAB_REQUEST', status: 400 });
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new CollaborationError(`${name} 不能为空。`, { code: 'INVALID_COLLAB_REQUEST', status: 400 });
  }
  if (trimmed.length > maxLength) {
    throw new CollaborationError(`${name} 请控制在 ${maxLength} 字以内。`, { code: 'INVALID_COLLAB_REQUEST', status: 400 });
  }
  return trimmed;
}

export async function addCourseFeedback(input = {}, { repoRoot, env = process.env } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new CollaborationError('请求体必须是 JSON 对象。', {
      code: 'INVALID_COLLAB_REQUEST', status: 400,
    });
  }
  const courseId = cleanText(input.courseId, '课程 ID', 64);
  const kind = cleanText(input.kind, '反馈类型', 20);
  const targetKind = cleanText(input.targetKind, '目标类型', 20);
  const targetId = cleanText(input.targetId, '目标 ID', 128);
  const quote = cleanText(input.quote, '反馈原文', 4000);
  const expectedSha256 = cleanText(input.expectedSha256, '目标哈希', 64).toLowerCase();
  if (!COURSE_ID.test(courseId)) {
    throw new CollaborationError('课程 ID 不合法。', { code: 'INVALID_COLLAB_REQUEST', status: 400 });
  }
  if (!FEEDBACK_KINDS.has(kind)) {
    throw new CollaborationError('反馈类型不在允许范围内。', { code: 'INVALID_FEEDBACK_KIND', status: 400 });
  }
  if (!TARGET_KINDS.get(kind).has(targetKind)) {
    throw new CollaborationError(`“${kind}”反馈不能指向 ${targetKind}。`, {
      code: 'COLLAB_TARGET_MISMATCH', status: 409,
    });
  }
  if (targetKind === 'chapter' && !SLUG.test(targetId)) {
    throw new CollaborationError('章节 ID 不合法。', { code: 'COLLAB_TARGET_NOT_FOUND', status: 404 });
  }
  if (!SHA256.test(expectedSha256)) {
    throw new CollaborationError('请带上阅读时读到的目标 SHA-256，避免把反馈绑定到过期内容。', {
      code: 'COLLAB_EXPECTED_HASH_REQUIRED', status: 400,
    });
  }
  if (quote.includes('\0')) {
    throw new CollaborationError('反馈原文包含非法字符。', { code: 'INVALID_COLLAB_REQUEST', status: 400 });
  }
  const { stdout } = await runCourseForge(
    [
      'collab', 'add-feedback', courseId,
      `--kind=${kind}`,
      `--target-kind=${targetKind}`,
      `--target-id=${targetId}`,
      `--quote=${quote}`,
      `--expected-sha256=${expectedSha256}`,
      '--json',
    ],
    { repoRoot, env }
  );
  try {
    const entry = JSON.parse(stdout);
    if (!entry || typeof entry.id !== 'string' || entry.target_sha256 !== expectedSha256) {
      throw new Error('missing fields');
    }
    return entry;
  } catch {
    throw new CollaborationError('CourseForge 返回的协作反馈回执不完整，未确认写入。', {
      code: 'COLLABORATION_INVALID_RESPONSE', status: 502,
    });
  }
}
