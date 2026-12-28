#!/usr/bin/env node
// ITERLIGHT 2.5 · Work C — static contract for the public-site page transition.
// Zero dependencies. Verifies the source CSS/templates and, with --site <dir>,
// the real Hugo production output (unminified @view-transition, reader class,
// legacy opt-out). Exit 0 only when every check passes.
//
//   node scripts/check-motion.mjs [--site <public-dir>]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const args = process.argv.slice(2);
const siteIdx = args.indexOf('--site');
const SITE = siteIdx >= 0 ? path.resolve(args[siteIdx + 1] || '') : null;
if (siteIdx >= 0 && (!SITE || !existsSync(SITE))) { console.error('--site directory not found:', args[siteIdx + 1]); process.exit(2); }

const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const css = read('assets/css/view-transition.css');
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
let pass = 0, fail = 0;
const failures = [];
function check(id, fn) {
  try {
    const detail = fn();
    pass++; console.log(`PASS ${id}${detail ? ': ' + detail : ''}`);
  } catch (e) {
    fail++; failures.push(id); console.log(`FAIL ${id}: ${e.message}`);
  }
}
const need = (cond, msg) => { if (!cond) throw new Error(msg); };
const block = (sel) => {
  const i = code.indexOf(sel);
  if (i < 0) return null;
  const j = code.indexOf('{', i);
  let depth = 0;
  for (let k = j; k < code.length; k++) {
    if (code[k] === '{') depth++;
    else if (code[k] === '}') { depth--; if (depth === 0) return code.slice(j + 1, k); }
  }
  return null;
};

// ── 1. Opt-in and wiring ────────────────────────────────────────────────
check('vt-at-rule-auto', () => {
  need(/@view-transition\s*\{[^}]*navigation\s*:\s*auto\s*;/.test(code), 'missing @view-transition { navigation: auto }');
  return '@view-transition { navigation: auto }';
});
for (const tpl of ['layouts/_partials/iterlight-head.html', 'layouts/_partials/extend_head.html', 'layouts/home.html']) {
  check('vt-wired-unminified ' + tpl, () => {
    const src = read(tpl);
    const line = src.split(/\r?\n/).find((l) => l.includes('resources.Get "css/view-transition.css"'));
    need(line, 'resources.Get "css/view-transition.css" not found');
    need(!/minify/i.test(line), 'view-transition.css pipeline is minified on this line');
    need(src.includes('$vt.RelPermalink'), '$vt.RelPermalink link not found');
    return 'fingerprint only, no minify';
  });
}
check('vt-only-auto-source', () => {
  const auto = [];
  for (const f of ['assets/css/view-transition.css', 'static/bell/motion.css']) {
    const t = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    if (/@view-transition\s*\{[^}]*navigation\s*:\s*auto/.test(t)) auto.push(f);
  }
  need(auto.length === 1 && auto[0] === 'assets/css/view-transition.css', 'navigation:auto must live only in view-transition.css, got ' + auto.join(','));
  return 'single source';
});

