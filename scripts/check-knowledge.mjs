#!/usr/bin/env node
// Post-build gate for the personal knowledge base (blocking; CI / push-blog /
// admin check panel). It proves the public output follows the committed
// confirmed-note snapshots: library/note pages exist, inline links occur only
// at generated placements (at most one per concept per chapter), removed
// entries leave no links/cards behind, and every inline target exists.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { check, ROOT } from '../tools/knowledge/kb.mjs';
import { injectReferences } from '../tools/knowledge/gen-links.mjs';

const root = ROOT;
const publicDir = resolve(process.argv[2] || join(root, 'public'));
const cacheDir = join(root, '.cache/knowledge');
const errors = [];
const notes = [];
if (!existsSync(publicDir)) {
  console.error(`✗ 找不到构建产物 ${publicDir}，先运行构建（hugo --minify --gc --cleanDestinationDir）`);
  process.exit(1);
}
const kb = await check(root);
for (const e of kb.errors) errors.push(`[${e.code}] ${e.message}`);
for (const w of kb.warnings) notes.push(w.message);
const concepts = JSON.parse(readFileSync(join(root, 'data/concepts.json'), 'utf8'));
const notebooks = JSON.parse(readFileSync(join(root, 'data/notebook.json'), 'utf8'));
const active = new Set(concepts.map(c => c.id));

