// 管理页与 CLI 共用 push-blog.sh 的构建和推送步骤。这里负责冻结勾选文件和更新 Git 状态。
import { copyFile, lstat, mkdtemp, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { git, spawnScript } from '../tools/admin/lib/exec.mjs';
import { status } from '../tools/admin/lib/git.mjs';

const pathsArgs = (file) => [`--pathspec-from-file=${file}`, '--pathspec-file-nul'];
const nulList = (s) => s.split('\0').slice(0, -1);
const conflict = (message) => Object.assign(new Error(message), { status: 409 });

async function checked(root, args, opts) {
  const result = await git(root, args, opts);
  if (result.code !== 0) {
    throw new Error((result.stderr || result.stdout).trim() || `git ${args[0]} 执行失败`);
  }
  return result.stdout;
}

async function onMain(root) {
  const gitState = await status(root);
  if (gitState.branch !== 'main') throw conflict('请切换到 main 分支后再发布');
  const operations = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer'];
  const locations = await checked(root, ['rev-parse', '--path-format=absolute', ...operations.flatMap((name) => ['--git-path', name])]);
  for (const location of locations.trimEnd().split(/\r?\n/)) {
    try {
      await lstat(location);
    } catch (err) {
      if (err.code === 'ENOENT') continue;
      throw err;
    }
    throw conflict('请完成当前的 Git 合并、变基或拣选操作后再发布');
  }
  if (gitState.entries.some(({ xy }) => xy.includes('U') || ['AA', 'DD'].includes(xy))) {
    throw conflict('请先解决 Git 冲突');
  }
  return gitState;
}

async function snapshot(root, requested, scratch) {
  const state = await onMain(root);
  const base = (await checked(root, ['rev-parse', 'HEAD'])).trim();
  const entries = new Map(state.entries.map((entry) => [entry.path, entry]));
  if (!requested.length || requested.some((name) => !entries.has(name))) {
    throw conflict('请选择仍有改动的文件，再生成发布预览');
  }
  const paths = [...new Set(requested.flatMap((name) => [name, entries.get(name).oldPath].filter(Boolean)))].sort();
  const pathFile = path.join(scratch, 'paths');
  await writeFile(pathFile, `${paths.join('\0')}\0`);
  const selected = new Set(paths);
  const indexEntries = nulList(await checked(root, ['ls-files', '--stage', '-z']))
    .filter((line) => selected.has(line.slice(line.indexOf('\t') + 1))).join('\0');

  const index = path.join(scratch, 'snapshot-index');
  await rm(index, { force: true });
  const opts = { env: { ...process.env, GIT_INDEX_FILE: index } };
  await checked(root, ['read-tree', base], opts);
  await checked(root, ['--literal-pathspecs', 'add', '-A', ...pathsArgs(pathFile)], opts);
  const tree = (await checked(root, ['write-tree'], opts)).trim();
  const changed = nulList(await checked(root, ['diff', '--name-only', '--no-renames', '-z', base, tree])).sort();
  if (JSON.stringify(changed) !== JSON.stringify(paths)) {
    throw conflict('选中的路径与最终差异不一致。请检查是否漏选同一次改名的文件，或暂存和未暂存修改是否相互抵消');
  }
  return { base, tree, paths, indexEntries };
}

export async function previewRelease(root, requested) {
  if (!Array.isArray(requested) || requested.some((name) => typeof name !== 'string')) {
    throw Object.assign(new Error('文件选择无效'), { status: 400 });
  }
  const scratch = await mkdtemp(path.join(tmpdir(), 'blog-review-'));
  try {
    const reviewed = await snapshot(root, requested, scratch);
    const diff = await checked(root, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--find-renames',
      reviewed.base, reviewed.tree, '--'], { maxBuffer: 16 * 1024 * 1024 });
    if (diff.length > 1500000) throw conflict('差异预览超过 150 万字符，请分批发布');
    return { ...reviewed, requested, diff };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

function confirmSnapshot(reviewed, current) {
  if (current.base !== reviewed.base || current.tree !== reviewed.tree ||
      current.indexEntries !== reviewed.indexEntries ||
      JSON.stringify(current.paths) !== JSON.stringify(reviewed.paths)) {
    throw conflict('所选文件、暂存区或当前提交已变化，请重新生成发布预览');
  }
}

async function runPushScript(cwd, launcher, args) {
  const child = await spawnScript(cwd, launcher, args, { stdio: ['ignore', 'inherit', 'inherit'] });
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => resolve(code ?? 1));
  });
}