// ── 2. Navigation motion: restrained timing, old snapshot static ────────
check('nav-enter-120-220ms', () => {
  const m = code.match(/::view-transition-new\(root\)\s*\{[^}]*animation\s*:\s*il-page-enter\s+(\d+)ms/);
  need(m, 'base ::view-transition-new(root) does not use il-page-enter');
  const ms = Number(m[1]);
  need(ms >= 120 && ms <= 220, `il-page-enter is ${ms}ms, expected 120–220ms`);
  return `${ms}ms`;
});
check('old-root-static', () => {
  const b = block('::view-transition-old(root)');
  need(b, 'missing ::view-transition-old(root)');
  need(/animation\s*:\s*none/.test(b), 'old root must not animate (no fade-out -> no flash)');
  need(/mix-blend-mode\s*:\s*normal/.test(b), 'old root must use normal blending');
  need(/z-index\s*:\s*1/.test(b), 'old root z-index must be 1 (under new root)');
  need(/opacity\s*:\s*0\b/.test(b), 'outgoing page must not show through incoming text');
  return 'hidden, normal blend, z=1';
});
check('root-group-static', () => {
  const b = block('::view-transition-group(root)');
  need(b && /animation\s*:\s*none/.test(b), 'root group animation must be none (no UA 250ms geometry morph)');
  return 'no group geometry morph';
});
check('new-root-normal-above', () => {
  const b = block('::view-transition-new(root)');
  need(/mix-blend-mode\s*:\s*normal/.test(b), 'new root blend must be normal');
  need(/z-index\s*:\s*2/.test(b), 'new root z-index must be 2');
  need(/opacity\s*:\s*1\b/.test(b), 'incoming snapshot must be opaque');
  return 'opaque on entry';
});
check('transition-layer-click-through', () => {
  const b = block('::view-transition');
  need(b && /pointer-events\s*:\s*none/.test(b), '::view-transition must be pointer-events:none');
  return 'overlay never captures clicks';
});
check('reader-quiet-variant', () => {
  const b = block('html.il-reader::view-transition-new(root)');
  need(b, 'missing html.il-reader::view-transition-new(root)');
  const m = b.match(/animation\s*:\s*il-reader-enter\s+(\d+)ms/);
  need(m, 'reader rule does not use il-reader-enter');
  need(Number(m[1]) <= 220, 'reader duration too long');
  need(!/translate/i.test(code.slice(code.indexOf('@keyframes il-reader-enter'), code.indexOf('@keyframes il-reader-enter') + 160)), 'reader keyframes should not translate');
  return `${m[1]}ms without displacement`;
});
check('baseof-reader-class', () => {
  const src = read('layouts/baseof.html');
  need(/\$isReader\s*:=\s*eq\s+\.Layout\s+"book-chapter"/.test(src), '$isReader predicate missing in baseof.html');
  need((src.match(/class="il-reader"/g) || []).length >= 3, 'class="il-reader" not on all three <html> branches');
  return 'book-chapter gets html.il-reader';
});

// ── 3. Shared chrome stays put ──────────────────────────────────────────
for (const name of ['il-site-header', 'il-site-footer', 'site-header', 'site-footer']) {
  check('chrome-static-group ' + name, () => {
    const re = new RegExp(`::view-transition-group\\(${name}\\)[\\s\\S]{0,500}?\\{[^}]*animation\\s*:\\s*none`);
    need(re.test(code), `group(${name}) animation is not none`);
    const oldRe = new RegExp(`::view-transition-old\\(${name}\\)[\\s\\S]{0,500}?\\{[^}]*animation\\s*:\\s*none[^}]*opacity\\s*:\\s*0`);
    need(oldRe.test(code), `old(${name}) should be animation:none + opacity:0`);
    const newRe = new RegExp(`::view-transition-new\\(${name}\\)[\\s\\S]{0,500}?\\{[^}]*animation\\s*:\\s*none`);
    need(newRe.test(code), `new(${name}) animation is not none`);
    return 'instant swap, no 250ms fade/slide';
  });
}

