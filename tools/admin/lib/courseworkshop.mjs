// ITERLIGHT Studio 3.0 · 课程工坊 bridge.
// Every read and write is delegated to the authoritative CourseForge CLI and
// its validated on-disk records. This module never invents candidate/source,
// review, approval, build or publication state and never calls an AI service.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

import {
  CollaborationError,
  resolveCourseForge,
  resolveCourseLibrary,
  runCourseForge,
} from './coursecollab.mjs';

const C = CollaborationError;
const COURSE_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const TASK_ID = /^task-(?:[a-z0-9]+(?:-[a-z0-9]+)*)?-[0-9a-f]{12}$/;
const ISSUE_ID = /^iss-[0-9a-f]{12}$/;
const BATCH_ID = /^batch-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FEEDBACK_ID = /^fb-[0-9a-f]{12}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const TASK_KINDS = new Set([
  'source_research', 'source_intake', 'plan_draft', 'sample_chapters', 'batch_manuscript',
  'chapter_review', 'batch_review', 'full_book_review', 'revision', 'preview_build', 'publish_verify',
]);
const TASK_CREATORS = new Set(['studio', 'owner']);
const ISSUE_STAGES = new Set(['P0', 'P1', 'P2', 'P3']);
const DECISION_STAGES = new Set(['course_selection', 'teaching_plan', 'chapter_delivery', 'publish']);

