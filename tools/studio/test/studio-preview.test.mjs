import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const root = new URL('../../..', import.meta.url)
const read = async (rel) => readFile(new URL(rel, root), 'utf8')

test('课程 tab 保留管理页预览栏，并接上 6 秒探活 / postMessage 路径', async () => {
  const css = await read('tools/admin/ui/studio.css')
  assert.match(css, /body\[data-tab="course"\] #main:not\(\.preview-hidden\)/)
  assert.doesNotMatch(css, /body\[data-tab="course"\] \.preview\b/)
  assert.doesNotMatch(css, /body\[data-tab="course"\] \.gutter/)
  assert.doesNotMatch(css, /body\[data-tab="course"\] #preview-toggle/)
  assert.match(css, /data-preview="course-starting"/)
  // 知识确认仍然不显示预览（没有回退原来的隐藏规则）。
  assert.match(css, /body\[data-tab="knowledge"\] \.preview/)
  assert.match(css, /body\[data-tab="knowledge"\] #preview-toggle/)

  const js = await read('tools/admin/ui/studio.js')
  assert.match(js, /const POLL_MS = 6000/)
  assert.match(js, /setInterval\(courseTick, POLL_MS\)/)
  assert.match(js, /\/api\/studio\/course-status/)
  assert.match(js, /iterlight-course-preview/)
  assert.match(js, /iterlight-course-offline/)
  assert.match(js, /\/api\/preview\/status/)
  assert.match(js, /\/api\/state/)
  assert.match(js, /frame\.src = 'about:blank'/)
  assert.match(js, /未含未保存改动/)
  assert.match(js, /setPreviewFact/)
  // 复用 app.js 的预览状态函数与重启动作（不改 app.js），只在课程 tab 接管渲染。
  assert.match(js, /window\.renderPreviewStatus = wrapped/)
  assert.match(js, /window\.restartPreview = wrapped/)
  assert.match(js, /function standaloneUrl\(\)[\s\S]{0,300}searchParams\.set\('embed', '1'\)/)
})

test('课程工作台上报当前站内路径，并按 publishDisabled 收口旧发布表单', async () => {
  const js = await read('tools/course-studio/ui/course-studio.js')
  assert.match(js, /STUDIO_IN_FRAME = STUDIO_EMBEDDED && window\.parent !== window/)
  assert.match(js, /type: 'iterlight-course-preview'/)
  assert.match(js, /type: 'iterlight-course-offline'/)
  assert.match(js, /S\.previewPath/)
  assert.match(js, /embedPreviewState/)
  assert.match(js, /未含未保存改动/)
  assert.match(js, /发布统一走 ITERLIGHT Studio 管理页/)
  // 409 外部修改升级为持续恢复条：只读重载 / 复制本地正文，不自动覆盖。
  assert.match(js, /VERSION_CONFLICT/)
  assert.match(js, /chapterConflict/)
  assert.match(js, /重新载入磁盘正文/)
  assert.match(js, /复制本地正文/)

  const locked = js.match(/function publishLocked\(\) \{[\s\S]*?\n\}/)?.[0] ?? ''
  assert.match(locked, /STUDIO_EMBEDDED \|\| Boolean\(S\.overview && S\.overview\.publishDisabled\)/)

  const apply = js.split('function applyPublishUi()')[1]?.split('function setupEmbedUi()')[0] ?? ''
  assert.ok(apply, '缺少 applyPublishUi()')
  assert.match(apply, /const locked = publishLocked\(\)/)
  assert.match(apply, /if \(!locked\)[\s\S]*?form\.hidden = false/)
  assert.match(apply, /if \(form\) form\.hidden = true/)
  assert.match(apply, /embed-publish-note/)
  assert.match(apply, /page-head p:not\(\.eyebrow\)/)

  const css = await read('tools/course-studio/ui/course-studio.css')
  assert.match(css, /html\.embed\.embed-no-preview \.preview-pane \{ display: none; \}/)
  assert.match(css, /\.embed-preview-state/)
})

test('git_status 使用 porcelain=v1 -z 原始输出解析（不再 strip + line[3:]）', async () => {
  const py = await read('tools/course-studio/server.py')
  assert.match(py, /def parse_porcelain_z\(/)
  assert.match(py, /status", "--porcelain=v1", "-z"/)
  assert.doesNotMatch(py, /porcelain\.get\("output", ""\)\.splitlines\(\)/)
  assert.doesNotMatch(py, /path = line\[3:\]/)

  const tests = await read('tools/course-studio/test_store.py')
  assert.match(tests, /class GitStatusPorcelainTest/)
  assert.match(tests, /test_first_line_course_path_is_kept_intact_and_allowed/)
  assert.match(tests, /test_non_course_first_line_is_blocked_with_real_path/)
  assert.match(tests, /test_rename_uses_destination_and_keeps_course_allowance/)
})