// ── 4. Reduced motion: no animation at all, instant full-opacity swap ───
check('reduced-motion-instant', () => {
  const i = code.indexOf('::view-transition-group(*)');
  need(i >= 0, 'no reduced-motion block');
  const tail = code.slice(i);
  need(/::view-transition-group\(\*\)[\s\S]*?animation\s*:\s*none\s*!important/.test(tail), 'reduced-motion does not stop ::view-transition-group(*)');
  need(/::view-transition-old\(\*\)\s*\{\s*opacity\s*:\s*0\s*!important/.test(tail), 'reduced-motion does not hide old snapshot');
  need(/::view-transition-new\(\*\)\s*\{[^}]*opacity\s*:\s*1\s*!important/.test(tail), 'reduced-motion does not force new snapshot opaque');
  return 'animation:none!important for group/pair/old/new; no plus-lighter residue';
});

// ── 5. Eclipse theme switch is not stacked on top of page enter ─────────
check('theme-switch-isolated', () => {
  const navIdx = code.indexOf('::view-transition-new(root)');
  const themeIdx = code.indexOf('html.theme-switching::view-transition-new(root)');
  need(navIdx >= 0 && themeIdx > navIdx, 'theme-switching rules must come after the page-enter rules');
  const b = block('html.theme-switching::view-transition-new(root)');
  need(b && /animation\s*:\s*none/.test(b), 'theme-switching new(root) must reset animation to none');
  need(/@keyframes il-eclipse-reveal/.test(code) && /@keyframes il-theme-quiet/.test(code), 'eclipse / quiet keyframes missing');
  need(/html\.theme-reveal::view-transition-new\(root\)/.test(code), 'theme-reveal rule missing');
  need(/html\.theme-quiet::view-transition-new\(root\)/.test(code), 'theme-quiet rule missing');
  return 'theme-reveal/quiet override the 170ms enter';
});
check('theme-switch-reduced-motion', () => {
  need(/html\.theme-reveal::view-transition-new\(root\)[\s\S]{0,200}html\.theme-quiet::view-transition-new\(root\)\s*\{\s*animation\s*:\s*none\s*!important/.test(code), 'theme animations not disabled under reduced motion');
  return 'eclipse + quiet disabled when reduced';
});

// ── 6. No new JS / no link interception / no long dead entry animation ─
check('no-link-interception-js', () => {
  for (const f of ['assets/js/page-motion.js', 'assets/js/view-transition.js']) need(!existsSync(path.join(ROOT, f)), f + ' exists (this design is CSS-only)');
  for (const tpl of ['layouts/_partials/iterlight-head.html', 'layouts/_partials/extend_head.html', 'layouts/home.html', 'layouts/baseof.html']) {
    const src = read(tpl);
    need(!/page-motion\.js|view-transition\.js/.test(src), tpl + ' references a motion JS file');
  }
  need(!/startViewTransition/.test(code), 'view-transition.css must not script the API');
  return 'CSS-only; no click/popstate/history handlers added';
});
check('no-long-pagehead-entry-animation', () => {
  const core = read('assets/css/iterlight/10-core.css').replace(/\/\*[\s\S]*?\*\//g, '');
  need(!/il-pagehead-title/.test(core) && !/@keyframes\s+il-rise\b/.test(core), 'dead 0.55s il-pagehead-title/il-rise animation is still present');
  return 'removed unused 0.55s title rise that would stack with page enter';
});
check('legacy-pages-still-opt-out', () => {
  const motion = read('static/bell/motion.css');
  need(/@view-transition\s*\{\s*navigation\s*:\s*none\s*\}/.test(motion), 'legacy motion.css no longer sets navigation:none');
  const baseof = read('layouts/baseof.html');
  need(/if not \$isFresh[\s\S]{0,160}bell-styles\.html/.test(baseof), 'baseof no longer loads legacy bell-styles only for non-fresh pages');
  return 'PaperMod/legacy pages keep navigation:none';
});
check('css-braces-and-comments-balanced', () => {
  const opens = (css.match(/\/\*/g) || []).length, closes = (css.match(/\*\//g) || []).length;
  need(opens === closes, `comment delimiters unbalanced: ${opens} /* vs ${closes} */`);
  let depth = 0;
  for (const ch of code) { if (ch === '{') depth++; else if (ch === '}') depth--; need(depth >= 0, 'unbalanced }'); }
  need(depth === 0, 'unbalanced braces in CSS');
  return 'parse-safe';
});
check('css-budget', () => {
  const raw = Buffer.byteLength(css), gz = gzipSync(Buffer.from(css)).length;
  need(raw < 12000 && gz < 3500, `view-transition.css grew beyond budget: raw=${raw} gzip=${gz}`);
  return `raw ${raw} B, gzip ${gz} B`;
});

// ── 7. Real production output (optional --site) ────────────────────────
if (SITE) {
  check('site-built-vt-css-intact', () => {
    const cssDir = path.join(SITE, 'css');
    const name = readdirSync(cssDir).find((n) => /^view-transition\.[0-9a-f]+\.css$/.test(n));
    need(name, 'built view-transition.<hash>.css not found under site/css');
    const built = readFileSync(path.join(cssDir, name), 'utf8');
    need(/@view-transition\s*\{[^}]*navigation\s*:\s*auto/.test(built), '@view-transition was stripped from the built CSS');
    need(built.includes('il-page-enter') && built.includes('il-reader-enter'), 'built CSS missing new keyframes');
    need(built.includes('/*'), 'built view-transition.css looks minified (comments gone) — minify pipeline regression');
    return `${name} (${Buffer.byteLength(built)} B, raw preserved)`;
  });
  const fresh = ['index.html', 'courses/index.html', 'courses/time-series-analysis/index.html', 'courses/time-series-analysis/lesson-01/index.html', 'search/index.html', 'about/index.html', 'projects/index.html', 'library/index.html', 'posts/index.html'];
  check('site-fresh-pages-link-vt', () => {
    for (const rel of fresh) {
      const p = path.join(SITE, rel);
      need(existsSync(p), 'missing built page ' + rel);
      const html = readFileSync(p, 'utf8');
      need(/view-transition\.[0-9a-f]+\.css/.test(html), rel + ' does not link view-transition css');
    }
    return `${fresh.length} fresh pages link the fingerprint CSS`;
  });
  check('site-reader-class', () => {
    let readerPages = 0, missing = [], nonReaderWithClass = [];
    const walk = (dir) => {
      for (const n of readdirSync(dir)) {
        const p = path.join(dir, n);
        const st = statSync(p);
        if (st.isDirectory()) { if (n !== 'page') walk(p); }
        else if (n === 'index.html') {
          const html = readFileSync(p, 'utf8');
          const isBook = /reader-shell[^"]*study-reader|study-reader[^"]*reader-shell/.test(html) && /<html[^>]*>/.test(html);
          const hasClass = /<html[^>]*class=(?:"[^"]*\bil-reader\b[^"]*"|il-reader[\s>])/.test(html);
          if (isBook) { readerPages++; if (!hasClass) missing.push(path.relative(SITE, p)); }
          else if (hasClass) nonReaderWithClass.push(path.relative(SITE, p));
        }
      }
    };
    walk(SITE);
    need(readerPages >= 17, 'expected at least 17 book-chapter pages, found ' + readerPages);
    need(missing.length === 0, 'reader pages missing html.il-reader: ' + missing.slice(0, 5).join(', '));
    need(nonReaderWithClass.length === 0, 'non-reader pages got html.il-reader: ' + nonReaderWithClass.slice(0, 5).join(', '));
    return `${readerPages} reader pages have html.il-reader; 0 false positives`;
  });
  check('site-legacy-page-opt-out', () => {
    const legacyHtml = path.join(SITE, 'courses/regression-analysis/toolbox/index.html');
    need(existsSync(legacyHtml), 'legacy toolbox page not found');
    const html = readFileSync(legacyHtml, 'utf8');
    const m = html.match(/study-finish\.[0-9a-f]+\.css/);
    need(m, 'legacy page does not link study-finish bundle');
    const built = readFileSync(path.join(SITE, 'bell', m[0]), 'utf8');
    need(/@view-transition\s*\{\s*navigation\s*:\s*none\s*\}/.test(built), 'legacy bundle lost @view-transition navigation:none');
    return 'toolbox page still opts out via study-finish bundle';
  });
  check('site-no-new-motion-js', () => {
    const html = readFileSync(path.join(SITE, 'index.html'), 'utf8');
    need(!/page-motion\.js|view-transition\.js/.test(html), 'built home references a motion JS file');
    need(!existsSync(path.join(SITE, 'js', 'page-motion.js')) && !existsSync(path.join(SITE, 'js', 'view-transition.js')), 'motion JS artifact exists in site/js');
    return 'no added JS request on fresh pages';
  });
}

console.log(`\n${pass}/${pass + fail} motion checks passed${fail ? ' — FAILED: ' + failures.join(', ') : ''}`);
process.exit(fail ? 1 : 0);
