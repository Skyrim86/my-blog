// 艺术资源只读清单（ITERLIGHT Studio）。
//
// 边界：
//   - 只扫描“已发布”位置：static/iterlight/{art,brand}、static/iterlight/og-1200x630.jpg、
//     assets/images 顶层与 covers/、static/music 下的图片；不建第二资产数据库。
//   - data/art-assets.yaml 只提供人工说明（标题 / 作品 / 角色 / 分类 / 昼夜 / 许可 / 排序），
//     不决定文件是否存在；磁盘是唯一事实源。
//   - 本地候选 / 参考（如 tools/cards/sources 里的参考图、旧版管理页插画）绝不返回路径、
//     文件名、哈希、缩略图 —— 只返回数量占位。原图/候选上线仍须人工审阅与授权。
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const ART_IMAGE_EXTS = new Set(['.webp', '.png', '.jpg', '.jpeg', '.svg', '.gif']);
export const CATEGORY_LABELS = {
  character: '角色',
  abstract: '抽象',
  brand: '品牌',
  music: '音乐',
  site: '站点图像',
  other: '其他',
  reference: '候选参考',
};
export const TONE_LABELS = { day: '日间', night: '夜间', both: '日 / 夜', neutral: '中性' };
const CATEGORY_IDS = new Set(['character', 'abstract', 'brand', 'music', 'site', 'other']);
const TONE_IDS = new Set(['day', 'night', 'both', 'neutral']);

const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
};

const MANIFEST_REL = 'data/art-assets.yaml';
const ARCHIVE_REL = 'data/art-archive.json';
const EXTRA_FILES = [{ path: 'static/iterlight/og-1200x630.jpg', category: 'brand' }];
const MAX_SCAN_BYTES = 32 * 1024 * 1024;

export function sha256Hex(data) {
  return createHash('sha256').update(data).digest('hex');
}

function mimeOf(rel) {
  return MIME_BY_EXT[path.posix.extname(rel).toLowerCase()] ?? 'application/octet-stream';
}

function positiveInt(value, name) {
  if (!Number.isInteger(value) || value <= 0 || value > 100000) throw new Error(`图像头里的 ${name} 无效`);
  return value;
}

