// 主题面板后端（ITERLIGHT Studio）。
//
// 只读写 hugo.toml 中 [params.appearance]（含 [[params.appearance.presets]]）内已存在的高频字段：
//   - defaultPreset（必须在 presets 的 id 里）
//   - 每个 preset 的 name / light / dark / position / maskLight / maskDark
// id 不可变；不改其他 section，不写 CSS / 模板 / 结构参数。
//
// 保存流程：版本（整文件 SHA-256）检查 → 白名单校验 → 行级改写（保留注释与其他 section 原样）
// → 写前备份到本机管理状态目录 → 原子写入 → 真实 Hugo 构建（输出到临时目录）→ 失败自动回滚。
// 回滚接口把指定备份重新走同一流程；任何一步失败都不会留下半写的 hugo.toml。
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { run } from './exec.mjs';
import { readArtManifest } from './art.mjs';

const TOML_REL = 'hugo.toml';
const TOKENS_REL = 'assets/css/iterlight/00-tokens.css';
const BACKUP_SUBDIR = 'theme-backups';
const MANAGED_PRESET_KEYS = ['name', 'light', 'dark', 'position', 'maskLight', 'maskDark'];
const EDITABLE_KEYS = new Set(['defaultPreset', 'presets']);
const PRESET_KEYS = new Set(['id', 'name', 'light', 'dark', 'position', 'maskLight', 'maskDark']);
const PRESET_ID_RE = /^[a-z0-9-]+$/;
const POSITION_RE = /^(left|center|right|top|bottom)$|^(\d{1,3})%$/;
const MAX_BACKUPS = 40;
const BUILD_TIMEOUT_MS = 180000;

let themeBusy = false;

export function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function isHexColor(value) {
  return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value);
}

function httpError(status, message, extra = {}) {
  return Object.assign(new Error(message), { status, ...extra });
}

function conflictError(currentRaw, message = 'hugo.toml 已被其他程序修改，请重新加载后再保存') {
  return httpError(409, message, { code: 'THEME_VERSION_CONFLICT', currentVersion: sha256Hex(currentRaw) });
}

// ---------------- 只读令牌解析（00-tokens.css） ----------------

export const TOKEN_GROUPS = [
  { id: 'surface', label: '表面与墨色', tokens: ['--il-paper', '--il-paper-2', '--il-surface', '--il-ink', '--il-body', '--il-muted'] },
  { id: 'spectrum', label: '光谱与强调', tokens: ['--il-blue', '--il-blue-ink', '--il-cyan', '--il-acid', '--il-pink', '--il-pink-ink', '--il-coral', '--il-orange', '--il-iris'] },
  { id: 'contrast', label: '夜场与可读性', tokens: ['--il-night', '--il-night-text', '--il-on-vivid', '--il-focus', '--il-selection'] },
];

function extractCssDecls(block) {
  const map = new Map();
  const re = /(--il-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m;
  while ((m = re.exec(block))) map.set(m[1].toLowerCase(), m[2].trim());
  return map;
}

export function parseTokensCss(css) {
  const cleaned = String(css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  const rootBlock = /:root\s*\{([^}]*)\}/.exec(cleaned)?.[1] ?? '';
  const darkBlock = /html\[data-theme=["']dark["']\]\s*\{([^}]*)\}/.exec(cleaned)?.[1] ?? '';
  return { light: extractCssDecls(rootBlock), dark: extractCssDecls(darkBlock) };
}

async function readTokens(root) {
  let css;
  try {
    css = await fs.readFile(path.join(root, ...TOKENS_REL.split('/')), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { source: TOKENS_REL, exists: false, readOnly: true, version: null, groups: [], warnings: [`找不到 ${TOKENS_REL}，无法展示令牌`], notes: '本版只读展示 CSS 令牌，不写 CSS 文件。' };
  }
  const parsed = parseTokensCss(css);
  const warnings = [];
  const groups = TOKEN_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    items: group.tokens.map((name) => {
      const light = parsed.light.get(name) ?? null;
      const dark = parsed.dark.get(name) ?? light;
      if (light == null) {
        warnings.push(`令牌 ${name} 在 ${TOKENS_REL} 的 :root 中不存在`);
        return null;
      }
      const valid = isHexColor(light) && isHexColor(dark);
      if (!valid) warnings.push(`令牌 ${name} 的值不是受支持的 hex 颜色：${light} / ${dark}`);
      return { name, light, dark, valid };
    }).filter(Boolean),
  })).filter((group) => group.items.length);
  return {
    source: TOKENS_REL,
    exists: true,
    readOnly: true,
    version: sha256Hex(Buffer.from(css, 'utf8')),
    groups,
    warnings,
    notes: '令牌从 assets/css/iterlight/00-tokens.css 只读解析（:root 与 html[data-theme="dark"]）；本版只写 [params.appearance]，不写 CSS 文件。',
  };
}

// ---------------- TOML 子集解析 / 行级改写 ----------------

function cleanLine(line) {
  return line.endsWith('\r') ? line.slice(0, -1) : line;
}

function tableHeader(clean) {
  const m = /^\s*\[\[?\s*([^\[\]]+?)\s*\]\]?\s*(?:#.*)?$/.exec(clean);
  return m ? { name: m[1].trim() } : null;
}

function stripTomlComment(text) {
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '#' && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i);
  }
  return text;
}

