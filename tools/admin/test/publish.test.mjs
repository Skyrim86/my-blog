import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { previewRelease, publishReviewed } from '../../../scripts/publish-reviewed.mjs';
import { runScript } from '../lib/exec.mjs';
import { publishService } from '../lib/publish.mjs';

async function fixture(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'blog-publish test-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = path.join(temp, '站点');
  const remote = path.join(temp, 'origin.git');
  await mkdir(path.join(root, 'scripts'), { recursive: true });
  await copyFile(new URL('../../../scripts/push-blog.sh', import.meta.url), path.join(root, 'scripts', 'push-blog.sh'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const write = (name, text) => writeFile(path.join(root, name), text);
  await write('hugo.toml', 'title = "Fixture"\n');
  await write('selected.txt', 'base\n');
  await write('other.txt', 'base\n');
  await write('旧 名.txt', 'rename content\n');
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Blog admin test');
  git('config', 'user.email', 'blog-admin@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('add', '.');
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  git('init', '-q', '--bare', '-b', 'main', remote);
  git('remote', 'add', 'origin', remote);
  git('push', '-qu', 'origin', 'main');
  return { root, remote, base, git, write };
}

test('publishes the reviewed tree, preserves other staged and working files, and retries the exact commit', async (t) => {
  const { root, remote, base, git, write } = await fixture(t);
  await write('selected.txt', 'staged\n');
  git('add', 'selected.txt');
  await write('selected.txt', 'selected final\n');
  await write('other.txt', 'other staged\n');
  git('add', 'other.txt');
  await write('other.txt', 'other final\n');
  await write('新增 [图].txt', 'new\n');
  await write('private.txt', 'local only\n');
  git('mv', '旧 名.txt', '中文 新名.txt');

  const reviewed = await previewRelease(root, ['selected.txt', '新增 [图].txt', '中文 新名.txt']);
  assert.deepEqual(new Set(reviewed.paths), new Set(['selected.txt', '新增 [图].txt', '旧 名.txt', '中文 新名.txt']));
  assert.match(reviewed.diff, /\+selected final/);
  assert.doesNotMatch(reviewed.diff, /other final|local only/);

  // 阅读 origin 仍然成功，只有 pushurl 失败。用同一 SHA 重试前再制造无关编辑。
  git('remote', 'set-url', '--push', 'origin', path.join(root, 'missing-remote.git'));
  assert.notEqual(await publishReviewed(root, { ...reviewed, message: 'reviewed' }), 0);
  const revision = git('rev-parse', 'HEAD');
  assert.equal(git('rev-parse', 'HEAD^'), base);
  assert.equal(git('rev-parse', 'HEAD^{tree}'), reviewed.tree);
  assert.equal(git('show', 'HEAD:selected.txt'), 'selected final');
  assert.equal(git('show', ':other.txt'), 'other staged');
  assert.equal(git('show', 'HEAD:other.txt'), 'base');
  assert.equal(git('status', '--porcelain').split('\n').map((line) => line.trim()).join('\n'), 'MM other.txt\n?? private.txt');
  git('remote', 'set-url', '--push', 'origin', remote);
  await write('selected.txt', 'new local edit after commit\n');

  const retry = await runScript(root, 'scripts/push-blog.sh', ['--push-reviewed', base, revision]);
  assert.equal(retry.code, 3, retry.stderr); // 本地 bare origin 没有部署 CI。
  assert.equal(git('rev-parse', 'HEAD'), revision);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/main').split(/\s/, 1)[0], revision);
  const again = await runScript(root, 'scripts/push-blog.sh', ['--push-reviewed', base, revision]);
  assert.equal(again.code, 3, again.stderr);
  assert.match(git('diff', '--', 'selected.txt'), /\+new local edit after commit/);
});

test('refuses a changed review and leaves HEAD and the index untouched', async (t) => {
  const { root, base, git, write } = await fixture(t);
  await write('selected.txt', 'approved\n');
  const reviewed = await previewRelease(root, ['selected.txt']);
  await write('selected.txt', 'changed after preview\n');
  await assert.rejects(publishReviewed(root, { ...reviewed, message: 'stale' }), /已变化/);
  assert.equal(git('rev-parse', 'HEAD'), base);
  assert.equal(git('diff', '--cached'), '');
  assert.match(git('diff'), /\+changed after preview/);
});

test('accepts only one running job and exposes its result after the request has returned', async (t) => {
  const { root, write } = await fixture(t);
  await write('selected.txt', 'reviewed\n');
  await write('scripts/push-blog.sh', "sleep 1\nprintf 'review rejected\\n'\nexit 1\n");
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });
  const service = publishService(root, finish);
  const review = await service.review(['selected.txt']);
  const task = service.start(review.token, 'reviewed');
  assert.equal(task.running, true);
  assert.throws(() => service.start(review.token, 'duplicate'), /已有发布任务/);
  await finished;
  assert.equal(service.current().id, task.id);
  assert.equal(service.current().code, 1);
  assert.equal(service.current().canRetry, false);
  assert.match(service.current().log, /review rejected/);
});

test('完成的发布任务落盘，重启服务后仍能读出同一任务与结论', async (t) => {
  const { root, write } = await fixture(t);
  const stateDir = await mkdtemp(path.join(tmpdir(), 'blog-publish-state-'));
  t.after(() => rm(stateDir, { recursive: true, force: true }));
  await write('selected.txt', 'reviewed with saved state\n');
  await write('scripts/push-blog.sh', "echo 'BLOG_PUBLISH_STAGE push'\necho 'BLOG_PUBLISH_STAGE verify'\nexit 0\n");
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });
  const service = publishService(root, finish, { stateDir });
  const review = await service.review(['selected.txt']);
  const task = service.start(review.token, 'persist me');
  await finished;
  const saved = JSON.parse(await readFile(path.join(stateDir, 'publish-job.json'), 'utf8'));
  assert.equal(saved.version, 1);
  assert.equal(saved.job.id, task.id);
  assert.equal(saved.job.code, 0);
  assert.equal(saved.job.running, false);

  const again = publishService(root, () => {}, { stateDir });
  await again.ready;
  assert.equal(again.current().id, task.id);
  assert.equal(again.current().code, 0);
  assert.equal(again.current().running, false);
});

