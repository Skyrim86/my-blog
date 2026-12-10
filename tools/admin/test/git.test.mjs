import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { status } from '../lib/git.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'blog-admin-git-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
  const write = (file, content) => writeFile(path.join(root, file), content);
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Blog admin test');
  git('config', 'user.email', 'blog-admin@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  return { root, git, write };
}

test('reports upstream progress and keeps paths intact for renames and edits', async (t) => {
  const { root, git, write } = await fixture(t);
  await write('中文 笔记.md', 'original\n');
  await write('working.md', 'original\n');
  git('add', '.');
  git('commit', '-qm', 'initial');
  git('branch', 'upstream');
  git('branch', '--set-upstream-to=upstream');
  git('commit', '--allow-empty', '-qm', 'local commit');
  git('mv', '中文 笔记.md', '中文 新笔记.md');
  await write('working.md', 'updated\n');
  await write('新 草稿.md', 'draft\n');

  const result = await status(root);
  assert.equal(result.branch, 'main');
  assert.equal(result.ahead, 1);
  assert.deepEqual(result.entries.sort((a, b) => a.path.localeCompare(b.path)), [
    { xy: ' M', path: 'working.md', staged: false, untracked: false },
    { xy: 'R ', path: '中文 新笔记.md', oldPath: '中文 笔记.md', staged: true, untracked: false },
    { xy: '??', path: '新 草稿.md', staged: false, untracked: true },
  ].sort((a, b) => a.path.localeCompare(b.path)));
});

test('preserves branch status for unborn, untracked-upstream and detached repositories', async (t) => {
  const { root, git } = await fixture(t);
  assert.deepEqual(await status(root), { entries: [], branch: '', ahead: null, head: null });
  git('commit', '--allow-empty', '-qm', 'initial');
  const head = String(git('rev-parse', 'HEAD')).trim();
  assert.deepEqual(await status(root), { entries: [], branch: 'main', ahead: null, head });
  git('checkout', '--detach', '-q');
  assert.deepEqual(await status(root), { entries: [], branch: 'HEAD', ahead: null, head });
});