function splitTopLevel(text, sep = ',') {
  const parts = [];
  let quote = null;
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') quote = ch;
    else if (ch === '[') depth += 1;
    else if (ch === ']') depth -= 1;
    else if (ch === sep && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

export function parseTomlScalar(raw) {
  const s = String(raw ?? '').trim();
  if (s === '') return '';
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner).map((part) => parseTomlScalar(part.trim()));
  }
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
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  return s;
}

function keyLine(clean) {
  const m = /^(\s*)([A-Za-z0-9_-]+)\s*=\s*(.*)$/.exec(clean);
  if (!m) return null;
  const raw = stripTomlComment(m[3]).trim();
  return { indent: m[1], key: m[2], raw };
}

export function parseAppearanceToml(raw) {
  const text = String(raw ?? '');
  const lines = text.split('\n');
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  let headerIndex = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*\[params\.appearance\]\s*(?:#.*)?$/.test(cleanLine(lines[i]))) {
      headerIndex = i;
      break;
    }
  }
  if (headerIndex === -1) {
    throw httpError(422, 'hugo.toml 中找不到 [params.appearance] 区段', { code: 'THEME_SECTION_MISSING' });
  }
  let blockEnd = lines.length;
  for (let i = headerIndex + 1; i < lines.length; i += 1) {
    const hm = tableHeader(cleanLine(lines[i]));
    if (hm && !(hm.name === 'params.appearance' || hm.name.startsWith('params.appearance.'))) {
      blockEnd = i;
      break;
    }
  }
  const base = { keys: {} };
  const presets = [];
  let current = base;
  for (let i = headerIndex + 1; i < blockEnd; i += 1) {
    const clean = cleanLine(lines[i]);
    const hm = tableHeader(clean);
    if (hm) {
      if (hm.name === 'params.appearance.presets') {
        current = { keys: {}, headerIndex: i };
        presets.push(current);
      } else if (hm.name === 'params.appearance') {
        current = base;
      } else {
        current = { keys: {}, other: true };
      }
      continue;
    }
    const km = keyLine(clean);
    if (!km || current.other) continue;
    current.keys[km.key] = { value: parseTomlScalar(km.raw), raw: km.raw, lineIndex: i, indent: km.indent };
  }
  const pick = (keys, key) => (Object.prototype.hasOwnProperty.call(keys, key) ? keys[key].value : undefined);
  const settings = {
    defaultPreset: pick(base.keys, 'defaultPreset') ?? null,
    presets: presets.map((section) => ({
      id: pick(section.keys, 'id') ?? null,
      name: pick(section.keys, 'name') ?? null,
      light: pick(section.keys, 'light') ?? null,
      dark: pick(section.keys, 'dark') ?? null,
      position: pick(section.keys, 'position') ?? null,
      maskLight: pick(section.keys, 'maskLight') ?? null,
      maskDark: pick(section.keys, 'maskDark') ?? null,
    })),
  };
  return { lines, eol, headerIndex, blockEnd, base, presets, settings };
}

function formatNumber(n) {
  return String(Number(Number(n).toFixed(3)));
}

function formatTomlValue(key, value) {
  if (key === 'maskLight' || key === 'maskDark') return `[${value.map(formatNumber).join(', ')}]`;
  return `'${String(value).replaceAll("'", "''")}'`;
}

function replaceValueLine(line, key, formatted) {
  const cr = line.endsWith('\r') ? '\r' : '';
  const clean = cr ? line.slice(0, -1) : line;
  const re = new RegExp(`^(\\s*${key}\\s*=\\s*)(.*?)(\\s*(?:#.*)?)$`);
  const m = re.exec(clean);
  if (!m) throw new Error(`无法改写 ${key} 所在行`);
  return `${m[1]}${formatted}${m[3]}${cr}`;
}

