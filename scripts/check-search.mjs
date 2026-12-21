#!/usr/bin/env node
// 用生产索引和浏览器同一份排序实现验证：全站搜索不再含已下架课程（会含知识卡片/笔记），
// 读本内搜索只覆盖已发布单元。
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { createSearch, createSearchEngine, findReaderPages, shouldLoadReader } from '../assets/js/search-rank.mjs';

// 排序、摘录与旧索引兼容先跑不依赖构建的测试；构建产物成立后再核对真实数据。
execFileSync(process.execPath, ['scripts/check-search-engine.mjs'], { stdio: 'inherit' });

const [out = 'public', baseline] = process.argv.slice(2);
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const context = {};
runInNewContext(readFileSync('themes/PaperMod/assets/js/fuse.basic.min.js', 'utf8'), context);
const Fuse = context.Fuse;
const searchHTML = readFileSync(join(out, 'search', 'index.html'), 'utf8');
const booksURL = searchHTML.match(/\bdata-books-index=["']?([^"' >]+)/)?.[1];
const booksResource = booksURL?.match(/search\/textbooks-reader\.[a-f0-9]+\.json$/)?.[0];
if (!booksResource) throw new Error('搜索页未绑定教材读本索引');
if (/\bdata-reader-index=|\bdata-calculus-index=/.test(searchHTML)) {
  throw new Error('搜索页仍绑定已下架读本的索引');
}
const books = read(out, booksResource);
// The course gate also checks these URLs against the signed-off manifest.
const main = read(out, 'index.json');
const resourcePath = (url) => {
  const pathname = decodeURIComponent(new URL(url, 'https://local.invalid/').pathname);
  const at = pathname.indexOf('/search/');
  if (at < 0) throw new Error('搜索资源不在 /search/ 下：' + url);
  return join(out, ...pathname.slice(at + 1).split('/'));
};
const termsURL = searchHTML.match(/\bdata-terms-index=["']?([^"' >]+)/)?.[1];
if (!termsURL) throw new Error('搜索页未绑定术语索引');
const terms = JSON.parse(readFileSync(resourcePath(termsURL), 'utf8'));
const coursePath = (url) => url.slice(url.indexOf('/courses/'));
const courseIds = ['regression-analysis', 'time-series-analysis'];
const expectedBooks = main.filter(p => /\/courses\/(?:regression-analysis|time-series-analysis)\/(?:lesson-|optional-topic-|appendix-)[^/]+\/$/.test(p.permalink))
  .map(p => coursePath(p.permalink)).sort();
if (!Array.isArray(books) || !expectedBooks.length ||
    JSON.stringify(books.map(p => coursePath(p.permalink)).sort()) !== JSON.stringify(expectedBooks)) {
  throw new Error('读本索引与主索引中的已发布单元不一致');
}

const installed = readdirSync(join(out, 'search'))
  .filter((name) => /^(?:regression-analysis|time-series-analysis)-book\.[a-f0-9]+\.json$/.test(name));
if (installed.length !== courseIds.length) throw new Error(`已发布课程的读本索引应恰好 ${courseIds.length} 份，实际 ${installed.length} 份`);
const byPermalink = (a, b) => coursePath(a.permalink).localeCompare(coursePath(b.permalink));
const scopedBooks = [];
for (const courseId of courseIds) {
  const scopedFiles = installed.filter((name) => name.startsWith(`${courseId}-book.`));
  if (scopedFiles.length !== 1) throw new Error(`${courseId} 的读本索引应恰好 1 份，实际 ${scopedFiles.length} 份`);
  const scoped = read(out, `search/${scopedFiles[0]}`);
  const expectedScoped = books.filter((p) => coursePath(p.permalink).startsWith(`/courses/${courseId}/`)).sort(byPermalink);
  if (JSON.stringify(scoped) !== JSON.stringify(expectedScoped)) throw new Error(`${courseId} 的本读本索引与全站教材索引不一致`);
  scopedBooks.push(...scoped);
  const readerPage = readFileSync(join(out, 'courses', courseId, 'lesson-01', 'index.html'), 'utf8');
  const readerIndex = readerPage.match(/\bdata-index=["']?([^"' >]+)/)?.[1];
  if (!readerIndex?.endsWith(`/search/${scopedFiles[0]}`)) throw new Error(`${courseId} 读本正文页未绑定本读本搜索索引`);
  if (!readerPage.includes('js-reader-search')) throw new Error(`${courseId} 读本正文页没有本读本搜索入口`);
}
if (JSON.stringify(scopedBooks.sort(byPermalink)) !== JSON.stringify([...books].sort(byPermalink))) throw new Error('各读本索引之和不等于全站教材索引');

for (const page of books) {
  if (!expectedBooks.includes(coursePath(page.permalink))) {
    throw new Error('全文索引含未发布课程或页面：' + page.permalink);
  }
  const sectionLabel = coursePath(page.permalink).startsWith('/courses/time-series-analysis/') ? '时间序列分析' : '回归分析';
  if (!page.content || !page.section?.includes(sectionLabel)) throw new Error('全文索引条目缺少归属或正文：' + page.permalink);
}
if (!shouldLoadReader('最小二乘') || shouldLoadReader('ML')) throw new Error('英文/中文正文搜索的索引加载阈值不正确');
const regressionBooks = books.filter((page) => coursePath(page.permalink).startsWith('/courses/regression-analysis/'));
const hits = findReaderPages(regressionBooks, '最小二乘');
if (![1, 2].every(n => hits.some(h => h.permalink.endsWith('/lesson-0' + n + '/'))) || hits.some((hit) => !hit.permalink.includes('/courses/regression-analysis/'))) {
  throw new Error('回归分析全文搜索没有同时命中前两课');
}
if (findReaderPages(books, 'zzqqxx').length) throw new Error('不存在的词不应命中读本搜索');
if (!findReaderPages(books, '最小 二乘').length) throw new Error('读本内搜索仍不支持空格分开的中文词');

// 首包只计页面会实际取的那一份术语与读本索引；内容尾部按需另取，不混入首包预算。
const firstPayload = gzipSync(readFileSync(join(out, 'index.json'))).length +
  gzipSync(readFileSync(resourcePath(termsURL))).length +
  gzipSync(readFileSync(resourcePath(booksURL))).length;
// Two published courses (4 + 13 reader units). The reader index is fetched on
// the first search (not on page load); budget raised from 180 KiB with STAT 510
// so size regressions remain visible and gated.
if (firstPayload > 280 * 1024) throw new Error(`搜索首包 ${firstPayload} B gzip 超出 280 KiB`);
if (!main.some((page) => page.tail)) throw new Error('长文没有生成按需尾部索引');
const fullMain = JSON.parse(JSON.stringify(main));
let deepQuery = '';
let deepTarget = '';
for (const page of fullMain.filter((item) => item.tail)) {
  const tail = JSON.parse(readFileSync(resourcePath(page.tail), 'utf8'));
  if (!tail.content) throw new Error('长文尾部索引为空：' + page.permalink);
  page.content += ' ' + tail.content;
  if (deepQuery) continue;
  const visible = main.map((item) => [item.title, item.content, item.summary].filter(Boolean).join(' ')).join(' ');
  for (const match of tail.content.matchAll(/[\p{Script=Han}]{12,}/gu)) {
    const candidate = match[0].slice(0, 12);
    if (!visible.includes(candidate)) {
      deepQuery = candidate;
      deepTarget = page.permalink;
      break;
    }
  }
}
if (!deepQuery) throw new Error('没有找到可用于验证长文尾部的查询');
const baseEngine = createSearchEngine([...main, ...terms, ...books], Fuse);
const fullEngine = createSearchEngine([...fullMain, ...terms, ...books], Fuse);
if (baseEngine.searchDetailed(deepQuery)[0]?.page.permalink === deepTarget) {
  throw new Error('尚未补入长文尾部时，目标页不应已经排在第一');
}
if (fullEngine.searchDetailed(deepQuery)[0]?.page.permalink !== deepTarget) {
  throw new Error('补入长文尾部后仍没有命中对应页面：' + deepQuery);
}
for (const [query, target, label] of [
  ['最小 二乘', 'regression-analysis/lesson-01', '空格词·最小二乘'],
  ['估计 预测', 'regression-analysis/lesson-03', '空格词·估计预测'],
  ['线性 回归 假设', 'regression-analysis/lesson-04', '三词·线性回归假设'],
  ['回归 假设', 'regression-analysis/lesson-04', '两词·回归假设'],
]) {
  const hits = fullEngine.searchDetailed(query);
  // 查询可能同时完整命中另一门课或知识库词条；目标课程单元必须仍以
  // 完整覆盖进入结果并带摘录，首页排名不能以牺牲目标命中为代价。
  const top = hits[0];
  const hit = hits.find((candidate) => candidate.page.permalink.endsWith('/courses/' + target + '/'));
  if (!top || top.coverage !== 1 || !hit || hit.coverage !== 1 || !hit.snippets.length) {
    throw new Error(`${label} 未完整命中目标：${hit?.page.permalink || '无结果'}（coverage=${hit?.coverage}；top=${top?.page.permalink}，coverage=${top?.coverage}）`);
  }
  const topIsOther = !top.page.permalink.endsWith('/courses/' + target + '/');
  console.log(`✓ ${label} · ${topIsOther ? `${top.page.title} → ` : ''}${hit.page.title} · ${hit.snippets[0].slice(0, 36)}`);
}
console.log(`▸ 搜索首包 ${(firstPayload / 1024).toFixed(1)} KiB gzip；长文尾部 ${fullMain.filter((page) => page.tail).length} 份按需取`);

const oldCourses = ['6-042', '18-01sc', 'single-variable-calculus', 'machine-learning', 'data-structures-algorithms', 'linear-algebra', 'review'];
for (const id of oldCourses) {
  if (existsSync(join(out, 'courses', id))) throw new Error(`已下架课程仍可达：${id}`);
}
for (const item of main) {
  if (String(item.permalink).includes('/courses/') && !courseIds.some((id) => String(item.permalink).includes(`/courses/${id}/`))) {
    throw new Error('主搜索索引含未发布课程：' + item.permalink);
  }
}

const primary = createSearch(main, Fuse);
const old = baseline ? new Fuse(read(baseline, 'index.json'), {
  isCaseSensitive: false, shouldSort: true, location: 0, distance: 1000, threshold: 0.4,
  minMatchCharLength: 1, ignoreLocation: true,
  keys: ['title', 'permalink', 'summary', 'headings', 'tags', 'content'],
}) : null;
const cases = [
  ['STAT 501', 'regression-analysis'],
  ['回归分析', 'regression-analysis'],
  ['简单线性回归', 'regression-analysis/lesson-01'],
  ['简单线性回归模型评估', 'regression-analysis/lesson-02'],
  ['最小二乘', 'regression-analysis/lesson-01'],
  ['简单线性回归中的估计与预测', 'regression-analysis/lesson-03'],
  ['STAT 510', 'time-series-analysis'],
  ['自相关函数', 'time-series-analysis/lesson-01'],
  ['zzqqxx', null],
];
const order = (items, expected) => items.findIndex((p) => p.permalink.endsWith('/courses/' + expected + '/')) + 1;
let failed = 0;
let oldTop = 0;
let newTop = 0;
let primaryCases = 0;
for (const [query, expected] of cases) {
  const site = primary(query);
  const rank = expected ? order(site, expected) : 0;
  const before = expected && old ? order(old.search(query).map((hit) => hit.item), expected) : 0;
  if (expected) {
    primaryCases++;
    if (before && before <= 3) oldTop++;
    if (rank && rank <= 3) newTop++;
  }
  const pass = expected ? rank > 0 && rank <= 3 : site.length === 0;
  if (!pass) failed++;
  console.log(`${pass ? '✓' : '✗'} ${query} · ${expected ? '第 ' + (rank || '–') + ' 位' : site.length + ' 条'}${old && expected ? '（旧版 ' + (before || '–') + '）' : ''}`);
}
console.log(`▸ 常用查询 Top 3：${newTop}/${primaryCases}${old ? '，旧版 ' + oldTop + '/' + primaryCases : ''}`);
process.exitCode = failed ? 1 : 0;
