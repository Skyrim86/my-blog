// 改动查看与发布。发布完全交给 scripts/push-blog.sh：分支校验、构建校验、
// 草稿与词表警告、add/commit/push、CI 状态那条链路一行都不复制到这里。

import { git, spawnScript } from './exec.mjs';

export async function status(repoRoot) {
  const { stdout, code, stderr } = await git(repoRoot, [
    '--no-optional-locks', 'status', '--porcelain=v2', '--branch', '--ahead-behind', '-z', '-uall',
  ]);
  if (code !== 0) throw new Error(`git status 失败：${(stderr || stdout).trim()}`);
  const records = stdout.split('\0');
  const entries = [];
  let branch = '', ahead = null, hasCommit = true;
  // v2 把分支与领先数放在头部。-z 保留文件名，重命名的旧路径占下一条记录。
  const pathField = { '1': 8, '2': 9, u: 10 };
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    if (record === '# branch.oid (initial)') hasCommit = false;
    if (record.startsWith('# branch.head ')) {
      const name = record.slice(14);
      branch = name === '(detached)' ? 'HEAD' : name;
    }
    const ab = /^# branch\.ab \+(\d+) -\d+$/.exec(record);
    if (ab) ahead = Number(ab[1]);
    if (record.startsWith('? ')) {
      entries.push({ xy: '??', path: record.slice(2), staged: false, untracked: true });
    } else if (record[0] in pathField) {
      const fields = record.split(' ');
      const xy = fields[1].replaceAll('.', ' ');
      const file = fields.slice(pathField[record[0]]).join(' ');
      entries.push({ xy, path: file, staged: xy[0] !== ' ', untracked: false });
      if (record[0] === '2') i++;
    }
  }
  return { entries, branch: hasCommit ? branch : '', ahead };
}

export async function diff(repoRoot, relPath = null, { staged = false } = {}) {
  const args = ['diff', '--no-color'];
  if (staged) args.push('--cached');
  if (relPath) args.push('--', relPath);
  const { stdout, code, stderr } = await git(repoRoot, args, { maxBuffer: 16 * 1024 * 1024 });
  if (code !== 0) return { ok: false, error: (stderr || stdout).trim() };
  return { ok: true, diff: stdout };
}

// 未跟踪文件的 diff 要特殊处理：git diff 看不到它们。
export async function untrackedDiff(repoRoot, relPath, maxLines = 400) {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  try {
    const text = await fs.readFile(path.join(repoRoot, relPath), 'utf8');
    const lines = text.split(/\r?\n/);
    const shown = lines.slice(0, maxLines).map((l) => `+${l}`);
    if (lines.length > maxLines) shown.push(`+…（还有 ${lines.length - maxLines} 行）`);
    return { ok: true, diff: `--- 新文件：${relPath} ---\n${shown.join('\n')}` };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// 起 push-blog.sh：调用方接 child.stdout / child.stderr 做流式回传。
// 注意 spawnScript 是 async 的（要先解析 bash），所以这里是同步返回不了的 ——
// 内部同步解析会阻塞事件循环，改用 spawnSync 也不合适；调用方必须 await。
export async function publish(repoRoot, message) {
  return spawnScript(repoRoot, 'scripts/push-blog.sh', [message || 'chore: 更新博客内容'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export async function recentCommits(repoRoot, limit = 5) {
  const { stdout, code } = await git(repoRoot, ['log', `-${limit}`, '--pretty=%h %s']);
  return code === 0 ? stdout.trim().split(/\r?\n/).filter(Boolean) : [];
}
