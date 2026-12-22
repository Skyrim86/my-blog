#!/usr/bin/env node
/* ITERLIGHT 2.5 Work D — static assertions for the reader's two-level book outline.
 *
 * Run on a Hugo build output directory (default: ./public):
 *   node scripts/check-reader-outline.mjs [--site <dir>] [--forbid <file>] [--json]
 *
 * What it guards (deliberately without third-party dependencies so CI can run it):
 *   - every chapter title in .book-navigation is a <details>/<summary> disclosure,
 *     never an <a>; only the current chapter is open and aria-current="page";
 *   - each chapter's TOC links come from the generated chapter page itself:
 *     every h2 heading of the target page is reachable, every link fragment
 *     exists in that target page, and the chapter sets match the built pages
 *     of the same reader (published chapters only — a missing draft page can
 *     only be absent here);
 *   - a heading-less chapter gets exactly one .study-outline-start fallback link;
 *   - summary aria-controls points at the matching TOC region, ids are unique
 *     inside the outline, and no old .study-guide anchor remains;
 *   - --forbid <file> (one literal string per line, '#' comments ignored) must
 *     not occur in any built HTML page, proving unpublished titles do not leak.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');

function parseArgs(argv) {
  const out = { site: path.join(repoRoot, 'public'), forbid: null, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--site') out.site = path.resolve(argv[++i]);
    else if (a === '--forbid') out.forbid = path.resolve(argv[++i]);
    else if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') {
      console.log('usage: node scripts/check-reader-outline.mjs [--site <built-site>] [--forbid <file>] [--json]');
      process.exit(0);
    } else {
      console.error(`unknown argument: ${a}`);
      process.exit(2);
    }
  }
  if (!fs.existsSync(out.site)) {
    console.error(`site directory not found: ${out.site}`);
    process.exit(2);
  }
  return out;
}

function walkHtml(dir) {
  const files = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) files.push(full);
    }
  }
  return files.sort();
}

function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|#39);/gi, (match, body) => {
    const key = body.toLowerCase();
    if (key === 'amp') return '&';
    if (key === 'lt') return '<';
    if (key === 'gt') return '>';
    if (key === 'quot') return '"';
    if (key === 'apos' || key === '#39') return "'";
    if (key.startsWith('#x')) return String.fromCodePoint(parseInt(key.slice(2), 16));
    if (key.startsWith('#')) return String.fromCodePoint(parseInt(key.slice(1), 10));
    return match;
  });
}

function attr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = tag.match(re);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '') : null;
}

function attrNames(tag) {
  const names = new Set();
  for (const m of tag.matchAll(/\b([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g)) names.add(m[1].toLowerCase());
  return names;
}

// Hugo's --minify output leaves simple attributes unquoted (`class=book-navigation`,
// `href=#概述`, `id=TableOfContents`), so locators must go through attr() rather
// than quoted-only regexes. Works identically on non-minified builds.
function findOpeningTagByClasses(html, tagName, classes) {
  const re = new RegExp(`<${tagName}\\b[^>]*>`, 'gi');
  let m;
  while ((m = re.exec(html))) {
    const cls = (attr(m[0], 'class') || '').split(/\s+/);
    if (classes.every(name => cls.includes(name))) return { tag: m[0], index: m.index };
  }
  return null;
}

function allIds(html) {
  const ids = [];
  for (const m of html.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) ids.push(decodeEntities(m[1] ?? m[2] ?? m[3] ?? ''));
  return ids;
}

function stripTags(html) {
  return decodeEntities(String(html).replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

function safeDecode(text) {
  try { return decodeURIComponent(text); } catch { return text; }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractElement(html, startIndex, tagName) {
  // startIndex points at the opening `<tagName ...>`; return the balanced element.
  const token = new RegExp(`<(/?)${tagName}\\b[^>]*>`, 'gi');
  token.lastIndex = startIndex;
  let depth = 0;
  let m;
  while ((m = token.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return { html: html.slice(startIndex, token.lastIndex), end: token.lastIndex };
    if (depth < 0) break;
  }
  return null;
}

function extractTagBlock(html, startIndex) {
  const open = /^<([a-zA-Z][a-zA-Z0-9:-]*)\b[^>]*>/.exec(html.slice(startIndex));
  if (!open) return null;
  if (/\/>\s*$/.test(open[0])) return { html: open[0], end: startIndex + open[0].length };
  return extractElement(html, startIndex, open[1]);
}

function contentElement(html) {
  const opening = findOpeningTagByClasses(html, 'div', ['reader-content']);
  if (!opening) return null;
  return extractElement(html, opening.index, 'div');
}

function headingIds(contentHtml) {
  const ids = [];
  for (const tag of contentHtml.matchAll(/<h([2-6])\b[^>]*>/gi)) {
    const id = attr(tag[0], 'id');
    if (id) ids.push({ level: Number(tag[1]), id });
  }
  return ids;
}

function resolvePageFile(siteDir, pathname) {
  let clean = safeDecode(pathname).replace(/\\/g, '/').replace(/^\/+/, '');
  if (!clean) clean = 'index.html';
  const variants = new Set([clean]);
  const slash = clean.indexOf('/');
  if (slash > -1) variants.add(clean.slice(slash + 1));
  for (const variant of variants) {
    const candidates = [];
    if (variant.endsWith('/')) candidates.push(path.join(siteDir, variant, 'index.html'));
    candidates.push(path.join(siteDir, variant));
    candidates.push(path.join(siteDir, variant, 'index.html'));
    for (const candidate of candidates) {
      try {
        if (fs.statSync(candidate).isFile()) return candidate;
      } catch { /* try next */ }
    }
  }
  return null;
}

