import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { previewRelease } from '../../../scripts/publish-reviewed.mjs';
import { spawnScript } from './exec.mjs';

const conflict = (message) => Object.assign(new Error(message), { status: 409 });

export function publishService(root, onComplete) {
  const reviews = new Map();
  let job = null;

  async function review(paths) {
    const preview = await previewRelease(root, paths);
    const token = randomUUID();
    // 保留最近的预览，供多个标签页各自确认。
    if (reviews.size >= 8) reviews.delete(reviews.keys().next().value);
    reviews.set(token, preview);
    return { token, base: preview.base, paths: preview.paths, diff: preview.diff };
  }

  function current() {
    if (!job) return null;
    const { base, ...visible } = job;
    return { ...visible, canRetry: !job.running && job.code !== 0 && Boolean(job.revision) };
  }

  function launch(base, reviewed, revision) {
    job = { id: randomUUID(), base, revision, stage: reviewed ? 'validate' : 'push', running: true, code: null, log: '' };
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
        if (commit) task.revision = commit[1];
        else if (stage) task.stage = stage[1];
        else append(line);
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
      onComplete();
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
    if (!job?.revision || job.id !== id || job.code === 0) throw conflict('没有可以重试的发布提交');
    return launch(job.base, null, job.revision);
  }

  return { review, current, start, retry };
}
