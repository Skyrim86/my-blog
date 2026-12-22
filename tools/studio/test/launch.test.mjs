import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import net from 'node:net'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

import { isPortFree, parseArgs, probeAdminLock, usage, waitForHttp } from '../launch.mjs'

const launcherFile = fileURLToPath(new URL('../launch.mjs', import.meta.url))
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))

async function freePort() {
  const probe = net.createServer()
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

test('启动参数默认 1414 / 1416，可覆盖，非法值明确报错', () => {
  const base = parseArgs([], {})
  assert.equal(base.adminPort, 1414)
  assert.equal(base.coursePort, 1416)
  assert.equal(base.open, true)
  assert.equal(base.adminPreview, true)
  assert.equal(parseArgs(['--no-open', '--no-preview', '--admin-port', '1500', '--course-port=1501'], {}).adminPort, 1500)
  assert.equal(parseArgs(['--course-port=1501'], {}).coursePort, 1501)
  assert.equal(parseArgs([], { STUDIO_NO_OPEN: '1', STUDIO_ADMIN_PORT: '1600' }).open, false)
  assert.equal(parseArgs([], { STUDIO_ADMIN_PORT: '1600' }).adminPort, 1600)
  assert.throws(() => parseArgs(['--admin-port', 'abc'], {}), /无效/)
  assert.throws(() => parseArgs(['--admin-port', '1500', '--course-port', '1500'], {}), /同一个端口/)
  assert.throws(() => parseArgs(['--bogus'], {}), /未知参数/)
  assert.match(usage(), /--no-open/)
  assert.match(usage(), /--disable-publish|--no-preview/)
})

test('端口探活与就绪判定', async (t) => {
  const port = await freePort()
  assert.equal(await isPortFree(port), true)
  const blocker = net.createServer()
  await new Promise((resolve) => blocker.listen(port, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => blocker.close(resolve)))
  assert.equal(await isPortFree(port), false)

  const server = http.createServer((req, res) => {
    if (req.url === '/ok') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}'); }
    else if (req.url === '/bad') { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end('{"ok":true}'); }
    else { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('not json'); }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const httpPort = server.address().port
  t.after(() => new Promise((resolve) => server.close(resolve)))
  assert.equal(await waitForHttp(`http://127.0.0.1:${httpPort}/ok`, { timeoutMs: 1000 }), true)
  assert.equal(await waitForHttp(`http://127.0.0.1:${httpPort}/bad`, { timeoutMs: 1000 }), false)
  assert.equal(await waitForHttp(`http://127.0.0.1:${httpPort}/plain`, { timeoutMs: 1000 }), false)
  assert.equal(await waitForHttp(`http://127.0.0.1:${await freePort()}/ok`, { timeoutMs: 300 }), false)
})

test('实例锁探活只报告仍存活的占用者，不创建或修改锁', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'studio-lock-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const env = { ADMIN_STATE_DIR: dir }
  assert.equal(await probeAdminLock(repoRoot, env), null)
  const lockDir = path.join(dir, 'instance.lock')
  await mkdir(lockDir, { recursive: true })
  await writeFile(path.join(lockDir, 'owner.json'), JSON.stringify({ pid: process.pid, port: 1414 }))
  const live = await probeAdminLock(repoRoot, env)
  assert.equal(live.pid, process.pid)
  assert.equal(live.port, 1414)
  await writeFile(path.join(lockDir, 'owner.json'), JSON.stringify({ pid: 2147480000, port: 1414 }))
  assert.equal(await probeAdminLock(repoRoot, env), null, '已退出 PID 的陈旧锁不算占用')
})

test('端口被占用时直接失败且不拉起任何子进程', async (t) => {
  const port = await freePort()
  const blocker = net.createServer()
  await new Promise((resolve) => blocker.listen(port, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => blocker.close(resolve)))
  const child = spawn(process.execPath, [launcherFile, '--admin-port', String(port), '--no-open', '--no-preview'], {
    cwd: repoRoot,
    env: { ...process.env, STUDIO_TEST_PREFLIGHT: '1', ADMIN_STATE_DIR: path.join(tmpdir(), 'studio-should-not-be-created') },
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  })
  let out = ''
  child.stdout.on('data', (chunk) => { out += chunk })
  child.stderr.on('data', (chunk) => { out += chunk })
  const code = await new Promise((resolve) => {
    child.once('exit', resolve)
    setTimeout(() => { child.kill(); resolve('timeout') }, 10000).unref()
  })
  assert.equal(code, 1)
  assert.match(out, /端口 \d+（管理页）已被占用/)
  assert.doesNotMatch(out, /\[admin\]|\[course\]/, '预检失败不应启动任何子进程')
  assert.doesNotMatch(out, /「启动 ITERLIGHT Studio」|正在关闭/)
})

test('启动帮助不触碰服务与状态', async () => {
  const child = spawn(process.execPath, [launcherFile, '--help'], { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  let out = ''
  child.stdout.on('data', (chunk) => { out += chunk })
  const code = await new Promise((resolve) => child.once('exit', resolve))
  assert.equal(code, 0)
  assert.match(out, /ITERLIGHT Studio 统一启动器/)
  assert.match(out, /--no-open/)
})
