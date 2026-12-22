// 知识确认：管理页里唯一的知识库写入口。
//
// 规则只有一份，在 tools/knowledge/kb.mjs 里：用户明确确认某个笔记块 → 在 Obsidian 笔记里
// 写入稳定标记 `<!-- kb:id -->` → registry 记录确认人 / 时间 / 原话 → sync 从已确认的
// registry 编译 data/notebook.json 与 data/concepts.json。这里不复刻解析、确认或编译逻辑：
// 读 overview 用 kb.mjs 导出的 parser 与 registry 读取函数；写操作一律 spawn 它的 CLI，
// 参数用 argv 数组逐个传递，设置 KB_ROOT 指向明确的仓库 / 隔离根。
//
// 旧版 admin 的笔记 / 概念直写通道（lib/notes.mjs、lib/concepts.mjs）默认停用，
// 只有显式设置 ADMIN_LEGACY_KB=1 才允许，避免两个写者静默改同一批快照。
import { existsSync } from 'node:fs';
import { lstat, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { DEFAULT_VAULT, loadRegistry, parseNoteWithMarkers, validateRegistry } from '../../knowledge/kb.mjs';
import { run } from './exec.mjs';

export const KB_SCRIPT = fileURLToPath(new URL('../../knowledge/kb.mjs', import.meta.url));
export const KB_ID_RE = /^[a-z][a-z0-9-]{1,59}$/;
export const KB_SCAN_LIMIT = { files: 800, depth: 8, bytes: 2 * 1024 * 1024 };
export const KB_LIMITS = { note: 400, id: 60, title: 300, quote: 1200, by: 80, alias: 80, aliases: 20 };

export class KnowledgeError extends Error {
  constructor(message, status = 400, code = 'KB_BAD_REQUEST') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function legacyKbEnabled(env = process.env) {
  return env.ADMIN_LEGACY_KB === '1';
}

export function resolveKbVault(env = process.env, fallback = DEFAULT_VAULT) {
  const configured = env.ADMIN_KB_VAULT || env.KB_VAULT;
  return configured ? path.resolve(configured) : path.resolve(fallback);
}

function cleanText(value, label, { max, required = true } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new KnowledgeError(`缺少${label}`, 400, 'KB_BAD_REQUEST');
    return '';
  }
  if (typeof value !== 'string') throw new KnowledgeError(`${label}必须是文本`, 400, 'KB_BAD_REQUEST');
  const text = value.trim();
  if (required && !text) throw new KnowledgeError(`${label}不能为空`, 400, 'KB_BAD_REQUEST');
  if (max && text.length > max) throw new KnowledgeError(`${label}过长（上限 ${max} 字符）`, 400, 'KB_BAD_REQUEST');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) {
    throw new KnowledgeError(`${label}含有不可见控制字符`, 400, 'KB_BAD_REQUEST');
  }
  return text;
}

export function validateKbId(value) {
  const id = cleanText(value, '知识标识', { max: KB_LIMITS.id });
  if (!KB_ID_RE.test(id) || ['index', 'page'].includes(id)) {
    throw new KnowledgeError('知识标识需小写字母开头，只含小写字母、数字、短横线，长度 2–60，且不能是 index / page', 400, 'KB_BAD_ID');
  }
  return id;
}

