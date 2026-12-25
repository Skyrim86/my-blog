import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const root = new URL('../../..', import.meta.url)
const read = async (rel) => readFile(new URL(rel, root), 'utf8')

test('Studio 3.0 信息架构：四个主入口、上下文子视图、折叠帮助与外观高级区', async () => {
  const html = await read('tools/admin/ui/index.html')
  const nav = html.slice(html.indexOf('<nav id="tabs"'), html.indexOf('</nav>', html.indexOf('<nav id="tabs"')))
  const labels = [...nav.matchAll(/<strong>([^<]+)<\/strong>/g)].map((m) => m[1])
  assert.deepEqual(labels.slice(0, 4), ['内容', '课程', '外观', '发布'])
  assert.equal((nav.match(/data-workspace="/g) || []).length, 4, '主入口只保留四个工作区')
  assert.doesNotMatch(nav, /data-tab="(?!check")/, '#tabs 不再堆放旧的业务子项；旧工具在上下文视图里')
  assert.match(html, /id="workspace-subnav"[\s\S]*?data-tab="create"[\s\S]*?data-tab="edit"[\s\S]*?data-tab="course"/)
  assert.match(html, /<details class="shortcuts-help" id="shortcuts-help">/, '快捷键帮助默认折叠')
  assert.doesNotMatch(html, /<details class="shortcuts-help"[^>]*\bopen\b/)
  assert.match(html, /<details class="studio-tools-drawer" id="art-advanced">/)
  assert.match(html, /art-inbox[\s\S]*?id="art-import-file"/)

  const subviews = html.slice(html.indexOf('<nav id="workspace-subnav"'), html.indexOf('</nav>', html.indexOf('<nav id="workspace-subnav"')))
  for (const tab of ['create', 'edit', 'course', 'collab', 'knowledge', 'cards', 'concepts', 'notes', 'art', 'theme', 'music', 'publish', 'check', 'deck']) {
    assert.ok(subviews.includes(`data-tab="${tab}"`), `上下文视图或折叠工具应保留 data-tab=${tab}`)
  }

  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  const dupes = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]
  assert.deepEqual(dupes, [], `index.html 不应出现重复 id：${dupes.join(', ')}`)
  for (const needle of ['预览', '快捷键与帮助', '旧主题', '新站外观']) assert.ok(html.includes(needle))
})

test('Studio 2.5 外观工位：集中控制 + 真实预览控制条的 DOM 契约', async () => {
  const html = await read('tools/admin/ui/index.html')
  for (const id of ['ia-page-switch', 'ia-tone-switch', 'ia-device-switch', 'ia-preview-refresh', 'ia-preview-stage', 'ia-preview-status', 'ia-preview-placeholder', 'ia-preview-loading', 'ia-preview-meta', 'ia-open-preview']) {
    assert.ok(html.includes(`id="${id}"`), `缺少 ${id}`)
  }
  for (const page of ['home', 'about', 'courses', 'search']) assert.ok(html.includes(`data-ia-page="${page}"`))
  for (const tone of ['light', 'dark']) assert.ok(html.includes(`data-ia-tone="${tone}"`))
  for (const device of ['desktop', 'narrow']) assert.ok(html.includes(`data-ia-device="${device}"`))
  // 预览控制区在 ia-controls 之前？不强制 DOM 顺序；但布局必须为同一工位内两个直接子区。
  assert.match(html, /class="ia-layout"[\s\S]*?class="ia-controls"[\s\S]*?class="ia-preview-pane"/)
  assert.ok(html.indexOf('id="art-advanced"') > html.indexOf('id="ia-preview-pane"'), '资产清单/诊断在高级折叠区')
  const wb = await read('tools/admin/ui/art-workbench.js')
  for (const needle of [
    'PREVIEW_PAGES', 'data-ia-page', 'data-ia-tone', 'data-ia-device', 'previewStatus', 'loadPreviewView',
    '预览已过期', '已保存版本', '未保存草稿', '预览页面已失效', '刷新预览',
    'onFrameLoad', 'previewSeq', 'pagesFor', 'sameConfig',
  ]) assert.ok(wb.includes(needle), `art-workbench.js 缺少 ${needle}`)
  const onDraft = wb.slice(wb.indexOf('function onDraftChanged()'), wb.indexOf('// ---------------- save / restore'))
  assert.ok(onDraft.length > 40)
  assert.doesNotMatch(onDraft, /requestPreview|\/api\/art\/preview/, '草稿改变只标过期，不应自动触发 Hugo 构建')
  const loadView = wb.slice(wb.indexOf('async function loadPreviewView()'), wb.indexOf('function onFrameLoad()'))
  assert.match(loadView, /fetch\(url, \{ cache: 'no-store' \}\)/, '切页前先确认草稿构建还在')
  assert.match(loadView, /预览页面已失效/, '失效预览必须给恢复提示')
  assert.match(loadView, /previewSeq/, '快速切页需丢弃过期请求')

  const backend = await read('tools/admin/lib/artworkbench.mjs')
  assert.match(backend, /async function previewPages\(buildDir\)/)
  assert.match(backend, /const pages = await previewPages\(buildDir\)/)
  assert.match(backend, /ok: true, buildId, url, durationMs, checks, pages/)
})

test('Studio 2.5 样式：新立体主义明暗令牌、组合布局、短屏独立滚动与响应式', async () => {
  const css = await read('tools/admin/ui/studio-25.css')
  for (const needle of [
    '--brand: #1D3BD0', '--bg: #EFEADF', '--accent: #1C3ED1', '--acid: #E7DB4A', 'html[data-theme="dark"]',
    'overflow: hidden', 'overflow-y: auto', '.ia-layout', 'grid-template-columns: minmax(0, 0.93fr) minmax(0, 1.07fr)',
    '.ia-palette-card', '.ia-preview-stage[data-device="narrow"]', '.ia-preview-loading',
    '@media (max-width: 1080px)', '@media (max-width: 680px)', '@media (max-height: 720px)', 'prefers-reduced-motion: reduce',
    '@keyframes studio-panel-in', '.panel.active', 'animation: studio-panel-in',
  ]) assert.ok(css.includes(needle), `studio-25.css 缺少 ${needle}`)
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:|fonts\.googleapis|cdn\./, '不得引入外部样式或字体')
  const html = await read('tools/admin/ui/index.html')
  assert.ok(html.indexOf('href="/studio-25.css"') > html.indexOf('href="/art-theme.css"'), 'studio-25.css 最后加载')
  // 两处短屏重叠根因：旧 .sidebar 是普通可滚动纵列，footer 与 nav 可重叠；新样式把 sidebar 锁成
  // 弹性列、nav 独立滚动、工具区 flex:none，并隐藏整条常驻快捷键（改成折叠 details）。
  assert.match(css, /\.sidebar \{[^}]*display: flex;[^}]*flex-direction: column;[^}]*overflow: hidden;/)
  assert.match(css, /\.nav \{[^}]*flex: 1 1 auto;[^}]*min-height: 0;[^}]*overflow-y: auto;/)
  assert.match(css, /\.sidebar-tools \{[^}]*flex: none;/)
})
