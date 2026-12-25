import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import net from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

import {
  CollaborationError,
  addCourseFeedback,
  collaborationOverview,
} from '../lib/coursecollab.mjs'

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const serverFile = fileURLToPath(new URL('../server.mjs', import.meta.url))
const courseforge = path.resolve(repoRoot, '..', '..', 'courseforge')
const cfEnv = { COURSEFORGE_HOME: courseforge }

const sha256 = (value) => createHash('sha256').update(value).digest('hex')

async function makeLibrary(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'blog-course-collab-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const library = path.join(temp, 'library')
  const course = path.join(library, 'courses', 'collab-course')
  await mkdir(path.join(course, 'chapters', 'lesson-01'), { recursive: true })
  await mkdir(path.join(course, 'builds'), { recursive: true })
  await writeFile(path.join(course, 'course.yaml'), [
    'schema_version: 1',
    'course_id: collab-course',
    'title: 协作测试课程',
    "language: zh-CN",
    "created_at: '2026-12-25T00:00:00Z'",
    '',
  ].join('\n'))
  const candidates = [
    'schema_version: 1',
    "updated_at: '2026-12-25T00:00:00Z'",
    'candidates:',
    '- id: course-a',
    '  title: 开放课程 A',
    '  institution: A 大学',
    '- id: course-b',
    '  title: 开放课程 B',
    '  institution: B 大学',
    '',
  ].join('\n')
  await writeFile(path.join(course, 'candidates.yaml'), candidates)
  await writeFile(path.join(course, 'plan.yaml'), [
    'schema_version: 1',
    "updated_at: '2026-12-25T00:00:00Z'",
    'book_title: 协作测试课程',
    'scope: 测试反馈绑定的范围',
    'learner_profile: 自学者',
    'design_notes: 测试设计',
    'content_mapping: 测试映射',
    'translation_rules: 测试译文规则',
    'terminology_rules: 测试术语',
    'exercise_plan: 测试练习',
    'lab_plan: 测试实验',
    'figure_plan: 测试图',
    'chapters:',
    '- id: lesson-01',
    '  title: 第 1 章',
    '  goals:',
    '  - 验证真实协作目标',
    '  source_refs: []',
    '',
  ].join('\n'))
  await writeFile(path.join(course, 'chapters', 'lesson-01', 'manuscript.md'), '# 第 1 章\n\n测试正文。\n')
  await writeFile(path.join(course, 'builds', 'latest.json'), JSON.stringify({
    schema_version: 1,
    book_sha256: 'a'.repeat(64),
    build_ids: { pdf: '20261225T000000Z-aaaa', web: '20261225T000000Z-aaaa-2' },
  }, null, 2) + '\n')
  return { temp, library, course, candidates, candidatesHash: sha256(candidates) }
}

test('课程协作桥只读真实 CourseForge 数据并返回全部目标类型', async (t) => {
  const { library, course, candidatesHash } = await makeLibrary(t)
  const overview = await collaborationOverview({
    repoRoot,
    env: { ...process.env, ...cfEnv, COURSEFORGE_LIBRARY: library },
  })
  assert.equal(overview.ok, true)
  assert.equal(overview.library, path.resolve(library))
  assert.equal(overview.courses.length, 1)
  const item = overview.courses[0]
  assert.equal(item.id, 'collab-course')
  assert.equal(item.title, '协作测试课程')
  assert.equal(item.status.course_id, 'collab-course')
  assert.deepEqual(item.candidates.map((candidate) => candidate.id), ['course-a', 'course-b'])
  assert.equal(item.plan.chapters[0].id, 'lesson-01')
  assert.equal(item.latest_build.build_ids.pdf, '20261225T000000Z-aaaa')
  assert.equal(item.book_review_current, false)
  assert.equal(item.release_verification.verified, false)
  assert.equal(item.plan.chapters[0].reviews_current, false)
  assert.deepEqual(
    new Set(item.feedback_targets.map((target) => target.kind)),
    new Set(['course', 'candidate', 'plan', 'chapter', 'build'])
  )
  const candidateTarget = item.feedback_targets.find((target) => target.kind === 'candidate')
  assert.equal(candidateTarget.sha256, candidatesHash)
})