export function validateKbNote(value) {
  const note = cleanText(value, '笔记路径', { max: KB_LIMITS.note }).replaceAll('\\', '/').replace(/^\.\//, '');
  if (!note || note.startsWith('/') || /^[A-Za-z]:/.test(note) || note.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new KnowledgeError('笔记路径必须是 vault 内的相对路径', 400, 'KB_BAD_PATH');
  }
  return note;
}

export function normaliseAliases(value) {
  let raw = [];
  if (Array.isArray(value)) raw = value;
  else if (typeof value === 'string') raw = value.split(/[,，\n]/);
  else if (value !== undefined && value !== null) throw new KnowledgeError('别名需为文本数组', 400, 'KB_BAD_ALIAS');
  const aliases = [];
  for (const item of raw) {
    if (typeof item !== 'string') throw new KnowledgeError('别名需为文本', 400, 'KB_BAD_ALIAS');
    const alias = item.trim();
    if (!alias) continue;
    if (alias.length > KB_LIMITS.alias) throw new KnowledgeError(`单个别名过长（上限 ${KB_LIMITS.alias}）`, 400, 'KB_BAD_ALIAS');
    if (!aliases.some((existing) => existing.normalize('NFKC').toLowerCase() === alias.normalize('NFKC').toLowerCase())) aliases.push(alias);
  }
  if (aliases.length > KB_LIMITS.aliases) throw new KnowledgeError(`别名过多（上限 ${KB_LIMITS.aliases} 个）`, 400, 'KB_BAD_ALIAS');
  return aliases;
}

export function validateConfirmInput(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new KnowledgeError('请求体无效', 400, 'KB_BAD_REQUEST');
  const note = validateKbNote(body.note);
  const id = validateKbId(body.id);
  const title = cleanText(body.title, '笔记块标题', { max: KB_LIMITS.title });
  if (/[\r\n]/.test(title)) throw new KnowledgeError('笔记块标题不能换行', 400, 'KB_BAD_REQUEST');
  const quote = cleanText(body.quote, '确认原话', { max: KB_LIMITS.quote });
  const by = cleanText(body.by, '确认人', { max: KB_LIMITS.by, required: false }) || 'Skyrim';
  return { note, id, title, quote, by, aliases: normaliseAliases(body.aliases) };
}

/** 用 kb.mjs 的解析器读 vault，仅作候选展示；不写任何文件。 */
async function collectVaultNotes(vault) {
  const notes = [];
  const errors = [];
  let truncated = false;
  let count = 0;
  async function walk(dir, rel, depth) {
    if (depth > KB_SCAN_LIMIT.depth) return;
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (err) {
      if (depth === 0) return;
      errors.push({ path: rel || '.', message: `无法读取目录：${err.message}` });
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
      const abs = path.join(dir, entry.name);
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(abs, childRel, depth + 1);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      if (count >= KB_SCAN_LIMIT.files) {
        truncated = true;
        return;
      }
      count += 1;
      try {
        const info = await lstat(abs);
        if (!info.isFile() || info.isSymbolicLink()) continue;
        if (info.size > KB_SCAN_LIMIT.bytes) {
          errors.push({ path: childRel, message: `文件超过 ${Math.round(KB_SCAN_LIMIT.bytes / 1024 / 1024)}MB 扫描上限` });
          continue;
        }
        const raw = await readFile(abs, 'utf8');
        const parsed = parseNoteWithMarkers(childRel, raw);
        notes.push({ path: childRel, parsed });
      } catch (err) {
        errors.push({ path: childRel, message: err.message });
      }
    }
  }
  if (existsSync(vault)) {
    const stat = await lstat(vault).catch(() => null);
    if (stat?.isDirectory() && !stat.isSymbolicLink()) await walk(vault, '', 0);
  }
  return { notes, errors, truncated };
}

function safeJson(text, fallback = null) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

async function snapshotCounts(root) {
  const read = async (rel) => {
    const value = safeJson(await readFile(path.join(root, rel), 'utf8').catch(() => ''), null);
    return Array.isArray(value) ? value.length : null;
  };
  return {
    notebook: await read('data/notebook.json'),
    concepts: await read('data/concepts.json'),
    registry: existsSync(path.join(root, 'data/knowledge-registry.json')),
  };
}

/**
 * 只读总览：vault 里可确认的候选块、已确认 registry 条目与快照计数。
 * root = KB_ROOT（data/knowledge-registry.json 等所在仓库）；vault = Obsidian 笔记目录。
 */
export async function overview({ root, vault }) {
  const vaultExists = existsSync(vault);
  const registry = await loadRegistry(root).catch((err) => {
    throw new KnowledgeError(`知识登记表无法读取：${err.message}`, 500, 'KB_REGISTRY');
  });
  let registryError = null;
  try {
    validateRegistry(registry);
  } catch (err) {
    registryError = err.message;
  }
  const entries = Array.isArray(registry.entries) ? registry.entries : [];
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const { notes: rawNotes, errors, truncated } = await collectVaultNotes(vault);
  const notes = [];
  const candidates = [];
  const pendingMarkers = [];
  const confirmedIdsSeen = new Set();
  for (const { path: rel, parsed } of rawNotes) {
    const blocks = [];
    for (const part of parsed.parts || []) {
      if (!part.kind) continue;
      const registered = Boolean(part.stable && byId.has(part.id));
      if (registered) confirmedIdsSeen.add(part.id);
      const block = {
        note: rel,
        noteTitle: parsed.title,
        noteSlug: parsed.id,
        section: parsed.sections ? `§ ${parsed.sections.join(', ')}` : '',
        kind: part.kind,
        title: part.title,
        number: part.number || '',
        body: part.body || '',
        hint: Boolean(part.hint),
        stable: Boolean(part.stable),
        markerId: part.stable ? part.id : null,
        registered,
      };
      blocks.push(block);
      if (!part.stable) {
        if (!parsed.demo) candidates.push(block);
      } else if (!registered) {
        pendingMarkers.push({ ...block, reason: '笔记里已有标记但未登记；kb.mjs 拒绝再次确认，请先核对或移除标记' });
      }
    }
    notes.push({
      path: rel,
      id: parsed.id,
      title: parsed.title,
      subject: parsed.subject,
      branch: parsed.branch,
      topic: parsed.topic,
      course: parsed.course || '',
      lecture: parsed.lecture || '',
      demo: Boolean(parsed.demo),
      blocks,
    });
  }
  const confirmed = entries.map((entry) => {
    const hit = rawNotes.find((item) => item.path === entry.note);
    const parsed = hit?.parsed || null;
    const part = parsed?.parts?.find((item) => item.stable && item.id === entry.id) || null;
    return {
      id: entry.id,
      note: entry.note,
      aliases: Array.isArray(entry.aliases) ? entry.aliases : [],
      confirmed: entry.confirmed || null,
      noteTitle: parsed?.title || '',
      liveTitle: part?.title || '',
      kind: part?.kind || '',
      markerFound: Boolean(part),
      noteExists: Boolean(parsed),
    };
  });
  return {
    ok: true,
    root,
    vault,
    vaultExists,
    registryError,
    notes,
    candidates,
    pendingMarkers,
    confirmed,
    errors: errors.slice(0, 30),
    errorsTotal: errors.length,
    truncated,
    counts: {
      notes: notes.length,
      candidates: candidates.length,
      confirmed: confirmed.length,
      pendingMarkers: pendingMarkers.length,
    },
    snapshots: await snapshotCounts(root),
  };
}

export function parseKbJson(stdout) {
  const text = String(stdout || '').trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) return safeJson(text.slice(start, end + 1), null);
    return null;
  }
}

