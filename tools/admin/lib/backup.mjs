// 源码快照：包含已提交和未提交的站点源文件，排除凭据、依赖、缓存和公开生成物。
// 恢复永远先写入一个尚不存在（或空）的独立目录，绝不直接覆盖正在编辑的工作区。
import { createHash, randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const runFile = promisify(execFile)
const sha256 = (value) => createHash('sha256').update(value).digest('hex')

function inside(parent, child) {
  const relative = path.relative(path.resolve(parent), path.resolve(child))
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function excluded(rel) {
  const parts = rel.split('/')
  const base = parts.at(-1) || ''
  if (['.git', 'public', 'resources', 'node_modules', '.cache', '.admin', '.idea', '.vscode'].includes(parts[0])) return true
  if (base === '.env' || base.startsWith('.env.') || base === '.netrc' || /^id_(rsa|ed25519|ecdsa)(\.|$)/.test(base)) return true
  if (/\.(pem|key|p12|pfx)$/i.test(base)) return true
  return false
}

async function gitText(root, args) {
  try {
    const { stdout } = await runFile('git', ['-c', 'core.quotePath=false', ...args], {
      cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, windowsHide: true,
    })
    return stdout
  } catch {
    return null
  }
}

function digestOf(files) {
  return sha256(JSON.stringify(files.map(({ path: file, size, sha256: hash }) => ({ path: file, size, sha256: hash }))))
}

export async function createSnapshot(root, { storeDir, now = new Date(), extraExclude = [] } = {}) {
  if (!storeDir) throw new Error('缺少快照存放目录 storeDir')
  const absoluteRoot = path.resolve(root)
  const absoluteStore = path.resolve(storeDir)
  if (inside(absoluteRoot, absoluteStore)) throw new Error('快照目录必须在仓库外，不能在公开或可提交的目录内')
  const listing = await gitText(absoluteRoot, ['ls-files', '--cached', '--others', '--exclude-standard', '-z'])
  if (listing === null) throw new Error('读取仓库文件清单失败：快照只支持 Git 工作区')
  const files = [...new Set(listing.split('\0').filter(Boolean))].sort()
  const head = ((await gitText(absoluteRoot, ['rev-parse', 'HEAD'])) || '').trim() || null
  const dirty = Boolean(((await gitText(absoluteRoot, ['status', '--porcelain'])) || '').trim())
  const id = `${now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}-${randomBytes(3).toString('hex')}`
  const partial = path.join(absoluteStore, `.partial-${id}`)
  const directory = path.join(absoluteStore, `snapshot-${id}`)
  await fs.mkdir(path.join(partial, 'files'), { recursive: true })
  const entries = []
  const skipped = []
  try {
    for (const rel of files) {
      if (excluded(rel) || extraExclude.includes(rel)) continue
      const source = path.join(absoluteRoot, ...rel.split('/'))
      if (!inside(absoluteRoot, source)) throw new Error(`仓库文件路径越界：${rel}`)
      let stat
      try {
        stat = await fs.lstat(source)
      } catch (error) {
        if (error.code === 'ENOENT') continue
        throw error
      }
      if (!stat.isFile()) {
        skipped.push({ path: rel, reason: stat.isSymbolicLink() ? 'symlink' : 'not-file' })
        continue
      }
      const bytes = await fs.readFile(source)
      const target = path.join(partial, 'files', ...rel.split('/'))
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.writeFile(target, bytes)
      entries.push({ path: rel, size: bytes.length, sha256: sha256(bytes) })
    }
    const manifest = {
      version: 1,
      id,
      createdAt: now.toISOString(),
      repoRoot: absoluteRoot,
      head,
      dirty,
      excluded: ['public/', 'resources/', '.env*', '依赖缓存', '管理状态', '私钥文件'],
      files: entries,
      skipped,
      fileCount: entries.length,
      totalBytes: entries.reduce((sum, entry) => sum + entry.size, 0),
      digest: digestOf(entries),
    }
    await fs.writeFile(path.join(partial, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')
    await fs.mkdir(absoluteStore, { recursive: true })
    await fs.rename(partial, directory)
    return { ...manifest, directory }
  } catch (error) {
    await fs.rm(partial, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}

export async function verifySnapshot(snapshotDir) {
  const errors = []
  let manifest
  try {
    manifest = JSON.parse(await fs.readFile(path.join(snapshotDir, 'manifest.json'), 'utf8'))
  } catch (error) {
    return { ok: false, errors: [`无法读取清单：${error.message}`], manifest: null }
  }
  if (manifest.version !== 1 || !Array.isArray(manifest.files)) errors.push('快照清单版本或文件列表无效')
  if (errors.length === 0 && digestOf(manifest.files) !== manifest.digest) errors.push('清单摘要不一致')
  for (const entry of manifest.files || []) {
    if (typeof entry.path !== 'string' || entry.path.split('/').includes('..') || path.isAbsolute(entry.path)) {
      errors.push(`非法文件路径：${entry.path}`)
      continue
    }
    const target = path.join(snapshotDir, 'files', ...entry.path.split('/'))
    try {
      const stat = await fs.lstat(target)
      if (!stat.isFile()) {
        errors.push(`不是常规文件：${entry.path}`)
        continue
      }
      if (stat.size !== entry.size) errors.push(`文件大小不一致：${entry.path}`)
      const hash = sha256(await fs.readFile(target))
      if (hash !== entry.sha256) errors.push(`文件哈希不一致：${entry.path}`)
    } catch (error) {
      errors.push(`文件缺失或不可读：${entry.path}${error.code ? ' (' + error.code + ')' : ''}`)
    }
  }
  return { ok: errors.length === 0, errors, manifest, totalBytes: manifest.totalBytes }
}

export async function listSnapshots(storeDir) {
  let names
  try {
    names = await fs.readdir(storeDir)
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
  const found = []
  for (const name of names.filter((item) => item.startsWith('snapshot-')).sort().reverse()) {
    const directory = path.join(storeDir, name)
    try {
      const manifest = JSON.parse(await fs.readFile(path.join(directory, 'manifest.json'), 'utf8'))
      found.push({ ...manifest, directory })
    } catch {
      found.push({ id: name.replace(/^snapshot-/, ''), directory, invalid: true })
    }
  }
  return found
}

export async function restoreSnapshot(snapshotDir, destination) {
  const verification = await verifySnapshot(snapshotDir)
  if (!verification.ok) throw new Error(`快照校验失败，拒绝恢复：${verification.errors.slice(0, 3).join('；')}`)
  const dest = path.resolve(destination)
  let entries = []
  try {
    entries = await fs.readdir(dest)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (entries.length) throw new Error('恢复目标已存在且非空，请换一个独立目录')
  await fs.mkdir(dest, { recursive: true })
  for (const entry of verification.manifest.files) {
    const source = path.join(snapshotDir, 'files', ...entry.path.split('/'))
    const target = path.join(dest, ...entry.path.split('/'))
    if (!inside(dest, target)) throw new Error(`恢复路径越界：${entry.path}`)
    await fs.mkdir(path.dirname(target), { recursive: true })
    await fs.copyFile(source, target)
  }
  return { directory: dest, fileCount: verification.manifest.fileCount, totalBytes: verification.manifest.totalBytes }
}
