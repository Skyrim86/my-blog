#!/usr/bin/env node
// Personal learning knowledge base — canonical source and compiler.
//
// Source of truth: a real personal note in the Obsidian vault (or an explicitly
// marked test fixture). The user confirms individual note blocks; this tool then
// marks the block with a stable, invisible HTML comment and records only that
// confirmation + stable id + aliases in data/knowledge-registry.json.
//
// data/notebook.json and data/concepts.json are reproducible build snapshots
// (used by Hugo/CI where the vault does not exist). They are never authored by
// AI from a course: the compiler only copies the confirmed note block itself.
//
// Commands:
//   node tools/knowledge/kb.mjs confirm --note Study/Statistics/Notes.md \
//        --id ar-model --title "AR 模型" --quote "<用户的确认原话>" [--alias "AR(p)"] [--vault PATH]
//   node tools/knowledge/kb.mjs sync [--vault PATH]
//   node tools/knowledge/kb.mjs check [--vault PATH] [--json]
//   node tools/knowledge/kb.mjs alias <id> --add "自回归模型" | --remove "旧别名"
//   node tools/knowledge/kb.mjs remove <id>
//   node tools/knowledge/kb.mjs list [--json]
//
// No vault path or user quote is invented here. In a fresh clone without the
// vault, `sync`/`confirm` fail unless --vault points to an explicit directory;
// `check` still verifies the committed snapshots.
import { readFile, writeFile, rename, readdir, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, relative, basename, isAbsolute, dirname, sep } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = process.env.KB_ROOT
  ? resolve(process.env.KB_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEFAULT_VAULT = resolve(ROOT, '../../../../01_Learning/Notes');
export const REGISTRY = 'data/knowledge-registry.json';
export const NOTEBOOK = 'data/notebook.json';
export const CONCEPTS = 'data/concepts.json';

const ID_RE = /^[a-z][a-z0-9-]{1,59}$/;
const KINDS = {
  definition: '定义', axiom: '公理', theorem: '定理', lemma: '引理', corollary: '推论',
  proposition: '命题', property: '性质', formula: '公式', algorithm: '算法', method: '方法',
  concept: '概念', structure: '数据结构', model: '模型', result: '结论',
};
const EXTRAS = { proof: '证明', example: '例子', counterexample: '反例', warning: '注意', supplement: '整理补充' };
const CALLOUT_RE = /^> *\[!(\w+)\][+-]?\s*(.*)$/;
const HINT_RE = new RegExp('^(?:#{2,6} +|\\*\\*)(' + Object.values(KINDS).join('|') + ')(?:\\*\\*|[：: ]+)\\s*(.+)$');
const MARKER_RE = /^\s*<!--\s*kb:([a-z][a-z0-9-]{1,59})\s*-->\s*$/;
// Keep this aligned with tools/admin/lib/notes.mjs (same callout vocabulary).
const norm = s => String(s).normalize('NFKC').trim().toLowerCase();
const shortHash = x => createHash('sha256').update(x).digest('hex').slice(0, 20);

export class KbError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

function fail(code, message) { throw new KbError(code, message); }
function safeRelative(p) {
  const value = String(p || '').replaceAll('\\', '/').replace(/^\.\//, '');
  if (!value || isAbsolute(value) || value.split('/').includes('..') || value.startsWith('/')) {
    fail('KB_BAD_PATH', `笔记路径必须是 vault 内的相对路径：${p}`);
  }
  return value;
}
function parseScalar(v) {
  const s = String(v ?? '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
  return s;
}

/** Parse note metadata + blocks. Unlike the legacy parser, a standalone HTML
 * marker line (<!-- kb:id -->) binds the next callout to a stable id. */
export function parseNoteWithMarkers(relPath, raw) {
  const rel = safeRelative(relPath);
  const text = String(raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const fm = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!fm && text.startsWith('---\n')) fail('KB_NOTE_META', `${rel}：属性区缺少结束标记`);
  const meta = {};
  for (const line of (fm?.[1] || '').split('\n')) {
    const field = line.match(/^([\w-]+):[ \t]*(.*)$/);
    if (field) meta[field[1]] = parseScalar(field[2]);
  }
  if (meta.publish !== undefined && !/^true$/i.test(meta.publish)) {
    fail('KB_NOTE_UNPUBLISHED', `${rel}：publish 不是 true，不能进入个人知识库`);
  }
  const bodyText = text.slice(fm?.[0].length || 0);
  const slug = meta.slug || '';
  if (!slug) fail('KB_NOTE_SLUG', `${rel}：笔记缺少 slug（用于 /notes/<slug>/ 的稳定地址）`);
  if (!/^[a-z][a-z0-9-]{0,59}$/.test(slug) || ['index', 'page'].includes(slug)) {
    fail('KB_NOTE_SLUG', `${rel}：slug 只允许小写英文字母、数字和短横线`);
  }
  const title = meta.title || basename(rel, '.md');
  const subject = meta.subject || 'math';
  const branch = meta.branch || (subject === 'cs' ? '程序设计基础' : '数学基础');
  const chapter = meta.chapter || '1';
  const topic = meta.topic || title;
  const course = meta.course || '';
  const lecture = meta.lecture || '';
  const demo = meta.demo === 'true';
  const sections = [...new Set((meta.sections || '').split(/[,， ]+/).filter(Boolean))];
  if (sections.some(x => !/^\d+\.\d+$/.test(x))) fail('KB_NOTE_SECTIONS', `${rel}：sections 需为逗号分隔的章节号，如 "1.2, 1.3"`);

  const lines = bodyText.split('\n');
  const parts = [];
  const plain = [];
  const counts = new Map();
  const markers = new Map();       // stable id -> callout title
  let pendingMarker = null;
  let fence = '';

  function flushPlain() {
    const body = plain.join('\n').trim();
    if (body) parts.push({ body, anchor: 'paragraph-' + parts.length });
    plain.length = 0;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const marker = line.match(MARKER_RE);
    if (marker) {
      if (pendingMarker) fail('KB_MARKER_STACK', `${rel}:${i + 1}：标记 ${pendingMarker} 后面没有紧跟 callout`);
      pendingMarker = { id: marker[1], line: i + 1 };
      continue;
    }
    const fenceMark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (fence || fenceMark) {
      if (!fence) fence = fenceMark;
      else if (fenceMark?.startsWith(fence)) fence = '';
      plain.push(line);
      continue;
    }
    const call = line.match(CALLOUT_RE);
    const hint = line.match(HINT_RE);
    const type = call?.[1].toLowerCase();
    const kind = KINDS[type] || hint?.[1];
    if ((Object.hasOwn(EXTRAS, type) || !type) && !hint && !pendingMarker) {
      // not a knowledge callout; ordinary prose or an extra callout belonging to previous block
    }
    if (!Object.hasOwn(KINDS, type) && !hint && !Object.hasOwn(EXTRAS, type)) {
      if (pendingMarker) fail('KB_MARKER_TARGET', `${rel}:${pendingMarker.line}：标记 ${pendingMarker.id} 后面必须是定义/定理等知识点 callout`);
      plain.push(line);
      continue;
    }
    flushPlain();
    let label = (call || hint)[2].trim();
    const extraLines = [];
    if (hint) {
      while (i + 1 < lines.length && !/^(?:#|>|`{3,}|~~~)/.test(lines[i + 1]) && !HINT_RE.test(lines[i + 1]) && lines[i + 1].trim()) {
        extraLines.push(lines[++i]);
      }
    } else {
      while (/^>/.test(lines[i + 1] || '')) extraLines.push(lines[++i].replace(/^> ?/, ''));
    }
    if (type === 'supplement' && label) label = EXTRAS.supplement + ' · ' + label;
    if (Object.hasOwn(EXTRAS, type)) {
      if (pendingMarker) fail('KB_MARKER_TARGET', `${rel}:${pendingMarker.line}：标记不能放在附属 callout 上`);
      const last = parts.at(-1);
      if (last && last.kind) last.extra.push({ type, label: label || EXTRAS[type], body: extraLines.join('\n') });
      else parts.push({ body: '**' + (label || EXTRAS[type]) + '**\n\n' + extraLines.join('\n') });
      continue;
    }
    const n = (counts.get(kind) || 0) + 1;
    counts.set(kind, n);
    const manual = label.match(/^(\d+(?:\.\d+)+)\s+/);
    if (manual) label = label.slice(manual[0].length);
    const part = {
      kind, title: label, number: manual?.[1] || chapter + '.' + n, extra: [], hint: Boolean(hint),
      id: 'k-' + shortHash(slug + ':' + norm(label)), body: '', stable: false,
    };
    if (pendingMarker) {
      const { id } = pendingMarker;
      if (markers.has(id)) fail('KB_MARKER_DUPLICATE', `${rel}:${pendingMarker.line}：稳定标识 ${id} 在同一笔记里重复`);
      markers.set(id, { title: label, line: pendingMarker.line, part });
      part.id = id;
      part.stable = true;
      pendingMarker = null;
    }
    let dest = part;
    for (const s of extraLines) {
      const sub = s.match(/^> *\[!(proof|example|counterexample|warning|supplement)\][+-]?\s*(.*)$/);
      if (sub) {
        dest = { type: sub[1], label: sub[1] === 'supplement' && sub[2] ? EXTRAS.supplement + ' · ' + sub[2] : sub[2] || EXTRAS[sub[1]], body: '' };
        part.extra.push(dest);
        continue;
      }
      if (!s.startsWith('>')) dest = part;
      dest.body += (dest === part ? s : s.replace(/^> ?/, '')) + '\n';
    }
    part.body = part.body.trim();
    parts.push(part);
  }
  if (pendingMarker) fail('KB_MARKER_TARGET', `${rel}:${pendingMarker.line}：标记 ${pendingMarker.id} 后面没有 callout`);
  flushPlain();
  return {
    id: slug, title, subject, branch, chapter, topic, course, lecture, demo,
    ...(sections.length ? { sections } : {}), parts, markers,
  };
}

export async function loadRegistry(root = ROOT) {
  const raw = await readFile(join(root, REGISTRY), 'utf8');
  let data;
  try { data = JSON.parse(raw); } catch { fail('KB_REGISTRY_JSON', `${REGISTRY} 不是合法 JSON`); }
  if (!data || data.schema_version !== 1 || !Array.isArray(data.entries)) {
    fail('KB_REGISTRY_SCHEMA', `${REGISTRY} 需要 schema_version: 1 与 entries: []`);
  }
  return data;
}

export function validateRegistry(reg) {
  const ids = new Set();
  for (const [i, e] of reg.entries.entries()) {
    if (!e || typeof e !== 'object') fail('KB_REGISTRY_ENTRY', `registry entries[${i}] 格式错误`);
    if (typeof e.id !== 'string' || !ID_RE.test(e.id) || ['index', 'page'].includes(e.id)) {
      fail('KB_BAD_ID', `registry entries[${i}].id 使用小写字母开头、仅含小写字母/数字/短横线的稳定标识`);
    }
    if (ids.has(e.id)) fail('KB_DUPLICATE_ID', `知识标识重复：${e.id}`);
    ids.add(e.id);
    safeRelative(e.note);
    if (e.aliases !== undefined) {
      if (!Array.isArray(e.aliases) || e.aliases.some(a => typeof a !== 'string' || !a.trim())) {
        fail('KB_BAD_ALIAS', `${e.id}：aliases 必须是非空字符串数组`);
      }
      if (new Set(e.aliases.map(norm)).size !== e.aliases.length) fail('KB_DUP_ALIAS', `${e.id}：别名重复`);
    }
    const c = e.confirmed;
    if (!c || typeof c.by !== 'string' || !c.by.trim() || typeof c.quote !== 'string' || !c.quote.trim() || Number.isNaN(Date.parse(c.at))) {
      fail('KB_UNCONFIRMED', `${e.id}：缺少用户确认记录（by / at / quote）。不得把未经确认的内容写入知识库。`);
    }
  }
}

function noteEntry(parsed) {
  return {
    id: parsed.id, title: parsed.title, subject: parsed.subject, branch: parsed.branch,
    chapter: parsed.chapter, ...(parsed.sections ? { sections: parsed.sections } : {}),
    course: parsed.course, lecture: parsed.lecture, topic: parsed.topic, demo: parsed.demo, parts: parsed.parts,
  };
}

function conceptEntry(note, part, registryEntry) {
  const extras = (p, examples) => (p.extra || [])
    .filter(e => (e.type === 'example' || e.type === 'counterexample') === examples)
    .map(e => `**${e.label}**\n\n${e.body}`).join('\n\n');
  const aliases = [...new Set((registryEntry.aliases || []).map(a => a.trim()).filter(Boolean))];
  return {
    id: registryEntry.id, note: note.id, anchor: part.id, course: note.course || '', title: part.title, kind: part.kind,
    body: part.body, subject: note.subject, branch: note.branch, topic: note.topic, lecture: note.lecture || '',
    reason: extras(part, false), example: extras(part, true),
    keywords: aliases.join(' '), aliases, cross: [], related: [], requires: [],
  };
}

/** Compile registry + personal notes into the two committed snapshots. */
export async function compile(root = ROOT, vault = DEFAULT_VAULT) {
  const reg = await loadRegistry(root);
  validateRegistry(reg);
  const notesByPath = new Map();
  const warnings = [];
  const concepts = [];
  const activeIds = new Set();
  for (const entry of reg.entries) {
    const rel = safeRelative(entry.note);
    if (!notesByPath.has(rel)) {
      const abs = resolve(vault, rel);
      const relCheck = relative(vault, abs);
      if (relCheck.startsWith('..') || isAbsolute(relCheck)) fail('KB_PATH_ESCAPE', `笔记路径越出 vault：${rel}`);
      try {
        const raw = await readFile(abs, 'utf8');
        notesByPath.set(rel, parseNoteWithMarkers(rel, raw));
      } catch (err) {
        if (err instanceof KbError) throw err;
        notesByPath.set(rel, null);
        warnings.push({ code: 'KB_NOTE_MISSING', id: entry.id, message: `笔记不存在：${rel}` });
      }
    }
    const note = notesByPath.get(rel);
    if (!note) continue;
    const marked = note.markers.get(entry.id);
    if (!marked) {
      warnings.push({ code: 'KB_BLOCK_MISSING', id: entry.id, message: `笔记 ${rel} 中找不到稳定标记 kb:${entry.id}；该词条已安全停用` });
      continue;
    }
    if (marked.part.title !== marked.title) { /* parser already stores live title */ }
    activeIds.add(entry.id);
  }
  for (const [rel, note] of notesByPath) {
    if (!note) continue;
    const active = reg.entries.filter(e => safeRelative(e.note) === rel && activeIds.has(e.id));
    if (!active.length) continue;
    note.parts = note.parts.map(p => {
      if (p.stable && !activeIds.has(p.id)) {
        return { ...p, id: 'k-' + shortHash(note.id + ':' + norm(p.title)), stable: false };
      }
      return p;
    });
    for (const entry of active) {
      const part = note.parts.find(p => p.id === entry.id);
      concepts.push(conceptEntry(note, part, entry));
    }
  }
  const notebooks = [];
  const seen = new Set();
  for (const entry of reg.entries) {
    if (!activeIds.has(entry.id)) continue;
    const rel = safeRelative(entry.note);
    const note = notesByPath.get(rel);
    if (!note || seen.has(note.id)) continue;
    seen.add(note.id);
    notebooks.push(noteEntry(note));
  }
  concepts.sort((a, b) => reg.entries.findIndex(e => e.id === a.id) - reg.entries.findIndex(e => e.id === b.id));
  return { reg, notebooks, concepts, warnings, activeIds: [...activeIds] };
}

async function writeIfChanged(root, rel, text) {
  const target = join(root, rel);
  const old = await readFile(target, 'utf8').catch(() => null);
  if (old === text) return false;
  const tmp = join(dirname(target), `.${basename(target)}-${randomUUID()}.tmp`);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(tmp, text, { encoding: 'utf8', flag: 'wx' });
  await rename(tmp, target);
  return true;
}

export async function sync(root = ROOT, vault = DEFAULT_VAULT) {
  const { notebooks, concepts, warnings } = await compile(root, vault);
  const notebookChanged = await writeIfChanged(root, NOTEBOOK, JSON.stringify(notebooks, null, 2) + '\n');
  const conceptsChanged = await writeIfChanged(root, CONCEPTS, JSON.stringify(concepts, null, 2) + '\n');
  return { ok: true, notes: notebooks.length, concepts: concepts.length, warnings, changed: { notebook: notebookChanged, concepts: conceptsChanged } };
}

function normalizeForCompare(value) { return JSON.stringify(value); }

export async function check(root = ROOT, vault = null) {
  const errors = [];
  const warnings = [];
  let reg;
  try { reg = await loadRegistry(root); validateRegistry(reg); }
  catch (e) { errors.push({ code: e.code || 'KB_REGISTRY', message: e.message }); return { ok: false, errors, warnings, counts: { notes: 0, concepts: 0 } }; }
  let nb = [], cp = [];
  try { nb = JSON.parse(await readFile(join(root, NOTEBOOK), 'utf8')); } catch { errors.push({ code: 'KB_NOTEBOOK_JSON', message: 'data/notebook.json 不是合法 JSON' }); }
  try { cp = JSON.parse(await readFile(join(root, CONCEPTS), 'utf8')); } catch { errors.push({ code: 'KB_CONCEPTS_JSON', message: 'data/concepts.json 不是合法 JSON' }); }
  if (!Array.isArray(nb) || !Array.isArray(cp)) {
    errors.push({ code: 'KB_DATA_SHAPE', message: 'notebook.json 与 concepts.json 必须是数组' });
    return { ok: false, errors, warnings, counts: { notes: 0, concepts: 0 } };
  }
  const notes = new Map(nb.map(n => [n.id, n]));
  const ids = new Set();
  for (const c of cp) {
    if (typeof c.id !== 'string' || !ID_RE.test(c.id)) errors.push({ code: 'KB_BAD_ID', message: `concept id 无效：${c.id}` });
    if (ids.has(c.id)) errors.push({ code: 'KB_DUPLICATE_ID', message: `concept 重复：${c.id}` });
    ids.add(c.id);
    if (!reg.entries.some(e => e.id === c.id)) errors.push({ code: 'KB_UNREGISTERED', message: `concept ${c.id} 不在已确认 registry 中` });
    const n = notes.get(c.note);
    if (!n) { errors.push({ code: 'KB_ORPHAN_CONCEPT', message: `${c.id} 引用的笔记 ${c.note} 不在 notebook.json` }); continue; }
    const p = (n.parts || []).find(x => x.id === c.anchor);
    if (!p) { errors.push({ code: 'KB_ANCHOR_MISSING', message: `${c.id} 的稳定锚点 ${c.anchor} 不在笔记 ${c.note}` }); continue; }
    for (const [k, v] of [['title', c.title], ['kind', c.kind], ['body', c.body]]) {
      if (p[k] !== v) errors.push({ code: 'KB_NOTE_DRIFT', message: `${c.id} 的 ${k} 与笔记原文不一致；请运行 sync` });
    }
    if (c.anchor !== c.id) errors.push({ code: 'KB_UNSTABLE_ANCHOR', message: `${c.id} 的 anchor 必须是稳定 id 本身` });
  }
  for (const e of reg.entries) if (!ids.has(e.id)) warnings.push({ code: 'KB_INACTIVE', message: `已确认词条 ${e.id} 当前没有生效（缺少笔记或标记）；课程引用会安全降级` });
  for (const n of nb) {
    const bound = cp.filter(c => c.note === n.id);
    if (!bound.length) warnings.push({ code: 'KB_UNCONFIRMED_NOTE', message: `notebook ${n.id} 没有生效的知识点` });
  }
  // Surface collisions are not fatal: the linker refuses to auto-link them.
  const surfaces = new Map();
  for (const c of cp) for (const surface of [c.title, ...(c.aliases || [])]) {
    const key = norm(surface);
    if (!surfaces.has(key)) surfaces.set(key, new Set());
    surfaces.get(key).add(c.id);
  }
  for (const [key, set] of surfaces) if (set.size > 1) warnings.push({ code: 'KB_AMBIGUOUS_SURFACE', message: `词面「${key}」同时对应 ${[...set].join(', ')}；自动链接将跳过它` });
  const vaultPath = vault || (existsSync(DEFAULT_VAULT) ? DEFAULT_VAULT : null);
  if (vaultPath && reg.entries.length) {
    try {
      const fresh = await compile(root, vaultPath);
      if (normalizeForCompare(fresh.notebooks) !== normalizeForCompare(nb) || normalizeForCompare(fresh.concepts) !== normalizeForCompare(cp)) {
        errors.push({ code: 'KB_SNAPSHOT_STALE', message: 'data/notebook.json 或 data/concepts.json 与个人笔记/registry 不一致；请运行 kb.mjs sync' });
      }
      warnings.push(...fresh.warnings);
    } catch (e) {
      errors.push({ code: e.code || 'KB_COMPILE', message: e.message });
    }
  }
  return { ok: errors.length === 0, errors, warnings, counts: { notes: nb.length, concepts: cp.length } };
}

function parseFlags(argv, booleanFlags = []) {
  const flags = {}; const positional = [];
  const bools = new Set(booleanFlags);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (bools.has(key)) { flags[key] = true; continue; }
      const value = argv[++i];
      if (value === undefined) fail('KB_ARGS', `--${key} 缺少参数`);
      if (key === 'alias') (flags.alias ||= []).push(value);
      else flags[key] = value;
    } else positional.push(a);
  }
  return { flags, positional };
}

async function readNoteFile(vault, rel) {
  const safe = safeRelative(rel);
  const abs = resolve(vault, safe);
  const checkRel = relative(vault, abs);
  if (checkRel.startsWith('..') || isAbsolute(checkRel)) fail('KB_PATH_ESCAPE', `笔记路径越出 vault：${rel}`);
  return { abs, safe, raw: await readFile(abs, 'utf8') };
}

export async function confirmEntry({ root = ROOT, vault = DEFAULT_VAULT, note, id, title, quote, by = 'Skyrim', aliases = [] }) {
  if (!ID_RE.test(id)) fail('KB_BAD_ID', '--id 需使用小写字母开头，只含小写字母、数字、短横线（2–60 字符）');
  if (!quote?.trim()) fail('KB_UNCONFIRMED', '--quote 必填：只记录用户明确确认收录的原话，不能代填');
  if (!title?.trim()) fail('KB_ARGS', '--title 必填：待确认 callout 的当前标题');
  const reg = await loadRegistry(root);
  validateRegistry(reg);
  const { abs, safe, raw } = await readNoteFile(vault, note);
  const parsed = parseNoteWithMarkers(safe, raw);
  if (reg.entries.some(e => e.id === id && safeRelative(e.note) !== safe)) fail('KB_ID_CONFLICT', `标识 ${id} 已绑定到另一篇笔记`);
  if (parsed.markers.has(id) && !reg.entries.some(e => e.id === id)) fail('KB_MARKER_CONFLICT', `笔记里已有未登记的标记 kb:${id}`);
  const existingMarker = parsed.markers.get(id);
  if (existingMarker && existingMarker.title !== title) fail('KB_TITLE_MISMATCH', `标记 ${id} 当前对应「${existingMarker.title}」，不是「${title}」`);
  if (!existingMarker) {
    const matches = parsed.parts.filter(p => p.kind && p.title === title);
    if (!matches.length) fail('KB_CALLOUT_NOT_FOUND', `笔记 ${safe} 中找不到知识点 callout「${title}」`);
    if (matches.length > 1) fail('KB_CALLOUT_AMBIGUOUS', `笔记 ${safe} 中有多个同名 callout「${title}」，请先改成不同标题`);
    if ([...parsed.markers.values()].some(m => m.title === title)) {
      fail('KB_CALLOUT_ALREADY_MARKED', `笔记 ${safe} 中「${title}」已被另一个稳定标识占用`);
    }
  }
  if (!existingMarker) {
    const lines = raw.replace(/\r\n?/g, '\n').split('\n');
    // locate the actual callout line by re-scanning; parseNoteWithMarkers line numbers are 0-based in bodyText.
    // Simpler robust marker insertion: insert immediately before the first callout with this title that has no marker line directly above.
    let inserted = false;
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(CALLOUT_RE);
      if (!m || !Object.hasOwn(KINDS, m[1].toLowerCase()) || m[2].trim() !== title) continue;
      if (lines[i - 1] && MARKER_RE.test(lines[i - 1])) continue;
      lines.splice(i, 0, `<!-- kb:${id} -->`);
      inserted = true;
      break;
    }
    if (!inserted) fail('KB_CALLOUT_NOT_FOUND', `无法在原始文件中定位 callout「${title}」`);
    const next = lines.join('\n');
    // verify the parser assigns it before writing
    const verify = parseNoteWithMarkers(safe, next);
    if (verify.markers.get(id)?.title !== title) fail('KB_MARKER_TARGET', '插入标记后未能绑定目标 callout；笔记未修改');
    const tmp = join(dirname(abs), `.${basename(abs)}-${randomUUID()}.tmp`);
    await writeFile(tmp, next, { encoding: 'utf8', flag: 'wx' });
    await rename(tmp, abs);
  }
  // Ensure the marker exists in the final note, then record only identity/confirmation metadata.
  const now = new Date().toISOString();
  const old = reg.entries.find(e => e.id === id);
  const mergedAliases = [...new Set([...(old?.aliases || []), ...aliases.map(a => a.trim()).filter(Boolean)])];
  const entry = {
    id, note: safe, aliases: mergedAliases,
    confirmed: { by: by.trim() || 'Skyrim', at: now, quote: quote.trim() },
  };
  if (old) Object.assign(old, entry); else reg.entries.push(entry);
  await writeIfChanged(root, REGISTRY, JSON.stringify(reg, null, 2) + '\n');
  const result = await sync(root, vault);
  return { ok: true, entry, ...result };
}

export async function removeEntry(root, id) {
  const reg = await loadRegistry(root); validateRegistry(reg);
  const idx = reg.entries.findIndex(e => e.id === id);
  if (idx < 0) fail('KB_NOT_FOUND', `没有词条 ${id}`);
  reg.entries.splice(idx, 1);
  await writeIfChanged(root, REGISTRY, JSON.stringify(reg, null, 2) + '\n');
  return { ok: true, removed: id, note: 'registry 已移除；笔记里的 <!-- kb:... --> 标记保留，重新 confirm 可恢复。请在有 vault 的机器上运行 sync 以更新公开快照。' };
}

export async function aliasEntry(root, id, add = [], remove = []) {
  const reg = await loadRegistry(root); validateRegistry(reg);
  const e = reg.entries.find(x => x.id === id);
  if (!e) fail('KB_NOT_FOUND', `没有词条 ${id}`);
  let aliases = [...(e.aliases || [])];
  for (const a of add) if (!aliases.includes(a.trim())) aliases.push(a.trim());
  for (const r of remove) aliases = aliases.filter(a => norm(a) !== norm(r));
  e.aliases = aliases.filter(Boolean);
  await writeIfChanged(root, REGISTRY, JSON.stringify(reg, null, 2) + '\n');
  return { ok: true, id, aliases };
}

async function main(argv) {
  const [cmd, ...rest] = argv;
  const { flags } = parseFlags(rest, ['json', 'help']);
  if (!cmd || cmd === 'help' || flags.help) {
    console.log('Usage: node tools/knowledge/kb.mjs <confirm|sync|check|alias|remove|list> ... (see file header)');
    return;
  }
  if (cmd === 'confirm') {
    const result = await confirmEntry({
      vault: flags.vault || DEFAULT_VAULT,
      note: flags.note, id: flags.id, title: flags.title, quote: flags.quote,
      by: flags.by || 'Skyrim', aliases: flags.alias || [],
    });
    console.log(flags.json ? JSON.stringify(result, null, 2) : `已确认收录：${flags.id}（${result.notes} 篇笔记 / ${result.concepts} 个知识点）`);
  } else if (cmd === 'sync') {
    const result = await sync(ROOT, flags.vault || DEFAULT_VAULT);
    if (flags.json) console.log(JSON.stringify(result, null, 2));
    else { console.log(`✓ 知识库快照已更新：${result.notes} 篇笔记，${result.concepts} 个知识点`); for (const w of result.warnings) console.log('  · ' + w.message); }
  } else if (cmd === 'check') {
    const result = await check(ROOT, flags.vault || null);
    if (flags.json) console.log(JSON.stringify(result, null, 2));
    else {
      for (const e of result.errors) console.log('✗ ' + e.message);
      for (const w of result.warnings) console.log('! ' + w.message);
      console.log(result.ok ? `✓ 知识库一致：${result.counts.notes} 篇确认笔记，${result.counts.concepts} 个词条` : `✗ 知识库校验失败（${result.errors.length}）`);
    }
    if (!result.ok) process.exitCode = 1;
  } else if (cmd === 'alias') {
    const id = rest[0];
    const add = flags.add ? [flags.add] : (flags.adds ? String(flags.adds).split(',') : []);
    const remove = flags.remove ? [flags.remove] : [];
    const result = await aliasEntry(ROOT, id, add, remove);
    console.log(flags.json ? JSON.stringify(result, null, 2) : `已更新 ${id} 的别名：${result.aliases.join('、') || '（无）'}`);
  } else if (cmd === 'remove') {
    const result = await removeEntry(ROOT, rest[0]);
    console.log(flags.json ? JSON.stringify(result, null, 2) : result.note);
  } else if (cmd === 'list') {
    const reg = await loadRegistry(ROOT); validateRegistry(reg);
    const out = reg.entries.map(e => ({ id: e.id, note: e.note, aliases: e.aliases || [], confirmed: e.confirmed }));
    console.log(JSON.stringify(out, null, 2));
  } else {
    fail('KB_ARGS', `未知命令：${cmd}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(err => {
    console.error(`✗ ${err.code || 'KB_ERROR'}: ${err.message}`);
    process.exit(1);
  });
}
