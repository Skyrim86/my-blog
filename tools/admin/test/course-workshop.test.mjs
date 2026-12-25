// Isolated integration coverage for the Studio course-workshop bridge.
// Uses a fresh temporary CourseForge library; the real library is never written.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  addWorkshopIssue,
  createWorkshopCourse,
  createWorkshopTask,
  issueFromWorkshopFeedback,
  recordWorkshopDecision,
  saveCourseBrief,
  showWorkshopTask,
  submitWorkshopTaskResult,
  taskResultTemplate,
  updateWorkshopIssue,
  workshopManuscript,
  workshopOverview,
} from '../lib/courseworkshop.mjs';
import { addCourseFeedback } from '../lib/coursecollab.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');

async function context() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'blog-course-workshop-'));
  const library = path.join(tmp, 'library');
  const stateDir = path.join(tmp, 'state');
  await fs.mkdir(path.join(library, 'courses'), { recursive: true });
  await fs.mkdir(stateDir, { recursive: true });
  const env = {
    COURSEFORGE_HOME: process.env.COURSEFORGE_HOME || path.resolve(REPO_ROOT, '..', '..', 'courseforge'),
    COURSEFORGE_LIBRARY: library,
  };
  return { tmp, library, stateDir, env };
}

async function cleanup(ctx) {
  await fs.rm(ctx.tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
}

const yamlStr = (value) => JSON.stringify(value);

test('course workshop bridge: create, brief, task, submit, decision, issue, feedback', async () => {
  const ctx = await context();
  try {
    const created = await createWorkshopCourse({ title: '工坊隔离验收课', allowSimilar: true }, {
      repoRoot: REPO_ROOT, env: ctx.env,
    });
    assert.equal(created.ok, true);
    assert.match(created.courseId, /^course-\d{8}-[0-9a-f]{8}$/);
    const courseId = created.courseId;
    assert.equal(created.overview.course.id, courseId);
    assert.equal(created.overview.course.brief.goal, '');
    assert.equal(created.overview.course.brief.ready_for_discovery, false);

    await saveCourseBrief({
      courseId,
      goal: '掌握可核对的来源调研',
      scope: '两个完整单元',
      priorKnowledge: '基础统计',
      targetLevel: '入门到适度进阶',
      readyForDiscovery: true,
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    let overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.brief.goal, '掌握可核对的来源调研');
    assert.equal(overview.course.brief.ready_for_discovery, true);

    const research = await createWorkshopTask({
      courseId, kind: 'source_research', userGoal: '找真实课程资料',
      requestText: '优先官方完整开放资料，核实许可。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(research.ok, true);
    assert.match(research.task.task_id, /^task-research-[0-9a-f]{12}$/);
    const shown = await showWorkshopTask({ courseId, taskId: research.task.task_id }, {
      repoRoot: REPO_ROOT, env: ctx.env,
    });
    assert.match(shown.task.derived.prompt, new RegExp(courseId));
    assert.match(shown.task.derived.prompt, /source_research/);
    const template = await taskResultTemplate({ courseId, taskId: research.task.task_id }, {
      repoRoot: REPO_ROOT, env: ctx.env,
    });
    assert.equal(template.template.task_id, research.task.task_id);

    const candidates = [
      'schema_version: 1',
      'candidates:',
      '  - id: official-main',
      '    title: 官方主课',
      '    institution: Example University',
      "    edition: '2026'",
      '    official_url: https://example.edu/course',
      '    materials:',
      '      - 官方完整讲义',
      '    coverage: 两个基础单元到适度进阶',
      '    rights: "CC BY 4.0（需核对官方页面）"',
      '',
    ].join('\n');
    const completed = await submitWorkshopTaskResult({
      courseId,
      taskId: research.task.task_id,
      result: {
        ...template.template,
        outcome: 'completed',
        summary: '已调研官方材料并登记候选。',
        changed_files: [
          { path: 'candidates.yaml', content: candidates },
          { path: 'research.md', content: '# 来源调研\n\n官方课程页面与许可已核对。\n' },
        ],
      },
    }, { repoRoot: REPO_ROOT, env: ctx.env, stateDir: ctx.stateDir });
    assert.equal(completed.task.derived.effective_status, 'completed');
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.candidates[0].id, 'official-main');
    assert.equal(overview.course.tasks[0].effective_status, 'completed');

    const decision = await recordWorkshopDecision({
      courseId, stage: 'course_selection', subject: 'official-main',
      target: 'candidates.yaml', decision: 'approved',
      quote: '我在 Studio 选择官方主课作为主来源，尚需核对权利。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(decision.decision.stage, 'course_selection');
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.active_selection_id, 'official-main');

    // source_intake task contract with a real (tiny) archive and rights record.
    const intake = await createWorkshopTask({ courseId, kind: 'source_intake' }, {
      repoRoot: REPO_ROOT, env: ctx.env,
    });
    const archive = Buffer.from('fake official archive for workshop test\n');
    const sha = (await import('node:crypto')).createHash('sha256').update(archive).digest('hex');
    const sources = [
      'schema_version: 1',
      'sources:',
      '  - id: official-main-source',
      '    title: 官方主课讲义',
      '    role: primary',
      '    official_url: https://example.edu/course',
      '    original_file: originals/official-main-source/archive.zip',
      `    sha256: ${sha}`,
      `    bytes: ${archive.length}`,
      '    rights:',
      '      license: CC BY 4.0',
      '      license_url: https://creativecommons.org/licenses/by/4.0/',
      '      evidence_url: https://example.edu/course/license',
      '      evidence_note: 官方页面明示 CC BY 4.0。',
      '      private_use: ALLOWED',
      '      translation: ALLOWED',
      '      adaptation: ALLOWED',
      '      public_distribution: ALLOWED',
      '      reviewed_by: workshop-test-reviewer',
      "      reviewed_at: '2026-12-25T00:00:00Z'",
      '',
    ].join('\n');
    const intakeDone = await submitWorkshopTaskResult({
      courseId,
      taskId: intake.task.task_id,
      result: {
        task_id: intake.task.task_id,
        outcome: 'completed',
        summary: '归档真实测试原件并登记许可。',
        changed_files: [
          { path: 'sources.yaml', content: sources },
          { path: 'originals/official-main-source/archive.zip', content_base64: archive.toString('base64') },
          { path: 'evidence/sources/license.md', content: '# 许可证据\n\n官方页面明示 CC BY 4.0。\n' },
        ],
        evidence: [{ path: 'evidence/sources/license.md', kind: 'report' }],
      },
    }, { repoRoot: REPO_ROOT, env: ctx.env, stateDir: ctx.stateDir });
    assert.equal(intakeDone.task.derived.effective_status, 'completed');
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.sources[0].id, 'official-main-source');
    assert.equal(overview.course.sources[0].rights.public_distribution, 'ALLOWED');

    // Feedback -> issue -> close -> reopen; all bind real target hashes.
    const feedback = await addCourseFeedback({
      courseId, kind: 'correction', targetKind: 'chapter', targetId: 'lesson-01',
      quote: '这条反馈在远端/候选计划尚未有章节时应被拒绝。',
      expectedSha256: '0'.repeat(64),
    }, { repoRoot: REPO_ROOT, env: ctx.env }).then(() => null, (error) => error);
    assert.equal(feedback?.code, 'COLLAB_TARGET_NOT_FOUND');
    // Bind feedback to the real candidates.yaml target, then convert to an issue.
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    const candidateTarget = overview.course.feedback_targets.find((target) => target.kind === 'candidate');
    const savedFeedback = await addCourseFeedback({
      courseId, kind: 'source', targetKind: 'candidate', targetId: candidateTarget.id,
      quote: '许可说明应给出官方页面原文与适用范围。',
      expectedSha256: candidateTarget.sha256,
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    const issue = await issueFromWorkshopFeedback({
      courseId, feedbackId: savedFeedback.id, stage: 'P2',
      summary: '候选来源的许可说明需要补充官方页面原文。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(issue.event.feedback_id, savedFeedback.id);
    assert.equal(issue.event.status, 'open');
    const closed = await updateWorkshopIssue({
      courseId, issueId: issue.event.issue_id, action: 'close',
      summary: '已补充官方原文和适用范围。',
      resolution: '已按官方页面原文更新候选许可说明，并复核无误。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(closed.event.status, 'resolved');
    const reopened = await updateWorkshopIssue({
      courseId, issueId: issue.event.issue_id, action: 'reopen',
      summary: '范围说明仍不完整，重新打开。',
      reopenReason: '范围说明仍缺改编限制。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(reopened.event.status, 'open');
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.issues.counts.open, 1);
    const reopenedIssue = overview.course.issues.issues.find((item) => item.issue_id === issue.event.issue_id);
    assert.equal(reopenedIssue.summary, '候选来源的许可说明需要补充官方页面原文。');

    // Manual issue add + target change marks history as stale, not deleted.
    const courseTarget = overview.course.feedback_targets.find((target) => target.kind === 'course');
    const manual = await addWorkshopIssue({
      courseId, stage: 'P3', targetKind: courseTarget.kind, targetPath: courseTarget.path,
      summary: '课程简介文案可再清晰。', expectedSha256: courseTarget.sha256,
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(manual.event.status, 'open');
    overview = await workshopOverview({ repoRoot: REPO_ROOT, courseId, env: ctx.env });
    assert.equal(overview.course.issues.counts.open, 2);

    // Plan draft is now structurally available because real primary rights are allowed.
    const planTask = await createWorkshopTask({
      courseId, kind: 'plan_draft', userGoal: '形成目录与范围草案',
      requestText: '保留主来源章节顺序，不批量写正文。',
    }, { repoRoot: REPO_ROOT, env: ctx.env });
    assert.equal(planTask.task.request.stage, 'planning');
    const missing = await workshopManuscript({
      repoRoot: REPO_ROOT,
      env: ctx.env,
      courseId,
      unit: 'lesson-01',
    })
      .then(() => null, (error) => error);
    assert.equal(missing?.code, 'MANUSCRIPT_NOT_FOUND');
  } finally {
    await cleanup(ctx);
  }
});