function obj(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new C('请求体必须是 JSON 对象。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  return input;
}

function text(value, name, { max = 2000, required = true, min = 1 } = {}) {
  if (value === undefined || value === null) {
    if (required) {
      throw new C(`${name} 不能为空。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
    }
    return '';
  }
  if (typeof value !== 'string') {
    throw new C(`${name} 必须是文本。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const trimmed = value.trim();
  if (trimmed.length < min || (required && !trimmed)) {
    throw new C(`${name} 不能为空。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  if (trimmed.length > max) {
    throw new C(`${name} 请控制在 ${max} 字以内。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  if (trimmed.includes('\0')) {
    throw new C(`${name} 包含非法字符。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  return trimmed;
}

function id(value, name, pattern) {
  const result = text(value, name, { max: 128 });
  if (!pattern.test(result)) {
    throw new C(`${name} 格式不合法。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  return result;
}

function stringArray(value, name, { maxItems = 64, maxLength = 128 } = {}) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new C(`${name} 必须是字符串数组。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  return value.map((item, index) => text(item, `${name}[${index}]`, { max: maxLength }));
}

function flag(value, name) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'boolean') {
    throw new C(`${name} 必须是布尔值。`, { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  return value;
}

function jsonArgs(prefix, values) {
  return values.map((value) => `${prefix}=${JSON.stringify(value)}`);
}

async function runJson(args, { repoRoot, env = process.env, timeoutMs = 45000 } = {}) {
  const { stdout, library } = await runCourseForge(args, { repoRoot, env, timeoutMs });
  try {
    return { data: JSON.parse(stdout), library };
  } catch {
    throw new C('CourseForge 返回了无法解析的结果；未确认写入。', {
      code: 'COURSEFORGE_INVALID_RESPONSE', status: 502,
    });
  }
}

export async function workshopOverview({ repoRoot, courseId = null, env = process.env } = {}) {
  const args = ['workshop', 'overview'];
  if (courseId !== null && courseId !== undefined && courseId !== '') {
    args.push(id(courseId, '课程 ID', COURSE_ID));
  }
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 60000 });
  if (!data || data.ok !== true || !Array.isArray(data.course_summaries)) {
    throw new C('CourseForge 工坊概览缺少课程摘要。', {
      code: 'COURSEFORGE_INVALID_RESPONSE', status: 502,
    });
  }
  return data;
}

export async function createWorkshopCourse(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const title = text(body.title, '课程名称', { max: 200 });
  const requestedId = body.courseId ? id(body.courseId, '课程 ID', COURSE_ID) : '';
  const overview = await workshopOverview({ repoRoot, env });
  const summaries = overview.course_summaries || [];
  const normalized = (value) => String(value || '').toLowerCase().replace(/\s+/g, '');
  const needle = normalized(title);
  const matches = summaries.filter((item) => {
    const haystack = normalized(item.title);
    return normalized(item.id) === normalized(requestedId || '')
      || haystack === needle
      || (needle.length >= 2 && (haystack.includes(needle) || needle.includes(haystack)));
  });
  if (requestedId && summaries.some((item) => item.id === requestedId)) {
    throw new C(`课程 ID “${requestedId}” 已存在；请直接打开既有记录，不能重复创建。`, {
      code: 'COURSE_ID_EXISTS', status: 409,
    });
  }
  if (matches.length && body.allowSimilar !== true) {
    const error = new C(
      '课程库已有同名或相近记录；请先打开并核对既有记录，确实要另建独立课程时再显式确认。',
      { code: 'COURSE_LOOKALIKE_EXISTS', status: 409 },
    );
    error.details = {
      matches: matches.map((item) => ({ id: item.id, title: item.title, status: item.status })),
    };
    throw error;
  }
  let courseId = requestedId;
  for (let attempt = 0; !courseId && attempt < 4; attempt += 1) {
    const now = new Date();
    const day = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
    const generated = `course-${day}-${randomBytes(4).toString('hex')}`;
    if (!summaries.some((item) => item.id === generated)) courseId = generated;
  }
  if (!courseId) throw new C('无法生成不冲突的课程 ID，请显式填写。', { code: 'COURSE_ID_GENERATION_FAILED', status: 500 });
  // `init` returns a human message rather than JSON; failure still throws.
  await runCourseForge(['init', title, `--id=${courseId}`], { repoRoot, env, timeoutMs: 30000 });
  const refreshed = await workshopOverview({ repoRoot, courseId, env });
  return { ok: true, created: true, courseId, overview: refreshed };
}

export async function saveCourseBrief(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const args = ['brief', 'set', courseId];
  for (const [key, option, max] of [
    ['goal', '--goal', 20000], ['scope', '--scope', 20000], ['priorKnowledge', '--prior', 10000],
    ['targetLevel', '--level', 2000], ['orientation', '--orientation', 8000],
    ['preferences', '--preferences', 10000], ['constraints', '--constraints', 10000],
  ]) {
    if (body[key] !== undefined && body[key] !== null) args.push(`${option}=${text(body[key], key, { max, required: false })}`);
  }
  if (body.openQuestions !== undefined) {
    args.push(`--open-questions-json=${JSON.stringify(stringArray(body.openQuestions, 'openQuestions', { maxItems: 40, maxLength: 1000 }))}`);
  }
  const ready = flag(body.readyForDiscovery, 'readyForDiscovery');
  if (ready !== undefined) args.push(ready ? '--ready' : '--not-ready');
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, brief: data };
}

export async function createWorkshopTask(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const kind = text(body.kind, '任务类型', { max: 40 });
  if (!TASK_KINDS.has(kind)) throw new C(`未知任务类型：${kind}`, { code: 'TASK_INVALID_KIND', status: 400 });
  const args = ['task', 'create', courseId, `--kind=${kind}`];
  const title = text(body.title, '任务标题', { required: false, max: 240 });
  if (title) args.push(`--title=${title}`);
  args.push(`--goal=${text(body.userGoal, '用户目标', { required: false, max: 10000 })}`);
  args.push(`--request=${text(body.requestText, '需求/修订原文', { required: false, max: 20000 })}`);
  args.push(`--notes=${text(body.notes, '补充说明', { required: false, max: 10000 })}`);
  const depth = text(body.depth, '深度', { required: false, max: 1000 });
  if (depth) args.push(`--depth=${depth}`);
  const scope = stringArray(body.scopeUnits, 'scopeUnits', { maxItems: 80 });
  if (scope.length) args.push(`--scope-units-json=${JSON.stringify(scope)}`);
  const issueIds = stringArray(body.issueIds, 'issueIds', { maxItems: 80 });
  if (issueIds.length) args.push(`--issue-ids-json=${JSON.stringify(issueIds)}`);
  const feedbackIds = stringArray(body.feedbackIds, 'feedbackIds', { maxItems: 80 });
  if (feedbackIds.length) args.push(`--feedback-ids-json=${JSON.stringify(feedbackIds)}`);
  const creator = body.createdBy === undefined ? 'studio' : text(body.createdBy, 'createdBy', { max: 20 });
  if (!TASK_CREATORS.has(creator)) throw new C('createdBy 只允许 studio 或 owner。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  args.push(`--created-by=${creator}`);
  if (body.supersedes) args.push(`--supersedes=${id(body.supersedes, 'supersedes', TASK_ID)}`);
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, task: data };
}

export async function showWorkshopTask(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const taskId = id(body.taskId, '任务 ID', TASK_ID);
  const { data } = await runJson(['task', 'show', courseId, taskId, '--json'], { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, task: data };
}

export async function taskResultTemplate(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const taskId = id(body.taskId, '任务 ID', TASK_ID);
  const { data } = await runJson(['task', 'template', courseId, taskId, '--json'], { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, template: data };
}

export async function submitWorkshopTaskResult(input = {}, { repoRoot, env = process.env, stateDir } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const taskId = id(body.taskId, '任务 ID', TASK_ID);
  if (!body.result || typeof body.result !== 'object' || Array.isArray(body.result)) {
    throw new C('result 必须是回填 JSON 对象。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const serialized = JSON.stringify(body.result);
  if (Buffer.byteLength(serialized, 'utf8') > 8 * 1024 * 1024) {
    throw new C('回填结果超过 8MB；大产物请用受控 CLI staged_dir 由外部 Agent 提交。', {
      code: 'TASK_RESULT_TOO_LARGE', status: 413,
    });
  }
  const base = path.resolve(stateDir || path.join(repoRoot, '.course-studio'));
  await fs.mkdir(base, { recursive: true });
  const dir = await fs.mkdtemp(path.join(base, 'workshop-upload-'));
  const file = path.join(dir, 'result.json');
  try {
    await fs.writeFile(file, serialized, 'utf8');
    const { data } = await runJson(
      ['task', 'submit', courseId, taskId, `--result-file=${file}`, '--submitted-by=studio-result-import', '--json'],
      { repoRoot, env, timeoutMs: 60000 },
    );
    return { ok: true, task: data };
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function cancelWorkshopTask(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const taskId = id(body.taskId, '任务 ID', TASK_ID);
  const reason = text(body.reason, '取消原因', { max: 2000 });
  const { data } = await runJson([
    'task', 'cancel', courseId, taskId, `--reason=${reason}`, '--cancelled-by=studio', '--json',
  ], { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, task: data };
}

export async function recordWorkshopDecision(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const stage = text(body.stage, '决定阶段', { max: 40 });
  if (!DECISION_STAGES.has(stage)) throw new C('该阶段不能在课程工坊中记录。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  const decision = body.decision === undefined ? 'approved' : text(body.decision, '决定', { max: 32 });
  if (!['approved', 'rejected', 'changes_requested'].includes(decision)) {
    throw new C('决定值不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const quote = text(body.quote, '你的确认原话', { max: 4000 });
  let subject = text(body.subject, '对象', { max: 128 });
  let target = text(body.target, '目标文件', { max: 512 });
  if (stage === 'course_selection') {
    target = 'candidates.yaml';
    if (decision === 'approved') {
      const overview = await workshopOverview({ repoRoot, courseId, env });
      const candidates = overview.course?.candidates || [];
      if (!candidates.some((item) => item.id === subject)) {
        throw new C('所选候选不在当前真实候选清单中；请刷新后重新选择。', { code: 'COLLAB_TARGET_NOT_FOUND', status: 404 });
      }
    }
  } else if (stage === 'teaching_plan') {
    subject = 'plan';
    target = 'plan.yaml';
    if (decision === 'approved') {
      const overview = await workshopOverview({ repoRoot, courseId, env });
      if (!overview.course?.plan?.chapter_count) {
        throw new C('真实 plan.yaml 尚未写入，不能确认教学方案。', { code: 'TASK_SCOPE_NOT_READY', status: 409 });
      }
    }
  } else if (stage === 'chapter_delivery') {
    target = `chapters/${subject}/manuscript.md`;
  } else if (stage === 'publish') {
    subject = 'book';
    target = 'builds/latest.json';
  }
  if (subject.includes('\0') || target.includes('\0')) {
    throw new C('决定对象包含非法字符。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const { data } = await runJson([
    'decision', 'record', courseId, `--stage=${stage}`, `--subject=${subject}`, `--target=${target}`,
    `--decision=${decision}`, `--quote=${quote}`, '--json',
  ], { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, decision: data };
}

export async function createWorkshopBatch(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const title = text(body.title, '批次标题', { max: 200 });
  const units = stringArray(body.units, '本批单元', { maxItems: 80 });
  if (!units.length) throw new C('请至少选择一个本批单元。', { code: 'BATCH_EMPTY_SCOPE', status: 400 });
  const args = ['batch', 'create', courseId, `--title=${title}`, `--units-json=${JSON.stringify(units)}`];
  if (body.cumulativeUnits !== undefined && body.cumulativeUnits !== null) {
    args.push(`--cumulative-json=${JSON.stringify(stringArray(body.cumulativeUnits, '累计单元', { maxItems: 80 }))}`);
  }
  if (body.baselineBatchId) args.push(`--baseline-batch-id=${id(body.baselineBatchId, '基线批次', BATCH_ID)}`);
  if (body.baselineFingerprint) {
    const fp = text(body.baselineFingerprint, '基线内容指纹', { max: 64 });
    if (!SHA256.test(fp)) throw new C('基线内容指纹必须是 64 位小写十六进制。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
    args.push(`--baseline-fingerprint=${fp}`);
  }
  if (body.batchId) args.push(`--batch-id=${id(body.batchId, '批次 ID', BATCH_ID)}`);
  args.push(`--note=${text(body.note, '备注', { required: false, max: 4000 })}`);
  args.push('--created-by=studio', '--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, batch: data };
}

export async function addWorkshopIssue(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const stage = text(body.stage, '优先级', { max: 4 });
  if (!ISSUE_STAGES.has(stage)) throw new C('优先级只允许 P0–P3。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  const status = text(body.status || 'open', '问题状态', { max: 32 });
  if (!['open', 'resolved', 'accepted_not_blocking'].includes(status)) {
    throw new C('问题状态不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const targetKind = text(body.targetKind, '目标类型', { max: 20 });
  if (!['course', 'plan', 'candidate', 'chapter', 'build', 'review'].includes(targetKind)) {
    throw new C('问题目标类型不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const targetPath = text(body.targetPath, '目标路径', { max: 512 });
  const summary = text(body.summary, '问题摘要', { max: 2000 });
  const args = ['issue', 'add', courseId, '--recorded-by=studio-owner', `--stage=${stage}`, `--status=${status}`,
    `--target-kind=${targetKind}`, `--target-path=${targetPath}`, `--summary=${summary}`];
  if (body.expectedSha256) {
    const sha = text(body.expectedSha256, '目标哈希', { max: 64 });
    if (!SHA256.test(sha)) throw new C('目标哈希格式不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
    args.push(`--expected-sha256=${sha}`);
  }
  if (body.evidence !== undefined) args.push(`--evidence-json=${JSON.stringify(stringArray(body.evidence, '证据文件', { maxItems: 30, maxLength: 512 }))}`);
  if (body.feedbackId) args.push(`--feedback-id=${id(body.feedbackId, '反馈 ID', FEEDBACK_ID)}`);
  if (body.resolution) args.push(`--resolution=${text(body.resolution, '处理说明', { max: 4000 })}`);
  if (body.reopenReason) args.push(`--reopen-reason=${text(body.reopenReason, '重开原因', { max: 4000 })}`);
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, event: data };
}

export async function issueFromWorkshopFeedback(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const feedbackId = id(body.feedbackId, '反馈 ID', FEEDBACK_ID);
  const stage = text(body.stage || 'P2', '优先级', { max: 4 });
  if (!ISSUE_STAGES.has(stage)) throw new C('优先级只允许 P0–P3。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  const overview = await workshopOverview({ repoRoot, courseId, env });
  const entries = overview.course?.collaboration || [];
  const entry = entries.find((item) => item.id === feedbackId);
  if (!entry) throw new C('找不到这条协作反馈；请刷新真实状态。', { code: 'ISSUE_NOT_FOUND', status: 404 });
  const allowed = new Set(['course', 'plan', 'candidate', 'chapter', 'build']);
  if (!allowed.has(entry.target_kind)) {
    throw new C('该反馈目标不能直接转为问题，请先生成针对性反馈。', { code: 'INVALID_WORKSHOP_REQUEST', status: 422 });
  }
  const summary = text(body.summary, '问题摘要', { max: 2000 });
  const args = ['issue', 'add', courseId, '--recorded-by=studio-owner', `--stage=${stage}`, '--status=open',
    `--target-kind=${entry.target_kind}`, `--target-path=${entry.target_path}`,
    `--expected-sha256=${entry.target_sha256}`, `--feedback-id=${feedbackId}`, `--summary=${summary}`, '--json'];
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, event: data };
}

export async function updateWorkshopIssue(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const issueId = id(body.issueId, '问题 ID', ISSUE_ID);
  const action = text(body.action, '处理动作', { max: 20 });
  if (!['close', 'reopen', 'accept'].includes(action)) {
    throw new C('处理动作只允许 close / reopen / accept。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const overview = await workshopOverview({ repoRoot, courseId, env });
  const issue = (overview.course?.issues?.issues || []).find((item) => item.issue_id === issueId);
  if (!issue) throw new C('找不到该问题；请刷新真实状态。', { code: 'ISSUE_NOT_FOUND', status: 404 });
  const stage = text(body.stage || issue.stage, '优先级', { max: 4 });
  if (!ISSUE_STAGES.has(stage)) throw new C('优先级只允许 P0–P3。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  // Closing/reopening is a state transition, not a rewrite of the problem
  // statement. Preserve the current summary unless the caller explicitly
  // requests a summary change.
  const summary = body.changeSummary === true
    ? text(body.summary, '问题摘要', { max: 2000 })
    : text(issue.summary, '当前问题摘要', { max: 2000 });
  const targetKind = text(body.targetKind || issue.target_kind, '目标类型', { max: 20 });
  const targetPath = text(body.targetPath || issue.target_path, '目标路径', { max: 512 });
  const status = action === 'accept' ? 'accepted_not_blocking' : action === 'close' ? 'resolved' : 'open';
  const args = ['issue', 'update', courseId, issueId, '--recorded-by=studio-owner', `--stage=${stage}`,
    `--status=${status}`, `--target-kind=${targetKind}`, `--target-path=${targetPath}`, `--summary=${summary}`];
  if (action !== 'reopen') args.push(`--resolution=${text(body.resolution, '处理/复验说明', { max: 4000 })}`);
  if (action === 'reopen') args.push(`--reopen-reason=${text(body.reopenReason, '重开原因', { max: 4000 })}`);
  if (body.expectedSha256) {
    const sha = text(body.expectedSha256, '目标哈希', { max: 64 });
    if (!SHA256.test(sha)) throw new C('目标哈希格式不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
    args.push(`--expected-sha256=${sha}`);
  }
  if (body.evidence !== undefined) args.push(`--evidence-json=${JSON.stringify(stringArray(body.evidence, '证据文件', { maxItems: 30, maxLength: 512 }))}`);
  if (body.feedbackId || issue.feedback_id) args.push(`--feedback-id=${id(body.feedbackId || issue.feedback_id, '反馈 ID', FEEDBACK_ID)}`);
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: 30000 });
  return { ok: true, event: data };
}

export async function workshopRelease(input = {}, { repoRoot, env = process.env } = {}) {
  const body = obj(input);
  const courseId = id(body.courseId, '课程 ID', COURSE_ID);
  const action = text(body.action, '发布动作', { max: 20 });
  if (!['prepare', 'publish'].includes(action)) {
    throw new C('发布动作只允许 prepare 或 publish。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const overview = await workshopOverview({ repoRoot, courseId, env });
  const course = overview.course;
  if (!course) throw new C('找不到课程。', { code: 'COURSE_NOT_FOUND', status: 404 });
  const stage = course.status?.stage;
  if (action === 'prepare' && !['release_approval', 'release_ready'].includes(stage)) {
    throw new C(`当前阶段是 ${stage || '未知'}，尚未到发布预检；请先完成质量门禁和真实构建。`, {
      code: 'NOT_READY_TO_RELEASE', status: 409,
    });
  }
  if (action === 'publish') {
    if (stage !== 'release_ready' && stage !== 'release_approval') {
      throw new C(`当前阶段是 ${stage || '未知'}，不能发布。`, { code: 'NOT_READY_TO_RELEASE', status: 409 });
    }
    if (body.confirm !== 'PUBLISH_TO_BLOG') {
      throw new C('发布前必须在界面显式确认；没有确认不会提交或推送。', {
        code: 'PUBLISH_CONFIRMATION_REQUIRED', status: 400,
      });
    }
  }
  const args = ['release', action, courseId, `--blog-repo=${repoRoot}`];
  if (body.categoryId) args.push(`--category=${text(body.categoryId, '分类 ID', { max: 64 })}`);
  if (action === 'prepare') {
    if (body.qualityEvidence) args.push(`--quality-evidence=${text(body.qualityEvidence, '质量证据路径', { max: 512 })}`);
    if (body.preserveExistingBodies === true) args.push('--preserve-existing-bodies');
  }
  args.push('--json');
  const { data } = await runJson(args, { repoRoot, env, timeoutMs: action === 'publish' ? 900000 : 600000 });
  return { ok: true, action, result: data };
}

export async function workshopArtifact({ repoRoot, env = process.env, courseId, relPath = null, kind = null } = {}) {
  const courseIdSafe = id(courseId, '课程 ID', COURSE_ID);
  let relative = '';
  if (kind) {
    if (!['pdf', 'web', 'source'].includes(kind)) throw new C('预览类型不合法。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
    const overview = await workshopOverview({ repoRoot, courseId: courseIdSafe, env });
    relative = String(overview.course?.latest_build?.targets?.[kind] || '');
  } else {
    relative = text(relPath, '预览路径', { max: 1024 });
  }
  if (!relative.startsWith('builds/') || relative.includes('\0') || relative.includes('\\') || relative.split('/').some((part) => part === '..' || part === '.' || part === '')) {
    throw new C('只允许读取本课程 builds/ 下由真实任务提交的预览产物。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const courseforge = resolveCourseForge({ repoRoot, env });
  const library = resolveCourseLibrary(courseforge, { repoRoot, env });
  const courseDir = path.resolve(library, 'courses', courseIdSafe);
  const abs = path.resolve(courseDir, relative);
  if (!abs.startsWith(courseDir + path.sep)) {
    throw new C('预览路径越界。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  let real;
  try {
    real = await fs.realpath(abs);
    const st = await fs.stat(real);
    if (!st.isFile()) throw new Error('not a file');
  } catch {
    throw new C('当前没有这个真实构建产物；请先由外部 Agent 实际构建并回填。', { code: 'ARTIFACT_NOT_FOUND', status: 404 });
  }
  if (!real.startsWith((await fs.realpath(courseDir)) + path.sep)) {
    throw new C('预览路径越界。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const lower = real.toLowerCase();
  const mime = lower.endsWith('.pdf') ? 'application/pdf'
    : lower.endsWith('.html') || lower.endsWith('.htm') ? 'text/html; charset=utf-8'
      : lower.endsWith('.zip') ? 'application/zip'
        : lower.endsWith('.json') ? 'application/json; charset=utf-8'
          : lower.endsWith('.css') ? 'text/css; charset=utf-8'
            : lower.endsWith('.js') ? 'text/javascript; charset=utf-8'
              : lower.endsWith('.md') || lower.endsWith('.log') ? 'text/plain; charset=utf-8'
                : 'application/octet-stream';
  return { abs: real, mime, name: path.basename(real), relative };
}

export async function workshopManuscript({ repoRoot, env = process.env, courseId, unit } = {}) {
  const courseIdSafe = id(courseId, '课程 ID', COURSE_ID);
  const unitSafe = id(unit, '单元 ID', /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  const courseforge = resolveCourseForge({ repoRoot, env });
  const library = resolveCourseLibrary(courseforge, { repoRoot, env });
  const courseDir = path.resolve(library, 'courses', courseIdSafe);
  const abs = path.resolve(courseDir, 'chapters', unitSafe, 'manuscript.md');
  if (!abs.startsWith(courseDir + path.sep)) throw new C('正文路径越界。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  let real;
  try {
    real = await fs.realpath(abs);
    const st = await fs.stat(real);
    if (!st.isFile()) throw new Error('not a file');
  } catch {
    throw new C('这个单元还没有真实正文文件。', { code: 'MANUSCRIPT_NOT_FOUND', status: 404 });
  }
  if (!real.startsWith((await fs.realpath(courseDir)) + path.sep)) {
    throw new C('正文路径越界。', { code: 'INVALID_WORKSHOP_REQUEST', status: 400 });
  }
  const stat = await fs.stat(real);
  if (stat.size > 4 * 1024 * 1024) {
    throw new C('正文预览超过 4MB；请在构建产物中查看。', { code: 'MANUSCRIPT_TOO_LARGE', status: 413 });
  }
  return { unit: unitSafe, text: await fs.readFile(real, 'utf8') };
}
