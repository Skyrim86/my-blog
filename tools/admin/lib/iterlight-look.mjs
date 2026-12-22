// ITERLIGHT 2.4 — new-site appearance choices (art slots, palette, contrast).
// Single place for the allowed value ranges used by the Hugo templates
// (layouts/_partials/il-appearance.html, il-art-family.html), 00-tokens.css and
// tools/admin/lib/theme.mjs. Pure read-only helpers; no writes here.
import fs from 'node:fs/promises';
import path from 'node:path';

import { readArtManifest, parseImageDimensions } from './art.mjs';

export const PALETTES = [
  { id: 'spectrum', label: '光谱 · 2.3 默认', note: '暖纸 / 电光蓝 / 酸橙 / 玫粉，现行默认配色。' },
  { id: 'vermilion', label: '朱砂 · 暖纸墨朱', note: '暖纸、朱砂、铜橙与墨色；夜间为深褐底暖色强调。' },
  { id: 'jade', label: '青玉 · 冷纸青绿', note: '冷灰纸、青玉绿与古金；夜间为深青底青柠强调。' },
];
export const CONTRASTS = [
  { id: 'standard', label: '标准对比（默认）', note: '2.3 现有正文与细边强度。' },
  { id: 'high', label: '增强对比', note: '正文、次级文字与细边加深；只改令牌，不改版式。' },
];

export const ART_SLOTS = [
  { key: 'ilHomeDay', slot: 'home.day', label: '首页 · 日间主视觉', group: '首页', fallback: 'mio-day-r3', hint: '建议使用司昼 / 日间语气的 3:2 横幅。' },
  { key: 'ilHomeNight', slot: 'home.night', label: '首页 · 夜间主视觉', group: '首页', fallback: 'celeste-night-r3', hint: '建议使用司夜 / 夜间语气的 3:2 横幅。' },
  { key: 'ilAboutDay', slot: 'about.day', label: '关于页 · 司昼双联左图', group: '关于页', fallback: 'mio-day-r3', hint: '关于页说明文字固定描述两位主持者，请优先选同角色作品。' },
  { key: 'ilAboutNight', slot: 'about.night', label: '关于页 · 司夜双联右图', group: '关于页', fallback: 'celeste-night-r3', hint: '关于页说明文字固定描述两位主持者，请优先选同角色作品。' },
  { key: 'ilAboutStudy', slot: 'about.study', label: '关于页 · 习作图', group: '关于页', fallback: 'double-lens-study', hint: '默认《双透镜习作》；换图时说明文字暂不自动改写。' },
];

export const ITERLIGHT_KEYS = ['ilPalette', 'ilContrast', ...ART_SLOTS.map((slot) => slot.key)];
export const PALETTE_IDS = PALETTES.map((item) => item.id);
export const CONTRAST_IDS = CONTRASTS.map((item) => item.id);

export function defaultIterlight() {
  const out = { ilPalette: 'spectrum', ilContrast: 'standard' };
  for (const slot of ART_SLOTS) out[slot.key] = slot.fallback;
  return out;
}

/** Normalize the [params.appearance] il* keys read by parseAppearanceToml. */
export function normalizeIterlight(raw, { families = null } = {}) {
  const base = defaultIterlight();
  const input = raw && typeof raw === 'object' ? raw : {};
  const allowedFamilies = Array.isArray(families) ? new Set(families) : null;
  const out = { ...base };
  out.ilPalette = PALETTE_IDS.includes(input.ilPalette) ? input.ilPalette : 'spectrum';
  out.ilContrast = CONTRAST_IDS.includes(input.ilContrast) ? input.ilContrast : 'standard';
  for (const slot of ART_SLOTS) {
    const value = input[slot.key];
    out[slot.key] = typeof value === 'string' && (!allowedFamilies || allowedFamilies.has(value)) ? value : slot.fallback;
  }
  return out;
}

