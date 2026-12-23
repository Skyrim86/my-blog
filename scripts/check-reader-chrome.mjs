#!/usr/bin/env node
/* ITERLIGHT 2.6 Work A — static regression gate for reader centering + quick top/bottom controls.
 *
 * Run on the built site (default ./public):
 *   node scripts/check-reader-chrome.mjs [--site <dir>] [--json]
 *
 * What it protects (zero dependencies, no browser):
 *   1. Built HTML: every rendered page (a full document with <body>…</body>) carries exactly one
 *      <nav data-quick-nav> landmark with exactly two native <button type="button"> controls
 *      (data-quick-go="top|bottom", class il-quick-nav__btn, accessible name), no anchors, is hidden
 *      by default, loads exactly one fingerprinted quick-nav script whose hash matches its bytes,
 *      and links CSS that actually contains the quick-nav button styles. Redirect stubs / bare
 *      verification files are the only HTML allowed to omit the chrome.
 *   2. Source: quick-nav.js stays a small, navigation-agnostic document-scroll control (no
 *      history/location writes, no imports/require/fetch/XHR, no scroll library, reduced-motion
 *      aware, listens to scroll, handles top + bottom); quick-nav.css still hides the no-JS footer
 *      fallback (.il-footer-toplink) and legacy #top-link/#bottom-link under html.js, so there is no
 *      duplicate floating control; no other script implements a second quick/bottom control.
 *   3. Work A1: 31-reader.css keeps the 901–1439px symmetric rail-clear rule for the reader shell
 *      (--reader-rail-clear, width reserved on BOTH sides via 2 * max(page-pad, rail-clear),
 *      auto left/right margins, normal mode only) and a collapsed .is-side-hidden rule, while the
 *      base reader shell still centers with auto margins and focus mode keeps its own rule. The old
 *      one-sided 64px margin reservation must not come back.
 *
 * Patterns are whitespace-tolerant and work on Hugo --minify output (unquoted attributes) as well
 * as on source files. Exit 0 only when every check passes; 1 = contract drift; 2 = bad invocation.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
function argValue(flag) {
  const i = argv.indexOf(flag);
  if (i >= 0) return argv[i + 1] || null;
  const eq = argv.find(a => a.startsWith(flag + '='));
  return eq ? eq.slice(flag.length + 1) : null;
}
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('usage: node scripts/check-reader-chrome.mjs [--site <built-site>] [--json]');
  process.exit(0);
}
const unknown = argv.filter((a, i) => !a.startsWith('--') && !['--site', '--json'].includes(argv[i - 1]));
if (unknown.length) { console.error('unknown argument: ' + unknown.join(' ')); process.exit(2); }
const SITE = path.resolve(argValue('--site') || path.join(REPO, 'public'));
const AS_JSON = argv.includes('--json');
if (!fs.existsSync(SITE) || !fs.statSync(SITE).isDirectory()) {
  console.error('site directory not found: ' + SITE + '（先运行 hugo --minify --gc --cleanDestinationDir）');
  process.exit(2);
}

const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const readAbs = (file) => fs.readFileSync(file, 'utf8');
const passed = [];
const failed = [];
function check(id, condition, detail) {
  if (condition) {
    passed.push(id);
    if (!AS_JSON) console.log(`PASS ${id}${detail ? ': ' + detail : ''}`);
  } else {
    failed.push({ id, detail: detail || '' });
    if (!AS_JSON) console.log(`FAIL ${id}${detail ? ': ' + detail : ''}`);
  }
}
function normalize(s) { return String(s).replace(/\s+/g, ' ').trim(); }
function stripCssComments(s) { return s.replace(/\/\*[\s\S]*?\*\//g, ''); }
function stripJsComments(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[ \t])\/\/[^\n]*/gm, '$1');
}
function attr(tag, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? '') : null;
}
function ruleBlocks(code) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(code))) out.push({ selector: normalize(m[1]), decl: normalize(m[2]) });
  return out;
}
function findAtRuleBlock(code, headerRe) {
  const m = headerRe.exec(code);
  if (!m) return null;
  const start = code.indexOf('{', m.index);
  if (start < 0) return null;
  let depth = 0;
  for (let i = start; i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}') {
      depth--;
      if (depth === 0) return { block: code.slice(start + 1, i), start: m.index, end: i + 1 };
    }
  }
  return null;
}
function walkHtml(dir) {
  const files = [];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const e of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, e.name);
      if (e.isDirectory()) stack.push(full);
      else if (e.isFile() && e.name.toLowerCase().endsWith('.html')) files.push(full);
    }
  }
  return files.sort();
}
const relPosix = (from, file) => path.relative(from, file).replace(/\\/g, '/');

