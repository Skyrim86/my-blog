import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'

import shell from '../ui/shell.js'
import staging from '../ui/staging.js'
import {
  checkItems, deckManifestStateOfText, formatDuration, parseOutput, resultStatus, runCheckById, targetOfIssue,
} from '../lib/checks.mjs'
import { featureStatusesFromSources, parseDeckCount } from '../lib/workbench.mjs'

function pendingFixture(overrides = {}) {
  const base = {
    path: 'content/posts/demo/index.md',
    version: 'v1'.padEnd(64, '0'),
    schema: { fields: [{ key: 'title' }, { key: 'tags' }, { key: 'draft' }, { key: 'date' }] },
    values: { title: '旧标题', tags: ['a'], draft: true, date: '2026-12-19' },
    indents: { tags: '' },
    cover: { image: 'old.webp', alt: '', caption: '' },
    bodyOriginal: 'old line\nsame line\n',
    body: 'old line\nsame line\n',
    changed: new Map(),
    coverChanged: new Map(),
    bodyDirty: false,
  }
  return { ...base, ...overrides }
}

test('旧 hash 深链与新增库务别名都归一，导航分组完整', () => {
  assert.deepEqual(shell.resolveHashLocation('#edit/content/posts/demo/index.md'), { tab: 'edit', relPath: 'content/posts/demo/index.md' })
  assert.deepEqual(shell.resolveHashLocation('#create'), { tab: 'create', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#deck'), { tab: 'deck', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#check'), { tab: 'check', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#desk'), { tab: 'create', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#manuscripts'), { tab: 'edit', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#library'), { tab: 'deck', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#library/cards'), { tab: 'cards', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#library/notes/abc.md'), { tab: 'notes', relPath: 'abc.md' })
  assert.equal(shell.resolveHashLocation('#unknown'), null)
  assert.deepEqual(shell.TAB_ORDER, ['create', 'edit', 'course', 'collab', 'knowledge', 'publish', 'art', 'theme', 'deck', 'cards', 'notes', 'concepts', 'music', 'check'])
  assert.deepEqual(shell.LIBRARY_TABS, ['deck', 'cards', 'notes', 'concepts', 'music'])
  assert.deepEqual(shell.resolveHashLocation('#course'), { tab: 'course', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#collab'), { tab: 'collab', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#collaboration'), { tab: 'collab', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#course-collab'), { tab: 'collab', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#knowledge'), { tab: 'knowledge', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#kb'), { tab: 'knowledge', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#courses'), { tab: 'course', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#art'), { tab: 'art', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#theme'), { tab: 'theme', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#appearance'), { tab: 'art', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#oldtheme'), { tab: 'theme', relPath: null })
  assert.deepEqual(shell.resolveHashLocation('#content'), { tab: 'create', relPath: null })
  assert.equal(shell.groupOfTab('art'), 'appearance')
  assert.equal(shell.groupOfTab('theme'), 'appearance')
  assert.deepEqual(shell.resolveHashLocation('#concepts'), { tab: 'concepts', relPath: null }, '旧 #concepts 仍指向旧版面板')
  assert.equal(shell.groupOfTab('course'), 'course')
  assert.equal(shell.groupOfTab('knowledge'), 'knowledge')
  assert.equal(shell.TAB_META.knowledge.label, '确认与编译')
  assert.equal(shell.TAB_META.art.label, '新站外观')
  assert.equal(shell.TAB_META.theme.label, '旧主题')
  assert.match(shell.TAB_META.notes.label, /旧版/)
  assert.match(shell.TAB_META.concepts.label, /旧版/)
  assert.equal(shell.groupOfTab('create'), 'desk')
  assert.equal(shell.groupOfTab('edit'), 'manuscripts')
  assert.equal(shell.groupOfTab('publish'), 'publish')
  assert.equal(shell.groupOfTab('cards'), 'library')
  assert.equal(shell.groupOfTab('check'), 'check')
  for (const tab of shell.TAB_ORDER) assert.ok(shell.TAB_META[tab].label, tab)
  assert.deepEqual(shell.WORKSPACE_ORDER, ['content', 'course', 'appearance', 'publish'])
  for (const tab of shell.TAB_ORDER) {
    assert.ok(shell.WORKSPACE_ORDER.includes(shell.workspaceOfTab(tab)), `tab ${tab} 应归入四工作区之一`)
    assert.ok(shell.WORKSPACES[shell.workspaceOfTab(tab)].label, `workspace of ${tab} 应有标签`)
  }
  assert.equal(shell.workspaceOfTab('create'), 'content')
  assert.equal(shell.workspaceOfTab('edit'), 'content')
  assert.equal(shell.workspaceOfTab('deck'), 'content')
  assert.equal(shell.workspaceOfTab('course'), 'course')
  assert.equal(shell.workspaceOfTab('collab'), 'course')
  assert.equal(shell.workspaceOfTab('knowledge'), 'content')
  assert.equal(shell.workspaceOfTab('cards'), 'content')
  assert.equal(shell.workspaceOfTab('concepts'), 'content')
  assert.equal(shell.workspaceOfTab('notes'), 'content')
  assert.equal(shell.workspaceOfTab('music'), 'appearance')
  assert.equal(shell.workspaceOfTab('theme'), 'appearance')
  assert.equal(shell.workspaceOfTab('check'), 'publish')
  assert.equal(shell.defaultTabOfWorkspace('content'), 'create')
  assert.equal(shell.defaultTabOfWorkspace('course'), 'course')
  assert.equal(shell.defaultTabOfWorkspace('appearance'), 'art')
  assert.equal(shell.defaultTabOfWorkspace('publish'), 'publish')
})

test('耗时、结果状态与体检摘要口径', () => {
  assert.equal(formatDuration(420), '420ms')
  assert.equal(formatDuration(1260), '1.3s')
  assert.equal(formatDuration(65000), '1m 05s')
  assert.equal(resultStatus(null), 'idle')
  assert.equal(resultStatus({ status: 'running' }), 'running')
  assert.equal(resultStatus({ ok: true, status: 'disabled', skipped: true }), 'disabled')
  assert.equal(resultStatus({ ok: false, status: 'done' }), 'fail')
  assert.equal(resultStatus({ ok: true, status: 'done', issues: [{ level: 'warn' }] }), 'warn')
  assert.equal(resultStatus({ ok: true, status: 'done', issues: [] }), 'ok')

  assert.deepEqual(shell.summarizeChecks([], { running: true, activeCount: 5 }).state, 'running')
  assert.equal(shell.summarizeChecks([]).text, '尚未运行')
  const ok = shell.summarizeChecks([{ status: 'done', ok: true, blocking: true }, { status: 'disabled', ok: true, skipped: true, blocking: true }])
  assert.deepEqual(ok, { state: 'ok', text: '1 项通过 · 1 项未启用', badge: '1/2' })
  const blocking = shell.summarizeChecks([{ status: 'done', ok: false, blocking: true }])
  assert.equal(blocking.state, 'fail')
  assert.match(blocking.text, /阻断发布/)
  const nonBlocking = shell.summarizeChecks([{ status: 'done', ok: false, blocking: false }])
  assert.equal(nonBlocking.state, 'warn')
  assert.match(nonBlocking.text, /不阻断发布/)
  const warnings = shell.summarizeChecks([{ status: 'done', ok: true, issues: [{ level: 'warn' }] }])
  assert.equal(warnings.state, 'warn')
  assert.match(warnings.text, /1 项提醒/)
})

test('带版本暂存的构建、分类、恢复与旧暂存迁移', () => {
  const pending = pendingFixture({
    changed: new Map([['title', '新标题'], ['tags', ['a', 'b']]]),
    coverChanged: new Map([['alt', '新 alt']]),
    body: 'new line\nsame line\n',
    bodyDirty: true,
  })
  const entry = staging.buildStageEntry(pending, { now: 1000 })
  assert.equal(entry.baseVersion, 'v1'.padEnd(64, '0'))
  assert.equal(entry.local.values.title, '新标题')
  assert.deepEqual(entry.local.values.tags, ['a', 'b'])
  assert.equal(entry.local.cover.alt, '新 alt')
  assert.equal(entry.local.body, 'new line\nsame line\n')
  assert.equal(entry.savedAt, 1000)

  const disk = { version: pending.version, values: pending.values, cover: pending.cover, body: pending.bodyOriginal }
  const same = staging.classifyStage(entry, disk, { fieldKeys: pending.schema.fields.map((f) => f.key) })
  assert.equal(same.state, 'restore')
  assert.deepEqual(same.fields.map((f) => f.key).sort(), ['tags', 'title'])
  assert.deepEqual(same.cover.map((c) => c.key), ['alt'])
  assert.equal(same.bodyChanged, true)
  assert.match(same.summary, /正文/)
  assert.match(same.summary, /title/)

  const stale = staging.classifyStage(entry, { ...disk, version: 'v2'.padEnd(64, '0') }, { fieldKeys: pending.schema.fields.map((f) => f.key) })
  assert.equal(stale.state, 'stale')
  assert.equal(stale.versionMatches, false)

  // 新打开的编辑器（干净基线）恢复暂存：字段、封面、正文都进入 changed，仍不写盘。
  const fresh = pendingFixture()
  assert.equal(staging.entryMatchesPending(entry, fresh), false)
  staging.restoreStage(fresh, entry)
  assert.equal(staging.isPendingDirty(fresh), true)
  assert.equal(fresh.changed.get('title'), '新标题')
  assert.deepEqual(fresh.changed.get('tags'), ['a', 'b'])
  assert.equal(fresh.coverChanged.get('alt'), '新 alt')
  assert.equal(fresh.body, 'new line\nsame line\n')
  assert.equal(fresh.bodyDirty, true)
  assert.equal(staging.entryMatchesPending(entry, fresh), true)

  // 仅恢复正文不碰已填字段
  const bodyOnly = pendingFixture({ changed: new Map([['title', '手改的标题']]) })
  staging.restoreStage(bodyOnly, entry, { bodyOnly: true })
  assert.equal(bodyOnly.changed.get('title'), '手改的标题')
  assert.equal(bodyOnly.body, 'new line\nsame line\n')

  // 迁移旧 admin-drafts：只迁 content/，读本 YAML 留在旧 key
  const data = new Map()
  const storage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  }
  storage.setItem('admin-drafts', JSON.stringify({
    'content/posts/demo/index.md': { body: 'legacy\n', at: 123 },
    'data/reader1801/ch01.yaml': { body: 'reader\n', at: 456 },
  }))
  const store = staging.createStageStore(storage)
  assert.equal(store.migrateLegacy(), 1)
  const migrated = store.get('content/posts/demo/index.md')
  assert.equal(migrated.legacy, true)
  assert.equal(migrated.baseVersion, null)
  assert.equal(migrated.local.body, 'legacy\n')
  assert.equal(storage.getItem('admin-drafts'), JSON.stringify({ 'data/reader1801/ch01.yaml': { body: 'reader\n', at: 456 } }))
  const legacyClass = staging.classifyStage(migrated, disk)
  assert.equal(legacyClass.state, 'legacy')
  assert.equal(store.put({ ...entry, savedAt: 1000 }), true)
  assert.equal(store.get(entry.path).local.body, 'new line\nsame line\n')
  store.remove(entry.path)
  assert.equal(store.get(entry.path), null)

  // 超过上限的正文不落暂存，但元数据仍保留
  const huge = pendingFixture({ body: 'x'.repeat(50), bodyOriginal: 'old', bodyDirty: true })
  const hugeEntry = staging.buildStageEntry(huge, { maxChars: 10 })
  assert.equal(hugeEntry.local.body, null)
  assert.equal(hugeEntry.bodyOmitted, true)
  assert.equal(hugeEntry.bodyChanged, true)
})

test('暂存差异文本与预览计划：地址没变重载、地址变了才重启', () => {
  const pending = pendingFixture({
    changed: new Map([['title', '新标题']]),
    body: 'old line\nnew line\n',
    bodyDirty: true,
  })
  const entry = staging.buildStageEntry(pending, { now: 2000 })
  const disk = { version: pending.version, values: pending.values, cover: pending.cover, body: pending.bodyOriginal }
  const text = staging.formatStageDiff(disk, entry, { fieldKeys: ['title', 'tags', 'draft'] })
  assert.match(text, /~ title: 旧标题 → 新标题/)
  assert.match(text, /--- 磁盘正文/)
  assert.match(text, /\+\+\+ 本地暂存正文/)
  assert.match(text, / old line/)
  assert.match(text, /-same line/)
  assert.match(text, /\+new line/)

  const preview = { url: '/p/2026/12/a/', href: 'http://127.0.0.1:1313/p/2026/12/a/', previewRunning: true }
  const refresh = staging.planPreviewAfterSave({ savedPath: 'content/posts/a/index.md', previewPath: 'content/posts/a/index.md', previousUrl: '/p/2026/12/a/', preview, savedVersion: 'v2' })
  assert.equal(refresh.action, 'refresh')
  assert.equal(refresh.reason, 'same-url')
  const restart = staging.planPreviewAfterSave({ savedPath: 'content/posts/a/index.md', previewPath: 'content/posts/a/index.md', previousUrl: '/p/2026/12/a/', preview: { ...preview, url: '/p/2026/12/b/' }, savedVersion: 'v2' })
  assert.equal(restart.action, 'restart')
  assert.equal(restart.reason, 'url-changed')
  const other = staging.planPreviewAfterSave({ savedPath: 'content/posts/a/index.md', previewPath: 'content/posts/b/index.md', previousUrl: '/p/b/', preview, savedVersion: 'v2' })
  assert.equal(other.action, 'none')
  const off = staging.planPreviewAfterSave({ savedPath: 'content/posts/a/index.md', previewPath: 'content/posts/a/index.md', previousUrl: '/p/a/', preview: { ...preview, previewRunning: false, href: null }, savedVersion: 'v2' })
  assert.equal(off.action, 'none')
  const missing = staging.planPreviewAfterSave({ savedPath: 'content/posts/a/index.md', previewPath: 'content/posts/a/index.md', previousUrl: '/p/a/', preview: null, savedVersion: 'v2' })
  assert.equal(missing.action, 'fetch-url')

  assert.match(staging.describePreviewState({ previewEnabled: false }).text, /已关闭/)
  assert.match(staging.describePreviewState({ previewRunning: false }).text, /未运行/)
  const dirtyFact = staging.describePreviewState({ previewRunning: true, previewReady: true, previewPort: 1313, previewPath: 'content/posts/a/index.md', activePath: 'content/posts/a/index.md', dirty: true })
  assert.equal(dirtyFact.tone, 'warn')
  assert.equal(dirtyFact.dirty, true)
  assert.match(dirtyFact.text, /已保存版本/)
  assert.match(dirtyFact.text, /未含未保存改动/)
  const cleanFact = staging.describePreviewState({ previewRunning: true, previewReady: true, previewPort: 1313, previewPath: 'content/posts/a/index.md', activePath: 'content/posts/a/index.md', dirty: false })
  assert.equal(cleanFact.tone, 'ok')
  assert.equal(cleanFact.dirty, false)
})

test('体检输出解析覆盖布局 / i18n / 资源 / 脚本路径，并能区分可跳转与可复制目标', () => {
  const sample = [
    '✓ 全部通过',
    '✗ layouts/_partials/head.html:12: 缺少 i18n 键「foo」',
    '  ⚠ assets/css/folio/core.css:3: 体积预算提醒',
    '✗ scripts/check-deck.mjs:42: 清单格式不对',
    '✗ tools/admin/lib/checks.mjs:7: 依赖说明',
    '✗ content/posts\\demo\\index.md:8: 正文里的问题',
    '✗ 键「x」在 i18n/zh.toml 与主题译文里都不存在 —— 引用点 layouts/baseof.html:27、layouts/404.html:4',
    '✗ 找不到 data/home-cards.yaml 之外的东西',
  ].join('\n')
  const issues = parseOutput(sample)
  assert.equal(issues[0].level, 'info')
  assert.equal(issues[1].level, 'error')
  assert.equal(issues[1].path, 'layouts/_partials/head.html')
  assert.equal(issues[1].line, 12)
  assert.equal(issues[2].level, 'warn')
  assert.equal(issues[2].path, 'assets/css/folio/core.css')
  assert.equal(issues[2].line, 3)
  assert.equal(issues[3].path, 'scripts/check-deck.mjs')
  assert.equal(issues[3].line, 42)
  assert.equal(issues[4].path, 'tools/admin/lib/checks.mjs')
  assert.equal(issues[5].path, 'content/posts/demo/index.md')
  assert.equal(issues[5].line, 8)
  // 同一行提到多个文件时，优先取带行号的引用点（定位到真正要改的模板）
  assert.equal(issues[6].path, 'layouts/baseof.html')
  assert.equal(issues[6].line, 27)
  assert.equal(issues[7].path, 'data/home-cards.yaml')

  assert.equal(targetOfIssue({ path: 'content/posts/a/index.md', line: 9 }).jumpable, true)
  assert.equal(targetOfIssue({ path: 'layouts/_partials/a.html', line: 9 }).jumpable, false)
  assert.equal(targetOfIssue({ path: 'i18n/zh.toml', line: 3 }).label, 'i18n/zh.toml:3')
  assert.deepEqual(targetOfIssue({}), { path: null, line: null, jumpable: false, kind: 'none', label: '' })
})

test('空卡片组清单按未启用跳过，不要求 Pillow；admin-publish 已移出快检', async (t) => {
  assert.deepEqual(deckManifestStateOfText('[]'), { state: 'empty', cards: 0 })
  assert.deepEqual(deckManifestStateOfText('# 清空\n[]\n'), { state: 'empty', cards: 0 })
  assert.equal(deckManifestStateOfText('').state, 'unknown')
  assert.deepEqual(deckManifestStateOfText('- image: a.webp\n  style: foil\n- image: b.webp\n'), { state: 'present', cards: 2 })

  const fast = checkItems({ full: false })
  const full = checkItems({ full: true })
  assert.equal(fast.some((i) => i.id === 'admin-publish'), false)
  assert.equal(full.some((i) => i.id === 'admin-publish'), true)
  assert.equal(fast.some((i) => i.id === 'deck'), true)
  const deckMeta = full.find((i) => i.id === 'deck')
  assert.equal(deckMeta.emptyAware, true)
  assert.match(deckMeta.deps, /Pillow/)
  assert.match(deckMeta.deps, /未启用/)
  for (const item of full) assert.ok(item.deps && item.deps.length > 0, item.id)

  const root = await mkdtemp(path.join(tmpdir(), 'admin-checks-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(path.join(root, 'data'), { recursive: true })
  await writeFile(path.join(root, 'data', 'home-cards.yaml'), '[]\n')
  const result = await runCheckById(root, 'deck', { timeoutMs: 1000 })
  assert.equal(result.ok, true)
  assert.equal(result.status, 'disabled')
  assert.equal(result.skipped, true)
  assert.equal(result.ms, 0)
  assert.equal(result.blocking, true)
  assert.match(result.summary, /未启用/)
  assert.match(result.summary, /Pillow/)
  assert.equal(resultStatus(result), 'disabled')
})

test('库务模块状态按清单现算，空清单明确标未启用并保留入口', () => {
  const empty = featureStatusesFromSources({
    deckRaw: '[]\n', mathCardsRaw: '{"cards":[]}', csCardsRaw: '{"cards":[]}',
    notesRaw: '[]', conceptsRaw: '[]', musicRaw: '[]',
  })
  for (const id of ['deck', 'cards', 'notes', 'concepts', 'music']) {
    assert.equal(empty[id].enabled, false, id)
    assert.equal(empty[id].badge, '未启用', id)
    assert.equal(empty[id].state, 'empty', id)
    assert.ok(empty[id].note.length > 0, id)
  }
  assert.match(empty.deck.note, /样张/)
  assert.match(empty.deck.note, /Pillow/)
  assert.equal(parseDeckCount('[]').state, 'empty')
  const active = featureStatusesFromSources({
    deckRaw: '- image: a.webp\n  style: foil\n',
    mathCardsRaw: '{"cards":[{"id":"a"}]}', csCardsRaw: '{"cards":[{"id":"b"},{"id":"c"}]}',
    notesRaw: '[{"id":1}]', conceptsRaw: '[{"id":"x"}]', musicRaw: '[{"title":"t"}]',
  })
  assert.equal(active.deck.enabled, true)
  assert.equal(active.deck.count, 1)
  assert.equal(active.cards.count, 3)
  assert.equal(active.notes.count, 1)
  assert.equal(active.concepts.count, 1)
  assert.equal(active.music.count, 1)
  assert.equal(active.music.badge, '1')
})