function pageUrlPath(file, siteDir) {
  const rel = path.relative(siteDir, file).replace(/\\/g, '/');
  return '/' + rel.replace(/(^|\/)index\.html$/i, '$1');
}

function extractPageInfo(file, html) {
  const shell = findOpeningTagByClasses(html, 'div', ['reader-shell', 'study-reader']);
  if (!shell) return null;
  const readerId = attr(shell.tag, 'data-reader-id') || '';
  const headIdx = html.indexOf('reader-head');
  let title = '';
  if (headIdx >= 0) {
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html.slice(headIdx));
    if (h1) title = stripTags(h1[1]);
  }
  return { readerId, title };
}

function analyzeOutline(file, html, siteDir) {
  const failures = [];
  const fail = message => failures.push(message);

  const info = extractPageInfo(file, html);
  const navOpening = findOpeningTagByClasses(html, 'div', ['book-navigation']);
  if (!navOpening) {
    fail('reader page has no .book-navigation');
    return { failures, info };
  }
  const navEl = extractElement(html, navOpening.index, 'div');
  if (!navEl || !/^<div\b/i.test(navEl.html)) {
    fail('could not isolate .book-navigation block');
    return { failures, info };
  }
  const navHtml = navEl.html;
  if ([...navHtml.matchAll(/<a\b[^>]*>/gi)].some(m => /\bstudy-guide\b/.test(attr(m[0], 'class') || ''))) {
    fail('old .study-guide chapter link is still rendered');
  }
  {
    const lower = navHtml.toLowerCase();
    let at = lower.indexOf('<summary');
    while (at >= 0) {
      const lastA = lower.lastIndexOf('<a ', at);
      const lastCloseA = lower.lastIndexOf('</a>', at);
      if (lastA > lastCloseA) fail('a summary is nested inside an anchor');
      at = lower.indexOf('<summary', at + 1);
    }
  }

  const details = [...navHtml.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/gi)].map(m => ({
    attrs: m[1], open: attrNames(m[1]).has('open'), body: m[2], inner: m[0],
  }));
  if (!details.length) fail('no chapter disclosures found');

  const idsInNav = allIds(navHtml);
  const duplicateIds = idsInNav.filter((id, i) => idsInNav.indexOf(id) !== i);
  if (duplicateIds.length) fail(`duplicate id inside outline: ${[...new Set(duplicateIds)].join(', ')}`);
  if (idsInNav.filter(id => id === 'TableOfContents').length > 1) fail('more than one id="TableOfContents"');

  const pagePath = pageUrlPath(file, siteDir);
  const pageIds = new Set(allIds(html));
  const content = contentElement(html);
  if (!content) fail('main .reader-content block not found');
  const currentHeadings = content ? headingIds(content.html) : [];
  const currentHeadingIds = new Set(currentHeadings.map(h => h.id));

  let currentCount = 0;
  const targets = [];
  const tocCounts = [];

  details.forEach((d, index) => {
    const label = `chapter[${index}]`;
    const summaryMatch = /<summary\b([^>]*)>([\s\S]*?)<\/summary>/i.exec(d.body);
    if (!summaryMatch) { fail(`${label}: missing <summary>`); return; }
    const summaryAttrs = summaryMatch[1];
    const summaryHtml = summaryMatch[2];
    const summaryText = stripTags(summaryHtml);
    if (/<a\b/i.test(summaryHtml)) fail(`${label}: summary contains a link; the whole row must be a disclosure, not navigation`);

    const bodyAfterSummary = d.body.slice(d.body.indexOf(summaryMatch[0]) + summaryMatch[0].length);
    const anchors = [...bodyAfterSummary.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map(m => {
      const href = attr(m[1], 'href');
      const cls = attr(m[1], 'class') || '';
      let hash = '';
      let pathPart = href || '';
      const hashAt = pathPart.indexOf('#');
      if (hashAt >= 0) { hash = pathPart.slice(hashAt + 1); pathPart = pathPart.slice(0, hashAt); }
      let target = file;
      if (pathPart) {
        let urlPath = pathPart;
        try {
          const base = 'http://check.invalid' + pagePath;
          urlPath = new URL(pathPart, base).pathname;
        } catch { /* keep raw */ }
        target = resolvePageFile(siteDir, urlPath) || path.normalize(path.join(siteDir, 'MISSING', urlPath));
      }
      return { href, text: stripTags(m[2]), cls, hash: safeDecode(hash), target };
    });

    const targetFiles = [...new Set(anchors.map(a => a.target))];
    if (!anchors.length) fail(`${label}: no sub-items (TOC link or fallback start link)`);
    if (targetFiles.length !== 1) fail(`${label}: sub-items point at ${targetFiles.length} different pages`);
    const targetFile = targetFiles[0] || null;
    const isCurrent = targetFile === file;
    if (isCurrent) currentCount++;
    targets.push(targetFile);

    // Every target is another built reader page of the same reader (or this page).
    let targetHtml = html;
    let targetInfo = info;
    if (targetFile && targetFile !== file) {
      if (!fs.existsSync(targetFile)) {
        fail(`${label}: target page file does not exist: ${targetFile}`);
      } else {
        targetHtml = fs.readFileSync(targetFile, 'utf8');
        targetInfo = extractPageInfo(targetFile, targetHtml);
        if (!targetInfo) fail(`${label}: target ${path.basename(path.dirname(targetFile))}/ is not a reader page`);
        else if (info && targetInfo.readerId !== info.readerId) fail(`${label}: target belongs to reader ${targetInfo.readerId}, expected ${info.readerId}`);
        if (!targetInfo?.title || !summaryText.includes(targetInfo.title)) {
          fail(`${label}: summary text "${summaryText.slice(0, 80)}" does not contain target title "${targetInfo?.title || ''}"`);
        }
      }
    } else if (info?.title && !summaryText.includes(info.title)) {
      fail(`${label}: current summary text does not contain the page title "${info.title}"`);
    }

    const detailClass = attr(`<details ${d.attrs}>`, 'class') || '';
    if (isCurrent) {
      if (!d.open) fail(`${label}: current chapter must be initially open`);
      if (!/\bis-current\b/.test(detailClass)) fail(`${label}: current chapter lacks is-current`);
      if (attr(summaryMatch[0], 'aria-current') !== 'page') fail(`${label}: current summary lacks aria-current="page"`);
    } else {
      if (d.open) fail(`${label}: non-current chapter is open in the static markup (only current should default open)`);
      if (attr(summaryMatch[0], 'aria-current')) fail(`${label}: non-current summary has aria-current`);
      if (/\bis-current\b/.test(detailClass)) fail(`${label}: non-current chapter has is-current`);
    }
    const expanded = attr(summaryMatch[0], 'aria-expanded');
    if (expanded !== null && expanded !== String(d.open)) fail(`${label}: aria-expanded=${expanded} disagrees with open=${d.open}`);
    const controls = attr(summaryMatch[0], 'aria-controls');
    if (controls !== null && !pageIds.has(controls)) fail(`${label}: aria-controls="${controls}" references a missing id`);
    if (controls === null) fail(`${label}: summary lacks aria-controls pointing at its TOC region`);

    const tocAnchors = anchors.filter(a => a.hash);
    const fallbackAnchors = anchors.filter(a => !a.hash);
    tocCounts.push(tocAnchors.length);

    if (tocAnchors.length) {
      if (fallbackAnchors.length) fail(`${label}: mixes TOC links and a no-heading fallback link`);
      if (tocAnchors.some(a => (a.href || '').trim() === '#')) fail(`${label}: empty fragment link`);
      for (const a of tocAnchors) {
        if (isCurrent && !a.href.startsWith('#')) fail(`${label}: current-chapter TOC link should be fragment-only, got ${a.href}`);
        if (!isCurrent && a.href.startsWith('#')) fail(`${label}: cross-chapter TOC link must include the chapter URL, got ${a.href}`);
        if (a.hash && !pageIds.has(a.hash) && targetHtml) {
          const targetIds = new Set(allIds(targetHtml));
          if (!targetIds.has(a.hash)) fail(`${label}: anchor "#${a.hash}" does not exist in ${targetFile === file ? 'this page' : path.relative(siteDir, targetFile)}`);
        }
      }
      // The TOC must really cover the target page's h2 headings, not a hand-written excerpt.
      if (targetHtml) {
        const targetContent = contentElement(targetHtml);
        const targetHeadings = targetContent ? headingIds(targetContent.html) : [];
        const h2 = targetHeadings.filter(h => h.level === 2).map(h => h.id);
        const tocIds = new Set(tocAnchors.map(a => a.hash));
        for (const id of h2) {
          if (!tocIds.has(id)) fail(`${label}: TOC misses h2 heading id "${id}" from the target page`);
        }
        const targetHeadingIds = new Set(targetHeadings.map(h => h.id));
        for (const a of tocAnchors) {
          if (!targetHeadingIds.has(a.hash)) fail(`${label}: TOC anchor "#${a.hash}" is not an h2–h6 heading id of the target page`);
        }
      }
    } else {
      if (fallbackAnchors.length !== 1) fail(`${label}: heading-less chapter needs exactly one start-reading link`);
      const fallback = fallbackAnchors[0];
      if (!fallback) {
        // The missing fallback is already reported; nothing else to inspect.
      } else {
        if (!/\bstudy-outline-start\b/.test(fallback.cls)) fail(`${label}: fallback link lacks study-outline-start`);
        if (!fallback.text) fail(`${label}: fallback link has no text`);
        if (targetHtml) {
          const targetContent = contentElement(targetHtml);
          const targetHeadings = targetContent ? headingIds(targetContent.html) : [];
          if (targetHeadings.some(h => h.level <= 3)) fail(`${label}: fallback link is used although the target page has indexable headings`);
        }
      }
    }
    if (isCurrent && tocAnchors.some(a => !currentHeadingIds.has(a.hash))) {
      // already reported above via target ids; keep the specific message useful.
    }
  });

  if (currentCount !== 1) fail(`expected exactly one current chapter disclosure, got ${currentCount}`);

  // The built chapter set for this reader must match the outline exactly (and in order).
  const builtForReader = [...(htmlCache.byReader.get(info?.readerId) || new Set())].sort();
  const uniqueTargets = [...new Set(targets)].sort();
  if (targets.length !== details.length) fail('some chapter details could not be resolved to a target page');
  if (JSON.stringify(builtForReader) !== JSON.stringify(uniqueTargets)) {
    const a = builtForReader.map(f => path.relative(siteDir, f));
    const b = uniqueTargets.map(f => path.relative(siteDir, f));
    const missing = a.filter(x => !b.includes(x));
    const extra = b.filter(x => !a.includes(x));
    fail(`outline chapter set differs from built reader pages (missing: ${missing.join(', ') || '-'}; extra: ${extra.join(', ') || '-'})`);
  }
  if (targets.length !== uniqueTargets.length) fail('a chapter page is listed more than once in the outline');

  return { failures, info, stats: { details: details.length, tocLinks: tocCounts.reduce((a, b) => a + b, 0), perChapterToc: tocCounts } };
}