// 读实际文件头/尺寸：WebP（VP8 / VP8L / VP8X）、PNG、JPEG（SOF）、GIF、SVG（viewBox / width/height）。
// 返回 { width, height, viewBox? }；损坏或不支持时抛错，由调用方记为 dimensionError。
export function parseImageDimensions(buffer, extOrName) {
  const rawExt = String(extOrName ?? '').toLowerCase();
  const ext = rawExt.startsWith('.') ? rawExt : path.extname(rawExt);
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer ?? []);
  if (ext === '.png') {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length < 24 || !buf.subarray(0, 8).equals(sig)) throw new Error('PNG 签名无效');
    return {
      width: positiveInt(buf.readUInt32BE(16), 'width'),
      height: positiveInt(buf.readUInt32BE(20), 'height'),
    };
  }
  if (ext === '.webp') {
    if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
      throw new Error('WebP 容器头无效');
    }
    const fourcc = buf.toString('ascii', 12, 16);
    if (fourcc === 'VP8X') {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { width: positiveInt(width, 'width'), height: positiveInt(height, 'height') };
    }
    if (fourcc === 'VP8 ') {
      if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) throw new Error('WebP VP8 帧头无效');
      return {
        width: positiveInt(buf.readUInt16LE(26) & 0x3fff, 'width'),
        height: positiveInt(buf.readUInt16LE(28) & 0x3fff, 'height'),
      };
    }
    if (fourcc === 'VP8L') {
      if (buf[20] !== 0x2f) throw new Error('WebP VP8L 签名无效');
      const bits = buf.readUInt32LE(21);
      return {
        width: positiveInt((bits & 0x3fff) + 1, 'width'),
        height: positiveInt(((bits >>> 14) & 0x3fff) + 1, 'height'),
      };
    }
    throw new Error(`不支持的 WebP 块：${fourcc}`);
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    if (buf.length < 12 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error('JPEG 签名无效');
    let i = 2;
    while (i + 3 < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      let marker = buf[i + 1];
      while (marker === 0xff) {
        i += 1;
        marker = buf[i + 1];
      }
      i += 2;
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (marker === 0xd9 || marker === 0xda) break;
      if (i + 2 > buf.length) break;
      const len = buf.readUInt16BE(i);
      if (len < 2) break;
      const isSof = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7)
        || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
      if (isSof) {
        if (i + 7 > buf.length) break;
        return {
          height: positiveInt(buf.readUInt16BE(i + 3), 'height'),
          width: positiveInt(buf.readUInt16BE(i + 5), 'width'),
        };
      }
      i += len;
    }
    throw new Error('JPEG 中未找到 SOF 尺寸');
  }
  if (ext === '.gif') {
    if (buf.length < 10 || !/^GIF8[79]a$/.test(buf.toString('ascii', 0, 6))) throw new Error('GIF 签名无效');
    return { width: positiveInt(buf.readUInt16LE(6), 'width'), height: positiveInt(buf.readUInt16LE(8), 'height') };
  }
  if (ext === '.svg') {
    const text = buf.subarray(0, Math.min(buf.length, 64 * 1024)).toString('utf8').replace(/^\uFEFF/, '');
    const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
    if (!tag) throw new Error('SVG 中缺少 <svg> 根标签');
    const attr = (name) => {
      const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
      return m ? (m[1] ?? m[2] ?? '').trim() : null;
    };
    const rawViewBox = attr('viewBox');
    let viewBox = null;
    if (rawViewBox) {
      const parts = rawViewBox.split(/[\s,]+/).filter(Boolean).map(Number);
      if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
        viewBox = parts.map((n) => (Number.isInteger(n) ? n : Number(n.toFixed(4))));
      }
    }
    const dimOf = (value) => {
      if (value == null) return null;
      const m = /^(-?\d+(?:\.\d+)?)(?:px)?$/i.exec(value);
      if (!m) return null;
      const n = Number(m[1]);
      return Number.isFinite(n) && n > 0 ? Number(n.toFixed(4)) : null;
    };
    let width = dimOf(attr('width'));
    let height = dimOf(attr('height'));
    if ((width == null || height == null) && viewBox) {
      width = width ?? viewBox[2];
      height = height ?? viewBox[3];
    }
    if (!width || !height) throw new Error('SVG 缺少可解析的 viewBox / width / height');
    return { width, height, viewBox };
  }
  throw new Error(`不支持的图片格式：${ext || '(无扩展名)'}`);
}

// ---------------- data/art-assets.yaml（简单键值清单，不引入 YAML 依赖） ----------------

function stripYamlComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function parseYamlScalar(raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return '';
  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) return s.slice(1, -1).replaceAll("''", "'");
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  return s;
}

// 只认本站清单用到的子集：顶层 key: value，列表 `  - key: value` 与后续 `    key: value`。
export function parseArtManifestText(text) {
  const out = { version: null, assets: [], candidates: [] };
  let section = null;
  let item = null;
  for (const rawLine of String(text ?? '').split(/\r?\n/)) {
    const line = stripYamlComment(rawLine).replace(/\s+$/, '');
    if (!line.trim()) continue;
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    if (indent === 0) {
      const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(trimmed);
      if (!m) continue;
      if (m[1] === 'assets' || m[1] === 'candidates') {
        section = m[1];
        item = null;
      } else {
        section = null;
        item = null;
        out[m[1]] = parseYamlScalar(m[2]);
      }
      continue;
    }
    if (!section) continue;
    const mItem = /^-\s*([A-Za-z0-9_-]+):\s*(.*)$/.exec(trimmed);
    if (mItem) {
      item = {};
      item[mItem[1]] = parseYamlScalar(mItem[2]);
      out[section].push(item);
      continue;
    }
    const mKey = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(trimmed);
    if (mKey && item) item[mKey[1]] = parseYamlScalar(mKey[2]);
  }
  return out;
}

