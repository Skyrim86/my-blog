// ITERLIGHT Studio 2.4 — 艺术资源「真实创作闭环」后端。
//
// 职责（与 tools/admin/lib/art.mjs 的只读总览互补）：
//   1. 本地候选 inbox：导入（校验像素头/尺寸）、本机预览原图与衍生图、移除；
//      原图只存在仓库外的管理状态目录（ADMIN_STATE_DIR/art-inbox），绝不进入 public。
//   2. 衍生：用 Pillow 生成 560 / 840 / 1536 宽 WebP（原图不动）。
//   3. 草稿：{ilPalette, ilContrast, il* 槽位}；槽位值可为已发布图族，或 "cand:<id>"。
//   4. 真实预览：用 `hugo --config hugo.toml,<override>` 构建到状态目录（不动仓库），
//      候选衍生文件补进构建输出的 iterlight/art/；由管理服务 /art-preview/<id>/my-blog/ 提供。
//   5. 保存：把候选衍生复制到 static/iterlight/art/local-<id>-*.webp、登记
//      data/art-assets.yaml、改写 hugo.toml 的 il* 白名单 → 真实 Hugo 构建校验 → 失败全量回滚。
//   6. 备份：art-backups/<id>.json 记录 hugo.toml / 清单 / 新增或被覆盖的衍生文件；可回滚。
//
// 所有写入口都在 loopback-only 的管理服务后面，并要求 X-Admin-Request: 1（server.mjs 统一检查）。
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';

import { run, runPythonScript } from './exec.mjs';
import { parseImageDimensions, sha256Hex, readArtManifest } from './art.mjs';
import {
  ART_SLOTS, CONTRASTS, PALETTES, normalizeIterlight, readArtFamilies, validateIterlight,
} from './iterlight-look.mjs';
import {
  loadThemeContext, validateThemeSettings, renderAppearanceEdits, runHugoValidation,
} from './theme.mjs';

const INBOX_DIR = 'art-inbox';
const STAGING_DIR = 'art-staging';
const PREVIEW_DIR = 'art-preview';
const BACKUP_DIR = 'art-backups';
const DRAFT_FILE = 'art-draft.json';
const MAX_IMPORT_BYTES = 20 * 1024 * 1024;
const SIZES = [560, 840, 1536];
const RESIZE_SCRIPT = 'tools/admin/lib/art_resize.py';
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const PREVIEW_MIME = {
  ...MIME,
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

let artBusy = false;

function httpError(status, message, extra = {}) {
  return Object.assign(new Error(message), { status, ...extra });
}

function requireId(id) {
  const value = String(id ?? '');
  if (!/^[a-f0-9]{16}$/.test(value)) throw httpError(400, '非法的候选 id');
  return value;
}

function safePreviewBuildId(value) {
  const v = String(value ?? '');
  if (!/^[a-z0-9-]{6,48}$/.test(v)) throw httpError(400, '非法的预览 id');
  return v;
}

async function readJson(file, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    return fallback;
  }
}

async function atomicWrite(file, data, encoding = 'utf8') {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, data, encoding);
  await fs.rename(tmp, file);
}

function normalizeName(name) {
  const base = path.basename(String(name ?? '')).replace(/\.[A-Za-z0-9]{1,5}$/, '');
  const cleaned = base.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return cleaned || '未命名候选';
}

// ---------------- inbox / candidates ----------------

