#!/usr/bin/env node
// ITERLIGHT · 迭光 theme contract (2026-12-21).
// Every public page must ship the new shell and the right per-page CSS payload:
//   · home: one ITERLIGHT home bundle, no inner bundle, no legacy sheet;
//   · fresh primary pages (courses catalogue/frontispiece, posts, all projects,
//     about, search, 404): one core+page bundle, no legacy sheets;
//   · legacy functional modules (reader, library, tags, collection, quotes):
//     legacy layout sheet + interlinear compatibility + core+pages.
// It also guards the visual wiring that is easy to lose silently: no old
// PALIMPSEST headers/footers, no retired 5.0 covers, no old living-page JS.
// Usage: node scripts/check-css-split.mjs [outputDir]  (default: public)
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const OUT = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'public';
if (!existsSync(OUT)) {
  console.error(`✗ 找不到输出目录 ${OUT}，先构建一次（hugo --minify --gc --cleanDestinationDir）`);
  process.exit(1);
}
const errors = [];
const htmlFiles = (dir, acc = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) htmlFiles(p, acc);
    else if (name.endsWith('.html')) acc.push(p);
  }
  return acc;
};
const read = (p) => readFileSync(p, 'utf8');
const pages = htmlFiles(OUT);
const cssDir = join(OUT, 'css', 'iterlight');
if (!existsSync(cssDir)) {
  console.error('✗ 产物里没有 css/iterlight/ —— 新主题样式没有构建。');
  process.exit(1);
}
const bundles = readdirSync(cssDir).filter((n) => n.endsWith('.css'));
const byKind = (kind) => bundles.find((n) => new RegExp(`^${kind}\\.min\\.[0-9a-f]{64}\\.css$`).test(n));
const KINDS = ['home', 'courses', 'reader', 'journal', 'workshop', 'about', 'pages'];
for (const kind of KINDS) if (!byKind(kind)) errors.push(`缺少按页拆分的 ITERLIGHT 样式：css/iterlight/${kind}.min.<hash>.css`);
const paths = (kind) => `/css/iterlight/${kind}\\.min\\.[0-9a-f]{64}\\.css`;
const RE = Object.fromEntries(KINDS.map((k) => [k, new RegExp(paths(k))]));
const has = (t, kind) => RE[kind].test(t);
const hasLegacyHeader = (t) => /class=["']?room-header\b/.test(t) || /class=["']?folio-header\b/.test(t);
const hasOldCovers = (t) => /\/css\/interlinear-(?:home|covers)(?:-bundle)?\.min\./.test(t) || /data-cover=/.test(t);
const OLD_EFFECTS = ['/js/folio-ritual', '/js/folio-tide', '/js/folio-garden', '/interlinear/hero-day.webp', '/interlinear/hero-night.webp'];

// Bundle family + secondary axis: fresh ITERLIGHT templates vs legacy functional modules.
// Fresh: home, courses catalogue/frontispiece, all posts, all projects, about, search, 404.
function family(rel, html = '') {
  if (rel === 'index.html') return 'home';
  if (rel === '404.html' || rel === 'search/index.html') return 'pages';
  if (rel === 'about/index.html') return 'about';
  if (rel.startsWith('posts/')) return 'journal';
  if (rel.startsWith('projects/')) return 'workshop';
  if (/^courses\//.test(rel) && /class=["']?reader-shell\b/.test(html)) return 'reader';
  if (/^courses\//.test(rel)) return 'courses';
  // 2026-12-21 second pass: empty secondary pages and the quotes index are
  // rebuilt on the fresh ITERLIGHT shell (they no longer load legacy sheets).
  // The empty knowledge base is on the fresh shell. Once concepts exist,
  // library-topics is an existing functional module (kb shelves + graph) and
  // deliberately loads the legacy folio sheets, just like its concept pages.
  if (rel === 'library/index.html' && /class=["']?knowledge\b/.test(html)) return 'legacy';
  if (['library/index.html', 'notes/index.html', 'collection/index.html', 'quotes/index.html', 'tags/index.html', 'categories/index.html', 'series/index.html'].includes(rel)) return 'pages';
  if (/^(tags|categories|series)\/[^/]+\/(index|page\/\d+\/index)\.html$/.test(rel)) return 'pages';
  return 'legacy';
}
const isFreshCourse = (rel) => rel === 'courses/index.html' || /^courses\/[^/]+\/index\.html$/.test(rel);
const EXPECT = {
  'courses/index.html': ['il-courses', 'il-directory', 'il-directory-head', 'il-directory-grid'],
  'courses/regression-analysis/index.html': ['il-book', 'il-course-head', 'il-course-chapters', 'il-course-reference'],
  'posts/index.html': ['il-journal', 'il-journal-empty'],
  'projects/index.html': ['il-atelier', 'il-atelier-feature', 'il-atelier-row'],
  'projects/cmc2026/index.html': ['il-project--cmc', 'il-project-hero', 'il-doc-groups'],
  'projects/my-blog/index.html': ['il-project--file', 'il-project-file-content', 'il-detail-body'],
  'about/index.html': ['il-about', 'il-about-figures', 'il-figure--mio', 'il-figure--celeste'],
  'search/index.html': ['il-search', 'searchbox', 'searchResults'],
};
const FAMILY = { courses: 'courses', reader: 'reader', journal: 'journal', workshop: 'workshop', about: 'about', pages: 'pages', legacy: 'pages', home: 'home' };
let checked = 0, homeCount = 0, legacyCount = 0, skipped = 0;
for (const p of pages) {
  const rel = relative(OUT, p).split(sep).join('/');
  const t = read(p);
  if (/http-equiv=["']?refresh/i.test(t) || /^google[0-9a-f]+\.html$/i.test(rel)) { skipped++; continue; }
  checked++;
  const kind = family(rel, t);
  const legacy = kind === 'legacy' || (kind === 'courses' && !isFreshCourse(rel));
  if (kind === 'home') homeCount++;
  if (legacy) legacyCount++;
  const target = FAMILY[kind];
  if (!has(t, target)) errors.push(`${rel} 没有加载 ITERLIGHT ${target} 样式（期望 css/iterlight/${target}.min.*.css）。`);
  for (const other of KINDS) {
    if (other !== target && has(t, other)) errors.push(`${rel} 同时加载了不属于这一页的 ITERLIGHT ${other} 样式。`);
  }
  // Reader pages use the reader-only Serif subsets via fonts-reader.css (their
  // UI falls through to the system sans stack, so they must not load the
  // global fonts.css); every other page family keeps the global fonts.css.
  const fontCss = kind === 'reader'
    ? /fonts\/iterlight\/fonts-reader\.css/
    : /fonts\/iterlight\/fonts\.css/;
  if (!fontCss.test(t)) errors.push(`${rel} 没有加载自托管 ITERLIGHT 字体声明${kind === 'reader' ? '（fonts-reader.css）' : '（fonts.css）'}。`);
  if (!/class=["']?il-header(?=[\s"'>])/.test(t)) errors.push(`${rel} 缺少 ITERLIGHT 公共题签（.il-header）。`);
  if (!/class=["']?il-footer(?=[\s"'>])/.test(t)) errors.push(`${rel} 缺少 ITERLIGHT 卷尾（.il-footer）。`);
  if (!/class=["'][^"]*\bil-page\b/.test(t)) errors.push(`${rel} 的 body 缺少 .il-page（新令牌/版式不会生效）。`);
  if (hasLegacyHeader(t)) errors.push(`${rel} 仍在输出旧 PALIMPSEST 题签。`);
  if (hasOldCovers(t)) errors.push(`${rel} 仍在加载已退役的 PALIMPSEST 封面/首页样式包。`);
  for (const needle of OLD_EFFECTS) if (t.includes(needle)) errors.push(`${rel} 仍在引用已退役的旧装帧资源 ${needle}。`);
  if (legacy) {
    if (!/\/css\/interlinear\.min\.[0-9a-f]{64}\.css/.test(t)) errors.push(`${rel} 是旧功能页，却没有加载 interlinear 兼容层。`);
    if (rel.startsWith('courses/') && !rel.endsWith('/toolbox/index.html') && !/\/css\/folio\/30-courses\.min\.[0-9a-f]{64}\.css/.test(t)) errors.push(`${rel} 读本页缺 30-courses 功能版式表。`);
    if (!rel.startsWith('courses/') && !/\/css\/folio\/40-directories\.min\.[0-9a-f]{64}\.css/.test(t)) errors.push(`${rel} 目录页缺 40-directories 功能版式表。`);
  } else {
    if (/\/css\/interlinear\.min\./.test(t)) errors.push(`${rel} 是新主题页面，不应再加载 interlinear 兼容层。`);
    if (/\/css\/folio\/(?:30-courses|40-directories)\.min\./.test(t)) errors.push(`${rel} 是新主题页面，不应加载旧功能版式表。`);
  }
  if (kind === 'home') {
    // Art slots are owner-configurable since 2.4. Read the current day/night
    // families instead of pinning the original R3 defaults, so an intentional
    // Studio apply does not make this structural check fail. field-phase-day
    // remains a dedicated home-only illustration slot.
    let homeDay = 'mio-day';
    let homeNight = 'celeste-night';
    try {
      const config = readFileSync('hugo.toml', 'utf8');
      const day = config.match(/^\s*ilHomeDay\s*=\s*['"]([a-z0-9-]+)['"]/m);
      const night = config.match(/^\s*ilHomeNight\s*=\s*['"]([a-z0-9-]+)['"]/m);
      if (day) homeDay = day[1];
      if (night) homeNight = night[1];
    } catch { /* keep defaults when run outside the repository root */ }
    for (const needle of ['il-hero', 'il-rail', 'il-home-courses', 'il-home-work', 'il-home-about', 'il-hero-portrait', `iterlight/art/${homeDay}-`, `iterlight/art/${homeNight}-`, 'iterlight/art/field-phase-day']) {
      if (!t.includes(needle)) errors.push(`首页缺少 ITERLIGHT 首页构件/主视觉：${needle}`);
    }
    if (/\/css\/folio\/30-courses\.min\./.test(t) || /\/css\/interlinear\.min\./.test(t)) errors.push('首页不应加载内页或旧版式表。');
  }
  for (const needle of EXPECT[rel] || []) if (!t.includes(needle)) errors.push(`${rel} 缺少页面构件：${needle}`);
}

// The reader's functional hooks must survive any visual restyle.
for (const lesson of ['lesson-01', 'lesson-02', 'lesson-03', 'lesson-04']) {
  const p = join(OUT, 'courses', 'regression-analysis', lesson, 'index.html');
  if (!existsSync(p)) { errors.push(`读本页不存在：${lesson}`); continue; }
  const t = read(p);
  for (const hook of ['reader-shell', 'study-reader', 'id=book-contents', 'reader-side', 'reader-main', 'id=study-text', 'reader-content', 'js-reader-search', 'id=readerSearchInput']) {
    if (!t.includes(hook)) errors.push(`${lesson} 丢失读本功能钩子：${hook}`);
  }
}

// Paragraph reset guard: `body.il-page p { margin: 0 }` (0-2-1) silently beats
// every plain `.class { margin-top }` rule on <p>; the component classes look
// present in source but do nothing.  Keep the reset at zero specificity.
try {
  const coreCss = readFileSync(new URL('../assets/css/iterlight/10-core.css', import.meta.url), 'utf8');
  if (/(^|\n)\s*body\.il-page\s+p\s*\{/.test(coreCss)) {
    errors.push('10-core.css 的段落 reset 特异度太高（body.il-page p）：会静默压过 .il-* 的 margin-top；请用 :where(body.il-page p)。');
  }
  if (!coreCss.includes(':where(body.il-page p)')) {
    errors.push('10-core.css 缺少零特异度段落 reset :where(body.il-page p)。');
  }
} catch (error) {
  errors.push(`无法核对 10-core.css 段落 reset：${error.message}`);
}

const sizeOf = (file) => {
  const buf = readFileSync(join(cssDir, file));
  return `${file.replace(/\.min\.[0-9a-f]{64}\.css$/, '')}：${(buf.length / 1024).toFixed(1)} KB raw / ${(gzipSync(buf, { level: 6 }).length / 1024).toFixed(1)} KB gzip`;
};
console.log(`▸ ITERLIGHT 装帧契约：扫 ${pages.length} 个 HTML，检查 ${checked} 页（首页 ${homeCount}，旧功能页 ${legacyCount}，跳过重定向 ${skipped}）`);
for (const b of bundles.filter((n) => /^(home|courses|reader|journal|workshop|about|pages)\.min\./.test(n))) console.log('  · ' + sizeOf(b));
if (errors.length) {
  console.log();
  for (const line of [...new Set(errors)]) console.log(`✗ ${line}`);
  console.log(`\n✗ ITERLIGHT 接线与产物不一致（${new Set(errors).size} 处）。`);
  process.exit(1);
}
console.log('✓ 所有公开页使用 ITERLIGHT 公共壳；首页/新内页/旧功能页各自只加载应有样式；旧装帧资源与钩子未回潮。');
