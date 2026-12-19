#!/usr/bin/env node
// 本机源码快照的命令入口。恢复只写入新的独立目录，不直接覆盖工作区。
import { createSnapshot, listSnapshots, restoreSnapshot, verifySnapshot } from './lib/backup.mjs'
import { stateDirectory } from './lib/instance-lock.mjs'
import path from 'node:path'

const args = process.argv.slice(2)
const value = (name) => {
  const at = args.indexOf(name)
  return at >= 0 ? args[at + 1] : null
}
const root = path.resolve(value('--root') || process.cwd())
const store = path.resolve(value('--store') || process.env.ADMIN_BACKUP_DIR || path.join(stateDirectory(root), 'snapshots'))
const command = args[0]
const human = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`

try {
  if (command === 'create') {
    const manifest = await createSnapshot(root, { storeDir: store })
    console.log(`✓ 快照 ${manifest.id}：${manifest.fileCount} 个文件，${human(manifest.totalBytes)}`)
    console.log(`  ${manifest.directory}`)
  } else if (command === 'list') {
    const snapshots = await listSnapshots(store)
    if (!snapshots.length) console.log('还没有源码快照。')
    for (const snapshot of snapshots) {
      console.log(`${snapshot.id}  ${snapshot.fileCount ?? '?'} 个文件  ${human(snapshot.totalBytes || 0)}  ${snapshot.directory}`)
    }
  } else if (command === 'verify') {
    const id = value('--id')
    const snapshot = (await listSnapshots(store)).find((item) => item.id === id)
    if (!snapshot) throw new Error(`找不到快照：${id}`)
    const result = await verifySnapshot(snapshot.directory)
    console.log(result.ok ? `✓ 快照 ${id} 完整，${result.manifest.fileCount} 个文件。` : `✗ 校验失败：${result.errors.join('；')}`)
    process.exitCode = result.ok ? 0 : 1
  } else if (command === 'restore') {
    const id = value('--id')
    const to = value('--to')
    if (!id || !to) throw new Error('用法：backup.mjs restore --id <快照> --to <尚不存在的独立目录>')
    const snapshot = (await listSnapshots(store)).find((item) => item.id === id)
    if (!snapshot) throw new Error(`找不到快照：${id}`)
    const result = await restoreSnapshot(snapshot.directory, to)
    console.log(`✓ 已恢复到 ${result.directory}（${result.fileCount} 个文件，${human(result.totalBytes)}）`)
    console.log('  下一步请在该目录自行运行 hugo 构建；不会改动原工作区。')
  } else {
    console.log('用法：node tools/admin/backup.mjs <create|list|verify|restore> [--root 仓库] [--store 快照目录] [--id 快照] [--to 空目录]')
    if (command) process.exitCode = 1
  }
} catch (error) {
  console.error(`✗ ${error.message}`)
  process.exitCode = 1
}
