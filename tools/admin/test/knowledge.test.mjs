import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const serverFile = fileURLToPath(new URL('../server.mjs', import.meta.url))

async function freePort() {
  const probe = net.createServer()
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

const NOTE_REL = 'Study/Linear_Algebra/Linear_Independence.md'
const NOTE = [
  '---',
  'title: 线性无关与零空间',
  'slug: linear-independence',
  'publish: true',
  'subject: math',
  'branch: 数学基础',
  'chapter: 2',
  'course: regression-analysis',
  '---',
  '',
  '# 线性无关',
  '',
  '> [!definition] 线性无关',
  '> 若 $c_1v_1+\\cdots+c_nv_n=0$ 只有零解，则称向量组线性无关。',
  '',
  '> [!theorem] 秩–零化度定理',
  '> 对 $m\\times n$ 矩阵 $A$，有 $\\operatorname{rank}A+\\operatorname{nullity}A=n$。',
  '',
  '<!-- kb:pending-demo -->',
  '> [!definition] 已带未登记标记的块',
  '> 这一段用来验证未登记标记不会被当作候选。',
  '',
].join('\n')

async function startAdmin(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'blog-admin-kb-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const root = path.join(temp, 'site')
  const state = path.join(temp, 'state')
  const kbRoot = path.join(temp, 'kb')
  const vault = path.join(temp, 'vault')
  await mkdir(path.join(root, 'content', 'posts'), { recursive: true })
  await writeFile(path.join(root, 'hugo.toml'), 'title = "Fixture"\n')
  await mkdir(path.join(kbRoot, 'data'), { recursive: true })
  await writeFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), JSON.stringify({ schema_version: 1, entries: [] }, null, 2) + '\n')
  await writeFile(path.join(kbRoot, 'data', 'notebook.json'), '[]\n')
  await writeFile(path.join(kbRoot, 'data', 'concepts.json'), '[]\n')
  await mkdir(path.join(vault, path.dirname(NOTE_REL)), { recursive: true })
  await writeFile(path.join(vault, NOTE_REL), NOTE)
  // 缺 slug 的笔记：kb.mjs 会拒绝，overview 把它记在 errors 里，不进入候选。
  await writeFile(path.join(vault, 'Home.md'), '# 首页\n\n没有 front matter。\n')
  const port = await freePort()
  const env = { ...process.env, ADMIN_STATE_DIR: state, KB_ROOT: kbRoot, ADMIN_KB_VAULT: vault }
  delete env.ADMIN_LEGACY_KB
  delete env.KB_VAULT
  const child = spawn(process.execPath, [serverFile, '--repo', root, '--port', String(port), '--no-preview'], {
    env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  })
  let logs = ''
  child.stdout.on('data', (chunk) => { logs += chunk })
  child.stderr.on('data', (chunk) => { logs += chunk })
  t.after(async () => {
    if (child.exitCode === null) child.kill()
  })
  const base = `http://127.0.0.1:${port}`
  let ready = false
  for (let i = 0; i < 80; i++) {
    try {
      const response = await fetch(base + '/api/ping')
      if (response.ok) { ready = true; break }
    } catch { /* still starting */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.equal(ready, true, '管理服务没有就绪：' + logs)
  return { temp, root, kbRoot, vault, base, env, logs: () => logs }
}

const headers = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' }
const post = (base, route, body = {}) => fetch(base + route, { method: 'POST', headers, body: JSON.stringify(body) })

test('知识确认总览只读：列出候选块与错误，不写 registry、笔记或快照', async (t) => {
  const { base, kbRoot, vault } = await startAdmin(t)
  const studio = await (await fetch(base + '/api/studio')).json()
  assert.equal(studio.name, 'ITERLIGHT Studio')
  assert.equal(studio.legacyKbEnabled, false)
  assert.equal(studio.kb.vaultExists, true)
  assert.equal(studio.courseStudioUrl, 'http://127.0.0.1:1416/')

  const overview = await (await fetch(base + '/api/knowledge/overview')).json()
  assert.equal(overview.ok, true)
  assert.equal(overview.vaultExists, true)
  assert.equal(overview.script, 'tools/knowledge/kb.mjs')
  assert.equal(overview.notes.length, 1)
  assert.equal(overview.notes[0].path, NOTE_REL)
  assert.equal(overview.notes[0].id, 'linear-independence')
  assert.deepEqual(overview.candidates.map((c) => c.title), ['线性无关', '秩–零化度定理'])
  assert.deepEqual(overview.pendingMarkers.map((p) => p.markerId), ['pending-demo'])
  assert.equal(overview.candidates[0].kind, '定义')
  assert.equal(overview.candidates[0].stable, false)
  assert.equal(overview.candidates[0].note, NOTE_REL)
  assert.match(overview.candidates[0].body, /只有零解/)
  assert.deepEqual(overview.confirmed, [])
  assert.equal(overview.errorsTotal, 1, '缺 slug 的笔记只记错误，不进入候选')
  assert.equal(JSON.parse(await readFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), 'utf8')).entries.length, 0)
  assert.equal(await readFile(path.join(vault, NOTE_REL), 'utf8'), NOTE)
  assert.equal(await readFile(path.join(kbRoot, 'data', 'notebook.json'), 'utf8'), '[]\n')
  assert.equal(await readFile(path.join(kbRoot, 'data', 'concepts.json'), 'utf8'), '[]\n')
})