// 按验证后的 settings 行级改写；其他行（注释、shaders、其他 section、空行）保持原样。
export function renderAppearanceEdits(raw, settings) {
  const parsed = parseAppearanceToml(raw);
  const currentIds = parsed.settings.presets.map((preset) => preset.id);
  const nextIds = settings.presets.map((preset) => preset.id);
  if (JSON.stringify(currentIds) !== JSON.stringify(nextIds)) {
    throw httpError(409, 'hugo.toml 的 presets 结构已变化，请重新加载后再保存', { code: 'THEME_STRUCTURE_CHANGED' });
  }
  const lines = parsed.lines.slice();
  const replacements = new Map();
  const insertAfter = new Map();
  const cr = parsed.eol === '\r\n' ? '\r' : '';
  const addInsert = (anchor, line) => {
    if (!insertAfter.has(anchor)) insertAfter.set(anchor, []);
    insertAfter.get(anchor).push(line);
  };

  // defaultPreset
  const baseDefault = parsed.base.keys.defaultPreset;
  const defaultText = formatTomlValue('defaultPreset', settings.defaultPreset);
  if (baseDefault) {
    if (baseDefault.value !== settings.defaultPreset) {
      replacements.set(baseDefault.lineIndex, replaceValueLine(lines[baseDefault.lineIndex], 'defaultPreset', defaultText));
    }
  } else {
    addInsert(parsed.headerIndex, `  defaultPreset = ${defaultText}${cr}`);
  }

  // presets
  for (let p = 0; p < settings.presets.length; p += 1) {
    const wanted = settings.presets[p];
    const section = parsed.presets[p];
    const keyLines = Object.values(section.keys).map((entry) => entry.lineIndex);
    let anchor = keyLines.length ? Math.max(...keyLines) : section.headerIndex;
    for (const key of MANAGED_PRESET_KEYS) {
      const existing = section.keys[key];
      const formatted = formatTomlValue(key, wanted[key]);
      if (existing) {
        const differs = Array.isArray(existing.value) && Array.isArray(wanted[key])
          ? existing.value.length !== wanted[key].length || existing.value.some((value, i) => value !== wanted[key][i])
          : existing.value !== wanted[key];
        if (differs) replacements.set(existing.lineIndex, replaceValueLine(lines[existing.lineIndex], key, formatted));
      } else {
        const indent = section.keys.id?.indent ?? '  ';
        addInsert(anchor, `${indent}${key} = ${formatted}${cr}`);
      }
    }
  }

  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    out.push(replacements.get(i) ?? lines[i]);
    if (insertAfter.has(i)) out.push(...insertAfter.get(i));
  }
  const nextRaw = out.join('\n');
  // 结构不变量：区段前后的字节完全不变；改写后回读等于目标设置。
  const before = lines.slice(0, parsed.headerIndex + 1).join('\n');
  const after = lines.slice(parsed.blockEnd).join('\n');
  if (!nextRaw.startsWith(before) || (after && !nextRaw.endsWith(after))) {
    throw httpError(500, '主题改写越过了 [params.appearance] 区段边界，已中止', { code: 'THEME_BOUNDARY_VIOLATION' });
  }
  const reparsed = parseAppearanceToml(nextRaw).settings;
  if (!sameSettings(reparsed, settings)) {
    throw httpError(500, '生成的 hugo.toml 未通过回读校验，已中止', { code: 'THEME_READBACK_MISMATCH' });
  }
  return { raw: nextRaw, parsed: parseAppearanceToml(nextRaw) };
}

function sameMask(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, i) => Number(value) === Number(b[i]));
}

function sameSettings(a, b) {
  if (!a || !b || a.defaultPreset !== b.defaultPreset) return false;
  if (!Array.isArray(a.presets) || !Array.isArray(b.presets) || a.presets.length !== b.presets.length) return false;
  for (let i = 0; i < a.presets.length; i += 1) {
    const x = a.presets[i];
    const y = b.presets[i];
    for (const key of ['id', 'name', 'light', 'dark', 'position']) {
      if (x[key] !== y[key]) return false;
    }
    if (!sameMask(x.maskLight, y.maskLight) || !sameMask(x.maskDark, y.maskDark)) return false;
  }
  return true;
}

// ---------------- 白名单校验 ----------------

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function checkUnknownKeys(obj, allowed, prefix, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) errors.push(`${prefix}${key}：不在白名单内（不支持写入）`);
  }
}

function validateMask(value, label, errors) {
  if (!Array.isArray(value) || value.length !== 3) {
    errors.push(`${label} 必须是 3 个数值（顶、中、底三档不透明度）`);
    return null;
  }
  const out = [];
  for (let i = 0; i < 3; i += 1) {
    const n = value[i];
    if (typeof n !== 'number' || !Number.isFinite(n)) {
      errors.push(`${label}[${i}] 必须是数值`);
      out.push(null);
      continue;
    }
    if (n < 0 || n > 1) {
      errors.push(`${label}[${i}] 超出范围 0–1（当前 ${n}）`);
      out.push(null);
      continue;
    }
    if (Math.abs(n * 1000 - Math.round(n * 1000)) > 1e-9) {
      errors.push(`${label}[${i}] 最多 3 位小数（当前 ${n}）`);
      out.push(null);
      continue;
    }
    out.push(Number(n.toFixed(3)));
  }
  return out;
}

function validatePosition(value, label, errors) {
  if (typeof value !== 'string') {
    errors.push(`${label} 必须是字符串（例如 72% center）`);
    return null;
  }
  const tokens = value.trim().split(/\s+/);
  if (tokens.length !== 2) {
    errors.push(`${label} 必须是两个分量（水平 垂直），例如 72% center`);
    return null;
  }
  for (let i = 0; i < 2; i += 1) {
    const token = tokens[i];
    if (!POSITION_RE.test(token)) {
      errors.push(`${label} 第 ${i + 1} 个分量只允许 left / center / right / top / bottom 或 0–100%`);
      return null;
    }
    const pct = /^(\d{1,3})%$/.exec(token);
    if (pct && Number(pct[1]) > 100) {
      errors.push(`${label} 的百分比必须在 0–100 之间（当前 ${token}）`);
      return null;
    }
    const verticalOnly = token === 'top' || token === 'bottom';
    if ((i === 0 && verticalOnly) || (i === 1 && (token === 'left' || token === 'right'))) {
      errors.push(`${label} 的分量顺序应为「水平 垂直」（当前 ${token} 位置不对）`);
      return null;
    }
  }
  return tokens.join(' ');
}