test('反馈追加到 collaboration.yaml；过期哈希、空原文和错配目标被拒且不改原文件', async (t) => {
  const { library, course, candidatesHash } = await makeLibrary(t)
  const env = { ...process.env, ...cfEnv, COURSEFORGE_LIBRARY: library }
  const before = await readFile(path.join(course, 'candidates.yaml'), 'utf8')
  const entry = await addCourseFeedback({
    courseId: 'collab-course',
    kind: 'source',
    targetKind: 'candidate',
    targetId: 'course-a',
    quote: '请优先比较课程 A 与 B 的数学深度。',
    expectedSha256: candidatesHash,
  }, { repoRoot, env })
  assert.match(entry.id, /^fb-[0-9a-f]{12}$/)
  assert.equal(entry.target_path, 'candidates.yaml')
  assert.equal(entry.target_sha256, candidatesHash)
  assert.equal(entry.quote, '请优先比较课程 A 与 B 的数学深度。')
  const collaboration = await readFile(path.join(course, 'collaboration.yaml'), 'utf8')
  assert.match(collaboration, /quote: 请优先比较课程 A 与 B 的数学深度。/)
  assert.equal(await readFile(path.join(course, 'candidates.yaml'), 'utf8'), before)

  await assert.rejects(
    addCourseFeedback({
      courseId: 'collab-course', kind: 'source', targetKind: 'candidate', targetId: 'course-a',
      quote: '旧页面上的反馈', expectedSha256: 'f'.repeat(64),
    }, { repoRoot, env }),
    (error) => error instanceof CollaborationError && error.code === 'COLLAB_TARGET_STALE' && error.status === 409
  )
  await assert.rejects(
    addCourseFeedback({
      courseId: 'collab-course', kind: 'sample', targetKind: 'candidate', targetId: 'course-a',
      quote: '错配目标', expectedSha256: candidatesHash,
    }, { repoRoot, env }),
    (error) => error instanceof CollaborationError && error.code === 'COLLAB_TARGET_MISMATCH' && error.status === 409
  )
  await assert.rejects(
    addCourseFeedback({
      courseId: 'collab-course', kind: 'source', targetKind: 'candidate', targetId: 'course-a',
      quote: '   ', expectedSha256: candidatesHash,
    }, { repoRoot, env }),
    (error) => error instanceof CollaborationError && error.status === 400
  )
  const after = await readFile(path.join(course, 'collaboration.yaml'), 'utf8')
  assert.equal((after.match(/id: fb-[0-9a-f]{12}/g) || []).length, 1)
})