test('确认必须带非空原话与合法标识；失败不写任何状态', async (t) => {
  const { base, kbRoot, vault } = await startAdmin(t)
  const valid = { note: NOTE_REL, id: 'linear-independence', title: '线性无关', quote: '我确认收录这条定义', aliases: ['线性无关性'] }
  const cases = [
    [{ ...valid, quote: '   ' }, 400],
    [{ ...valid, quote: undefined }, 400],
    [{ ...valid, id: 'Bad_ID' }, 400],
    [{ ...valid, id: '--vault' }, 400],
    [{ ...valid, note: '../escape.md' }, 400],
    [{ ...valid, title: '' }, 400],
    [{ ...valid, note: 'Study/Nope.md' }, 422],
  ]
  for (const [body, status] of cases) {
    const response = await post(base, '/api/knowledge/confirm', body)
    assert.equal(response.status, status, JSON.stringify(body))
    const payload = await response.json()
    assert.match(payload.error, /不能为空|缺少|无效|小写字母|相对路径|失败|不存在|找不到/)
  }
  assert.equal(JSON.parse(await readFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), 'utf8')).entries.length, 0)
  assert.equal(await readFile(path.join(vault, NOTE_REL), 'utf8'), NOTE)
  // 公开校验也拒绝缺请求头。
  const noHeader = await fetch(base + '/api/knowledge/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  assert.equal(noHeader.status, 403)
})