async function commitReviewed(root, reviewed, revision, scratch) {
  const index = (await checked(root, ['rev-parse', '--path-format=absolute', '--git-path', 'index'])).trimEnd();
  const lockPath = `${index}.lock`;
  const lock = await open(lockPath, 'wx').catch((err) => {
    if (err.code === 'EEXIST') throw conflict('Git 正在写暂存区，请稍后重新预览');
    throw err;
  });
  let installed = false;
  try {
    confirmSnapshot(reviewed, await snapshot(root, reviewed.requested, scratch));
    const prepared = path.join(scratch, 'prepared-index');
    await copyFile(index, prepared);
    const pathSet = new Set(reviewed.paths);
    const lines = nulList(await checked(root, ['ls-tree', '-r', '-z', reviewed.tree]))
      .filter((line) => pathSet.has(line.slice(line.indexOf('\t') + 1)));
    const removals = reviewed.paths.map((name) => `0 ${'0'.repeat(reviewed.base.length)}\t${name}`);
    await checked(root, ['-c', 'core.splitIndex=false', 'update-index', '-z', '--index-info'], {
      env: { ...process.env, GIT_INDEX_FILE: prepared },
      input: `${[...removals, ...lines].join('\0')}\0`,
    });
    await lock.writeFile(await readFile(prepared));
    await lock.close();
    await checked(root, ['update-ref', '-m', 'blog-admin: reviewed publish', 'refs/heads/main', revision, reviewed.base]);
    try {
      await rename(lockPath, index);
      installed = true;
    } catch (err) {
      await checked(root, ['update-ref', '-m', 'blog-admin: restore index update failure',
        'refs/heads/main', reviewed.base, revision]);
      throw err;
    }
  } finally {
    await lock.close();
    if (!installed) await rm(lockPath, { force: true });
  }
}

export async function publishReviewed(root, reviewed) {
  const scratch = await mkdtemp(path.join(tmpdir(), 'blog-publish-'));
  const launcher = path.join(root, 'scripts', 'push-blog.sh');
  try {
    confirmSnapshot(reviewed, await snapshot(root, reviewed.requested, scratch));
    const advertised = await checked(root, ['ls-remote', '--exit-code', 'origin', 'refs/heads/main'], { timeoutMs: 45000 });
    if (advertised.split(/\s/, 1)[0] !== reviewed.base) {
      throw conflict('本地基准与远端 main 不一致。请核对待推送提交或先同步远端，再重新预览');
    }
    const revision = (await checked(root, ['commit-tree', reviewed.tree, '-p', reviewed.base, '-m', reviewed.message])).trim();
    const isolated = path.join(scratch, 'site');
    await checked(root, ['clone', '--shared', '--no-checkout', '--quiet', '--', root, isolated]);
    await checked(isolated, ['checkout', '--detach', '--quiet', revision]);
    const code = await runPushScript(isolated, launcher, ['--validate-only']);
    if (code !== 0) return code;

    await commitReviewed(root, reviewed, revision, scratch);
    console.log(`BLOG_PUBLISH_COMMIT ${revision}`);
    console.log(`▸ 已提交：${revision.slice(0, 7)} ${reviewed.message}`);
    return await runPushScript(root, launcher, ['--push-reviewed', reviewed.base, revision]);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const reviewed = JSON.parse(await readFile(process.argv[2], 'utf8'));
    process.exitCode = await publishReviewed(process.cwd(), reviewed);
  } catch (err) {
    console.error(`✗ ${err.message}`);
    process.exitCode = 1;
  }
}