let report = null;
try { report = JSON.parse(readFileSync(join(cacheDir, 'placements.json'), 'utf8')); }
catch { errors.push('缺少 .cache/knowledge/placements.json；请先运行 node scripts/prepare-knowledge.mjs'); }
if (report) {
  const cachedIds = JSON.stringify(report.conceptIds || []);
  const activeIds = JSON.stringify([...active].sort());
  if (cachedIds !== activeIds) errors.push('知识引用缓存与 data/concepts.json 不一致（可能过期）；请运行 node scripts/prepare-knowledge.mjs');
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
const pages = htmlFiles(publicDir).map(p => ({ path: p, rel: p.slice(publicDir.length + 1).replaceAll('\\', '/') }));
const htmlOf = p => readFileSync(p.path, 'utf8');
const pagesByRel = new Map(pages.map(p => [p.rel, p]));

// 1. Every active concept has its generated library + note pages.
for (const c of concepts) {
  if (!pagesByRel.has(`library/${c.id}/index.html`)) errors.push(`缺少知识词条页：/library/${c.id}/`);
  if (!pagesByRel.has(`notes/${c.note}/index.html`)) errors.push(`缺少已确认笔记页：/notes/${c.note}/`);
  else {
    const html = htmlOf(pagesByRel.get(`notes/${c.note}/index.html`));
    if (!new RegExp(`id=(?:"${c.anchor}"|${c.anchor}(?=[\\s>]))`).test(html)) errors.push(`笔记 ${c.note} 缺少稳定锚点 #${c.anchor}`);
  }
}
if (!concepts.length && pagesByRel.has('library/index.html')) {
  const html = htmlOf(pagesByRel.get('library/index.html'));
  if (/kb-shelf|data-concept/.test(html)) errors.push('空知识库仍渲染了词条列表；可能存在旧的生成页面');
}
if (!notebooks.length && pagesByRel.has('notes/index.html')) {
  const html = htmlOf(pagesByRel.get('notes/index.html'));
  if (/study-block|data-concept/.test(html)) errors.push('无确认笔记时 /notes/ 仍出现笔记/词条内容');
}

// 2. Verify the generated chapter cache is fresh relative to raw source + concepts.
const chapterExpectations = new Map(); // public rel path -> Set(expected concept ids)
if (report) {
  for (const [key, info] of Object.entries(report.chapters || {})) {
    const rawPath = join(root, 'course-chapters', `${key}.md`);
    if (!existsSync(rawPath)) { errors.push(`知识引用缓存含不存在的章节：${key}`); continue; }
    const raw = readFileSync(rawPath, 'utf8');
    const sha = createHash('sha256').update(raw).digest('hex');
    if (info.rawSha256 !== sha) { errors.push(`知识引用缓存与章节 ${key} 不一致（过期），请重新运行 prepare-knowledge`); continue; }
    const generated = injectReferences(raw, concepts);
    const expected = generated.placements.map(p => p.id).sort();
    const reported = (info.placements || []).map(p => p.id).sort();
    if (JSON.stringify(expected) !== JSON.stringify(reported)) errors.push(`知识引用报告与当前算法不一致：${key}；请重新运行 prepare-knowledge`);
    const cachePath = join(cacheDir, 'chapters', `${key}.md`);
    if (generated.placements.length) {
      if (!existsSync(cachePath)) errors.push(`缺少生成的带引用章节：${key}`);
      else if (readFileSync(cachePath, 'utf8') !== generated.text) errors.push(`生成的带引用章节已过期：${key}`);
    }
    const [reader, slug] = key.split('/');
    const readerAttr = new RegExp(`data-reader-id=(?:"${reader}"|${reader}(?=[\\s>]))`);
    const match = pages.find(p => (p.rel.startsWith('courses/') && p.rel.endsWith(`/${slug}/index.html`)) && readerAttr.test(htmlOf(p)));
    if (match) chapterExpectations.set(match.rel, new Set(reported));
  }
}

// 3. Scan all course pages for inline links/templates. Reader pages must match
// the generated placement set exactly; no stale or unknown concept may remain.
let totalInline = 0;
const publicReaderPages = pages.filter(p => p.rel.startsWith('courses/') && /id=(?:"study-text"|study-text(?=[\s>]))/.test(htmlOf(p)));
for (const page of pages.filter(p => p.rel.startsWith('courses/'))) {
  const html = htmlOf(page);
  const anchors = [...html.matchAll(/<a\b[^>]*class=(?:"[^"]*\bconcept-inline\b[^"]*"|concept-inline)[^>]*>/g)].map(m => {
    const tag = m[0];
    const dm = tag.match(/data-concept=(?:"([^"]+)"|([^\s>]+))/);
    return dm ? (dm[1] || dm[2]) : '';
  });
  totalInline += anchors.length;
  const counts = new Map();
  for (const id of anchors) counts.set(id, (counts.get(id) || 0) + 1);
  for (const [id, n] of counts) {
    if (!active.has(id)) errors.push(`${page.rel}: 存在未确认/已移除词条的内联链接 ${id}`);
    if (n > 1) errors.push(`${page.rel}: 词条 ${id} 在同一章内被链接 ${n} 次（应至多 1 次）`);
  }
  if (page.rel.startsWith('courses/') && !pagesByRel.get(page.rel)?.rel.includes('/tags/')) {
    const templates = [...html.matchAll(/data-concept-template=(?:"([^"]+)"|([^\s>]+))/g)].map(m => m[1] || m[2]);
    for (const id of templates) if (!active.has(id)) errors.push(`${page.rel}: 残留已移除词条 ${id} 的卡片模板`);
  }
  if (!active.size && (anchors.length || /conceptLookup|data-concept-template=/.test(html))) errors.push(`${page.rel}: 知识库为空时读本仍输出知识卡片/链接`);
}
for (const page of publicReaderPages) {
  const html = htmlOf(page);
  const actual = [...html.matchAll(/<a\b[^>]*class=(?:"[^"]*\bconcept-inline\b[^"]*"|concept-inline)[^>]*>/g)].map(m => {
    const dm = m[0].match(/data-concept=(?:"([^"]+)"|([^\s>]+))/);
    return dm ? (dm[1] || dm[2]) : '';
  }).sort();
  const expectedSet = chapterExpectations.get(page.rel);
  if (!expectedSet) {
    if (actual.length) errors.push(`${page.rel}: 页面未在生成报告中找到，却含内联知识链接`);
    continue;
  }
  const expected = [...expectedSet].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    errors.push(`${page.rel}: 内联知识链接与生成报告不符（期望 ${expected.join(', ') || '无'}；实际 ${actual.join(', ') || '无'}）`);
  }
}
// The number of public placements may be less than all raw chapters (drafts
// are not built). It may never exceed the generated placement count.
if (report) {
  const generatedTotal = Object.values(report.chapters || {}).reduce((n, c) => n + (c.placements || []).length, 0);
  if (totalInline > generatedTotal) errors.push(`公开内联链接数 ${totalInline} 超过生成放置数 ${generatedTotal}`);
}

if (errors.length) {
  console.error(`✗ 个人知识库校验失败（${errors.length} 项）：`);
  for (const e of [...new Set(errors)]) console.error('  - ' + e);
  process.exit(1);
}
console.log(`✓ 个人知识库一致：${notebooks.length} 篇确认笔记 / ${concepts.length} 个知识点；读本内联链接 ${totalInline} 处，页面与已确认快照和生成报告相符`);
for (const n of [...new Set(notes)]) console.log('  · ' + n);
