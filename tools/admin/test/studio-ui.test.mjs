import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = new URL('../../..', import.meta.url)
const read = async (rel) => readFile(new URL(rel, root), 'utf8')

test('ITERLIGHT Studio 壳层：新导航 + 旧标签与旧深链都在，新面板与脚本接线完整', async () => {
  const html = await read('tools/admin/ui/index.html')
  assert.match(html, /<title>ITERLIGHT Studio · 行间学社<\/title>/)
  assert.doesNotMatch(html, /行间 · 校勘台/)
  for (const needle of [
    'href="/studio.css"', 'src="/knowledge.js"', 'src="/studio.js"', 'src="/app.js"',
    'href="/studio-25.css"', 'href="/course-collab.css"', 'src="/course-collab.js"', 'id="panel-collab"',
    'data-workspace="content"', 'data-workspace="course"', 'data-workspace="appearance"', 'data-workspace="publish"',
    'data-tab="create"', 'data-tab="edit"', 'data-tab="course"', 'data-tab="knowledge"', 'data-tab="publish"',
    'data-tab="deck"', 'data-tab="cards"', 'data-tab="notes"', 'data-tab="concepts"', 'data-tab="music"', 'data-tab="check"',
    'id="panel-course"', 'id="panel-knowledge"', 'id="course-frame"', 'id="course-retry"', 'id="course-reload"',
    'id="kb-candidates"', 'id="kb-confirmed"', 'id="kb-sync"', 'id="kb-check"', 'id="kb-refresh"', 'id="kb-status"',
    '已停用写入', '旧版知识库', '旧版笔记',
  ]) assert.ok(html.includes(needle), `index.html 缺少 ${needle}`)
  assert.match(html, /<h1 class="brand">/)
  assert.match(html, /ITERLIGHT<i> Studio<\/i>/)
  // 零外部请求：脚本 / 样式 / 字体都从本机管理服务取。
  assert.doesNotMatch(html, /<(?:script|link)[^>]+(?:src|href)="https?:\/\//)
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdn\./)
  // 旧版面板的停用说明与新工作区入口
  assert.match(html, /确认流程与旧版说明/)
  assert.match(html, /旧版「学习笔记 \/ 知识库」面板的直写通道/)
  assert.match(html, /data-tab="check" id="nav-check"/)
  assert.match(html, /data\/knowledge-registry\.json/)
  const kbJs = await read('tools/admin/ui/knowledge.js')
  assert.match(kbJs, /&lt;!-- kb:你的标识 --&gt;/)
})

test('studio.css 使用 ITERLIGHT 令牌，明暗两套 + 1440/1024/390 断点，无外部字体或图片依赖', async () => {
  const css = await read('tools/admin/ui/studio.css')
  for (const needle of ['#F4F0E7', '#101118', '#1F3BFF', '#FF3F83', '#DFFF3F', '#0B0822', '#8CA0FF', 'html[data-theme="dark"]', 'max-width: 1180px', 'max-width: 980px', 'max-width: 680px']) {
    assert.ok(css.includes(needle), `studio.css 缺少 ${needle}`)
  }
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:|fonts\.googleapis/)
  assert.match(css, /body\[data-tab="course"\] #main/)
  assert.match(css, /\.kb-rule/)
  assert.match(css, /\.course-stage/)
})

test('知识确认前端只打新的 kb 接口，绝不调用旧版 notes / concepts 写入', async () => {
  const js = await read('tools/admin/ui/knowledge.js')
  for (const needle of ["'/api/knowledge/overview'", '/api/knowledge/confirm', '/api/knowledge/remove', '/api/knowledge/sync', '/api/knowledge/check', "'X-Admin-Request': '1'", 'quote', 'data-kb-remove']) {
    assert.ok(js.includes(needle), `knowledge.js 缺少 ${needle}`)
  }
  assert.doesNotMatch(js, /\/api\/notes|\/api\/concepts/)
  assert.match(js, /确认原话必填/)
})

test('课程嵌入前端：?embed=1、主题消息、探活与只读发布说明', async () => {
  const js = await read('tools/admin/ui/studio.js')
  for (const needle of ["url.searchParams.set('embed', '1')", "url.searchParams.set('theme', theme())", 'iterlight-theme', '/api/studio/course-status', '/api/studio', '?embed=1']) {
    assert.ok(js.includes(needle) || js.includes(needle.replaceAll("'", '"')), `studio.js 缺少 ${needle}`)
  }
  assert.match(js, /MutationObserver/)
  assert.match(js, /postMessage/)

  const courseJs = await read('tools/course-studio/ui/course-studio.js')
  assert.match(courseJs, /STUDIO_EMBEDDED/)
  assert.match(courseJs, /data\.type === 'iterlight-theme'/)
  assert.match(courseJs, /embed-no-preview/)
  assert.match(courseJs, /publishLocked\(\)/)
  assert.match(courseJs, /STUDIO_EMBEDDED \|\| Boolean\(S\.overview && S\.overview\.publishDisabled\)/)
  assert.match(courseJs, /发布统一在 ITERLIGHT Studio 完成/)
  // 独立启动时的直接发布代码仍在（只是嵌入 / --disable-publish 时锁住）
  assert.match(courseJs, /async function publishSite\(\)/)

  const courseCss = await read('tools/course-studio/ui/course-studio.css')
  assert.match(courseCss, /html\[data-theme="dark"\]/)
  assert.match(courseCss, /html\.embed \.topbar, html\.embed \.sidebar \{ display: none !important; \}/)
  assert.match(courseCss, /--paper: #0b0822/)
  assert.match(courseCss, /--acid: #dfff3f/)
  assert.doesNotMatch(courseCss, /@import|fonts\.googleapis/)

  const coursePy = await read('tools/course-studio/server.py')
  assert.match(coursePy, /--disable-publish/)
  assert.match(coursePy, /data\["publishDisabled"\] = bool\(self\.disable_publish\)/)
  assert.match(coursePy, /if self\.disable_publish:\s*\n\s*raise StoreError\(/)
  assert.match(coursePy, /PUBLISH_DISABLED/)
  assert.match(coursePy, /stream\.reconfigure\(encoding="utf-8"/)
})

test('统一启动 .bat：纯 ASCII、CRLF、调用 tools/studio/launch.mjs；旧启动器仍在', async () => {
  const bat = await read('启动 ITERLIGHT Studio.bat')
  assert.match(bat, /\r\n/)
  assert.equal(bat.replaceAll('\r\n', '').includes('\n'), false, '所有换行都必须是 CRLF')
  const nonAscii = [...bat].filter((ch) => ch.charCodeAt(0) > 127)
  assert.deepEqual(nonAscii, [], '.bat 必须纯 ASCII')
  assert.match(bat, /node tools\\studio\\launch\.mjs %\*/)
  assert.match(bat, /chcp 65001/)
  for (const legacy of ['启动管理页.bat', '启动课程工作台.bat']) {
    const info = await stat(new URL(legacy, root))
    assert.ok(info.size > 100, `${legacy} 仍然存在`)
  }
  const launchJs = await read('tools/studio/launch.mjs')
  assert.match(launchJs, /'--no-preview', '--no-browser', '--disable-publish'/)
  assert.match(launchJs, /PYTHONUTF8: '1'/)
  assert.match(launchJs, /acquireInstanceLock|probeAdminLock/)
})