test('中断在提交之前且工作区与远端都未动时，重启会自动从已审阅快照继续', async (t) => {
  const { root, base, write } = await fixture(t);
  const stateDir = await mkdtemp(path.join(tmpdir(), 'blog-publish-resume-'));
  t.after(() => rm(stateDir, { recursive: true, force: true }));
  await write('selected.txt', 'resume this snapshot\n');
  const reviewed = await previewRelease(root, ['selected.txt']);
  await writeFile(path.join(stateDir, 'publish-job.json'), JSON.stringify({
    version: 1,
    job: {
      id: 'interrupted-before-commit', base, revision: null, stage: 'validate', running: true, code: null, log: '',
      input: { ...reviewed, message: 'reviewed resume' },
    },
  }));
  await write('scripts/push-blog.sh', "echo 'BLOG_PUBLISH_STAGE push'\necho 'BLOG_PUBLISH_STAGE verify'\nexit 0\n");
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });
  const service = publishService(root, finish, { stateDir });
  await service.ready;
  await finished;
  assert.equal(service.current().code, 0);
  assert.equal(service.current().recovered, true);
  assert.match(service.current().log, /已从已审阅快照继续|重启后继续/);
});

test('中断时提交已经到达远端，重启只确认状态而不再次推送', async (t) => {
  const { root, base, git, write } = await fixture(t);
  const stateDir = await mkdtemp(path.join(tmpdir(), 'blog-publish-verify-'));
  t.after(() => rm(stateDir, { recursive: true, force: true }));
  await write('selected.txt', 'already pushed\n');
  await write('scripts/push-blog.sh', "touch should-not-run\nexit 0\n");
  git('add', 'selected.txt');
  git('commit', '-qm', 'already pushed');
  const revision = git('rev-parse', 'HEAD');
  git('push', '-q', 'origin', 'main');
  await writeFile(path.join(stateDir, 'publish-job.json'), JSON.stringify({
    version: 1,
    job: { id: 'interrupted-after-push', base, revision, stage: 'push', running: true, code: null, log: '' },
  }));
  let completed = false;
  const service = publishService(root, () => { completed = true; }, { stateDir });
  await service.ready;
  assert.equal(service.current().running, false);
  assert.equal(service.current().reconciliation, 'awaiting-ci');
  assert.equal(service.current().code, 3);
  assert.equal(service.current().canRetry, false);
  await assert.rejects(readFile(path.join(root, 'should-not-run')), /ENOENT/);
  assert.equal(git('rev-parse', 'HEAD'), revision);
  assert.equal(completed, false);
});