// Shared across pages: first pass records every built reader page by reader id.
const htmlCache = { byReader: new Map() };

function main() {
  const args = parseArgs(process.argv.slice(2));
  const siteDir = args.site;
  const htmlFiles = walkHtml(siteDir);
  const rawCache = new Map();
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf8');
    const info = extractPageInfo(file, html);
    if (!info) continue;
    rawCache.set(file, { html, info });
    if (!htmlCache.byReader.has(info.readerId)) htmlCache.byReader.set(info.readerId, new Set());
    htmlCache.byReader.get(info.readerId).add(file);
  }
  const forbidden = [];
  if (args.forbid) {
    for (const line of fs.readFileSync(args.forbid, 'utf8').split(/\r?\n/)) {
      const value = line.trim();
      if (value && !value.startsWith('#')) forbidden.push(value);
    }
  }
  const failures = [];
  let checked = 0;
  const perPage = [];
  for (const [file, { html }] of rawCache) {
    checked++;
    const rel = path.relative(siteDir, file).replace(/\\/g, '/');
    const result = analyzeOutline(file, html, siteDir);
    for (const f of result.failures) failures.push(`${rel}: ${f}`);
    perPage.push({ page: rel, reader: result.info?.readerId, ...result.stats, ok: result.failures.length === 0 });
  }
  const leaks = [];
  if (forbidden.length) {
    for (const file of htmlFiles) {
      let html = rawCache.get(file)?.html;
      if (html === undefined) html = fs.readFileSync(file, 'utf8');
      const rel = path.relative(siteDir, file).replace(/\\/g, '/');
      for (const value of forbidden) if (html.includes(value)) leaks.push(`${rel}: contains forbidden text "${value}"`);
    }
  }
  failures.push(...leaks);

  const readers = [...htmlCache.byReader.entries()].map(([id, files]) => ({ reader: id, chapters: files.size }));
  const summary = {
    site: siteDir,
    checkedReaderPages: checked,
    readers,
    pages: perPage,
    forbiddenApplied: forbidden.length,
    failures,
  };
  if (args.json) console.log(JSON.stringify(summary, null, 2));
  else {
    for (const p of perPage) console.log(`${p.ok ? 'ok  ' : 'FAIL'} ${p.page} (chapters=${p.details}, tocLinks=${p.tocLinks})`);
    console.log(`\nReader pages checked: ${checked}; readers: ${readers.map(r => `${r.reader}=${r.chapters}`).join(', ')}`);
    if (forbidden.length) console.log(`Forbidden strings applied: ${forbidden.length}`);
    if (failures.length) {
      console.error(`\n✗ ${failures.length} reader outline assertion(s) failed:`);
      for (const f of failures) console.error(`  - ${f}`);
      process.exitCode = 1;
    } else {
      console.log('\n✓ reader outline invariants hold for every built chapter page.');
    }
  }
  if (failures.length) process.exitCode = 1;
}

main();
