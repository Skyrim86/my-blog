#!/usr/bin/env node
// 行间学社装帧契约（2026-12-19）：产物里的每个公开页都要真用上新装帧。
// 首页只取 interlinear-home-bundle；内页只取 interlinear；旧潮汐活页脚本与旧顶栏/卷尾不再上线。
// 这条守卫防的是“改了模板但样式没接上”“新视觉悄悄回退到旧壳”“重构后老动画又回来”。
// 用法：node scripts/check-css-split.mjs [输出目录]；默认 public，必须先构建。
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'public';
if (!existsSync(OUT)) {
  console.error(`✗ 找不到输出目录 ${OUT}，先构建一次（hugo --minify --gc）`);
  process.exit(1);
}

function htmlFiles(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) htmlFiles(p, acc);
    else if (name.endsWith('.html')) acc.push(p);
  }
  return acc;
}

const pages = htmlFiles(OUT);
const failures = [];
const cssDir = join(OUT, 'css');
const findBundle = (prefix) => readdirSync(cssDir).find((n) => n.startsWith(prefix) && n.endsWith('.css'));
const homeFile = findBundle('interlinear-home-bundle.min.');
const coreFile = findBundle('interlinear.min.');
const coversFile = findBundle('interlinear-covers.min.');
if (!homeFile) failures.push('产物里没有 interlinear-home-bundle.min.*.css —— 首页装帧没构建。');
if (!coreFile) failures.push('产物里没有 interlinear.min.*.css —— 内页装帧没构建。');
if (!coversFile) failures.push('产物里没有 interlinear-covers.min.*.css —— 项目/课程/手记的纸本封面层没构建。');

const RE_HOME = /\/css\/interlinear-home-bundle\.min\.[0-9a-f]+\.css/;
const RE_CORE = /\/css\/interlinear\.min\.[0-9a-f]+\.css/;
const RE_COVERS = /\/css\/interlinear-covers\.min\.[0-9a-f]+\.css/;
const COVER_CONTRACT = [
  'projects/index.html',
  'projects/my-blog/index.html',
  'projects/cmc2026/index.html',
  'courses/index.html',
  'courses/regression-analysis/index.html',
  'posts/index.html',
];
const OLD_EFFECTS = [
  ['/js/folio-ritual', '鱼鸟换场'],
  ['/js/folio-tide', '水月卷首'],
  ['/js/folio-garden', '页边花信'],
];
let checked = 0;
let homeCount = 0;
let skipped = 0;
let coverCount = 0;
for (const p of pages) {
  const rel = relative(OUT, p).split(sep).join('/');
  const t = readFileSync(p, 'utf8');
  // 仅跳过纯跳转与外部搜索验证占位；站内公开页面不能豁免。
  if (/http-equiv=["']?refresh/i.test(t) || /^google[0-9a-f]+\.html$/i.test(rel)) { skipped++; continue; }
  checked++;
  const isHome = rel === 'index.html';
  if (isHome) homeCount++;
  const hasHome = RE_HOME.test(t);
  const hasCore = RE_CORE.test(t);
  const hasCovers = RE_COVERS.test(t);
  const hasSheet = /data-cover=["']?[a-z]/.test(t);
  if (isHome && !hasHome) failures.push(`${rel} 没有加载 interlinear-home-bundle.min.*.css —— 首页版式与绘景缺失。`);
  if (!isHome && !hasCore) failures.push(`${rel} 没有加载 interlinear.min.*.css —— 内页题签、纸面与校勘样式缺失。`);
  if (!isHome && hasHome) failures.push(`${rel} 不是首页却加载了首页绘景大表。`);
  if (isHome && hasCore) failures.push(`${rel} 首页重复加载内页 core 表。`);
  if (!isHome && hasCovers && !hasSheet) failures.push(`${rel} 加载了纸本封面样式却没有输出封面组件。`);
  if (!isHome && hasSheet && !hasCovers) failures.push(`${rel} 输出纸本封面但没加载 interlinear-covers.min.*.css。`);
  if (!isHome && hasSheet) coverCount++;
  if (!/class=["']?ix-header\b/.test(t)) failures.push(`${rel} 缺少行间学社静态题签（.ix-header）。`);
  if (!/class=["']?ix-footer\b/.test(t)) failures.push(`${rel} 缺少行间学社卷尾（.ix-footer）。`);
  if (/class=["']?folio-header\b/.test(t) && !/typeof="?ix-header/.test(t)) failures.push(`${rel} 仍在输出旧潮汐顶栏。`);
  for (const [needle, label] of OLD_EFFECTS) {
    if (t.includes(needle)) failures.push(`${rel} 仍加载旧活页效果「${label}」。`);
  }
  if (isHome) {
    if (!/class=["']?ix-cover\b/.test(t)) failures.push('首页没有 ix-cover 序章。');
    if (!t.includes('interlinear/hero-day.webp')) failures.push('首页没有当前在用的原创日间主视觉。');
    if (!t.includes('interlinear/hero-night.webp')) failures.push('首页没有当前在用的原创夜间主视觉。');
    if (!hasSheet) failures.push('首页没有使用统一线刻纸本项目封面。');
  }
}
for (const rel of COVER_CONTRACT) {
  const p = join(OUT, rel);
  if (!existsSync(p)) { failures.push(`封面契约页面不存在：${rel}`); continue; }
  const t = readFileSync(p, 'utf8');
  if (!/data-cover=["']?[a-z]/.test(t)) failures.push(`${rel} 应输出线刻纸本封面（data-cover）却没有命中。`);
}
for (const p of pages) {
  const rel = relative(OUT, p).split(sep).join('/');
  const isNestedProject = /^projects\/[^/]+\/.+\//.test(rel) || /^projects\/[^/]+\/[^/]+\/[^/]+\.html$/.test(rel);
  if (!isNestedProject) continue;
  const t = readFileSync(p, 'utf8');
  if (/data-cover=["']?[a-z]/.test(t)) failures.push(`${rel} 是项目内部文档，不应重复套项目封面。`);
}
if (homeFile && !readFileSync(join(cssDir, homeFile), 'utf8').includes('.ix-sheet--masthead')) failures.push('首页 bundle 没合入 interlinear-covers 的封面规则。');

function size(file) {
  const buf = readFileSync(join(cssDir, file));
  return `${file}：${(buf.length / 1024).toFixed(1)} KB raw / ${(gzipSync(buf, { level: 6 }).length / 1024).toFixed(1)} KB gzip`;
}

console.log(`▸ 行间装帧契约：扫 ${pages.length} 个 HTML，检查 ${checked} 页（首页 ${homeCount}，跳过重定向 ${skipped}）`);
if (homeFile) console.log('  · ' + size(homeFile));
if (coreFile) console.log('  · ' + size(coreFile));
if (coversFile) console.log('  · ' + size(coversFile));
if (failures.length) {
  console.log();
  for (const line of failures) console.log(`✗ ${line}`);
  console.log(`\n✗ 行间装帧接线与产物不一致（${failures.length} 处）。`);
  process.exit(1);
}
console.log(`✓ 所有公开页都只加载自己的行间装帧；旧活页效果与旧顶栏未回潮；${coverCount} 个内页使用纸本封面、首页共用同一层。`);
