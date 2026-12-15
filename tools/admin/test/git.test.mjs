import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { status, contentHistory } from '../lib/git.mjs';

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

test('restore previews use only committed Markdown bodies at the selected path', async t => {
  const {root, git, write} = await fixture(t);
  await mkdir(path.join(root, 'content'));
  const file = 'content/版本.md';
  await write(file, '---\ntitle: old\n---\nold body');
  git('add', file);
  git('commit', '-qm', 'first');
  await write(file, 'second');
  git('commit', '-qam', 'second');
  await write(file, 'unsaved');
  const {versions} = await contentHistory(root, file);
  assert.equal(versions.length, 2);
  assert.equal((await contentHistory(root, file, versions[1].id)).body, 'old body');
  assert.equal((await contentHistory(root, file, versions[0].id)).body, 'second');
  assert.equal(await readFile(path.join(root, file), 'utf8'), 'unsaved');
  await assert.rejects(contentHistory(root, '../outside.md'));
  await assert.rejects(contentHistory(root, file, 'HEAD'));
  await assert.rejects(contentHistory(root, 'content/other.md', versions[0].id));
});