async function freePort() {
  const probe = net.createServer()
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

async function startAdmin(t, library) {
  const temp = await mkdtemp(path.join(tmpdir(), 'blog-collab-http-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const root = path.join(temp, 'site')
  const state = path.join(temp, 'state')
  await mkdir(path.join(root, 'content'), { recursive: true })
  await writeFile(path.join(root, 'hugo.toml'), 'title = "Fixture"\nbaseURL = "http://example.test/"\n')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'HTTP test')
  git('config', 'user.email', 'http@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('add', '.')
  git('commit', '-qm', 'base')
  const port = await freePort()
  const child = spawn(process.execPath, [serverFile, '--repo', root, '--port', String(port), '--no-preview'], {
    env: {
      ...process.env,
      ADMIN_STATE_DIR: state,
      COURSEFORGE_HOME: courseforge,
      COURSEFORGE_LIBRARY: library,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  let logs = ''
  child.stdout.on('data', (chunk) => { logs += chunk })
  child.stderr.on('data', (chunk) => { logs += chunk })
  t.after(async () => { if (child.exitCode === null) child.kill() })
  const base = `http://127.0.0.1:${port}`
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(base + '/api/ping')).ok) return { base }
    } catch { /* starting */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail('admin server not ready: ' + logs)
}

test('协作 HTTP 接口：概览只读、缺少安全头拒绝、成功与过期哈希/类型错配状态码真实', async (t) => {
  const { library, candidatesHash } = await makeLibrary(t)
  const { base } = await startAdmin(t, library)
  const overviewResponse = await fetch(base + '/api/course-collab/overview')
  assert.equal(overviewResponse.status, 200)
  const overview = await overviewResponse.json()
  assert.equal(overview.ok, true)
  assert.equal(overview.courses[0].feedback_targets.length, 6)
  const target = overview.courses[0].feedback_targets.find((item) => item.kind === 'candidate' && item.id === 'course-a')
  assert.equal(target.sha256, candidatesHash)

  const payload = {
    courseId: 'collab-course', kind: 'source', targetKind: 'candidate', targetId: 'course-a',
    quote: '请记录我对来源比较的反馈。', expectedSha256: candidatesHash,
  }
  const noHeader = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  })
  assert.equal(noHeader.status, 403)

  const headers = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' }
  const stale = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: JSON.stringify({ ...payload, expectedSha256: 'f'.repeat(64) }),
  })
  assert.equal(stale.status, 409)
  assert.equal((await stale.json()).code, 'COLLAB_TARGET_STALE')

  const mismatch = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: JSON.stringify({ ...payload, kind: 'sample' }),
  })
  assert.equal(mismatch.status, 409)
  assert.equal((await mismatch.json()).code, 'COLLAB_TARGET_MISMATCH')

  const ok = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: JSON.stringify(payload),
  })
  assert.equal(ok.status, 200)
  const entry = await ok.json()
  assert.match(entry.id, /^fb-[0-9a-f]{12}$/)
  assert.equal(entry.quote, payload.quote)

  const refreshed = await (await fetch(base + '/api/course-collab/overview')).json()
  assert.equal(refreshed.courses[0].collaboration.length, 1)
  assert.equal(refreshed.courses[0].collaboration[0].id, entry.id)
  assert.equal(refreshed.courses[0].status.course_id, 'collab-course')

  const nullBody = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: 'null',
  })
  assert.equal(nullBody.status, 400)
  assert.equal((await nullBody.json()).code, 'INVALID_COLLAB_REQUEST')
  const arrayBody = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: '[]',
  })
  assert.equal(arrayBody.status, 400)
  const invalidCourse = await fetch(base + '/api/course-collab/feedback', {
    method: 'POST', headers, body: JSON.stringify({ ...payload, courseId: 'x' }),
  })
  assert.equal(invalidCourse.status, 400)
  assert.equal((await invalidCourse.json()).code, 'INVALID_COLLAB_REQUEST')

  // Two tabs / HTTP writers submitting together must both persist (file lock in CF).
  const concurrent = await Promise.all([1, 2].map((index) => fetch(base + '/api/course-collab/feedback', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...payload, quote: `并发反馈 ${index}` }),
  })))
  assert.deepEqual(concurrent.map((response) => response.status), [200, 200])
  const concurrentEntries = await Promise.all(concurrent.map((response) => response.json()))
  assert.notEqual(concurrentEntries[0].id, concurrentEntries[1].id)
  const afterConcurrent = await (await fetch(base + '/api/course-collab/overview')).json()
  assert.equal(afterConcurrent.courses[0].collaboration.length, 3)
  assert.deepEqual(
    new Set(afterConcurrent.courses[0].collaboration.map((item) => item.quote)),
    new Set([payload.quote, '并发反馈 1', '并发反馈 2'])
  )
})

test('运行时缺失或无法启动时桥接层返回可操作错误，而不是 500', async (t) => {
  const { library } = await makeLibrary(t)
  const fake = await mkdtemp(path.join(tmpdir(), 'blog-courseforge-missing-'))
  t.after(() => rm(fake, { recursive: true, force: true }))
  await mkdir(path.join(fake, 'src', 'courseforge'), { recursive: true })
  await writeFile(path.join(fake, 'pyproject.toml'), '[project]\nname = "courseforge"\n')
  await assert.rejects(
    collaborationOverview({
      repoRoot,
      env: {
        ...process.env,
        COURSEFORGE_HOME: fake,
        COURSEFORGE_LIBRARY: library,
        COURSEFORGE_PYTHON: path.join(fake, 'missing-python.exe'),
      },
    }),
    (error) => error instanceof CollaborationError && error.code === 'COURSEFORGE_RUNTIME_MISSING' && error.status === 503
  )
})