/** Strict validation for Studio writes. allFamilies = complete families on disk. */
export function validateIterlight(input, { families = [] } = {}) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['iterlight 必须是对象'], settings: null };
  }
  const familySet = new Set(families);
  for (const key of Object.keys(input)) {
    if (!ITERLIGHT_KEYS.includes(key)) errors.push(`iterlight.${key}：不在白名单内（不支持写入）`);
  }
  const settings = {};
  if (!PALETTE_IDS.includes(input.ilPalette)) errors.push(`ilPalette 必须是 ${PALETTE_IDS.join(' / ')} 之一`);
  else settings.ilPalette = input.ilPalette;
  if (!CONTRAST_IDS.includes(input.ilContrast)) errors.push(`ilContrast 必须是 ${CONTRAST_IDS.join(' / ')} 之一`);
  else settings.ilContrast = input.ilContrast;
  for (const slot of ART_SLOTS) {
    const value = input[slot.key];
    if (typeof value !== 'string' || !familySet.has(value)) {
      errors.push(`${slot.key} 必须是已发布且 560/840/1536 三档齐全的图族：${[...familySet].slice(0, 8).join(' / ') || '（当前没有完整图族）'}…`);
    } else settings[slot.key] = value;
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)].slice(0, 24), settings: errors.length === 0 ? settings : null };
}

/**
 * Read complete art families: static/iterlight/art/<family>-{560,840,1536}.webp all exist.
 * Metadata comes from data/art-assets.yaml when the family is registered.
 */
export async function readArtFamilies(root) {
  const dir = path.join(root, 'static', 'iterlight', 'art');
  let names = [];
  try { names = await fs.readdir(dir); } catch { return []; }
  const families = new Map();
  for (const name of names) {
    const m = /^([a-z0-9][a-z0-9-]*)-(560|840|1536)\.webp$/.exec(name);
    if (!m) continue;
    if (!families.has(m[1])) families.set(m[1], {});
    families.get(m[1])[m[2]] = name;
  }
  let manifest = { assets: [] };
  try { manifest = await readArtManifest(root); } catch { /* 清单缺失仍可列出图族 */ }
  const byPath = new Map();
  for (const entry of manifest.assets ?? []) {
    if (entry && typeof entry.path === 'string') byPath.set(entry.path, entry);
  }
  const out = [];
  for (const [family, sizes] of families) {
    if (!sizes['560'] || !sizes['840'] || !sizes['1536']) continue;
    const meta = byPath.get(`static/iterlight/art/${family}-840.webp`) ?? byPath.get(`static/iterlight/art/${family}-1536.webp`) ?? {};
    let dims = null;
    try {
      const buf = await fs.readFile(path.join(dir, sizes['1536']));
      dims = parseImageDimensions(buf, '.webp');
    } catch { /* 尺寸未知也能选择；预览仍可用 */ }
    let bytes = 0;
    for (const size of ['560', '840', '1536']) {
      try { bytes += (await fs.stat(path.join(dir, sizes[size]))).size; } catch { /* ignore */ }
    }
    out.push({
      family,
      label: meta.work || meta.title || family,
      work: meta.work || '',
      title: meta.title || family,
      character: meta.character || '',
      tone: meta.tone || 'neutral',
      category: meta.category || 'other',
      notes: meta.notes || '',
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      bytes,
      files: { 560: `static/iterlight/art/${sizes['560']}`, 840: `static/iterlight/art/${sizes['840']}`, 1536: `static/iterlight/art/${sizes['1536']}` },
      previewUrl: `/api/art/file?path=${encodeURIComponent(`static/iterlight/art/${sizes['560']}`)}`,
    });
  }
  const rank = (family) => {
    if (family === 'mio-day-r3') return 0;
    if (family === 'celeste-night-r3') return 1;
    if (family === 'double-lens-study') return 2;
    if (/^local-/.test(family)) return 50;
    return 10;
  };
  out.sort((a, b) => rank(a.family) - rank(b.family) || a.family.localeCompare(b.family));
  return out;
}