// 校验并归一化主题设置。context: { current: parseAppearanceToml 结果, assetChoices: 可用壁纸值[] }
export function validateThemeSettings(input, { current, assetChoices = [] } = {}) {
  const errors = [];
  if (!isPlainObject(input)) return { ok: false, errors: ['settings 必须是对象'], settings: null };
  checkUnknownKeys(input, EDITABLE_KEYS, '', errors);
  const currentPresets = current?.settings?.presets ?? [];
  const currentIds = currentPresets.map((preset) => preset.id);
  const allowedAssets = new Set(assetChoices);

  let defaultPreset = input.defaultPreset;
  if (typeof defaultPreset !== 'string' || !currentIds.includes(defaultPreset)) {
    errors.push(`defaultPreset 必须是已存在的预设 id 之一：${currentIds.join(' / ') || '（当前没有预设）'}`);
    defaultPreset = null;
  }

  const normalizedPresets = [];
  if (!Array.isArray(input.presets)) {
    errors.push('presets 必须是数组');
  } else {
    if (input.presets.length !== currentPresets.length) {
      errors.push(`presets 数量必须是 ${currentPresets.length}（本面板只改已存在的预设，不新增或删除预设）`);
    }
    input.presets.forEach((item, index) => {
      const prefix = `presets[${index}]`;
      if (!isPlainObject(item)) {
        errors.push(`${prefix} 必须是对象`);
        return;
      }
      checkUnknownKeys(item, PRESET_KEYS, `${prefix}.`, errors);
      const expectedId = currentIds[index];
      if (item.id !== expectedId) {
        errors.push(`${prefix}.id 必须是 ${JSON.stringify(expectedId)}（预设 id 不可改）`);
      }
      let name = item.name;
      if (typeof name !== 'string') {
        errors.push(`${prefix}.name 必须是字符串`);
        name = null;
      } else {
        name = name.trim();
        if (name.length < 1 || name.length > 40) errors.push(`${prefix}.name 长度必须在 1–40 之间`);
        else if (!/^[\p{L}\p{N}][\p{L}\p{N} ._·:：\-—&()（）]*$/u.test(name)) errors.push(`${prefix}.name 含有不允许的字符（只允许文字、数字、空格与常见标点）`);
      }
      const checkAsset = (key) => {
        const value = item[key];
        if (typeof value !== 'string' || !allowedAssets.has(value)) {
          errors.push(`${prefix}.${key} 必须是已存在且被预设使用的壁纸资产：${[...allowedAssets].join(' / ') || '（没有可用壁纸）'}`);
          return null;
        }
        return value;
      };
      const light = checkAsset('light');
      const dark = checkAsset('dark');
      const position = validatePosition(item.position, `${prefix}.position`, errors);
      const maskLight = validateMask(item.maskLight, `${prefix}.maskLight`, errors);
      const maskDark = validateMask(item.maskDark, `${prefix}.maskDark`, errors);
      normalizedPresets.push({ id: expectedId, name, light, dark, position, maskLight, maskDark });
    });
  }
  const ok = errors.length === 0;
  return {
    ok,
    errors: [...new Set(errors)].slice(0, 24),
    settings: ok ? { defaultPreset, presets: normalizedPresets } : null,
  };
}

// ---------------- 读取上下文 / 壁纸白名单 ----------------

const WALLPAPER_LABELS = {
  'images/snow-castle.webp': '雪城（日间壁纸）',
  'images/rose-moon.webp': '绯月（夜间壁纸）',
};

export async function loadThemeContext(root) {
  const raw = await fs.readFile(path.join(root, TOML_REL), 'utf8');
  const parsed = parseAppearanceToml(raw);
  const used = new Set();
  for (const preset of parsed.settings.presets) {
    if (typeof preset.light === 'string') used.add(preset.light);
    if (typeof preset.dark === 'string') used.add(preset.dark);
  }
  const assetChoices = [];
  for (const value of [...used].sort()) {
    if (!/^images\/[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|png|jpg|jpeg)$/.test(value)) continue;
    let exists = false;
    let bytes = null;
    try {
      const stat = await fs.stat(path.join(root, 'assets', ...value.split('/')));
      exists = stat.isFile();
      bytes = exists ? stat.size : null;
    } catch { /* 不存在：下方标 exists:false */ }
    assetChoices.push({
      value,
      label: WALLPAPER_LABELS[value] ?? path.posix.basename(value),
      assetPath: `assets/${value}`,
      previewUrl: `/api/art/file?path=${encodeURIComponent(`assets/${value}`)}`,
      exists,
      bytes,
    });
  }
  return { raw, version: sha256Hex(raw), parsed, assetChoices };
}

// ---------------- 备份记录（仓库外管理状态目录） ----------------

function backupDirOf(stateDir) {
  return path.join(stateDir, BACKUP_SUBDIR);
}

