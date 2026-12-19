import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { execFileSync } from 'node:child_process'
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

async function startAdmin(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'blog-admin-http-'))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const root = path.join(temp, 'site')
  const state = path.join(temp, 'state')
  await mkdir(path.join(root, 'content', 'posts', 'demo'), { recursive: true })
  const file = path.join(root, 'content', 'posts', 'demo', 'index.md')
  const original = '---\ntitle: "示例"\ndate: 2026-12-19\ndraft: true\n---\n原正文\n'
  await writeFile(file, original)
  await writeFile(path.join(root, 'hugo.toml'), 'title = "Fixture"\n')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'HTTP test')
  git('config', 'user.email', 'http@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('add', '.')
  git('commit', '-qm', 'base')
  const port = await freePort()
  const child = spawn(process.execPath, [serverFile, '--repo', root, '--port', String(port), '--no-preview'], {
    env: { ...process.env, ADMIN_STATE_DIR: state },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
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
      if (response.ok) {
        ready = true
        break
      }
    } catch { /* The listener is still starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.equal(ready, true, '管理服务没有就绪：' + logs)
  return { root, file, base, child, state, logs: () => logs }
}

const headers = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' }

test('保存携带文件版本，外部改写后旧版本被 409 拒绝而不是静默覆盖', async (t) => {
  const { base, file } = await startAdmin(t)
  const rel = 'content/posts/demo/index.md'
  const opened = await (await fetch(base + '/api/content/file?path=' + encodeURIComponent(rel))).json()
  assert.match(opened.version, /^[a-f0-9]{64}$/)
  const changed = await fetch(base + '/api/content/file', {
    method: 'PUT', headers,
    body: JSON.stringify({ path: rel, version: opened.version, changed: [{ key: 'draft', kind: 'bool', value: false }], body: '第一轮正文\n' }),
  })
  assert.equal(changed.status, 200)
  const after = await changed.json()
  assert.notEqual(after.version, opened.version)
  // 保存响应带服务端算出的预览信息：前端据此刷新，不按文章类型猜是否重启。
  assert.ok(after.preview, '保存响应应包含 preview')
  assert.equal(typeof after.preview.url, 'string')
  assert.ok(after.preview.url.startsWith('/'))
  assert.equal(after.preview.previewRunning, false)
  assert.equal(after.preview.href, null)
  assert.match(await readFile(file, 'utf8'), /第一轮正文/)

  // 模拟另一个编辑器直接在磁盘上保存。旧页面随后仍拿第一次打开时的版本提交。
  await writeFile(file, '---\ntitle: "示例"\ndate: 2026-12-19\ndraft: false\n---\n外部的新正文\n')
  const stale = await fetch(base + '/api/content/file', {
    method: 'PUT', headers,
    body: JSON.stringify({ path: rel, version: opened.version, changed: [{ key: 'draft', kind: 'bool', value: true }], body: '旧标签页的正文\n' }),
  })
  assert.equal(stale.status, 409)
  assert.match((await stale.json()).error, /已被其他|变化|重新打开/)
  assert.match(await readFile(file, 'utf8'), /外部的新正文/)

  const missingVersion = await fetch(base + '/api/content/file', {
    method: 'PUT', headers, body: JSON.stringify({ path: rel, changed: [], body: '无版本写入' }),
  })
  assert.equal(missingVersion.status, 428)
  assert.match(await readFile(file, 'utf8'), /外部的新正文/)
})

test('真实管理服务能创建并校验本机快照，第二个同仓库实例会被拒绝', async (t) => {
  const { base, root, state } = await startAdmin(t)
  const created = await fetch(base + '/api/backup/create', { method: 'POST', headers, body: '{}' })
  assert.equal(created.status, 200)
  const snapshot = await created.json()
  assert.match(snapshot.id, /^[A-Za-z0-9_-]+$/)
  assert.equal(snapshot.files.some((entry) => entry.path === 'content/posts/demo/index.md'), true)
  const listed = await (await fetch(base + '/api/backup/list')).json()
  assert.equal(listed.snapshots.some((item) => item.id === snapshot.id), true)
  const verified = await (await fetch(base + '/api/backup/verify', {
    method: 'POST', headers, body: JSON.stringify({ id: snapshot.id }),
  })).json()
  assert.equal(verified.ok, true)
  const port = await freePort()
  const second = spawn(process.execPath, [serverFile, '--repo', root, '--port', String(port), '--no-preview'], {
    env: { ...process.env, ADMIN_STATE_DIR: state }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  })
  let output = ''
  second.stdout.on('data', (chunk) => { output += chunk })
  second.stderr.on('data', (chunk) => { output += chunk })
  const code = await new Promise((resolve) => {
    second.once('exit', resolve)
    setTimeout(() => { second.kill(); resolve('timeout') }, 8000).unref()
  })
  assert.notEqual(code, 0)
  assert.notEqual(code, 'timeout')
  assert.match(output, /另一个管理页正在占用/)
})

test('空卡片组清单：工作台标未启用，收藏库读取与体检都跳过 Python / Pillow', async (t) => {
  const { base, root } = await startAdmin(t)
  await mkdir(path.join(root, 'data'), { recursive: true })
  await writeFile(path.join(root, 'data', 'home-cards.yaml'), '[]\n')

  const workbench = await (await fetch(base + '/api/workbench')).json()
  assert.equal(workbench.features.deck.enabled, false)
  assert.equal(workbench.features.deck.badge, '未启用')
  assert.match(workbench.features.deck.note, /样张/)
  assert.match(workbench.features.deck.note, /Pillow/)

  const deck = await (await fetch(base + '/api/deck/list')).json()
  assert.equal(deck.ok, true)
  assert.equal(deck.empty, true)
  assert.deepEqual(deck.cards, [])
  assert.match(deck.lightness.note, /未启用/)

  const catalog = await (await fetch(base + '/api/check/items')).json()
  const deckMeta = catalog.items.find((item) => item.id === 'deck')
  const adminPublish = catalog.items.find((item) => item.id === 'admin-publish')
  assert.equal(deckMeta.emptyAware, true)
  assert.match(deckMeta.deps, /Pillow/)
  assert.equal(adminPublish.fast, false)

  const check = await fetch(base + '/api/check', {
    method: 'POST', headers, body: JSON.stringify({ mode: 'full', only: ['deck'] }),
  })
  assert.equal(check.status, 200)
  const stream = await check.text()
  assert.match(stream, /"event":"item-done"/)
  assert.match(stream, /"status":"disabled"/)
  assert.match(stream, /"skipped":true/)
  assert.match(stream, /"skipped":1/)
})
