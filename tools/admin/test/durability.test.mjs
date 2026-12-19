import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { acquireInstanceLock } from '../lib/instance-lock.mjs'
import {
  createSnapshot, listSnapshots, restoreSnapshot, verifySnapshot,
} from '../lib/backup.mjs'

async function temp(t, label = 'admin-durability-') {
  const dir = await mkdtemp(path.join(tmpdir(), label))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('单实例锁拒绝第二个写者，正常释放后可重新取得', async (t) => {
  const stateDir = await temp(t)
  const first = await acquireInstanceLock({ stateDir, repoRoot: path.join(stateDir, 'repo'), port: 1414, pid: process.pid })
  await assert.rejects(
    acquireInstanceLock({ stateDir, repoRoot: path.join(stateDir, 'repo'), port: 1415, pid: process.pid }),
    (error) => error.status === 423 && error.owner?.port === 1414,
  )
  await first.release()
  const second = await acquireInstanceLock({ stateDir, repoRoot: path.join(stateDir, 'repo'), port: 1415, pid: process.pid })
  assert.equal(second.owner.port, 1415)
  await second.release()
})

test('已退出的属主留下锁时可恢复，不再等待人工删目录', async (t) => {
  const stateDir = await temp(t)
  const lockDir = path.join(stateDir, 'instance.lock')
  await mkdir(lockDir, { recursive: true })
  await writeFile(path.join(lockDir, 'owner.json'), JSON.stringify({
    token: 'old', pid: 2147483647, port: 1414, repoRoot: 'old', startedAt: 1, heartbeatAt: 1,
  }))
  const lock = await acquireInstanceLock({ stateDir, repoRoot: path.join(stateDir, 'repo'), port: 1414, pid: process.pid })
  assert.notEqual(lock.owner.token, 'old')
  await lock.release()
})

test('目录锁不会把新建中的空锁当成陈旧锁', async (t) => {
  const stateDir = await temp(t)
  await mkdir(path.join(stateDir, 'instance.lock'), { recursive: true })
  await assert.rejects(
    acquireInstanceLock({ stateDir, repoRoot: stateDir, port: 1414, pid: process.pid }),
    /另一个管理页|正在启动|占用/,
  )
})

async function sourceFixture(t) {
  const root = await temp(t, 'admin-backup-source-')
  await mkdir(path.join(root, 'content', 'posts'), { recursive: true })
  await mkdir(path.join(root, 'public'), { recursive: true })
  await writeFile(path.join(root, 'hugo.toml'), 'title = "Fixture"\n')
  await writeFile(path.join(root, 'content', 'posts', 'one.md'), '# 正式\n')
  await writeFile(path.join(root, 'content', 'posts', 'draft.md'), '# 还没提交\n')
  await writeFile(path.join(root, '.env'), 'TOKEN=DO_NOT_COPY\n')
  await writeFile(path.join(root, '.gitignore'), 'public/\n.env\nresources/\n')
  await writeFile(path.join(root, 'public', 'index.html'), 'generated')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Backup test')
  git('config', 'user.email', 'backup@example.invalid')
  git('config', 'commit.gpgsign', 'false')
  git('add', '.gitignore', 'hugo.toml', 'content/posts/one.md')
  git('commit', '-qm', 'base')
  return { root, git }
}

test('源码快照含已提交与未提交正文，排除凭据与生成物，并能校验和隔离恢复', async (t) => {
  const store = await temp(t, 'admin-backup-store-')
  const { root } = await sourceFixture(t)
  const manifest = await createSnapshot(root, { storeDir: store })
  assert.equal(manifest.files.some((file) => file.path === '.env'), false)
  assert.equal(manifest.files.some((file) => file.path.startsWith('public/')), false)
  assert.equal(manifest.files.some((file) => file.path === 'content/posts/draft.md'), true)
  assert.equal(manifest.files.some((file) => file.path === 'content/posts/one.md'), true)
  assert.match(manifest.digest, /^[a-f0-9]{64}$/)
  assert.equal((await verifySnapshot(manifest.directory)).ok, true)
  assert.equal((await listSnapshots(store)).length, 1)

  const restored = path.join(store, 'restored')
  await restoreSnapshot(manifest.directory, restored)
  assert.equal(await readFile(path.join(restored, 'content', 'posts', 'draft.md'), 'utf8'), '# 还没提交\n')
  await assert.rejects(restoreSnapshot(manifest.directory, restored), /已存在|非空/)

  await writeFile(path.join(manifest.directory, 'files', 'content', 'posts', 'one.md'), '# 被改动\n')
  const tampered = await verifySnapshot(manifest.directory)
  assert.equal(tampered.ok, false)
  assert.match(tampered.errors.join(' '), /不一致|哈希/)
  await assert.rejects(restoreSnapshot(manifest.directory, path.join(store, 'must-not-exist')), /校验/)
})