test('确认 → 标记 + registry + 快照；sync / check 可跑；移除后快照显式失效并可重新 sync', async (t) => {
  const { base, kbRoot, vault } = await startAdmin(t)
  const confirmed = await post(base, '/api/knowledge/confirm', {
    note: NOTE_REL, id: 'linear-independence', title: '线性无关', quote: '我确认收录「线性无关」这条定义', by: 'Audit', aliases: ['线性无关性', 'linear independence'],
  })
  assert.equal(confirmed.status, 200, JSON.stringify(await confirmed.clone().json()))
  const done = await confirmed.json()
  assert.equal(done.ok, true)
  assert.equal(done.id, 'linear-independence')

  const registry = JSON.parse(await readFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), 'utf8'))
  assert.equal(registry.entries.length, 1)
  assert.equal(registry.entries[0].id, 'linear-independence')
  assert.equal(registry.entries[0].note, NOTE_REL)
  assert.equal(registry.entries[0].confirmed.quote, '我确认收录「线性无关」这条定义')
  assert.equal(registry.entries[0].confirmed.by, 'Audit')
  assert.deepEqual(registry.entries[0].aliases, ['线性无关性', 'linear independence'])
  const noteAfter = await readFile(path.join(vault, NOTE_REL), 'utf8')
  assert.match(noteAfter, /<!-- kb:linear-independence -->\n> \[!definition\] 线性无关/)
  const concepts = JSON.parse(await readFile(path.join(kbRoot, 'data', 'concepts.json'), 'utf8'))
  assert.equal(concepts.length, 1)
  assert.equal(concepts[0].id, 'linear-independence')
  assert.equal(concepts[0].anchor, 'linear-independence')
  assert.equal(concepts[0].title, '线性无关')
  assert.match(concepts[0].keywords, /线性无关性/)
  const notebook = JSON.parse(await readFile(path.join(kbRoot, 'data', 'notebook.json'), 'utf8'))
  assert.equal(notebook.length, 1)

  const overview = await (await fetch(base + '/api/knowledge/overview')).json()
  assert.deepEqual(overview.candidates.map((c) => c.title), ['秩–零化度定理'])
  assert.equal(overview.confirmed.length, 1)
  assert.equal(overview.confirmed[0].liveTitle, '线性无关')
  assert.equal(overview.confirmed[0].markerFound, true)
  assert.equal(overview.confirmed[0].noteExists, true)
  assert.equal(overview.snapshots.notebook, 1)
  assert.equal(overview.snapshots.concepts, 1)

  const check = await (await post(base, '/api/knowledge/check')).json()
  assert.equal(check.ok, true, JSON.stringify(check))
  assert.equal(check.result.ok, true)

  const sync = await (await post(base, '/api/knowledge/sync')).json()
  assert.equal(sync.ok, true)
  assert.equal(sync.result.notes, 1)
  assert.equal(sync.result.concepts, 1)

  // 第二个块也可以确认；重复用已被占用的 callout 会被 kb.mjs 拒绝。
  const second = await post(base, '/api/knowledge/confirm', {
    note: NOTE_REL, id: 'rank-nullity', title: '秩–零化度定理', quote: '我确认收录秩–零化度定理',
  })
  assert.equal(second.status, 200, JSON.stringify(await second.clone().json()))
  const duplicate = await post(base, '/api/knowledge/confirm', { note: NOTE_REL, id: 'rank-nullity-2', title: '秩–零化度定理', quote: '重复' })
  assert.equal(duplicate.status, 422)
  assert.match((await duplicate.json()).error, /失败/)

  // 移除确认只删 registry 条目：快照此时落后，check 必须如实报错，sync 后才恢复一致。
  const removed = await post(base, '/api/knowledge/remove', { id: 'linear-independence' })
  assert.equal(removed.status, 200)
  const regAfter = JSON.parse(await readFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), 'utf8'))
  assert.deepEqual(regAfter.entries.map((e) => e.id), ['rank-nullity'])
  assert.match(await readFile(path.join(vault, NOTE_REL), 'utf8'), /<!-- kb:linear-independence -->/, '标记保留，重新确认可恢复')
  const staleCheck = await (await post(base, '/api/knowledge/check')).json()
  assert.equal(staleCheck.ok, false)
  assert.ok(staleCheck.result.errors.some((e) => e.code === 'KB_UNREGISTERED' || e.code === 'KB_SNAPSHOT_STALE'))

  const resync = await (await post(base, '/api/knowledge/sync')).json()
  assert.equal(resync.ok, true)
  const synced = JSON.parse(await readFile(path.join(kbRoot, 'data', 'concepts.json'), 'utf8'))
  assert.deepEqual(synced.map((c) => c.id), ['rank-nullity'])
  const clean = await (await post(base, '/api/knowledge/check')).json()
  assert.equal(clean.ok, true, JSON.stringify(clean))

  const badRemove = await post(base, '/api/knowledge/remove', { id: 'missing-entry' })
  assert.equal(badRemove.status, 422)
})

test('旧版笔记 / 概念写入默认 410，不触碰知识数据', async (t) => {
  const { base, kbRoot, vault } = await startAdmin(t)
  const before = await readFile(path.join(vault, NOTE_REL), 'utf8')
  for (const route of ['/api/notes', '/api/concepts']) {
    const response = await post(base, route, { action: 'batch', rows: [] })
    assert.equal(response.status, 410, route)
    const payload = await response.json()
    assert.equal(payload.code, 'LEGACY_KB_DISABLED')
    assert.match(payload.error, /知识确认/)
  }
  const notesGet = await fetch(base + '/api/notes')
  assert.equal(notesGet.status, 410, 'GET /api/notes 过去会 sync 写盘，停用后同样拒绝')
  assert.equal(JSON.parse(await readFile(path.join(kbRoot, 'data', 'knowledge-registry.json'), 'utf8')).entries.length, 0)
  assert.equal(await readFile(path.join(kbRoot, 'data', 'notebook.json'), 'utf8'), '[]\n')
  assert.equal(await readFile(path.join(kbRoot, 'data', 'concepts.json'), 'utf8'), '[]\n')
  assert.equal(await readFile(path.join(vault, NOTE_REL), 'utf8'), before)
})