// ─────────────────────────────────────────────────────────────────────────────
if (!AS_JSON) console.log(`▸ 读本居中与快捷控件合同（ITERLIGHT 2.6，阻断） — site: ${relPosix(REPO, SITE)}`);

// ── 1. Source: quick-nav.js stays a light, navigation-agnostic document-scroll control
const quickJsRaw = read('assets/js/quick-nav.js');
const quickJs = stripJsComments(quickJsRaw);
const forbiddenJs = [
  ['history API call', /\bhistory\s*\.\s*(?:pushState|replaceState|go|back|forward)\b|\b(?:pushState|replaceState)\s*\(/],
  ['location write', /\blocation\s*(?:\.\s*(?:href|hash|pathname|search|protocol|host|hostname|port|origin))?\s*=(?!=)/],
  ['location navigation', /\blocation\s*\.\s*(?:assign|replace|reload)\s*\(/],
  ['import', /\bimport\s+(?:[^'"]*from\s+)?['"]|\bimport\s*\(/],
  ['require', /\brequire\s*\(/],
  ['network fetch', /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(|\bnew\s+(?:XMLHttpRequest|WebSocket|EventSource)\b/],
  ['script injection', /\bcreateElement\s*\(\s*['"]script['"]\s*\)/],
  ['third-party scroll library', /\b(?:gsap|Lenis|lenis|ScrollReveal|LocomotiveScroll|ScrollMagic|anime)\b/],
];
for (const [label, re] of forbiddenJs) {
  const m = re.exec(quickJs);
  check(`quick-nav.js has no ${label}`, !m, m ? `found "${m[0].slice(0, 80)}"` : '');
}
check('quick-nav.js scrolls the real document', /\bscrollTo\s*\(|\bscrollTop\s*=|scrollIntoView\s*\(/.test(quickJs));
check('quick-nav.js listens to the document scroll event', /addEventListener\s*\(\s*['"]scroll['"]/.test(quickJs));
check('quick-nav.js handles both top and bottom edges', /\btop\b/.test(quickJs) && /\bbottom\b/.test(quickJs) && /data-quick-go/.test(quickJs));
check('quick-nav.js honours prefers-reduced-motion', /prefers-reduced-motion\s*:\s*reduce/.test(quickJs));
check('quick-nav.js stays lightweight (≤16 KB raw)', Buffer.byteLength(quickJsRaw, 'utf8') <= 16 * 1024, `${Buffer.byteLength(quickJsRaw, 'utf8')} B`);

// ── 2. Source: quick-nav.css keeps fallback/legacy controls hidden and the pair fixed
const quickCssRaw = read('assets/css/quick-nav.css');
const quickCss = stripCssComments(quickCssRaw);
const quickRules = ruleBlocks(quickCss);
const hideRule = (predicate) => quickRules.some(r => predicate(r.selector) && /display\s*:\s*none\b/i.test(r.decl));
check('quick-nav.css hides the no-JS footer fallback with html.js',
  hideRule(sel => /html\.js\b/.test(sel) && /\.il-footer-toplink\b/.test(sel)), '.il-footer-toplink');
check('quick-nav.css hides legacy #top-link and #bottom-link',
  hideRule(sel => /#top-link\b/.test(sel) && /#bottom-link\b/.test(sel)), '#top-link, #bottom-link');
check('quick-nav.css keeps [hidden] controls hidden', hideRule(sel => /\.il-quick-nav\b/.test(sel) && /\[hidden\]/.test(sel)));
check('quick-nav.css pins the pair to the viewport', quickRules.some(r => /(?:^|\s)\.il-quick-nav$/.test(r.selector.trim()) && /position\s*:\s*fixed\b/.test(r.decl)));
check('quick-nav.css has a reduced-motion rule', /prefers-reduced-motion\s*:\s*reduce/.test(quickCss));

// ── 3. Source: no second/legacy bottom-control script remains
const jsDir = path.join(REPO, 'assets/js');
const jsFiles = [];
(function walkJs(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkJs(full);
    else if (e.isFile() && /\.(?:m?js)$/i.test(e.name)) jsFiles.push(full);
  }
})(jsDir);
const duplicateControlScripts = [];
for (const file of jsFiles) {
  if (file === path.join(jsDir, 'quick-nav.js')) continue;
  const code = stripJsComments(readAbs(file));
  if (/\bdata-quick-go\b|\bdata-quick-nav\b|\.il-quick-nav\b|#bottom-link\b|['"]bottom-link['"]/.test(code)) {
    duplicateControlScripts.push(relPosix(REPO, file));
  }
}
check('no other source script implements the quick/bottom controls', duplicateControlScripts.length === 0, duplicateControlScripts.join(', '));

// ── 4. Source: template + footer wiring
const tpl = read('layouts/_partials/quick-nav.html');
const tplNavs = [...tpl.matchAll(/<nav\b[^>]*>/gi)].map(m => m[0]).filter(t => /\bdata-quick-nav\b/.test(t));
const tplButtons = [...tpl.matchAll(/<button\b[^>]*>/gi)].map(m => m[0]);
check('quick-nav.html has one <nav data-quick-nav> landmark', tplNavs.length === 1, `found ${tplNavs.length}`);
check('quick-nav.html uses exactly two <button> controls and no <a>', tplButtons.length === 2 && !/<a\b/i.test(tpl), `buttons=${tplButtons.length}`);
check('quick-nav.html buttons are typed, named top/bottom native buttons',
  tplButtons.length === 2
  && tplButtons.every(b => /\btype\s*=\s*["']?button\b/i.test(b))
  && new Set(tplButtons.map(b => attr(b, 'data-quick-go'))).size === 2
  && tplButtons.every(b => !!(attr(b, 'aria-label') || attr(b, 'title'))),
  tplButtons.map(b => attr(b, 'data-quick-go')).join(','));
check('quick-nav.html landmark starts hidden and labelled', tplNavs.length === 1 && /\bhidden\b/.test(tplNavs[0]) && !!(attr(tplNavs[0], 'aria-label') || attr(tplNavs[0], 'aria-labelledby')));
check('quick-nav.html ships the fingerprinted script resource', /resources\.Get\s+["']js\/quick-nav\.js["']/.test(tpl) && /fingerprint/.test(tpl) && /integrity/.test(tpl));
const legacyFooter = read('layouts/_partials/extend_footer.html');
const freshFooter = read('layouts/_partials/iterlight-footer.html');
check('fresh footer includes quick-nav.html', /\bpartial\s+["']quick-nav\.html["']/.test(freshFooter));
check('legacy footer hook includes quick-nav.html', /\bpartial\s+["']quick-nav\.html["']/.test(legacyFooter));

// ── 5. Source: Work A1 reader centering rules
const readerCss = stripCssComments(read('assets/css/iterlight/31-reader.css'));
const readerRulesAll = ruleBlocks(readerCss);
const mq = findAtRuleBlock(readerCss, /@media\s*\(\s*min-width\s*:\s*901px\s*\)\s*and\s*\(\s*max-width\s*:\s*1439px\s*\)/);
check('31-reader.css has the 901–1439px reader breakpoint', Boolean(mq));
const mqRules = mq ? ruleBlocks(mq.block) : [];
const isReaderShell = (sel) => /\.reader-shell\.study-reader\b/.test(sel);
const hasAutoInlineMargins = (decl) =>
  (/\bmargin-left\s*:\s*auto\b/.test(decl) && /\bmargin-right\s*:\s*auto\b/.test(decl))
  || /\bmargin-inline\s*:\s*auto\b/.test(decl)
  || /(?:^|;)\s*margin\s*:\s*0\s+auto\b/.test(decl);
const symmetricReserve = /2\s*\*\s*max\s*\(\s*var\s*\(\s*--reader-page-pad\s*\)\s*,\s*var\s*\(\s*--reader-rail-clear\s*\)\s*\)|2\s*\*\s*var\s*\(\s*--reader-rail-clear\s*\)/;
const shellWidthRules = mqRules.filter(r => isReaderShell(r.selector) && !/\.is-side-hidden\b/.test(r.selector) && !/\.reader-main\b/.test(r.selector) && /--reader-rail-clear\s*:/.test(r.decl));
const railRule = shellWidthRules[0] || null;
check('901–1439px reader shell keeps a symmetric --reader-rail-clear', Boolean(railRule));
check('901–1439px reserves the rail clearance on both sides (2 * max(page-pad, rail-clear))',
  Boolean(railRule) && symmetricReserve.test(railRule.decl) && /--reader-rail-clear\s*:\s*[1-9]\d*(?:\.\d+)?px\b/.test(railRule.decl),
  railRule ? normalize(railRule.decl).slice(0, 220) : 'missing');
check('901–1439px reader shell centers with auto inline margins', Boolean(railRule) && hasAutoInlineMargins(railRule.decl));
check('901–1439px width rule is normal-mode only (:not(.reading-focus))', Boolean(railRule) && /:not\(\s*\.reading-focus\s*\)/.test(railRule.selector));
const collapsedRules = mqRules.filter(r => isReaderShell(r.selector) && /\.is-side-hidden\b/.test(r.selector) && /\bwidth\s*:/.test(r.decl));
check('901–1439px .reader-shell.is-side-hidden rule keeps symmetric clearance',
  collapsedRules.length > 0 && collapsedRules.some(r => symmetricReserve.test(r.decl)));
const oldGutter = readerRulesAll.filter(r => isReaderShell(r.selector) && /\bmargin-(?:right|left)\s*:\s*64px\b/.test(r.decl));
check('no one-sided 64px margin reservation returns on the reader shell', oldGutter.length === 0, oldGutter.map(r => r.selector).join(' | '));
const baseCenter = readerRulesAll.some(r => isReaderShell(r.selector) && !/\.is-side-hidden\b/.test(r.selector) && !/\.reader-main\b/.test(r.selector) && hasAutoInlineMargins(r.decl));
check('base reader shell (≥1440px) still centers with auto margins', baseCenter);
const baseCollapsed = readerRulesAll.some(r => isReaderShell(r.selector) && /\.is-side-hidden\b/.test(r.selector) && /\bwidth\s*:/.test(r.decl));
check('base .reader-shell.is-side-hidden width rule still exists', baseCollapsed);
const focusRule = readerRulesAll.some(r => /reading-focus\b/.test(r.selector) && isReaderShell(r.selector));
check('focus mode keeps its own reader-shell rule', focusRule);

// ── 6. Built HTML: every rendered page carries exactly one valid quick-nav
const basePath = (() => {
  const m = /^\s*baseURL\s*=\s*['"]([^'"]+)['"]/m.exec(read('hugo.toml'));
  if (!m) return '';
  try { return new URL(m[1]).pathname.replace(/\/+$/, ''); } catch { return ''; }
})();
function resolveBuilt(url) {
  if (!url) return null;
  let p = String(url).split(/[?#]/)[0];
  try { if (/^[a-z]+:\/\//i.test(p)) p = new URL(p).pathname; } catch { /* keep */ }
  const candidates = [];
  if (basePath && p.startsWith(basePath + '/')) candidates.push(p.slice(basePath.length + 1));
  const marker = '/my-blog/';
  const k = p.indexOf(marker);
  if (k >= 0) candidates.push(p.slice(k + marker.length));
  candidates.push(p.replace(/^\/+/, ''));
  for (const c of candidates) {
    const full = path.join(SITE, c.split('/').join(path.sep));
    if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
  }
  return null;
}
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const htmlFiles = walkHtml(SITE);
const rendered = [];
const stubs = [];
const malformed = [];
for (const file of htmlFiles) {
  const h = readAbs(file);
  const hasOpen = /<body\b/i.test(h);
  const hasClose = /<\/body>/i.test(h);
  const rel = relPosix(SITE, file);
  if (hasOpen !== hasClose) { malformed.push(rel); continue; }
  if (!hasClose) {
    stubs.push({ rel, metaRefresh: /<meta\b[^>]*http-equiv\s*=\s*["']?refresh\b/i.test(h), hasOpen, bytes: Buffer.byteLength(h, 'utf8'), hasNav: /\bdata-quick-nav\b/.test(h) });
    continue;
  }
  rendered.push({ rel, html: h });
}
check('built HTML has no malformed page (open/close <body> mismatch)', malformed.length === 0, malformed.slice(0, 5).join(', '));
check('non-rendered HTML is only redirect stubs / bare verification files',
  stubs.every(s => s.metaRefresh || (!s.hasOpen && s.bytes < 2048 && !s.hasNav)),
  stubs.filter(s => !(s.metaRefresh || (!s.hasOpen && s.bytes < 2048 && !s.hasNav))).map(s => s.rel).join(', '));
check('built site actually has rendered pages', rendered.length > 0, `${rendered.length} rendered of ${htmlFiles.length} HTML files`);

const perPageIssues = { navCount: [], navShape: [], buttonShape: [], scriptCount: [], cssMarker: [] };
const cssCache = new Map();
const cssHasMarker = (full) => {
  if (!cssCache.has(full)) cssCache.set(full, /\.il-quick-nav__btn\b/.test(fs.readFileSync(full, 'utf8')));
  return cssCache.get(full);
};
const scriptUrls = new Map();
const legacyQuickCss = new Map();
let pagesWithFallback = 0;
for (const { rel, html } of rendered) {
  const navTags = [...html.matchAll(/<nav\b[^>]*>/gi)].map(m => m[0]).filter(t => /\bdata-quick-nav\b/.test(t));
  if (navTags.length !== 1) { perPageIssues.navCount.push(`${rel} (${navTags.length})`); continue; }
  const start = html.indexOf(navTags[0]);
  const end = html.indexOf('</nav>', start);
  const block = end > start ? html.slice(start, end) : '';
  if (!block) { perPageIssues.navShape.push(`${rel} (unclosed)`); continue; }
  const buttons = [...block.matchAll(/<button\b[^>]*>/gi)].map(m => m[0]);
  const anchors = [...block.matchAll(/<a\b[^>]*>/gi)].map(m => m[0]);
  const goes = buttons.map(b => attr(b, 'data-quick-go'));
  if (navTags.length !== 1 || buttons.length !== 2 || anchors.length !== 0
    || new Set(goes).size !== 2 || !goes.includes('top') || !goes.includes('bottom')
    || !/\bhidden\b/.test(navTags[0]) || !(attr(navTags[0], 'aria-label') || attr(navTags[0], 'aria-labelledby'))) {
    perPageIssues.navShape.push(`${rel} (buttons=${buttons.length}, anchors=${anchors.length}, go=${goes.join('/')})`);
  }
  if (buttons.length !== 2 || !buttons.every(b =>
    /\btype\s*=\s*["']?button\b/i.test(b)
    && (attr(b, 'class') || '').split(/\s+/).includes('il-quick-nav__btn')
    && !!(attr(b, 'aria-label') || attr(b, 'title') || normalize(b.replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, ' '))) )) {
    perPageIssues.buttonShape.push(rel);
  }
  if (/<a\b[^>]*\bdata-quick-go\b/i.test(html)) perPageIssues.navShape.push(`${rel} (anchor carries data-quick-go)`);
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)].map(m => m[0]).map(t => attr(t, 'src')).filter(src => src && /quick-nav/i.test(src));
  if (scripts.length !== 1 || !/quick-nav[^/]*\.[0-9a-f]{64}\.js(?:[?#]|$)/i.test(scripts[0])) {
    perPageIssues.scriptCount.push(`${rel} (${scripts.length}: ${scripts[0] || ''})`);
  } else {
    scriptUrls.set(scripts[0], (scriptUrls.get(scripts[0]) || 0) + 1);
  }
  const cssHrefs = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).filter(t => /\bstylesheet\b/i.test(attr(t, 'rel') || '')).map(t => attr(t, 'href')).filter(Boolean);
  let cssOk = false;
  for (const href of cssHrefs) {
    const full = resolveBuilt(href);
    if (!full) continue;
    if (/quick-nav[^/]*\.([0-9a-f]{64})\.css(?:[?#]|$)/i.test(href)) {
      if (!legacyQuickCss.has(href)) legacyQuickCss.set(href, full);
    }
    if (cssHasMarker(full)) { cssOk = true; }
  }
  if (!cssOk) perPageIssues.cssMarker.push(rel);
  if (/\bclass\s*=\s*["']?[^"'>]*\bil-footer-toplink\b/i.test(html)) pagesWithFallback++;
}
check('every rendered page has exactly one quick-nav landmark', perPageIssues.navCount.length === 0, perPageIssues.navCount.slice(0, 6).join('; '));
check('quick-nav block has two buttons, zero anchors, hidden default + label, top/bottom wiring',
  perPageIssues.navShape.length === 0, perPageIssues.navShape.slice(0, 6).join('; '));
check('quick-nav buttons are native type=button, styled, accessibly named',
  perPageIssues.buttonShape.length === 0, perPageIssues.buttonShape.slice(0, 6).join('; '));
check('every rendered page loads exactly one fingerprinted quick-nav script',
  perPageIssues.scriptCount.length === 0, perPageIssues.scriptCount.slice(0, 6).join('; '));
check('every rendered page links CSS containing the quick-nav button styles',
  perPageIssues.cssMarker.length === 0, perPageIssues.cssMarker.slice(0, 6).join('; '));
check('no non-rendered stub carries quick-nav chrome', stubs.every(s => !s.hasNav));
check('all rendered pages reference the same current quick-nav script', scriptUrls.size === 1, [...scriptUrls.entries()].map(([s, n]) => `${s} ×${n}`).join(', '));
let scriptFingerprint = '';
let scriptBytes = 0;
if (scriptUrls.size === 1) {
  const src = [...scriptUrls.keys()][0];
  const full = resolveBuilt(src);
  const m = /quick-nav[^/]*\.([0-9a-f]{64})\.js(?:[?#]|$)/i.exec(src);
  scriptFingerprint = m ? m[1] : '';
  scriptBytes = full ? fs.statSync(full).size : 0;
  check('quick-nav script asset exists in the build', Boolean(full), src);
  check('quick-nav script filename fingerprint equals SHA-256 of its bytes',
    Boolean(full) && Boolean(scriptFingerprint) && sha256(fs.readFileSync(full)) === scriptFingerprint,
    full ? `${scriptFingerprint.slice(0, 16)}… / ${scriptBytes} B` : 'missing');
  check('built quick-nav script stays small (≤16 KB)', Boolean(full) && scriptBytes <= 16 * 1024, `${scriptBytes} B`);
}
for (const [href, full] of legacyQuickCss) {
  const m = /quick-nav[^/]*\.([0-9a-f]{64})\.css(?:[?#]|$)/i.exec(href);
  check(`legacy quick-nav CSS fingerprint matches bytes (${href.split('/').pop().slice(0, 40)}…)`,
    Boolean(m) && sha256(fs.readFileSync(full)) === m[1], m ? m[1].slice(0, 16) + '…' : href);
}
check('footer fallback link is present for no-JS visitors on fresh pages', pagesWithFallback > 0, `${pagesWithFallback} pages`);

// ── Report
const summary = {
  gate: 'check-reader-chrome', at: new Date().toISOString(), site: relPosix(REPO, SITE),
  htmlFiles: htmlFiles.length, renderedPages: rendered.length, nonRenderedStubs: stubs.length,
  pagesWithFallback, quickNavScript: [...scriptUrls.keys()][0] || null,
  quickNavScriptSha256: scriptFingerprint || null, passed: passed.length, failed: failed.length, failures: failed,
};
if (AS_JSON) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`  · HTML ${htmlFiles.length}: 渲染页 ${rendered.length} / 跳转与验证存根 ${stubs.length}；含页脚无 JS 回退 ${pagesWithFallback} 页`);
  console.log(`  · quick-nav 脚本 ${summary.quickNavScript || '缺失'}（${scriptBytes} B）`);
  console.log(failed.length
    ? `\n✗ 读本居中与快捷控件合同未通过：${failed.length} 项失败，${passed.length} 项通过。`
    : `\n✓ 读本居中与快捷控件合同全部通过：${passed.length} 项检查（渲染页 ${rendered.length}/${rendered.length}，存根 ${stubs.length} 个无 chrome）。`);
}
process.exitCode = failed.length ? 1 : 0;
