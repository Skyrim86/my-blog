import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

import shell from '../ui/shell.js'

const root = new URL('../../..', import.meta.url)
const read = async (rel) => readFile(new URL(rel, root), 'utf8')

test('Studio 3.0 四工作区与课程协作入口：旧深链保留，新工位不是第五个侧栏入口', async () => {
  const html = await read('tools/admin/ui/index.html')
  const nav = html.slice(html.indexOf('<nav id="tabs"'), html.indexOf('</nav>', html.indexOf('<nav id="tabs"')))
  const labels = [...nav.matchAll(/<strong>([^<]+)<\/strong>/g)].map((match) => match[1])
  assert.deepEqual(labels.slice(0, 4), ['内容', '课程', '外观', '发布'])
  assert.equal((nav.match(/data-workspace="/g) || []).length, 4)
  assert.doesNotMatch(nav, /data-workspace="knowledge"/)
  assert.deepEqual(shell.WORKSPACE_ORDER, ['content', 'course', 'appearance', 'publish'])
  assert.equal(shell.workspaceOfTab('knowledge'), 'content')
  assert.equal(shell.workspaceOfTab('cards'), 'content')
  assert.equal(shell.workspaceOfTab('concepts'), 'content')
  assert.equal(shell.workspaceOfTab('notes'), 'content')
  assert.equal(shell.workspaceOfTab('deck'), 'content')
  assert.equal(shell.workspaceOfTab('course'), 'course')
  assert.equal(shell.workspaceOfTab('collab'), 'course')
  for (const [hash, tab] of [
    ['#knowledge', 'knowledge'], ['#kb', 'knowledge'], ['#cards', 'cards'], ['#concepts', 'concepts'],
    ['#notes', 'notes'], ['#collab', 'collab'], ['#collaboration', 'collab'], ['#course-collab', 'collab'],
    ['#edit/content/posts/demo/index.md', 'edit'], ['#library/cards', 'cards'], ['#art', 'art'],
  ]) {
    assert.equal(shell.resolveHashLocation(hash)?.tab, tab, `${hash} 旧/新深链都应解析到 ${tab}`)
  }
  assert.equal(shell.WORKSPACE_CODES.content, '01 / CONTENT')
  assert.equal(shell.WORKSPACE_CODES.course, '02 / COURSE')
  assert.equal(shell.WORKSPACE_CODES.appearance, '03 / APPEARANCE')
  assert.equal(shell.WORKSPACE_CODES.publish, '04 / PUBLISH')
  assert.equal(shell.WORKSPACE_CODES.knowledge, undefined)
  // 知识入口与旧工具仍可从顶栏上下文找到；只是不再占侧栏主入口。
  assert.match(html, /<nav id="workspace-subnav"[\s\S]*?data-workspace="content"[\s\S]*?data-tab="knowledge"[\s\S]*?data-tab="cards"[\s\S]*?data-tab="notes"/)
  assert.match(html, /<div class="subnav-group" data-workspace="course">[\s\S]*?data-tab="course"[\s\S]*?data-tab="collab"[\s\S]*?<\/div>/)
})

test('课程协作工位：真实读写接口、绑定目标、错误状态与可访问 DOM 契约', async () => {
  const html = await read('tools/admin/ui/index.html')
  for (const id of [
    'panel-collab', 'cc-title', 'cc-refresh', 'cc-status', 'cc-course-list', 'cc-course-head',
    'cc-stage', 'cc-artifacts', 'cc-candidates', 'cc-decisions', 'cc-plan', 'cc-feedback-form',
    'cc-kind', 'cc-target', 'cc-target-meta', 'cc-quote', 'cc-submit', 'cc-form-status', 'cc-history',
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `缺少课程协作 DOM：${id}`)
  }
  assert.match(html, /<link rel="stylesheet" href="\/course-collab\.css">/)
  assert.ok(html.indexOf('src="/course-collab.js"') < html.indexOf('src="/app.js"'), '课程协作脚本须在 app.js 之前登记')
  assert.doesNotMatch(html, /<(?:script|link)[^>]+(?:src|href)="https?:\/\//)

  const app = await read('tools/admin/ui/app.js')
  assert.match(app, /const TABS = \[[^\]]*'collab'[^\]]*\]/)
  assert.match(app, /if \(name === 'collab'\) \{ window\.CourseCollab\?\.activate\?\.\(\); return; \}/)
  assert.match(app, /去「课程 · 协作与反馈」[^\n]*activateTab\('collab'\)/)
  assert.doesNotMatch(app, /PREVIEW_TABS = new Set\([^)]*'collab'/, '课程协作不应抢占文稿/课程工作台预览栏')

  const js = await read('tools/admin/ui/course-collab.js')
  for (const needle of [
    "'/api/course-collab/overview'", "'/api/course-collab/feedback'", "'X-Admin-Request': '1'",
    'expectedSha256: target.sha256', 'feedback_targets', 'COLLAB_TARGET_STALE', 'COLLAB_TARGET_MISMATCH',
    '未形成有效绑定', '不会显示旧缓存或假状态', '课程阶段与发布状态未改变', '不把反馈当批准',
    'targetSelection', 'targetNeedsReselect', 'missingCourseId', 'hasDraftQuote()',
    '请重新选择目标', '不会自动改绑', '未提交原文仍保留', 'selectedButton?.focus()',
    'reviews_current', 'book_review_current', 'release_verification', '部署验证有效（CourseForge 派生）',
  ]) {
    assert.ok(js.includes(needle), `course-collab.js 缺少契约：${needle}`)
  }
  assert.doesNotMatch(js, /\.innerHTML\s*=/, '协作数据来自本地文件，不应拼接成 HTML')
  assert.doesNotMatch(js, /localStorage|sessionStorage|indexedDB/, '协作视图不得另存第二份状态')
  assert.doesNotMatch(js, /\/api\/publish|\/api\/art\/apply|\/api\/theme\/save/, '协作页不能触发发布或替换正式资产')
  assert.doesNotMatch(js, /eval\(|new Function\(/)
})

test('课程协作样式：沿用工作室令牌、短屏单列与减弱动态，无外部资源', async () => {
  const css = await read('tools/admin/ui/course-collab.css')
  for (const needle of [
    '#panel-collab', 'var(--ink)', 'var(--accent)', 'var(--card)', '.cc-layout', '.cc-card', '.cc-feedback-item',
    '@media (max-width: 1280px)', '@media (max-width: 900px)', '@media (max-width: 600px)',
    'prefers-reduced-motion: reduce', 'overflow-wrap: anywhere', ':focus-visible',
  ]) {
    assert.ok(css.includes(needle), `course-collab.css 缺少：${needle}`)
  }
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:|fonts\.googleapis|@font-face/)
})

test('窄屏上下文菜单不被横向滚动条裁掉；折叠菜单可点', async () => {
  const css = await read('tools/admin/ui/studio-25.css')
  assert.match(
    css,
    /\.workspace-subnav \{ order: 5; flex: 1 1 100%; flex-wrap: wrap; overflow: visible; padding-bottom: 2px; \}/,
    '窄屏子导航必须改为换行且不建立裁剪绝对定位菜单的滚动容器'
  )
  assert.doesNotMatch(css, /\.workspace-subnav \{ order: 5; flex: 1 1 100%; overflow-x: auto;/, '旧的 overflow-x:auto 规则会让「更多」菜单不可点击')
  assert.match(css, /\.subnav-more-menu \{ right: 0; left: auto; max-width: calc\(100vw - 24px\); \}/)
  assert.match(css, /\.subnav-group\[data-workspace="appearance"\] \.subnav-more-menu \{ right: auto; left: 0; \}/)
})
