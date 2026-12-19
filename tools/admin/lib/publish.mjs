import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { previewRelease } from '../../../scripts/publish-reviewed.mjs';
import { git, spawnScript } from './exec.mjs';

const conflict = (message) => Object.assign(new Error(message), { status: 409 });

// 发布是「校验快照 → 提交/推送 → 等线上验收」的跨进程操作。任务和已审阅快照落盘，
// 重启后只能按 Git 事实继续：没有新提交的重新校验，已提交未推的只推同一 SHA，
// 已到远端的只确认，节点不一致时停下来让人判断。绝不自动强推。
export function publishService(root, onComplete, options = {}) {
  const reviews = new Map();
  const stateDir = options.stateDir || null;
  const statePath = stateDir ? path.join(stateDir, 'publish-job.json') : null;
  let job = null;
  let resume = null;

  function persist() {
    if (!statePath) return;
    mkdirSync(stateDir, { recursive: true });
    const temp = `${statePath}.${process.pid}.${randomUUID()}.tmp`;
    writeFileSync(temp, JSON.stringify({ version: 1, job }, null, 2), 'utf8');
    renameSync(temp, statePath);
  }

  function current() {
    if (!job) return null;
    const { base, input, ...visible } = job;
    return {
      ...visible,
      canRetry: !job.running && job.code !== 0 && Boolean(job.revision) &&
        job.reconciliation !== 'awaiting-ci' && job.reconciliation !== 'needs-confirmation',
    };
  }

  async function review(paths) {
    const preview = await previewRelease(root, paths);
    const token = randomUUID();
    // 保留最近的预览，供多个标签页各自确认。
    if (reviews.size >= 8) reviews.delete(reviews.keys().next().value);
    reviews.set(token, preview);
    return { token, base: preview.base, paths: preview.paths, diff: preview.diff };
  }

  function launch(base, reviewed, revision, extra = {}) {
    job = {
      id: randomUUID(), base, revision, stage: reviewed ? 'validate' : 'push', running: true, code: null,
      log: extra.log || '', input: reviewed,
      ...(extra.recovered ? { recovered: true, reconciliation: 'resuming' } : {}),
    };
    persist();
    void execute(job, reviewed);
    return current();
  }

  async function execute(task, reviewed) {
    let scratch;
    const append = (line) => { task.log = (task.log + line + '\n').slice(-180000); };
    try {
      let args = ['--push-reviewed', task.base, task.revision];
      if (reviewed) {
        scratch = await mkdtemp(path.join(tmpdir(), 'blog-publish-request-'));
        const file = path.join(scratch, 'review.json');
        // 只把已确认的快照信息交给发布脚本。预览的文本差异无需写盘。
        const { diff, ...manifest } = reviewed;
        await writeFile(file, JSON.stringify(manifest));
        args = ['--reviewed', file];
      }
      const child = await spawnScript(root, 'scripts/push-blog.sh', args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      const record = (line) => {
        const commit = /^BLOG_PUBLISH_COMMIT ([a-f0-9]{40}|[a-f0-9]{64})$/.exec(line);
        const stage = /^BLOG_PUBLISH_STAGE (push|verify)$/.exec(line);
        if (commit) {
          task.revision = commit[1];
          persist();
        } else if (stage) {
          task.stage = stage[1];
          persist();
        } else append(line);
      };
      child.stdout.setEncoding('utf8').on('data', (chunk) => {
        const lines = (stdout + chunk).split(/\r?\n/);
        stdout = lines.pop();
        lines.forEach(record);
      });
      child.stderr.setEncoding('utf8').on('data', (chunk) => append(chunk.trimEnd()));
      task.code = await new Promise((resolve, reject) => {
        child.once('error', reject);
        child.once('close', (code) => resolve(code ?? 1));
      });
      if (stdout) record(stdout.trimEnd());
    } catch (err) {
      append(`✗ ${err.message}`);
      task.code = 1;
    } finally {
      if (scratch) await rm(scratch, { recursive: true, force: true }).catch((err) => append(`⚠ ${err.message}`));
      task.running = false;
      persist();
      onComplete?.();
    }
  }

  function start(token, message) {
    if (job?.running) throw conflict('已有发布任务正在运行');
    const reviewed = reviews.get(token);
    if (!reviewed) throw conflict('发布预览已过期，请重新生成');
    if (job?.stage === 'push' && job.revision === reviewed.base && job.code !== 0) {
      throw conflict('上一个提交尚待推送，请先重试同一提交');
    }
    const title = typeof message === 'string' ? message.trim() : '';
    if (title.length > 300 || /[\r\n\0]/.test(title)) {
      throw Object.assign(new Error('提交说明应为 300 字符内的单行文本'), { status: 400 });
    }
    reviews.delete(token);
    return launch(reviewed.base, { ...reviewed, message: title || 'chore: 更新博客内容' }, null);
  }

  function retry(id) {
    if (job?.running) throw conflict('已有发布任务正在运行');
    if (job?.reconciliation === 'awaiting-ci' || job?.reconciliation === 'needs-confirmation') {
      throw conflict('该任务正在等待重启后的状态确认，请重新生成预览；不会自动重复推送或提交');
    }
    if (!job?.revision || job.id !== id || job.code === 0) throw conflict('没有可以重试的发布提交');
    return launch(job.base, null, job.revision);
  }

  async function gitText(args, opts = {}) {
    const result = await git(root, args, opts);
    return result.code === 0 ? result.stdout.trim() : null;
  }

  async function commitMatches(revision, input) {
    if (!revision || !input) return false;
    const tree = await gitText(['rev-parse', `${revision}^{tree}`]);
    const parents = await gitText(['rev-list', '--parents', '-n', '1', revision]);
    return tree === input.tree && parents?.split(/\s+/)[1] === input.base;
  }

  async function reconcile(task) {
    const local = await gitText(['rev-parse', 'HEAD']);
    const remoteLine = await gitText(['ls-remote', 'origin', 'refs/heads/main'], { timeoutMs: 45000 });
    const remote = remoteLine ? remoteLine.split(/\s/, 1)[0] : null;
    const input = task.input || null;
    let revision = task.revision || null;
    const uncertain = async (why) => {
      task.running = false;
      task.code = 1;
      task.reconciliation = 'needs-confirmation';
      task.log = (task.log + `\n▸ 重启对账：${why}。没有自动重推或生成新提交，请核对本地与远端后重新生成发布预览。\n`).slice(-180000);
      persist();
    };

    if (!revision && input && local && local !== task.base && await commitMatches(local, input)) {
      revision = local;
      task.revision = local;
      task.stage = 'push';
    }
    if (!revision) {
      if (local === task.base && remote === task.base && input) {
        task.log = (task.log + '\n▸ 重启后继续：已审阅快照尚未提交，重新执行隔离校验后提交；已确认的路径与快照未改变。\n').slice(-180000);
        persist();
        resume = () => launch(task.base, input, null, { recovered: true, log: task.log });
        return resume();
      }
      return uncertain('工作区已经变化，无法确认中断前是否生成了提交');
    }
    if (local === task.base && input && remote === task.base) {
      // 已算出修订号但尚未安装到 main：从原审阅快照重来，不把临时 commit 当已提交。
      task.revision = null;
      task.log = (task.log + '\n▸ 重启后继续：提交尚未落到 main，从已审阅快照重新执行。\n').slice(-180000);
      persist();
      return launch(task.base, input, null, { recovered: true, log: task.log });
    }
    if (local !== revision) return uncertain('本地 main 与任务记录的修订不一致');
    if (remote === revision) {
      task.running = false;
      task.stage = 'verify';
      task.reconciliation = 'awaiting-ci';
      task.code = 3;
      task.log = (task.log + `\n▸ 重启对账：远端已包含 ${revision.slice(0, 7)}，没有再次推送；线上验收请以部署状态为准。\n`).slice(-180000);
      persist();
      return;
    }
    if (remote === task.base) {
      task.log = (task.log + `\n▸ 重启后继续：本地已有 ${revision.slice(0, 7)}，只推送这个提交并核对线上状态。\n`).slice(-180000);
      persist();
      return launch(task.base, null, revision, { recovered: true, log: task.log });
    }
    return uncertain('远端 main 已不在已确认的基准或目标提交上');
  }

  let interrupted = false;
  if (statePath && existsSync(statePath)) {
    try {
      const saved = JSON.parse(readFileSync(statePath, 'utf8'));
      if (saved?.version === 1 && saved.job && typeof saved.job === 'object') job = saved.job;
    } catch {
      job = null;
    }
  }
  if (job?.running) {
    interrupted = true;
    job.running = false;
    job.recovered = true;
    job.code = 1;
    job.reconciliation = 'checking';
    job.log = (job.log || '') + '\n▸ 检测到上次进程中断，正在按本地提交、远端 main 与任务记录对账…\n';
    persist();
  }
  const ready = interrupted
    ? reconcile(job).catch(async (error) => {
        job.running = false;
        job.code = 1;
        job.reconciliation = 'needs-confirmation';
        job.log = (job.log || '') + `\n▸ 重启对账失败：${error.message}。没有自动重推。\n`;
        persist();
      })
    : Promise.resolve();

  return { review, current, start, retry, ready };
}