export async function readArtManifest(root, rel = MANIFEST_REL) {
  let text;
  try {
    text = await fs.readFile(path.join(root, ...rel.split('/')), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { version: null, assets: [], candidates: [] };
    throw error;
  }
  return parseArtManifestText(text);
}

// ---------------- 已发布范围 ----------------

function normalizeBasePath(basePath) {
  let p = String(basePath || '/').trim();
  if (!p.startsWith('/')) p = `/${p}`;
  if (!p.endsWith('/')) p = `${p}/`;
  return p.replace(/\/{2,}/g, '/');
}

async function listDirFiles(root, dirRel, { depth = 0, maxDepth = 0 } = {}) {
  const out = [];
  let entries;
  try {
    entries = await fs.readdir(path.join(root, ...dirRel.split('/')), { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return out;
    throw error;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const rel = `${dirRel}/${entry.name}`;
    if (entry.isDirectory()) {
      if (depth < maxDepth) out.push(...await listDirFiles(root, rel, { depth: depth + 1, maxDepth }));
    } else if (entry.isFile()) {
      out.push(rel);
    }
  }
  return out;
}

async function publishedFileList(root) {
  const candidates = [];
  for (const dir of ['static/iterlight/art', 'static/iterlight/brand']) {
    for (const rel of await listDirFiles(root, dir)) candidates.push({ rel, kind: 'static', defaultCategory: dir.endsWith('brand') ? 'brand' : 'other' });
  }
  for (const extra of EXTRA_FILES) {
    candidates.push({ rel: extra.path, kind: 'static', defaultCategory: extra.category, explicit: true });
  }
  for (const rel of await listDirFiles(root, 'assets/images', { depth: 0, maxDepth: 1 })) {
    const inner = rel.slice('assets/images/'.length);
    if (inner.includes('/') && !inner.startsWith('covers/')) continue;
    candidates.push({ rel, kind: 'assets', defaultCategory: 'site' });
  }
  for (const rel of await listDirFiles(root, 'static/music')) {
    candidates.push({ rel, kind: 'static', defaultCategory: 'music' });
  }
  const seen = new Set();
  const out = [];
  for (const item of candidates) {
    if (seen.has(item.rel)) continue;
    if (!ART_IMAGE_EXTS.has(path.posix.extname(item.rel).toLowerCase())) continue;
    if (item.kind === 'static' && item.rel.startsWith('static/iterlight/og-') && item.rel !== 'static/iterlight/og-1200x630.jpg') continue;
    seen.add(item.rel);
    out.push(item);
  }
  return out;
}

// ---------------- 引用搜索（layouts / assets / static 文本 + hugo.toml） ----------------

const REF_TEXT_EXTS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.xml', '.txt', '.md', '.yaml', '.yml', '.toml', '.svg']);

async function collectTextFiles(root, dirRel, { exts = REF_TEXT_EXTS, skipDirs = [], maxBytes = 2 * 1024 * 1024 } = {}) {
  const out = [];
  async function walk(rel) {
    let entries;
    try {
      entries = await fs.readdir(path.join(root, ...rel.split('/')), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const childRel = `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (skipDirs.includes(entry.name) || skipDirs.includes(childRel)) continue;
        await walk(childRel);
      } else if (entry.isFile() && exts.has(path.extname(entry.name).toLowerCase())) {
        try {
          const stat = await fs.stat(path.join(root, ...childRel.split('/')));
          if (stat.size > maxBytes) continue;
          const buf = await fs.readFile(path.join(root, ...childRel.split('/')));
          if (buf.subarray(0, 1024).includes(0)) continue;
          out.push({ file: childRel, lines: buf.toString('utf8').split(/\r?\n/) });
        } catch {
          /* 读不到的文件不影响清单 */
        }
      }
    }
  }
  await walk(dirRel);
  return out;
}

async function loadReferenceCorpus(root) {
  const corpus = [];
  corpus.push(...await collectTextFiles(root, 'layouts'));
  corpus.push(...await collectTextFiles(root, 'assets', { skipDirs: ['images', 'fonts'] }));
  corpus.push(...await collectTextFiles(root, 'static', {
    exts: new Set(['.css', '.js', '.mjs', '.cjs', '.html', '.htm', '.xml', '.txt', '.md', '.json']),
    skipDirs: ['katex', 'fonts', 'downloads', 'iterlight'],
  }));
  for (const file of ['hugo.toml', ARCHIVE_REL]) {
    try {
      const text = await fs.readFile(path.join(root, file), 'utf8');
      corpus.push({ file, lines: text.split(/\r?\n/) });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return corpus;
}

function referencesFor(asset, corpus) {
  const rel = asset.rel;
  const names = new Set([path.posix.basename(rel)]);
  if (asset.kind === 'static' && rel.startsWith('static/')) names.add(rel.slice('static/'.length));
  if (asset.kind === 'assets' && rel.startsWith('assets/')) names.add(rel.slice('assets/'.length));
  // 太短的路径容易误报（例如 a.svg 这类名字），只搜完整文件名与站点相对路径。
  const needles = [...names].filter((n) => n.length >= 6);
  // About resolves full families from the archive, so its JSON contains IDs rather than filenames.
  const family = /^static\/iterlight\/art\/([a-z0-9-]+)-(?:560|840|1536)\.webp$/.exec(rel)?.[1];
  const refs = [];
  let total = 0;
  for (const doc of corpus) {
    if (doc.file === rel) continue;
    const terms = doc.file === ARCHIVE_REL && family ? [JSON.stringify(family)] : needles;
    for (let i = 0; i < doc.lines.length; i += 1) {
      const line = doc.lines[i];
      if (!line || !terms.some((n) => line.includes(n))) continue;
      total += 1;
      if (refs.length < 24) refs.push({ file: doc.file, line: i + 1, text: line.trim().slice(0, 180) });
    }
  }
  return { references: refs, referenceCount: total, referenced: total > 0 };
}

// ---------------- 候选占位（绝不泄露路径/文件名/缩略图） ----------------

async function countFiles(root, dirRel, filter) {
  let count = 0;
  for (const rel of await listDirFiles(root, dirRel)) {
    if (!filter || filter(rel)) count += 1;
  }
  return count;
}

async function candidatePlaceholders(root, manifest) {
  const groups = [];
  const listed = Array.isArray(manifest?.candidates) ? manifest.candidates : [];
  for (const raw of listed) {
    if (!raw || typeof raw !== 'object') continue;
    const id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,48}$/.test(raw.id) ? raw.id : null;
    const label = typeof raw.label === 'string' ? raw.label.trim().slice(0, 80) : '';
    if (!id || !label) continue;
    const count = Number.isFinite(raw.count) && raw.count >= 0 ? Math.floor(raw.count) : null;
    groups.push({
      id,
      status: 'candidate',
      safePlaceholder: true,
      label,
      note: typeof raw.note === 'string' ? raw.note.trim().slice(0, 240) : '仅本机候选/参考，不自动公开。',
      category: CATEGORY_IDS.has(raw.category) ? raw.category : 'reference',
      categoryLabel: CATEGORY_LABELS[raw.category] ?? CATEGORY_LABELS.reference,
      tone: TONE_IDS.has(raw.tone) ? raw.tone : 'neutral',
      toneLabel: TONE_LABELS[raw.tone] ?? TONE_LABELS.neutral,
      count,
    });
  }
  const cards = await countFiles(root, 'tools/cards/sources', (rel) => ART_IMAGE_EXTS.has(path.posix.extname(rel).toLowerCase()));
  if (cards > 0) {
    groups.push({
      id: 'local-card-sources', status: 'candidate', safePlaceholder: true, label: '本地收藏卡候选参考',
      note: '仅本机候选/参考，不自动公开；这里只显示数量占位，不列出路径、文件名、哈希或缩略图。',
      category: 'reference', categoryLabel: CATEGORY_LABELS.reference, tone: 'neutral', toneLabel: TONE_LABELS.neutral, count: cards,
    });
  }
  let legacyAdmin = 0;
  try {
    const uiFiles = await fs.readdir(path.join(root, 'tools', 'admin', 'ui'));
    legacyAdmin = uiFiles.filter((name) => /^ayaka.*\.(webp|png|jpe?g|ico)$/i.test(name)).length;
  } catch { /* 没有该目录就忽略 */ }
  if (legacyAdmin > 0) {
    groups.push({
      id: 'legacy-admin-art', status: 'candidate', safePlaceholder: true, label: '旧版管理页插画（未上线）',
      note: '旧候选，不在公开站使用；只显示数量占位，不列出路径、文件名或缩略图。',
      category: 'reference', categoryLabel: CATEGORY_LABELS.reference, tone: 'neutral', toneLabel: TONE_LABELS.neutral, count: legacyAdmin,
    });
  }
  return groups;
}

// ---------------- 对外：清单 / 校验 / 预览文件 ----------------

function defaultToneFromName(rel) {
  const base = path.posix.basename(rel).toLowerCase();
  if (/(^|[-_.])night([-_.]|$)/.test(base)) return 'night';
  if (/(^|[-_.])day([-_.]|$)/.test(base)) return 'day';
  return 'neutral';
}

async function buildAsset(root, item, manifestByPath, corpus, basePath) {
  const rel = item.rel;
  const abs = path.join(root, ...rel.split('/'));
  let buf;
  try {
    buf = await fs.readFile(abs);
  } catch {
    return null;
  }
  if (buf.length > MAX_SCAN_BYTES) return null;
  const ext = path.posix.extname(rel).toLowerCase();
  let dims = null;
  let dimensionError = null;
  try {
    dims = parseImageDimensions(buf, ext);
  } catch (error) {
    dimensionError = error.message;
  }
  const meta = manifestByPath.get(rel) ?? {};
  const category = CATEGORY_IDS.has(meta.category) ? meta.category : item.defaultCategory;
  const tone = TONE_IDS.has(meta.tone) ? meta.tone : defaultToneFromName(rel);
  const refs = referencesFor(item, corpus);
  const staticUrl = item.kind === 'static' ? `${basePath}${rel.slice('static/'.length)}` : null;
  const asset = {
    id: rel,
    status: 'published',
    readOnly: true,
    path: rel,
    url: staticUrl,
    urlKind: item.kind === 'static' ? 'static' : 'pipeline',
    assetPath: item.kind === 'assets' ? rel.slice('assets/'.length) : null,
    previewUrl: `/api/art/file?path=${encodeURIComponent(rel)}`,
    format: ext.slice(1) === 'jpg' ? 'JPEG' : ext.slice(1).toUpperCase(),
    mime: mimeOf(rel),
    bytes: buf.length,
    sha256: sha256Hex(buf),
    width: dims?.width ?? null,
    height: dims?.height ?? null,
    viewBox: dims?.viewBox ?? null,
    dimensionError,
    title: typeof meta.title === 'string' && meta.title ? meta.title : path.posix.basename(rel),
    work: typeof meta.work === 'string' ? meta.work : '',
    character: typeof meta.character === 'string' ? meta.character : '',
    category,
    categoryLabel: CATEGORY_LABELS[category] ?? CATEGORY_LABELS.other,
    tone,
    toneLabel: TONE_LABELS[tone] ?? TONE_LABELS.neutral,
    variants: typeof meta.variants === 'string' ? meta.variants : '',
    source: typeof meta.source === 'string' ? meta.source : '',
    license: typeof meta.license === 'string' ? meta.license : '',
    usage: typeof meta.usage === 'string' ? meta.usage : '',
    notes: typeof meta.notes === 'string' ? meta.notes : '',
    manifestListed: Boolean(meta.path),
    order: Number.isFinite(meta.order) ? meta.order : 10000,
    ...refs,
  };
  return asset;
}

export async function artOverview(root, { basePath = '/', manifestRel = MANIFEST_REL } = {}) {
  const base = normalizeBasePath(basePath);
  const manifest = await readArtManifest(root, manifestRel);
  const manifestByPath = new Map();
  for (const entry of manifest.assets) {
    if (entry && typeof entry.path === 'string') manifestByPath.set(entry.path, entry);
  }
  const corpus = await loadReferenceCorpus(root);
  const files = await publishedFileList(root);
  const assets = [];
  for (const item of files) {
    // eslint-disable-next-line no-await-in-loop
    const asset = await buildAsset(root, item, manifestByPath, corpus, base);
    if (asset) assets.push(asset);
  }
  assets.sort((a, b) => (a.order - b.order) || a.path.localeCompare(b.path));
  for (const asset of assets) {
    delete asset.order;
  }
  // ITERLIGHT 2.4 — art slots now live in hugo.toml [params.appearance].il*
  // and are resolved by layouts/_partials/il-art-family.html. Add those config
  // references to the text-scan result so "referenced" stays truthful when the
  // template no longer spells each file name literally.
  try {
    const tomlLines = (await fs.readFile(path.join(root, 'hugo.toml'), 'utf8')).split(/\r?\n/);
    for (const slot of ['ilHomeDay', 'ilHomeNight', 'ilAboutDay', 'ilAboutNight', 'ilAboutStudy']) {
      const re = new RegExp(`^\\s*${slot}\\s*=\\s*['"]([a-z0-9][a-z0-9-]*)['"]`);
      for (let i = 0; i < tomlLines.length; i += 1) {
        const m = re.exec(tomlLines[i]);
        if (!m) continue;
        const needle = `static/iterlight/art/${m[1]}-`;
        for (const asset of assets) {
          if (!asset.path.startsWith(needle)) continue;
          if (asset.references.some((ref) => ref.file === 'hugo.toml' && ref.text.includes(`${slot} =`))) continue;
          asset.referenceCount += 1;
          asset.referenced = true;
          if (asset.references.length < 24) {
            asset.references.push({ file: 'hugo.toml', line: i + 1, text: `${tomlLines[i].trim().slice(0, 130)} → ${slot}（il-art-family.html 解析）`.slice(0, 180) });
          }
        }
      }
    }
  } catch { /* 没有 hugo.toml 的孤立调用保持纯文本引用结果 */ }
  const candidates = await candidatePlaceholders(root, manifest);

  const countBy = (key, labels) => {
    const map = new Map();
    for (const asset of assets) {
      const value = asset[key];
      if (!map.has(value)) map.set(value, { id: value, label: labels[value] ?? value, count: 0 });
      map.get(value).count += 1;
    }
    return [...map.values()];
  };
  const categories = countBy('category', CATEGORY_LABELS);
  const tones = countBy('tone', TONE_LABELS);
  const warnings = [];
  if (!manifest.version) warnings.push(`未找到 ${manifestRel}：清单仅有磁盘信息与自动分类，缺人工说明。`);
  for (const asset of assets) {
    if (asset.dimensionError) warnings.push(`${asset.path} 尺寸读取失败：${asset.dimensionError}`);
    if (!asset.license) warnings.push(`${asset.path} 未登记许可/来源说明`);
  }
  return {
    ok: true,
    readOnly: true,
    writeEnabled: false,
    generatedAt: new Date().toISOString(),
    manifest: manifestRel,
    scope: '已发布资产：static/iterlight/{art,brand}、static/iterlight/og-1200x630.jpg、assets/images 顶层与 covers/、static/music 图片；引用搜索 layouts/、assets/、static/ 文本与 hugo.toml。',
    policy: '只读总览：已发布资产可浏览与核对。替换 / 本地候选导入 / 衍生 / 真实预览 / 保存 / 回滚在「ITERLIGHT 新站外观」工位（/api/art/workbench 等）；清单候选/参考仍只显示安全占位，不列出私有路径、文件名或缩略图。',
    assets,
    candidates,
    summary: {
      published: assets.length,
      referenced: assets.filter((asset) => asset.referenced).length,
      unreferenced: assets.filter((asset) => !asset.referenced).length,
      totalBytes: assets.reduce((sum, asset) => sum + asset.bytes, 0),
      candidates: candidates.reduce((sum, group) => sum + (group.count ?? 0), 0),
      candidateGroups: candidates.length,
      categories,
      tones,
    },
    warnings,
  };
}

const PUBLISHED_PREVIEW_PATTERNS = [
  /^static\/iterlight\/(?:art|brand)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|png|jpg|jpeg|svg|gif)$/i,
  /^static\/iterlight\/og-1200x630\.jpg$/,
  /^static\/music\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|png|jpg|jpeg|svg|gif)$/i,
  /^assets\/images\/(?:covers\/)?[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|png|jpg|jpeg|svg|gif)$/i,
];

// 只允许读取已发布图片清单内的真实文件（预检白名单 + realpath 防目录逃逸/符号链接）。
export async function resolvePublishedArtFile(root, rel) {
  const relPath = String(rel ?? '');
  if (!relPath || relPath.length > 300 || relPath.includes('\\') || relPath.includes('\0') || relPath.startsWith('/') || relPath.split('/').includes('..')) {
    throw Object.assign(new Error('非法资产路径'), { status: 400 });
  }
  if (!PUBLISHED_PREVIEW_PATTERNS.some((pattern) => pattern.test(relPath))) {
    throw Object.assign(new Error('只允许读取已发布清单内的图片资产'), { status: 403 });
  }
  const rootReal = await fs.realpath(root);
  const abs = path.resolve(root, ...relPath.split('/'));
  let real;
  try {
    real = await fs.realpath(abs);
  } catch (error) {
    if (error.code === 'ENOENT') throw Object.assign(new Error('资产不存在'), { status: 404 });
    throw error;
  }
  const relative = path.relative(rootReal, real);
  if (relative.startsWith('..') || path.isAbsolute(relative)) throw Object.assign(new Error('资产路径越界'), { status: 403 });
  const stat = await fs.stat(real);
  if (!stat.isFile()) throw Object.assign(new Error('资产不是常规文件'), { status: 404 });
  return { abs: real, rel: relPath, mime: mimeOf(relPath) };
}

export async function verifyArtAsset(root, body) {
  if (!body || typeof body !== 'object' || typeof body.path !== 'string' || !body.path) {
    throw Object.assign(new Error('缺少 path：要校验的已发布资产路径'), { status: 400 });
  }
  const file = await resolvePublishedArtFile(root, body.path);
  const buf = await fs.readFile(file.abs);
  const ext = path.posix.extname(body.path).toLowerCase();
  let dims = null;
  let dimensionError = null;
  try {
    dims = parseImageDimensions(buf, ext);
  } catch (error) {
    dimensionError = error.message;
  }
  const sha256 = sha256Hex(buf);
  const checks = {
    sha256: typeof body.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(body.sha256) ? sha256 === body.sha256.toLowerCase() : null,
    bytes: Number.isInteger(body.bytes) && body.bytes >= 0 ? buf.length === body.bytes : null,
    dimensions: Number.isFinite(body.width) && Number.isFinite(body.height) && dims
      ? dims.width === body.width && dims.height === body.height
      : null,
  };
  const compared = Object.values(checks).some((value) => value !== null);
  const unchanged = compared ? Object.values(checks).every((value) => value !== false) : true;
  return {
    ok: true,
    path: body.path,
    exists: true,
    status: unchanged ? 'unchanged' : 'changed',
    unchanged,
    compared,
    sha256,
    bytes: buf.length,
    width: dims?.width ?? null,
    height: dims?.height ?? null,
    viewBox: dims?.viewBox ?? null,
    dimensionError,
    checks,
    checkedAt: new Date().toISOString(),
  };
}