function safeBackup(meta) {
  if (!meta) return null;
  return {
    id: meta.id,
    createdAt: meta.createdAt,
    kind: meta.kind,
    status: meta.status,
    bytes: meta.bytes,
    versionBefore: meta.versionBefore,
    versionAfter: meta.versionAfter ?? null,
    rolledBack: Boolean(meta.rolledBack),
    build: meta.build ? { ok: Boolean(meta.build.ok), durationMs: meta.build.durationMs ?? null } : null,
  };
}

function backupFiles(stateDir, id) {
  const dir = backupDirOf(stateDir);
  return { dir, meta: path.join(dir, `theme-${id}.json`), toml: path.join(dir, `theme-${id}.toml`) };
}

async function writeBackup(stateDir, raw, { kind, versionBefore }) {
  const dir = backupDirOf(stateDir);
  await fs.mkdir(dir, { recursive: true });
  await pruneBackups(stateDir);
  const createdAt = new Date().toISOString();
  const id = `${createdAt.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}-${randomBytes(4).toString('hex')}`;
  const files = backupFiles(stateDir, id);
  const meta = {
    id, createdAt, kind, status: 'pending', bytes: Buffer.byteLength(raw, 'utf8'),
    versionBefore, versionAfter: null, rolledBack: false, build: null,
  };
  await fs.writeFile(files.toml, raw, { encoding: 'utf8', flag: 'wx' });
  await fs.writeFile(files.meta, JSON.stringify(meta, null, 2) + '\n', { encoding: 'utf8', flag: 'wx' });
  return meta;
}