/** 调 kb.mjs CLI（argv 数组，不经 shell）；KB_ROOT 固定为 root，避免落到别的仓库。 */
export async function runKb(root, args, { timeoutMs = 120000 } = {}) {
  const env = { ...process.env, KB_ROOT: path.resolve(root), PYTHONUTF8: '1' };
  const result = await run(process.execPath, [KB_SCRIPT, ...args], {
    cwd: path.resolve(root), env, timeoutMs, maxBuffer: 8 * 1024 * 1024,
  });
  return cost(result);
}

function cost(result) {
  return { code: result.code, stdout: result.stdout, stderr: result.stderr, timedOut: result.timedOut };
}

function failure(action, result) {
  const detail = String(result.stderr || result.stdout || '').trim().split(/\r?\n/).filter(Boolean).slice(-4).join(' / ');
  const message = result.timedOut
    ? `kb.mjs ${action} 超时`
    : `kb.mjs ${action} 失败${detail ? `：${detail}` : `（退出码 ${result.code}）`}`;
  return new KnowledgeError(message.slice(0, 900), 422, 'KB_ACTION_FAILED');
}

export async function confirmViaKb(root, vault, body) {
  const input = validateConfirmInput(body);
  if (!existsSync(vault)) throw new KnowledgeError('找不到笔记 vault，无法确认；请检查 ADMIN_KB_VAULT', 400, 'KB_VAULT_MISSING');
  const args = ['confirm', '--note', input.note, '--id', input.id, '--title', input.title, '--quote', input.quote, '--by', input.by];
  for (const alias of input.aliases) args.push('--alias', alias);
  args.push('--vault', vault, '--json');
  const result = await runKb(root, args);
  if (result.code !== 0) throw failure('confirm', result);
  const parsed = parseKbJson(result.stdout);
  return { ok: true, action: 'confirm', id: input.id, note: input.note, result: parsed, output: result.stdout.trim() };
}

export async function removeViaKb(root, id) {
  const target = validateKbId(id);
  const result = await runKb(root, ['remove', target, '--json']);
  if (result.code !== 0) throw failure('remove', result);
  return { ok: true, action: 'remove', id: target, result: parseKbJson(result.stdout), output: result.stdout.trim() };
}

export async function syncViaKb(root, vault) {
  if (!existsSync(vault)) throw new KnowledgeError('找不到笔记 vault，无法 sync；请检查 ADMIN_KB_VAULT', 400, 'KB_VAULT_MISSING');
  const result = await runKb(root, ['sync', '--vault', vault, '--json']);
  if (result.code !== 0) throw failure('sync', result);
  return { ok: true, action: 'sync', result: parseKbJson(result.stdout), output: result.stdout.trim() };
}

export async function checkViaKb(root, vault) {
  const args = ['check', '--json'];
  if (vault) args.push('--vault', vault);
  const result = await runKb(root, args);
  const parsed = parseKbJson(result.stdout);
  return {
    ok: result.code === 0 && parsed?.ok !== false,
    action: 'check',
    exitCode: result.code,
    result: parsed,
    output: result.stdout.trim() || result.stderr.trim(),
  };
}
