// 同一仓库的管理服务只允许一个写者。锁住的是仓库外的状态目录，不会进入公开产物。
import { randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'

function processAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

export function stateDirectory(repoRoot, env = process.env) {
  if (env.ADMIN_STATE_DIR) return path.resolve(env.ADMIN_STATE_DIR)
  const base = env.LOCALAPPDATA
    ? path.join(env.LOCALAPPDATA, 'SkyrimBlogAdmin')
    : env.XDG_STATE_HOME
      ? path.join(env.XDG_STATE_HOME, 'skyrim-blog-admin')
      : path.join(os.homedir(), '.skyrim-blog-admin')
  const absolute = path.resolve(repoRoot)
  const identity = process.platform === 'win32' ? absolute.toLowerCase() : absolute
  return path.join(base, createHash('sha256').update(identity).digest('hex').slice(0, 16))
}

function ownerPath(lockDir) {
  return path.join(lockDir, 'owner.json')
}

async function readOwner(lockDir) {
  try {
    return JSON.parse(await fs.readFile(ownerPath(lockDir), 'utf8'))
  } catch {
    return null
  }
}

async function replaceOwner(lockDir, owner) {
  const temp = path.join(lockDir, `.owner-${randomUUID()}.tmp`)
  await fs.writeFile(temp, JSON.stringify(owner, null, 2), 'utf8')
  await fs.rename(temp, ownerPath(lockDir))
}

export async function acquireInstanceLock({
  stateDir,
  repoRoot,
  port = null,
  pid = process.pid,
  staleMs = 30000,
  heartbeatMs = 5000,
  hostname = os.hostname(),
}) {
  await fs.mkdir(stateDir, { recursive: true })
  const lockDir = path.join(stateDir, 'instance.lock')
  const token = randomUUID()
  const owner = {
    token,
    pid,
    hostname,
    port,
    repoRoot: path.resolve(repoRoot),
    startedAt: Date.now(),
    heartbeatAt: Date.now(),
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await fs.mkdir(lockDir)
      await replaceOwner(lockDir, owner)
      break
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      const existing = await readOwner(lockDir)
      let stat
      try {
        stat = await fs.stat(lockDir)
      } catch (statError) {
        if (statError.code === 'ENOENT') continue
        throw statError
      }
      const sameHost = !existing || existing.hostname === hostname || process.platform === 'win32'
      const alive = !existing || (sameHost ? processAlive(existing.pid) : true)
      // 写 owner.json 会刷新目录 mtime，不能拿它当心跳；有 owner 时以属主自己记的心跳为准。
      const age = Date.now() - (Number(existing?.heartbeatAt) || stat.mtimeMs)
      if (alive && age <= staleMs) {
        const detail = existing?.pid ? `（PID ${existing.pid}${existing.port ? `，端口 ${existing.port}` : ''}）` : '（正在启动）'
        throw Object.assign(new Error(`另一个管理页正在占用这个仓库${detail}；请在这个窗口关闭后再启动。`), {
          status: 423,
          owner: existing,
          lockDir,
        })
      }
      const stale = `${lockDir}.stale-${randomUUID()}`
      try {
        await fs.rename(lockDir, stale)
      } catch (renameError) {
        if (renameError.code === 'ENOENT') continue
        throw new Error(`无法替换陈旧的实例锁：${renameError.message}`)
      }
      await fs.rm(stale, { recursive: true, force: true })
    }
  }
  // 循环只会在成功 mkdir 时退出；五次都撞到别人时已抛出。
  if (!(await fs.stat(lockDir).catch(() => null))) throw new Error('无法取得管理页实例锁')

  const timer = setInterval(() => {
    void replaceOwner(lockDir, { ...owner, heartbeatAt: Date.now() }).catch(() => {})
  }, heartbeatMs)
  timer.unref?.()
  let released = false
  return {
    owner,
    lockDir,
    async release() {
      if (released) return
      released = true
      clearInterval(timer)
      const current = await readOwner(lockDir)
      if (current?.token === token) await fs.rm(lockDir, { recursive: true, force: true })
    },
  }
}