async function updateBackup(stateDir, id, patch) {
  const files = backupFiles(stateDir, id);
  let meta;
  try {
    meta = JSON.parse(await fs.readFile(files.meta, 'utf8'));
  } catch {
    return null;
  }
  const next = { ...meta, ...patch };
  const tmp = `${files.meta}.${randomUUID()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
  await fs.rename(tmp, files.meta);
  return next;
}

async function pruneBackups(stateDir) {
  let names;
  try {
    names = await fs.readdir(backupDirOf(stateDir));
  } catch {
    return;
  }
  const ids = [];
  for (const name of names) {
    const m = /^theme-([A-Za-z0-9_-]+)\.json$/.exec(name);
    if (m) ids.push(m[1]);
  }
  if (ids.length < MAX_BACKUPS) return;
  ids.sort();
  for (const id of ids.slice(0, Math.max(0, ids.length - (MAX_BACKUPS - 1)))) {
    const files = backupFiles(stateDir, id);
    await fs.rm(files.toml, { force: true }).catch(() => {});
    await fs.rm(files.meta, { force: true }).catch(() => {});
  }
}

export async function listThemeBackups(stateDir, limit = 8) {
  if (!stateDir) return [];
  let names;
  try {
    names = await fs.readdir(backupDirOf(stateDir));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const list = [];
  for (const name of names) {
    const m = /^theme-([A-Za-z0-9_-]+)\.json$/.exec(name);
    if (!m) continue;
    try {
      const meta = JSON.parse(await fs.readFile(path.join(backupDirOf(stateDir), name), 'utf8'));
      if (!meta || meta.id !== m[1] || typeof meta.versionBefore !== 'string') continue;
      list.push(safeBackup(meta));
    } catch { /* 损坏的元数据不出现在列表里 */ }
  }
  list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return list.slice(0, Math.max(0, limit));
}

async function readBackupForRestore(stateDir, id) {
  if (!stateDir) throw httpError(500, '未配置管理状态目录');
  const files = backupFiles(stateDir, id);
  let meta;
  try {
    meta = JSON.parse(await fs.readFile(files.meta, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') throw httpError(404, '找不到这份主题备份');
    throw httpError(500, `读取主题备份元数据失败：${error.message}`);
  }
  if (!meta || meta.id !== id || typeof meta.versionBefore !== 'string') throw httpError(404, '找不到这份主题备份');
  let raw;
  try {
    raw = await fs.readFile(files.toml);
  } catch (error) {
    if (error.code === 'ENOENT') throw httpError(404, '找不到这份主题备份文件');
    throw error;
  }
  const hash = sha256Hex(raw);
  if (hash !== meta.versionBefore) {
    throw httpError(409, '主题备份文件哈希不一致，拒绝回滚（备份可能被改动或损坏）', { code: 'THEME_BACKUP_CORRUPT', details: { id } });
  }
  return { meta, raw };
}

// ---------------- 真实 Hugo 构建校验 ----------------

export async function runHugoValidation(root, { timeoutMs = BUILD_TIMEOUT_MS } = {}) {
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'iterlight-theme-build-'));
  const started = Date.now();
  const command = 'hugo --source <repo> --destination <temp> --minify --gc --cleanDestinationDir';
  try {
    const result = await run('hugo', [
      '--source', root, '--destination', outDir, '--minify', '--gc', '--cleanDestinationDir',
    ], { cwd: root, timeoutMs, maxBuffer: 8 * 1024 * 1024 });
    const log = `${result.stdout || ''}\n${result.stderr || ''}`.trim();
    return {
      ok: result.code === 0 && !result.timedOut,
      code: result.code,
      timedOut: Boolean(result.timedOut),
      durationMs: Date.now() - started,
      command,
      log: log.slice(-4000),
      error: result.code === 0 ? null : summarizeBuildError(log, result.timedOut),
    };
  } catch (error) {
    const unavailable = /找不到可执行文件/.test(error.message ?? '');
    return {
      ok: false, code: null, timedOut: false, durationMs: Date.now() - started, command,
      log: String(error.message ?? error).slice(-4000),
      error: unavailable ? '找不到 hugo 命令，无法做构建校验（未写入改动）' : `Hugo 校验无法启动：${error.message}`,
      unavailable,
    };
  } finally {
    await fs.rm(outDir, { recursive: true, force: true }).catch(() => {});
  }
}

function summarizeBuildError(log, timedOut) {
  if (timedOut) return 'Hugo 构建超时';
  const lines = String(log || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const bad = lines.filter((line) => /ERROR|error|failed|panic/i.test(line));
  return (bad[0] ?? lines.at(-1) ?? 'Hugo 构建失败').slice(0, 300);
}

// ---------------- 原子写入 ----------------

async function atomicReplace(root, raw, { expectedHash = null } = {}) {
  const abs = path.join(root, TOML_REL);
  if (expectedHash != null) {
    const current = await fs.readFile(abs);
    if (sha256Hex(current) !== expectedHash) throw conflictError(current);
  }
  const tmp = path.join(root, `.${TOML_REL}.${randomUUID()}.tmp`);
  const data = Buffer.from(raw, 'utf8');
  await fs.writeFile(tmp, data, { flag: 'wx' });
  try {
    const again = await fs.readFile(abs);
    if (expectedHash != null && sha256Hex(again) !== expectedHash) throw conflictError(again);
    await fs.rename(tmp, abs);
  } catch (error) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw error;
  }
  const after = await fs.readFile(abs);
  if (sha256Hex(after) !== sha256Hex(data)) throw new Error('写入 hugo.toml 后校验失败');
}

// 安全写入公共流程：备份当前 → 写入目标 → 构建 → 失败回滚。
async function commitWithBuild(root, targetRaw, { stateDir, kind, timeoutMs = BUILD_TIMEOUT_MS } = {}) {
  const abs = path.join(root, TOML_REL);
  const currentRaw = await fs.readFile(abs, 'utf8');
  const oldHash = sha256Hex(currentRaw);
  const newHash = sha256Hex(targetRaw);
  if (oldHash === newHash) {
    return { changed: false, version: oldHash, build: null, backup: null };
  }
  const backup = await writeBackup(stateDir, currentRaw, { kind, versionBefore: oldHash });
  let build = null;
  let wrote = false;
  try {
    await atomicReplace(root, targetRaw, { expectedHash: oldHash });
    wrote = true;
    build = await runHugoValidation(root, { timeoutMs });
    if (!build.ok) {
      await atomicReplace(root, currentRaw, { expectedHash: newHash });
      const restored = sha256Hex(await fs.readFile(abs));
      const rolledBack = restored === oldHash;
      const updated = await updateBackup(stateDir, backup.id, {
        status: 'rolled-back', rolledBack, versionAfter: newHash,
        build: { ok: false, durationMs: build.durationMs, log: build.log.slice(-1600) },
      });
      throw httpError(422, `Hugo 构建校验失败，${rolledBack ? '已自动回滚 hugo.toml' : '回滚校验失败！'}：${build.error ?? '未知构建错误'}`, {
        code: 'THEME_BUILD_FAILED', build, rolledBack, rolledBackOk: rolledBack,
        details: { rolledBack, restoredVersion: restored, attemptedVersion: newHash },
        currentVersion: restored, backup: safeBackup(updated ?? backup),
      });
    }
    const updated = await updateBackup(stateDir, backup.id, {
      status: 'ok', rolledBack: false, versionAfter: newHash,
      build: { ok: true, durationMs: build.durationMs },
    });
    return { changed: true, version: newHash, previousVersion: oldHash, build, backup: safeBackup(updated ?? backup) };
  } catch (error) {
    if (error.code === 'THEME_BUILD_FAILED' || error.code === 'THEME_VERSION_CONFLICT') throw error;
    // 写入后出现异常（构建启动失败等）：尽量把当前文件恢复为旧内容。
    let rolledBack = false;
    try {
      if (wrote) {
        const nowRaw = await fs.readFile(abs, 'utf8');
        if (sha256Hex(nowRaw) !== oldHash) await atomicReplace(root, currentRaw);
        rolledBack = sha256Hex(await fs.readFile(abs)) === oldHash;
      }
    } catch { /* 保留原始错误 */ }
    await updateBackup(stateDir, backup.id, {
      status: rolledBack ? 'rolled-back' : 'error', rolledBack,
      build: build ? { ok: false, durationMs: build.durationMs, log: build.log.slice(-1600) } : null,
    }).catch(() => {});
    if (error.status) throw error;
    throw httpError(500, `主题保存失败${rolledBack ? '，已恢复原文件' : ''}：${error.message}`, {
      code: 'THEME_SAVE_FAILED', rolledBack, currentVersion: sha256Hex(await fs.readFile(abs)), details: { rolledBack },
    });
  }
}

// ---------------- 概览 ----------------

async function readRoleReferences(root) {
  const manifest = await readArtManifest(root);
  const byFile = new Map();
  for (const entry of manifest.assets) {
    if (entry && typeof entry.path === 'string' && entry.path.startsWith('static/iterlight/art/')) {
      byFile.set(entry.path.slice('static/'.length), entry);
    }
  }
  const readRefs = async (rel) => {
    try {
      const text = await fs.readFile(path.join(root, ...rel.split('/')), 'utf8');
      return [...new Set(text.match(/iterlight\/art\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|png|jpg|jpeg|svg)/g) ?? [])];
    } catch {
      return [];
    }
  };
  const info = (ref) => {
    const meta = byFile.get(ref) ?? {};
    return {
      file: `static/${ref}`,
      previewUrl: `/api/art/file?path=${encodeURIComponent(`static/${ref}`)}`,
      title: typeof meta.title === 'string' ? meta.title : path.posix.basename(ref),
      work: typeof meta.work === 'string' ? meta.work : '',
      character: typeof meta.character === 'string' ? meta.character : '',
    };
  };
  const homeRefs = await readRefs('layouts/home.html');
  const aboutRefs = await readRefs('layouts/_partials/iterlight-about.html');
  const build = (refs, home) => ({
    day: refs.filter((ref) => (home ? /\/mio-day-r3-/.test(ref) : /\/mio-day-/.test(ref))).map(info),
    night: refs.filter((ref) => /\/celeste-night-/.test(ref)).map(info),
  });
  return {
    readOnly: true,
    home: build(homeRefs, true),
    about: build(aboutRefs, false),
    sources: ['layouts/home.html', 'layouts/_partials/iterlight-about.html'],
    note: '当前主页 / 关于页的角色作品引用来自模板只读扫描；本面板不改模板。更换作品需在模板审阅流程中处理。',
  };
}

export async function themeOverview(root, { stateDir = null, basePath = '/', previewEnabled = false, previewStatus = null } = {}) {
  const context = await loadThemeContext(root);
  const tokens = await readTokens(root);
  const roles = await readRoleReferences(root);
  const backups = await listThemeBackups(stateDir, 8);
  const ps = previewStatus ?? {};
  const base = String(basePath || '/');
  const preview = {
    enabled: Boolean(previewEnabled),
    running: Boolean(ps.running),
    ready: Boolean(ps.ready),
    port: ps.port ?? null,
    href: previewEnabled && ps.ready && ps.port ? `http://127.0.0.1:${ps.port}${base}` : null,
    error: ps.error ?? null,
  };
  let defaultTheme = 'auto';
  let defaultThemeSet = false;
  try {
    const raw = context.raw;
    // 只读展示：PaperMod 的 defaultTheme 在 [params] 若不是 auto/light/dark 则忽略；本面板不写它。
    const paramsBlock = /^\s*\[params\]\s*(?:#.*)?$/m.exec(raw);
    if (paramsBlock) {
      const rest = raw.slice(paramsBlock.index + paramsBlock[0].length);
      const nextHeader = /^\s*\[/m.exec(rest);
      const body = nextHeader ? rest.slice(0, nextHeader.index) : rest;
      const m = /^\s*defaultTheme\s*=\s*['"]([^'"]+)['"]/m.exec(body);
      if (m) {
        defaultTheme = m[1];
        defaultThemeSet = true;
      }
    }
  } catch { /* 保持 auto */ }
  const warnings = [...tokens.warnings];
  for (const choice of context.assetChoices) {
    if (!choice.exists) warnings.push(`预设引用的壁纸资产不存在：${choice.assetPath}`);
  }
  const presetIds = context.parsed.settings.presets.map((preset) => preset.id);
  if (!context.parsed.settings.defaultPreset || !presetIds.includes(context.parsed.settings.defaultPreset)) {
    warnings.push('defaultPreset 未设置或不在 presets 中；Hugo 构建时会告警并退回第一套。');
  }
  return {
    ok: true,
    file: TOML_REL,
    version: context.version,
    editable: true,
    settings: context.parsed.settings,
    assetChoices: context.assetChoices,
    defaultTheme: {
      value: defaultTheme,
      explicitlySet: defaultThemeSet,
      editable: false,
      label: defaultTheme === 'dark' ? '夜间' : defaultTheme === 'light' ? '日间' : '跟随系统（auto）',
      note: '站点默认明暗由 PaperMod 的 [params].defaultTheme 决定；本站未设置时为 auto（跟随访客系统）。本面板只写 [params.appearance]，不写该键。',
    },
    tokens,
    roles,
    preview,
    backups,
    scope: {
      file: TOML_REL,
      section: '[params.appearance]',
      editable: ['defaultPreset', 'presets[].name', 'presets[].light', 'presets[].dark', 'presets[].position', 'presets[].maskLight', 'presets[].maskDark'],
      immutable: ['presets[].id', 'shaders', 'dynamicDefault'],
      readOnly: ['CSS 令牌（assets/css/iterlight/00-tokens.css）', '模板中的角色作品选择', '站点默认明暗 [params].defaultTheme'],
      notes: '保存经版本冲突检查、写前备份、原子写入、真实 Hugo 构建校验与失败自动回滚；不写其他 section，不写 CSS / 模板。',
    },
    warnings: [...new Set(warnings)],
    generatedAt: new Date().toISOString(),
  };
}

// ---------------- 保存 / 回滚 ----------------

function checkBodyShape(body, allowedKeys) {
  if (!isPlainObject(body)) throw httpError(400, '请求体必须是 JSON 对象', { code: 'THEME_BAD_REQUEST' });
  const unknown = Object.keys(body).filter((key) => !allowedKeys.includes(key));
  if (unknown.length) throw httpError(400, `请求包含不支持的字段：${unknown.join('、')}（白名单外）`, { code: 'THEME_VALIDATION', details: [`不支持的字段：${unknown.join('、')}`] });
}

function requireVersion(version) {
  if (typeof version !== 'string' || version.trim() === '') {
    throw httpError(428, '缺少 version：保存前必须先读取当前 hugo.toml 版本', { code: 'THEME_VERSION_REQUIRED' });
  }
  if (!/^[a-f0-9]{64}$/i.test(version)) {
    throw httpError(400, 'version 必须是 hugo.toml 的 SHA-256（64 位十六进制）', { code: 'THEME_BAD_VERSION' });
  }
  return version.toLowerCase();
}

export async function saveTheme(root, body, { stateDir, timeoutMs = BUILD_TIMEOUT_MS } = {}) {
  checkBodyShape(body, ['version', 'settings']);
  const expectedVersion = requireVersion(body.version);
  if (themeBusy) throw httpError(409, '主题正在保存或回滚，请稍后重试', { code: 'THEME_BUSY' });
  themeBusy = true;
  try {
    const context = await loadThemeContext(root);
    if (context.version !== expectedVersion) throw conflictError(context.raw);
    const validation = validateThemeSettings(body.settings, {
      current: context.parsed,
      assetChoices: context.assetChoices.filter((choice) => choice.exists).map((choice) => choice.value),
    });
    if (!validation.ok) {
      throw httpError(400, `主题参数校验失败：${validation.errors[0]}`, {
        code: 'THEME_VALIDATION', details: validation.errors, version: context.version,
      });
    }
    const rendered = renderAppearanceEdits(context.raw, validation.settings);
    const result = await commitWithBuild(root, rendered.raw, { stateDir, kind: 'save', timeoutMs });
    return {
      ok: true,
      changed: result.changed,
      file: TOML_REL,
      version: result.version,
      previousVersion: result.previousVersion ?? context.version,
      settings: validation.settings,
      backup: result.backup,
      build: result.build ? { ok: true, durationMs: result.build.durationMs, command: result.build.command } : null,
      backups: await listThemeBackups(stateDir, 8),
      message: result.changed ? '主题已保存，Hugo 构建校验通过' : '没有需要保存的改动',
    };
  } finally {
    themeBusy = false;
  }
}

export async function restoreTheme(root, body, { stateDir, timeoutMs = BUILD_TIMEOUT_MS } = {}) {
  checkBodyShape(body, ['version', 'id']);
  const expectedVersion = requireVersion(body.version);
  if (typeof body.id !== 'string' || !/^[A-Za-z0-9_-]{4,96}$/.test(body.id)) {
    throw httpError(400, '缺少或非法的备份 id', { code: 'THEME_BAD_BACKUP_ID' });
  }
  if (themeBusy) throw httpError(409, '主题正在保存或回滚，请稍后重试', { code: 'THEME_BUSY' });
  themeBusy = true;
  try {
    const context = await loadThemeContext(root);
    if (context.version !== expectedVersion) throw conflictError(context.raw);
    const { meta, raw: targetBuf } = await readBackupForRestore(stateDir, body.id);
    const targetRaw = targetBuf.toString('utf8');
    if (sha256Hex(targetRaw) !== meta.versionBefore) throw httpError(409, '主题备份编码不一致，拒绝回滚', { code: 'THEME_BACKUP_CORRUPT' });
    let validation;
    try {
      const parsed = parseAppearanceToml(targetRaw);
      validation = validateThemeSettings(parsed.settings, {
        current: parsed,
        assetChoices: context.assetChoices.filter((choice) => choice.exists).map((choice) => choice.value),
      });
    } catch (error) {
      throw httpError(422, `备份内容无法解析：${error.message}`, { code: 'THEME_BACKUP_INVALID' });
    }
    if (!validation.ok) {
      throw httpError(422, `备份中的参数不符合当前白名单，拒绝回滚：${validation.errors[0]}`, { code: 'THEME_BACKUP_INVALID', details: validation.errors });
    }
    const result = await commitWithBuild(root, targetRaw, { stateDir, kind: 'restore', timeoutMs });
    return {
      ok: true,
      changed: result.changed,
      restoredFrom: body.id,
      file: TOML_REL,
      version: result.version,
      previousVersion: result.previousVersion ?? context.version,
      settings: validation.settings,
      backup: result.backup,
      build: result.build ? { ok: true, durationMs: result.build.durationMs, command: result.build.command } : null,
      backups: await listThemeBackups(stateDir, 8),
      message: result.changed ? '已回滚到所选备份，Hugo 构建校验通过' : '当前内容已与该备份一致',
    };
  } finally {
    themeBusy = false;
  }
}