async function readInbox(stateDir) {
  const dir = path.join(stateDir, INBOX_DIR);
  let names = [];
  try { names = await fs.readdir(dir); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const index = await readJson(path.join(dir, 'index.json'), { version: 1, items: {} });
  if (!index.items || typeof index.items !== 'object') index.items = {};
  const files = names.filter((name) => /^[a-f0-9]{16}\.(png|jpe?g|webp)$/i.test(name));
  const ids = new Set(files.map((name) => name.slice(0, 16)));
  let dirty = false;
  for (const id of Object.keys(index.items)) {
    if (!ids.has(id)) { delete index.items[id]; dirty = true; }
  }
  for (const name of files) {
    const id = name.slice(0, 16);
    if (!index.items[id]) {
      index.items[id] = { id, file: name, name: name.slice(17).replace(/\.[^.]+$/, '') || id, importedAt: new Date().toISOString(), manual: true };
      dirty = true;
    }
  }
  if (dirty) {
    try { await atomicWrite(path.join(dir, 'index.json'), JSON.stringify(index, null, 2) + '\n'); } catch { /* 目录不存在时忽略 */ }
  }
  return { dir, index };
}

async function stagingMeta(stateDir, id) {
  const dir = path.join(stateDir, STAGING_DIR, id);
  const meta = await readJson(path.join(dir, 'meta.json'), null);
  if (!meta || !Array.isArray(meta.outputs) || meta.outputs.length !== SIZES.length) return null;
  for (const output of meta.outputs) {
    try { await fs.access(path.join(dir, output.file)); } catch { return null; }
  }
  return { ...meta, dir };
}

async function candidateInfo(root, stateDir, item, { full = false } = {}) {
  const inboxDir = path.join(stateDir, INBOX_DIR);
  const abs = path.join(inboxDir, item.file);
  let buf;
  try { buf = await fs.readFile(abs); } catch { return null; }
  const ext = path.extname(item.file).toLowerCase();
  let dims = null;
  let dimensionError = null;
  try { dims = parseImageDimensions(buf, ext); } catch (error) { dimensionError = error.message; }
  const meta = await stagingMeta(stateDir, item.id);
  const family = `local-${item.id}`;
  const out = {
    id: item.id,
    name: normalizeName(item.name || item.file),
    family,
    format: ext === '.jpg' || ext === '.jpeg' ? 'JPEG' : ext.slice(1).toUpperCase(),
    bytes: buf.length,
    width: dims?.width ?? null,
    height: dims?.height ?? null,
    dimensionError,
    importedAt: item.importedAt ?? null,
    previewUrl: `/api/art/candidate/${item.id}`,
    staged: Boolean(meta),
    stagedPreviewUrl: meta ? `/api/art/candidate/${item.id}?size=560` : null,
    stagedSizes: meta ? meta.outputs.map((o) => o.size) : [],
    warnings: meta?.warnings ?? [],
  };
  if (full) {
    out.sha256 = sha256Hex(buf);
    out.abs = abs;
    out.meta = meta;
  }
  return out;
}

export async function listCandidates(root, stateDir) {
  const { index } = await readInbox(stateDir);
  const out = [];
  for (const item of Object.values(index.items)) {
    const info = await candidateInfo(root, stateDir, item);
    if (info) out.push(info);
  }
  out.sort((a, b) => String(b.importedAt).localeCompare(String(a.importedAt)));
  return out;
}

async function findCandidate(root, stateDir, id) {
  const { index } = await readInbox(stateDir);
  const item = index.items[requireId(id)];
  if (!item) return null;
  return candidateInfo(root, stateDir, item, { full: true });
}

function sniffImageExt(buf) {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export async function importArtCandidate(root, stateDir, body) {
  if (!body || typeof body !== 'object') throw httpError(400, '请求体必须是 JSON 对象');
  const raw = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
  if (!raw) throw httpError(400, '缺少 dataBase64：请选择一张本地图片');
  const b64 = raw.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw httpError(400, '图片数据不是合法 base64');
  if (b64.length > Math.ceil(MAX_IMPORT_BYTES / 3) * 4 + 8) throw httpError(413, '图片过大（上限 20 MB）');
  const buf = Buffer.from(b64, 'base64');
  if (!buf.length) throw httpError(400, '图片为空');
  const ext = sniffImageExt(buf);
  if (!ext) throw httpError(400, '只支持 PNG / JPEG / WebP 位图（不导入 SVG）');
  let dims;
  try { dims = parseImageDimensions(buf, `.${ext}`); } catch (error) { throw httpError(400, `不是可解析的图片：${error.message}`); }
  if (dims.width < 560) throw httpError(400, `原图宽 ${dims.width}px 太小：至少 560px（推荐 1536×1024）`);
  if (dims.width > 12000 || dims.height > 12000) throw httpError(400, '图片尺寸过大（单边上限 12000px）');
  const sha256 = sha256Hex(buf);
  const id = sha256.slice(0, 16);
  const inboxDir = path.join(stateDir, INBOX_DIR);
  await fs.mkdir(inboxDir, { recursive: true });
  const { index } = await readInbox(stateDir);
  const existingFile = Object.values(index.items).find((it) => it.id === id)?.file;
  const file = existingFile || `${id}.${ext}`;
  const abs = path.join(inboxDir, file);
  let exists = false;
  try { await fs.access(abs); exists = true; } catch { /* new */ }
  if (!exists) await fs.writeFile(abs, buf, { flag: 'wx' });
  index.items[id] = {
    id, file,
    name: normalizeName(body.name || `候选 ${id.slice(0, 6)}`),
    importedAt: index.items[id]?.importedAt ?? new Date().toISOString(),
    width: dims.width, height: dims.height, sha256,
  };
  await atomicWrite(path.join(inboxDir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  return { ok: true, duplicate: exists, candidate: await candidateInfo(root, stateDir, index.items[id]) };
}

export async function removeArtCandidate(root, stateDir, id) {
  const safeId = requireId(id);
  const ctx = await loadThemeContext(root);
  const family = `local-${safeId}`;
  for (const slot of ART_SLOTS) {
    if (ctx.parsed.iterlight?.[slot.key] === family) {
      throw httpError(409, `候选正被已保存的「${slot.label}」使用，请先在艺术资源里更换槽位并保存，再移除候选`);
    }
  }
  const { index } = await readInbox(stateDir);
  const item = index.items[safeId];
  if (!item) throw httpError(404, '候选不存在');
  await fs.rm(path.join(stateDir, INBOX_DIR, item.file), { force: true });
  delete index.items[safeId];
  await atomicWrite(path.join(stateDir, INBOX_DIR, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  await fs.rm(path.join(stateDir, STAGING_DIR, safeId), { recursive: true, force: true });
  // 草稿里若引用它，退回已保存值（不静默保存）。
  const saved = normalizeIterlight(ctx.parsed.iterlight ?? {}, { families: (await readArtFamilies(root)).map((f) => f.family) });
  const draftFile = path.join(stateDir, DRAFT_FILE);
  const draftPayload = await readJson(draftFile, null);
  if (draftPayload?.draft) {
    let changedDraft = false;
    for (const slot of ART_SLOTS) {
      if (draftPayload.draft[slot.key] === `cand:${safeId}`) { draftPayload.draft[slot.key] = saved[slot.key]; changedDraft = true; }
    }
    if (changedDraft) await atomicWrite(draftFile, JSON.stringify(draftPayload, null, 2) + '\n');
  }
  return { ok: true, removed: safeId };
}

export async function ensureStaged(root, stateDir, id) {
  const cand = await findCandidate(root, stateDir, id);
  if (!cand) throw httpError(404, '候选不存在');
  if (cand.meta && cand.meta.sourceSha256 === cand.sha256) return cand.meta;
  const outDir = path.join(stateDir, STAGING_DIR, id);
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  const family = `local-${id}`;
  const result = await runPythonScript(root, RESIZE_SCRIPT, [
    '--src', cand.abs, '--out-dir', outDir, '--prefix', family,
  ], { timeoutMs: 120000 });
  let payload = null;
  try { payload = JSON.parse(String(result.stdout || '').trim().split(/\r?\n/).pop() || ''); } catch { /* handled below */ }
  if (result.code !== 0 || !payload?.ok) {
    await fs.rm(outDir, { recursive: true, force: true }).catch(() => {});
    throw httpError(422, `生成发布衍生失败：${payload?.error || (result.stderr || '').trim().slice(-300) || '未知错误'}`, { code: 'ART_STAGE_FAILED' });
  }
  const outputs = [];
  for (const item of payload.outputs) {
    const buf = await fs.readFile(item.path);
    outputs.push({ size: item.size, file: path.basename(item.path), width: item.width, height: item.height, bytes: item.bytes, sha256: sha256Hex(buf) });
  }
  const meta = {
    id, family, sourceSha256: cand.sha256, source: payload.source, createdAt: new Date().toISOString(),
    warnings: payload.warnings ?? [], outputs,
  };
  await atomicWrite(path.join(outDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  return { ...meta, dir: outDir };
}

// ---------------- draft / validation ----------------

const SLOT_KEYS = ART_SLOTS.map((slot) => slot.key);

function emptyDraft(saved) {
  return { ilPalette: saved.ilPalette, ilContrast: saved.ilContrast, ...Object.fromEntries(SLOT_KEYS.map((key) => [key, saved[key]])) };
}

function cleanDraftValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

async function readDraft(stateDir, saved, candidates) {
  const payload = await readJson(path.join(stateDir, DRAFT_FILE), null);
  const base = emptyDraft(saved);
  const candIds = new Set((candidates ?? []).map((c) => c.id));
  if (!payload || typeof payload.draft !== 'object' || !payload.draft) return base;
  const d = payload.draft;
  const out = { ...base };
  if (PALETTES.some((p) => p.id === d.ilPalette)) out.ilPalette = d.ilPalette;
  if (CONTRASTS.some((c) => c.id === d.ilContrast)) out.ilContrast = d.ilContrast;
  for (const slot of ART_SLOTS) {
    const value = cleanDraftValue(d[slot.key]);
    if (value.startsWith('cand:')) {
      const id = value.slice(5);
      if (candIds.has(id)) out[slot.key] = value;
    } else if (value) {
      out[slot.key] = value;
    }
  }
  return out;
}

export function validateDraftValues(draft, { families, candidates }) {
  const errors = [];
  if (!draft || typeof draft !== 'object') return { ok: false, errors: ['草稿必须是对象'], resolved: null };
  const familySet = new Set(families.map((f) => f.family));
  const candIds = new Set(candidates.map((c) => c.id));
  const resolved = {};
  if (!PALETTES.some((p) => p.id === draft.ilPalette)) errors.push(`ilPalette 必须是 ${PALETTES.map((p) => p.id).join(' / ')} 之一`);
  else resolved.ilPalette = draft.ilPalette;
  if (!CONTRASTS.some((c) => c.id === draft.ilContrast)) errors.push(`ilContrast 必须是 ${CONTRASTS.map((c) => c.id).join(' / ')} 之一`);
  else resolved.ilContrast = draft.ilContrast;
  for (const slot of ART_SLOTS) {
    const value = draft[slot.key];
    if (typeof value === 'string' && value.startsWith('cand:')) {
      const id = value.slice(5);
      if (!candIds.has(id)) errors.push(`${slot.label}：候选 ${id} 不在本地 inbox 中`);
      else resolved[slot.key] = `local-${id}`;
    } else if (typeof value === 'string' && familySet.has(value)) {
      resolved[slot.key] = value;
    } else {
      errors.push(`${slot.label}：需要选自完整图族或本地候选`);
    }
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)], resolved: errors.length === 0 ? resolved : null };
}

function draftFromResolved(resolved) {
  return { ilPalette: resolved.ilPalette, ilContrast: resolved.ilContrast, ...Object.fromEntries(SLOT_KEYS.map((key) => [key, resolved[key]])) };
}

export async function saveArtDraft(root, stateDir, body) {
  const draft = body?.draft;
  const families = await readArtFamilies(root);
  const candidates = await listCandidates(root, stateDir);
  const check = validateDraftValues(draft, { families, candidates });
  if (!check.ok) throw httpError(400, `外观草稿校验失败：${check.errors[0]}`, { code: 'ART_DRAFT_INVALID', details: check.errors });
  const clean = { ilPalette: draft.ilPalette, ilContrast: draft.ilContrast, ...Object.fromEntries(SLOT_KEYS.map((key) => [key, draft[key]])) };
  await atomicWrite(path.join(stateDir, DRAFT_FILE), JSON.stringify({ draft: clean, savedAt: new Date().toISOString() }, null, 2) + '\n');
  return { ok: true, draft: clean };
}

export async function resetArtDraft(root, stateDir) {
  const ctx = await loadThemeContext(root);
  const families = await readArtFamilies(root);
  const saved = normalizeIterlight(ctx.parsed.iterlight ?? {}, { families: families.map((f) => f.family) });
  await fs.rm(path.join(stateDir, DRAFT_FILE), { force: true });
  return { ok: true, draft: emptyDraft(saved) };
}

// ---------------- workbench overview ----------------

async function readPreviewLast(stateDir) {
  return readJson(path.join(stateDir, PREVIEW_DIR, 'last.json'), null);
}

async function listArtBackups(stateDir, limit = 6) {
  let names = [];
  try { names = await fs.readdir(path.join(stateDir, BACKUP_DIR)); } catch { return []; }
  const out = [];
  for (const name of names) {
    if (!/^art-.*\.json$/.test(name)) continue;
    const meta = await readJson(path.join(stateDir, BACKUP_DIR, name), null);
    if (!meta || !meta.id) continue;
    out.push({
      id: meta.id, createdAt: meta.createdAt, status: meta.status, kind: meta.kind,
      versionBefore: meta.versionBefore, versionAfter: meta.versionAfter ?? null,
      addedFiles: meta.addedFiles ?? [], overwrittenFiles: (meta.overwritten ?? []).map((item) => item.rel),
      rolledBack: Boolean(meta.rolledBack), candidateNames: meta.candidateNames ?? [],
    });
  }
  out.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return out.slice(0, limit);
}

export async function artWorkbench(root, stateDir, { previewInfo = null } = {}) {
  const ctx = await loadThemeContext(root);
  const families = await readArtFamilies(root);
  const familyIds = families.map((f) => f.family);
  const candidates = await listCandidates(root, stateDir);
  const saved = normalizeIterlight(ctx.parsed.iterlight ?? {}, { families: familyIds });
  const draft = await readDraft(stateDir, saved, candidates);
  const check = validateDraftValues(draft, { families, candidates });
  const dirty = JSON.stringify(saved) !== JSON.stringify(draft);
  const preview = await readPreviewLast(stateDir);
  return {
    ok: true,
    version: ctx.version,
    saved,
    draft,
    dirty,
    valid: check.ok,
    errors: check.errors,
    families,
    candidates,
    slots: ART_SLOTS.map((slot) => ({ ...slot })),
    palettes: PALETTES,
    contrasts: CONTRASTS,
    preview: preview ?? null,
    previewInfo,
    backups: await listArtBackups(stateDir, 6),
    policy: '本地候选原图只在仓库外的管理状态目录（art-inbox）；公开站只能通过「保存 → 统一发布」获得确认后的 WebP 衍生（static/iterlight/art/local-<id>-*.webp），原图不进入 public。',
    generatedAt: new Date().toISOString(),
  };
}

// ---------------- real Hugo draft preview ----------------

function tomlQuote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function overrideToml(resolved) {
  const lines = ['# ITERLIGHT Studio art preview override (generated; not part of the repo)', '[params.appearance]'];
  lines.push(`  ilPalette = ${tomlQuote(resolved.ilPalette)}`);
  lines.push(`  ilContrast = ${tomlQuote(resolved.ilContrast)}`);
  for (const key of SLOT_KEYS) lines.push(`  ${key} = ${tomlQuote(resolved[key])}`);
  lines.push('  # allow candidate families whose static derivatives only exist in the build output');
  lines.push('  ilDraftPreview = true');
  lines.push('');
  return lines.join('\n');
}

function previewChecks(buildDir, resolved) {
  const checks = [];
  return (async () => {
    try {
      const home = await fs.readFile(path.join(buildDir, 'index.html'), 'utf8');
      checks.push({ id: 'home-day-art', ok: home.includes(`/iterlight/art/${resolved.ilHomeDay}-1536.webp`), detail: resolved.ilHomeDay });
      checks.push({ id: 'home-night-art', ok: home.includes(`/iterlight/art/${resolved.ilHomeNight}-1536.webp`), detail: resolved.ilHomeNight });
      // Hugo's --minify drops attribute quotes; accept both quoted and bare forms.
      checks.push({ id: 'palette-attr', ok: new RegExp(`data-il-palette=["']?${resolved.ilPalette}["']?[\\s>]`).test(home), detail: resolved.ilPalette });
      checks.push({ id: 'contrast-attr', ok: new RegExp(`data-il-contrast=["']?${resolved.ilContrast}["']?[\\s>]`).test(home), detail: resolved.ilContrast });
      const about = await fs.readFile(path.join(buildDir, 'about', 'index.html'), 'utf8');
      checks.push({ id: 'about-day-art', ok: about.includes(`/iterlight/art/${resolved.ilAboutDay}-`), detail: resolved.ilAboutDay });
      checks.push({ id: 'about-night-art', ok: about.includes(`/iterlight/art/${resolved.ilAboutNight}-`), detail: resolved.ilAboutNight });
      checks.push({ id: 'about-study-art', ok: about.includes(`/iterlight/art/${resolved.ilAboutStudy}-`), detail: resolved.ilAboutStudy });
      for (const key of SLOT_KEYS) {
        const rel = `iterlight/art/${resolved[key]}-1536.webp`;
        try { await fs.access(path.join(buildDir, ...rel.split('/'))); checks.push({ id: `file:${key}`, ok: true, detail: rel }); }
        catch { checks.push({ id: `file:${key}`, ok: false, detail: rel }); }
      }
    } catch (error) {
      checks.push({ id: 'preview-html', ok: false, detail: error.message });
    }
    return checks;
  })();
}

// 可做外观检查的真实页面入口：只有构建产物里确实存在才返回，前端不猜路由。
async function previewPages(buildDir) {
  const candidates = [
    { id: 'home', label: '首页', path: '' },
    { id: 'about', label: '关于', path: 'about/' },
    { id: 'courses', label: '课程', path: 'courses/' },
    { id: 'search', label: '搜索', path: 'search/' },
  ];
  const out = [];
  for (const page of candidates) {
    const file = path.join(buildDir, ...(page.path ? page.path.replace(/\/$/, '').split('/') : []), 'index.html');
    try {
      const st = await fs.stat(file);
      if (st.isFile()) out.push(page);
    } catch { /* 页面不在这份构建里就不提供入口 */ }
  }
  return out;
}

async function prunePreviews(stateDir) {
  const dir = path.join(stateDir, PREVIEW_DIR);
  let names = [];
  try { names = await fs.readdir(dir); } catch { return; }
  const builds = names.filter((n) => n.startsWith('build-')).map((n) => ({ n, at: n.slice(6) })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  for (const old of builds.slice(2)) {
    await fs.rm(path.join(dir, old.n), { recursive: true, force: true }).catch(() => {});
    const id = old.n.slice(6);
    await fs.rm(path.join(dir, `override-${id}.toml`), { force: true }).catch(() => {});
  }
}

export async function previewArtDraft(root, stateDir, body, { origin }) {
  if (artBusy) throw httpError(409, '外观预览/保存正在进行，请稍后再试');
  artBusy = true;
  try {
    const draft = body?.draft;
    let families = await readArtFamilies(root);
    let candidates = await listCandidates(root, stateDir);
    const check = validateDraftValues(draft, { families, candidates });
    if (!check.ok) throw httpError(400, `外观草稿校验失败：${check.errors[0]}`, { code: 'ART_DRAFT_INVALID', details: check.errors });
    const resolved = check.resolved;
    for (const key of SLOT_KEYS) {
      if (draft[key].startsWith('cand:')) await ensureStaged(root, stateDir, draft[key].slice(5));
    }
    const baseOrigin = String(origin || 'http://127.0.0.1').replace(/\/$/, '');
    const buildId = `${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
    const previewRoot = path.join(stateDir, PREVIEW_DIR);
    const overridePath = path.join(previewRoot, `override-${buildId}.toml`);
    const buildDir = path.join(previewRoot, `build-${buildId}`);
    await fs.mkdir(previewRoot, { recursive: true });
    await atomicWrite(overridePath, overrideToml(resolved));
    const baseURL = `${baseOrigin}/art-preview/${buildId}/my-blog/`;
    const command = `hugo --source <repo> --config hugo.toml,override --destination <state>/art-preview/build-${buildId} --baseURL ${baseURL}`;
    const started = Date.now();
    let result;
    try {
      result = await run('hugo', [
        '--source', root, '--config', `hugo.toml,${overridePath}`, '--destination', buildDir,
        '--baseURL', baseURL, '--minify', '--gc', '--cleanDestinationDir',
      ], { cwd: root, timeoutMs: 180000, maxBuffer: 16 * 1024 * 1024 });
    } catch (error) {
      throw httpError(500, `无法启动 Hugo 预览构建：${error.message}`, { code: 'ART_PREVIEW_BUILD_FAILED' });
    }
    const durationMs = Date.now() - started;
    if (result.code !== 0 || result.timedOut) {
      const log = `${result.stdout || ''}\n${result.stderr || ''}`.trim().slice(-4000);
      const failure = { ok: false, buildId, at: new Date().toISOString(), durationMs, url: null, error: 'Hugo 预览构建失败', log, draft, resolved, command };
      await atomicWrite(path.join(previewRoot, 'last.json'), JSON.stringify(failure, null, 2) + '\n');
      throw httpError(422, 'Hugo 预览构建失败：草稿未写入仓库，原外观未受影响', { code: 'ART_PREVIEW_BUILD_FAILED', build: { log, command, durationMs } });
    }
    // Candidate derivatives are staged outside the repo; drop them into the build output only.
    for (const key of SLOT_KEYS) {
      if (!String(draft[key]).startsWith('cand:')) continue;
      const id = draft[key].slice(5);
      const meta = await stagingMeta(stateDir, id);
      if (!meta) continue;
      const destDir = path.join(buildDir, 'iterlight', 'art');
      await fs.mkdir(destDir, { recursive: true });
      for (const output of meta.outputs) {
        await fs.copyFile(path.join(meta.dir, output.file), path.join(destDir, output.file));
      }
    }
    const checks = await previewChecks(buildDir, resolved);
    const pages = await previewPages(buildDir);
    const url = `${baseOrigin}/art-preview/${buildId}/my-blog/`;
    const last = { ok: true, buildId, at: new Date().toISOString(), durationMs, url, draft, resolved, checks, pages, command };
    await atomicWrite(path.join(previewRoot, 'last.json'), JSON.stringify(last, null, 2) + '\n');
    await prunePreviews(stateDir);
    const failedChecks = checks.filter((c) => !c.ok);
    return {
      ok: true, buildId, url, durationMs, checks, pages,
      warnings: failedChecks.length ? [`预览构建有 ${failedChecks.length} 项检查未通过：${failedChecks.map((c) => c.id).join('、')}`] : [],
    };
  } finally {
    artBusy = false;
  }
}

// ---------------- save (apply) + backups ----------------

function yamlQuote(value) {
  return `'${String(value ?? '').replaceAll("'", "''").replace(/\r?\n/g, ' ')}'`;
}

function manifestBlock(candidatesById, usedBySlot) {
  const lines = [];
  let order = 900;
  for (const [family, labels] of usedBySlot) {
    const id = family.replace(/^local-/, '');
    const cand = candidatesById.get(id);
    if (!cand) continue;
    const work = cand.name;
    for (const size of SIZES) {
      order += 1;
      lines.push(`  - path: static/iterlight/art/${family}-${size}.webp`);
      lines.push(`    title: ${yamlQuote(`${work} · ${size} 衍生`)}`);
      lines.push(`    work: ${yamlQuote(work)}`);
      lines.push("    character: ''");
      lines.push('    category: other');
      lines.push('    tone: both');
      lines.push(`    variants: ${yamlQuote(`${size} 宽 WebP 衍生（本地候选）`)}`);
      lines.push(`    source: ${yamlQuote('Studio 本地候选导入（art-inbox 原图）')}`);
      lines.push(`    license: ${yamlQuote('用户本地素材（发布前须确认许可）')}`);
      lines.push(`    usage: ${yamlQuote(labels.join('；') + ' · Studio 外观槽位')}`);
      lines.push(`    notes: ${yamlQuote(`由本地候选 ${id} 派生；原图只在本地管理状态目录，不进入公开站点。`)}`);
      lines.push(`    order: ${order}`);
      lines.push('');
    }
  }
  return lines.join('\n');
}

function insertManifest(text, block) {
  if (!block.trim()) return text;
  const marker = '\ncandidates:';
  const idx = text.indexOf(marker);
  const addition = block.endsWith('\n') ? block : `${block}\n`;
  if (idx >= 0) return text.slice(0, idx + 1) + addition + text.slice(idx + 1);
  return `${text.endsWith('\n') ? text : `${text}\n`}${addition}`;
}

function backupPath(stateDir, id) { return path.join(stateDir, BACKUP_DIR, `art-${id}.json`); }

async function writeArtBackup(stateDir, meta) {
  const dir = path.join(stateDir, BACKUP_DIR);
  await fs.mkdir(dir, { recursive: true });
  await atomicWrite(backupPath(stateDir, meta.id), JSON.stringify(meta, null, 2));
  // prune > 20
  try {
    const names = (await fs.readdir(dir)).filter((n) => /^art-.*\.json$/.test(n)).sort();
    for (const old of names.slice(0, Math.max(0, names.length - 20))) await fs.rm(path.join(dir, old), { force: true }).catch(() => {});
  } catch { /* ignore */ }
}

export async function applyArtDraft(root, stateDir, body, { timeoutMs = 180000 } = {}) {
  if (artBusy) throw httpError(409, '外观预览/保存正在进行，请稍后再试');
  artBusy = true;
  try {
    const version = String(body?.version ?? '');
    if (!/^[a-f0-9]{64}$/i.test(version)) throw httpError(428, '缺少 version：保存前必须先读取当前 hugo.toml 版本', { code: 'ART_VERSION_REQUIRED' });
    const draft = body?.draft;
    const ctx = await loadThemeContext(root);
    if (ctx.version !== version.toLowerCase()) {
      throw httpError(409, 'hugo.toml 已被其他程序修改，请重新加载后再保存', { code: 'ART_VERSION_CONFLICT', currentVersion: ctx.version });
    }
    const families = await readArtFamilies(root);
    const candidates = await listCandidates(root, stateDir);
    const check = validateDraftValues(draft, { families, candidates });
    if (!check.ok) throw httpError(400, `外观草稿校验失败：${check.errors[0]}`, { code: 'ART_VALIDATION', details: check.errors });
    const resolved = check.resolved;

    // Make sure every selected candidate has staged derivatives; collect local families.
    const usedLocal = new Map(); // family -> slot labels
    for (const slot of ART_SLOTS) {
      if (String(draft[slot.key]).startsWith('cand:')) {
        const id = draft[slot.key].slice(5);
        await ensureStaged(root, stateDir, id);
        const family = `local-${id}`;
        if (!usedLocal.has(family)) usedLocal.set(family, []);
        usedLocal.get(family).push(slot.label);
      }
    }
    const familiesNow = await readArtFamilies(root);
    const allFamilyIds = [...new Set([...familiesNow.map((f) => f.family), ...usedLocal.keys()])];
    const themeValidation = validateThemeSettings({
      ...ctx.parsed.settings,
      iterlight: { ilPalette: resolved.ilPalette, ilContrast: resolved.ilContrast, ...Object.fromEntries(SLOT_KEYS.map((key) => [key, resolved[key]])) },
    }, {
      current: ctx.parsed,
      assetChoices: ctx.assetChoices.filter((choice) => choice.exists).map((choice) => choice.value),
      families: allFamilyIds,
    });
    if (!themeValidation.ok) throw httpError(400, `外观参数校验失败：${themeValidation.errors[0]}`, { code: 'ART_VALIDATION', details: themeValidation.errors });
    const rendered = renderAppearanceEdits(ctx.raw, themeValidation.settings);
    const newHugoRaw = rendered.raw;

    // Files to add / overwrite in static/iterlight/art (only candidate derivatives).
    const candidatesById = new Map(candidates.map((c) => [c.id, c]));
    const toWrite = [];
    for (const family of usedLocal.keys()) {
      const id = family.slice('local-'.length);
      const meta = await stagingMeta(stateDir, id);
      if (!meta) throw httpError(422, `候选 ${id} 的衍生文件缺失，请重新生成衍生`);
      for (const output of meta.outputs) {
        const rel = `static/iterlight/art/${output.file}`;
        const dest = path.join(root, ...rel.split('/'));
        let oldBytes = null;
        try { oldBytes = await fs.readFile(dest); } catch { /* new file */ }
        if (oldBytes && sha256Hex(oldBytes) === output.sha256) continue; // identical, already published
        toWrite.push({ rel, abs: dest, src: path.join(meta.dir, output.file), bytes: await fs.readFile(path.join(meta.dir, output.file)), sha256: output.sha256, old: oldBytes });
      }
    }

    // Manifest additions for local families not yet registered.
    const manifestRel = 'data/art-assets.yaml';
    let manifestRaw = '';
    try { manifestRaw = await fs.readFile(path.join(root, ...manifestRel.split('/')), 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const missingManifest = new Map();
    for (const [family, labels] of usedLocal) {
      if (!manifestRaw.includes(`path: static/iterlight/art/${family}-560.webp`)) missingManifest.set(family, labels);
    }
    const newManifestRaw = insertManifest(manifestRaw, manifestBlock(candidatesById, missingManifest));
    const manifestChanged = newManifestRaw !== manifestRaw;
    const configChanged = newHugoRaw !== ctx.raw;
    const changed = configChanged || manifestChanged || toWrite.length > 0;
    if (!changed) {
      return { ok: true, changed: false, version: ctx.version, previousVersion: ctx.version, build: null, backup: null, files: [], message: '没有需要保存的外观改动' };
    }

    // Snapshot before touching anything in the repo (stored outside the repo).
    const createdAt = new Date().toISOString();
    const backupId = `${createdAt.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}-${randomBytes(3).toString('hex')}`;
    const backup = {
      id: backupId, createdAt, kind: 'art-apply', status: 'pending',
      versionBefore: ctx.version, versionAfter: null, rolledBack: false,
      hugoRaw: ctx.raw, manifestRaw, manifestChanged,
      addedFiles: toWrite.filter((w) => !w.old).map((w) => w.rel),
      overwritten: toWrite.filter((w) => w.old).map((w) => ({ rel: w.rel, base64: w.old.toString('base64') })),
      candidateNames: [...usedLocal.keys()].map((family) => candidatesById.get(family.slice(6))?.name).filter(Boolean),
    };
    await writeArtBackup(stateDir, backup);

    let build = null;
    let wrote = false;
    const restoreAll = async () => {
      for (const w of toWrite) {
        if (w.old) await fs.writeFile(w.abs, w.old).catch(() => {});
        else await fs.rm(w.abs, { force: true }).catch(() => {});
      }
      if (manifestChanged) await atomicWrite(path.join(root, ...manifestRel.split('/')), manifestRaw);
      if (configChanged) await atomicWrite(path.join(root, 'hugo.toml'), ctx.raw);
    };
    try {
      // files first, then manifest, then hugo.toml (the commit point).
      for (const w of toWrite) { await fs.mkdir(path.dirname(w.abs), { recursive: true }); await fs.writeFile(w.abs, w.bytes); }
      if (manifestChanged) await atomicWrite(path.join(root, ...manifestRel.split('/')), newManifestRaw);
      if (configChanged) await atomicWrite(path.join(root, 'hugo.toml'), newHugoRaw);
      wrote = true;
      build = await runHugoValidation(root, { timeoutMs });
      if (!build.ok) {
        await restoreAll();
        const restoredVersion = sha256Hex(await fs.readFile(path.join(root, 'hugo.toml'), 'utf8'));
        backup.status = 'rolled-back'; backup.rolledBack = true; backup.versionAfter = newHugoRaw === ctx.raw ? null : sha256Hex(newHugoRaw);
        backup.build = { ok: false, durationMs: build.durationMs, log: (build.log || '').slice(-1600) };
        await writeArtBackup(stateDir, backup);
        throw httpError(422, `Hugo 构建校验失败，已自动回滚全部外观文件：${build.error ?? '未知构建错误'}`, {
          code: 'ART_APPLY_BUILD_FAILED', build, rolledBack: true, currentVersion: restoredVersion,
        });
      }
      const newVersion = sha256Hex(newHugoRaw);
      backup.status = 'ok'; backup.versionAfter = newVersion; backup.build = { ok: true, durationMs: build.durationMs };
      await writeArtBackup(stateDir, backup);
      await fs.rm(path.join(stateDir, DRAFT_FILE), { force: true }).catch(() => {});
      return {
        ok: true, changed: true, version: newVersion, previousVersion: ctx.version,
        settings: themeValidation.settings,
        build: { ok: true, durationMs: build.durationMs, command: build.command },
        backup: { id: backupId, createdAt, status: 'ok', addedFiles: backup.addedFiles },
        files: toWrite.map((w) => w.rel),
        message: `外观已保存并通过 Hugo 构建校验（${toWrite.length} 个衍生文件${manifestChanged ? '、清单已登记' : ''}）`,
      };
    } catch (error) {
      if (error.code === 'ART_APPLY_BUILD_FAILED') throw error;
      if (wrote) await restoreAll().catch(() => {});
      backup.status = backup.rolledBack ? 'rolled-back' : 'error';
      await writeArtBackup(stateDir, backup).catch(() => {});
      if (error.status) throw error;
      throw httpError(500, `保存外观失败：${error.message}`, { code: 'ART_APPLY_FAILED', rolledBack: wrote, currentVersion: sha256Hex(await fs.readFile(path.join(root, 'hugo.toml'), 'utf8')) });
    }
  } finally {
    artBusy = false;
  }
}

export async function restoreArtBackup(root, stateDir, body, { timeoutMs = 180000 } = {}) {
  if (artBusy) throw httpError(409, '外观预览/保存正在进行，请稍后再试');
  artBusy = true;
  try {
    const version = String(body?.version ?? '');
    if (!/^[a-f0-9]{64}$/i.test(version)) throw httpError(428, '缺少 version：回滚前必须先读取当前 hugo.toml 版本', { code: 'ART_VERSION_REQUIRED' });
    const id = String(body?.id ?? '');
    if (!/^[A-Za-z0-9_-]{6,96}$/.test(id)) throw httpError(400, '缺少或非法的外观备份 id');
    const ctx = await loadThemeContext(root);
    if (ctx.version !== version.toLowerCase()) throw httpError(409, 'hugo.toml 已被其他程序修改，请重新加载后再回滚', { code: 'ART_VERSION_CONFLICT', currentVersion: ctx.version });
    const raw = await readJson(backupPath(stateDir, id), null);
    if (!raw || raw.id !== id) throw httpError(404, '找不到这份外观备份');
    if (sha256Hex(raw.hugoRaw ?? '') !== raw.versionBefore) throw httpError(409, '外观备份哈希不一致，拒绝回滚（备份可能被改动或损坏）', { code: 'ART_BACKUP_CORRUPT' });

    // Current-state snapshot so a failed rollback build can put everything back.
    const currentHugoRaw = ctx.raw;
    const manifestRel = 'data/art-assets.yaml';
    const manifestAbs = path.join(root, ...manifestRel.split('/'));
    let currentManifestRaw = '';
    try { currentManifestRaw = await fs.readFile(manifestAbs, 'utf8'); } catch { /* absent */ }
    const touched = [...new Set([...(raw.addedFiles ?? []), ...(raw.overwritten ?? []).map((item) => item.rel)])];
    const currentFiles = new Map();
    for (const rel of touched) {
      try { currentFiles.set(rel, await fs.readFile(path.join(root, ...rel.split('/')))); } catch { currentFiles.set(rel, null); }
    }
    const putBackCurrent = async () => {
      for (const rel of touched) {
        const abs = path.join(root, ...rel.split('/'));
        const prev = currentFiles.get(rel);
        if (prev == null) await fs.rm(abs, { force: true }).catch(() => {});
        else { await fs.mkdir(path.dirname(abs), { recursive: true }); await fs.writeFile(abs, prev).catch(() => {}); }
      }
      await atomicWrite(manifestAbs, currentManifestRaw).catch(() => {});
      await atomicWrite(path.join(root, 'hugo.toml'), currentHugoRaw).catch(() => {});
    };

    try {
      for (const rel of raw.addedFiles ?? []) await fs.rm(path.join(root, ...rel.split('/')), { force: true }).catch(() => {});
      for (const item of raw.overwritten ?? []) {
        const abs = path.join(root, ...item.rel.split('/'));
        await fs.mkdir(path.dirname(abs), { recursive: true });
        await fs.writeFile(abs, Buffer.from(item.base64, 'base64'));
      }
      if (raw.manifestChanged) await atomicWrite(manifestAbs, raw.manifestRaw ?? '');
      await atomicWrite(path.join(root, 'hugo.toml'), raw.hugoRaw);
      const build = await runHugoValidation(root, { timeoutMs });
      if (!build.ok) {
        await putBackCurrent();
        throw httpError(422, `回滚后的站点未通过 Hugo 构建校验，已恢复回滚前状态：${build.error ?? '未知错误'}`, {
          code: 'ART_RESTORE_BUILD_FAILED', build, rolledBack: true,
          currentVersion: sha256Hex(await fs.readFile(path.join(root, 'hugo.toml'), 'utf8')),
        });
      }
      raw.status = 'restored'; raw.rolledBack = true;
      await writeArtBackup(stateDir, raw);
      await fs.rm(path.join(stateDir, DRAFT_FILE), { force: true }).catch(() => {});
      return {
        ok: true, changed: true, restoredFrom: id, version: sha256Hex(raw.hugoRaw), previousVersion: ctx.version,
        build: { ok: true, durationMs: build.durationMs, command: build.command },
        backups: await listArtBackups(stateDir, 6),
        message: '已回滚到所选外观备份，Hugo 构建校验通过',
      };
    } catch (error) {
      if (error.code === 'ART_RESTORE_BUILD_FAILED') throw error;
      throw error;
    }
  } finally {
    artBusy = false;
  }
}

// ---------------- static serving helpers ----------------

export async function resolveCandidateFile(stateDir, id, size) {
  const safeId = requireId(id);
  const { index } = await readInbox(stateDir);
  const item = index.items[safeId];
  if (!item) throw httpError(404, '候选不存在');
  if (size != null && size !== '') {
    const wanted = Number(size);
    if (!SIZES.includes(wanted)) throw httpError(400, 'size 只允许 560 / 840 / 1536');
    const meta = await stagingMeta(stateDir, safeId);
    if (!meta) throw httpError(404, '该候选尚未生成衍生');
    const output = meta.outputs.find((o) => o.size === wanted);
    return { abs: path.join(meta.dir, output.file), mime: 'image/webp' };
  }
  const ext = path.extname(item.file).toLowerCase();
  return { abs: path.join(stateDir, INBOX_DIR, item.file), mime: MIME[ext] ?? 'application/octet-stream' };
}

export async function resolvePreviewFile(stateDir, pathname) {
  const m = /^\/art-preview\/([a-z0-9-]{6,48})\/my-blog\/(.*)$/.exec(pathname);
  if (!m) return null;
  const buildId = safePreviewBuildId(m[1]);
  let rel = decodeURIComponent(m[2] || '');
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  if (rel.includes('\0') || rel.split('/').includes('..')) return null;
  const root = path.join(stateDir, PREVIEW_DIR, `build-${buildId}`);
  const abs = path.resolve(root, ...rel.split('/'));
  const relCheck = path.relative(root, abs);
  if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) return null;
  try {
    const st = await fs.stat(abs);
    if (!st.isFile()) return null;
  } catch { return null; }
  return { abs, mime: PREVIEW_MIME[path.extname(abs).toLowerCase()] ?? 'application/octet-stream' };
}
