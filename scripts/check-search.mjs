#!/usr/bin/env node
// 用生产索引和浏览器同一份排序实现验证：全站搜索不再含已下架课程（会含知识卡片/笔记），
// 读本内搜索只覆盖已发布单元。
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { createSearch, createSearchEngine, findHighlights, findReaderPages, shouldLoadReader } from '../assets/js/search-rank.mjs';

// 排序、摘录与旧索引兼容先跑不依赖构建的测试；构建产物成立后再核对真实数据。
execFileSync(process.execPath, ['scripts/check-search-engine.mjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/check-search-fix.mjs'], { stdio: 'inherit' });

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
const mapMatch = searchHTML.match(/\bdata-books-map=(["'])(.*?)\1/);
if (!mapMatch) throw new Error('搜索页未绑定按课程分片的读本索引映射');
const bookMap = JSON.parse(mapMatch[2]);
for (const id of courseIds) {
  if (!Array.isArray(bookMap[id]) || !bookMap[id].length) throw new Error(`搜索页的读本映射缺少课程 ${id}`);
  for (const url of bookMap[id]) if (!existsSync(resourcePath(url))) throw new Error(`读本映射指向不存在的分片：${url}`);
}
if (/<link[^>]+rel=["']?preload["']?[^>]+index\.json/.test(searchHTML)) throw new Error('搜索页不应在首屏预加载 index.json');
const byPermalink = (a, b) => coursePath(a.permalink).localeCompare(coursePath(b.permalink));
const scopedBooks = [];
for (const courseId of courseIds) {
  const scopedFiles = installed.filter((name) => name.startsWith(`${courseId}-book.`));
  if (scopedFiles.length !== 1) throw new Error(`${courseId} 的读本索引应恰好 1 份，实际 ${scopedFiles.length} 份`);
  const scoped = read(out, `search/${scopedFiles[0]}`);
  const expectedScoped = books.filter((p) => coursePath(p.permalink).startsWith(`/courses/${courseId}/`)).sort(byPermalink);
  // Same records in the same canonical (permalink) order; the source shard keeps
  // the reader's teaching order (appendices may not sort after numbered lessons).
  if (JSON.stringify([...scoped].sort(byPermalink)) !== JSON.stringify(expectedScoped)) throw new Error(`${courseId} 的本读本索引与全站教材索引不一致`);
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
  if (page.content.includes('{.unnumbered}')) throw new Error('读本搜索摘录含标题排版标记 ' + page.permalink);
}
if (!shouldLoadReader('最小二乘') || shouldLoadReader('ML')) throw new Error('英文/中文正文搜索的索引加载阈值不正确');
const regressionBooks = books.filter((page) => coursePath(page.permalink).startsWith('/courses/regression-analysis/'));
const hits = findReaderPages(regressionBooks, '最小二乘');
if (![1, 2].every(n => hits.some(h => h.permalink.endsWith('/lesson-0' + n + '/'))) || hits.some((hit) => !hit.permalink.includes('/courses/regression-analysis/'))) {
  throw new Error('回归分析全文搜索没有同时命中前两课');
}
if (findReaderPages(books, 'zzqqxx').length) throw new Error('不存在的词不应命中读本搜索');
if (!findReaderPages(books, '最小 二乘').length) throw new Error('读本内搜索仍不支持空格分开的中文词');

// 首屏不再预取索引。第一次查询先取主索引 + 术语；读本全文按课程分片：
// 只要查询命中任一课程页（或没有完整命中），就并行取全部已发布课程的分片；
// 只命中标签/项目等非课程页时保持旧快路径，不取课程全文。
const basePayload = gzipSync(readFileSync(join(out, 'index.json'))).length +
  gzipSync(readFileSync(resourcePath(termsURL))).length;
const shardBytes = installed.map((name) => gzipSync(readFileSync(join(out, 'search', name))).length);
const shardMax = Math.max(...shardBytes);
const worstPayload = basePayload + shardBytes.reduce((sum, bytes) => sum + bytes, 0);
if (basePayload > 160 * 1024) throw new Error(`搜索基础首包（主索引 + 术语）${basePayload} B gzip 超出 160 KiB`);
// ITERLIGHT 2.8 publishes the complete 18-unit STAT 501 reader (plus STAT 510),
// so the measured reader shard is ~266 KiB and the two-course worst case ~459 KiB.
if (shardMax > 320 * 1024) throw new Error(`单课程读本分片 ${shardMax} B gzip 超出 320 KiB`);
if (worstPayload > 512 * 1024) throw new Error(`搜索全课程最坏合计 ${worstPayload} B gzip 超出 512 KiB`);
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

// ITERLIGHT 2.3：课程号、英文词边界、别名和摘录高亮必须用同一套匹配规则。
// 这里用正式索引（含两门读本全文）核对，不是 fixture。
const pageText = (page) => [page.title, page.summary, page.content, page.headings, (page.keywords || []).join(' '), (page.tags || []).join(' ')].filter(Boolean).join(' ');
const sameCourse = (hits, course) => hits.length > 0 && hits.every((hit) => hit.page.permalink.includes(`/courses/${course}/`));
const stat501 = fullEngine.searchDetailed('STAT 501');
if (!sameCourse(stat501, 'regression-analysis')) {
  throw new Error('STAT 501 只应返回回归分析课程：' + stat501.map((hit) => hit.page.permalink).join(' | '));
}
if (stat501.some((hit) => hit.coverage !== 1 || !findHighlights(hit.snippets.join(' '), 'STAT 501').length)) {
  throw new Error('STAT 501 的结果必须完整覆盖课程号，并在摘录里高亮真正的 STAT 501');
}
const stat510 = fullEngine.searchDetailed('STAT 510');
if (!sameCourse(stat510, 'time-series-analysis') || stat510.some((hit) => hit.coverage !== 1 || !findHighlights(hit.snippets.join(' '), 'STAT 510').length)) {
  throw new Error('STAT 510 只应返回时间序列分析课程并高亮真正的 STAT 510');
}
const statToken = fullEngine.searchDetailed('stat');
if (!statToken.length || statToken.some((hit) => !findHighlights(pageText(hit.page), 'stat').length)) {
  throw new Error('stat 只能命中整词 stat，不能拿 State/Statistics 的纯子串凑结果');
}
const methodsAlias = fullEngine.searchDetailed('Regression Methods');
if (!sameCourse(methodsAlias, 'regression-analysis')) {
  throw new Error('Regression Methods 关键词别名应指向回归分析课程');
}
const tsaAlias = fullEngine.searchDetailed('Applied Time Series Analysis');
// STAT 501 2.8 optional-topic-02 legitimately covers time series/autocorrelation,
// so a few relevant regression hits may follow. The alias must still send the
// first results to the STAT 510 reader (top 5 all TSA in the full 18-unit index).
if (!tsaAlias.length || tsaAlias.slice(0, 5).some((hit) => !hit.page.permalink.includes('/courses/time-series-analysis/'))) {
  throw new Error('Applied Time Series Analysis 关键词别名应指向时间序列分析课程');
}
const leastSquares = fullEngine.searchDetailed('最小二乘');
// With all 18 units, weighted least squares (lesson 13) and other later units
// legitimately contain the phrase as often as the lesson-1 introduction. The
// top result must stay in the regression reader and include the highlighted
// phrase; lesson-01 must still get a complete, highlighted hit.
const leastSquaresL01 = leastSquares.find((hit) => hit.page.permalink.endsWith('/courses/regression-analysis/lesson-01/'));
if (!leastSquares[0]?.page.permalink.includes('/courses/regression-analysis/') ||
    !findHighlights(leastSquares[0].snippets.join(' '), '最小二乘').length ||
    !leastSquaresL01?.snippets.length || !findHighlights(leastSquaresL01.snippets.join(' '), '最小二乘').length) {
  throw new Error('最小二乘应命中回归分析读本并高亮短语，且保留第 1 课的完整命中：' + (leastSquares[0]?.page.permalink || '无结果'));
}
const autocorrelation = fullEngine.searchDetailed('自相关函数');
if (!autocorrelation[0]?.page.permalink.includes('/courses/time-series-analysis/') ||
    autocorrelation.some((hit) => hit.page.permalink.includes('/courses/regression-analysis/') &&
        !hit.page.permalink.includes('/courses/regression-analysis/optional-topic-02/'))) {
  throw new Error('自相关函数应以时间序列分析课程排第一，且 STAT 501 只允许其专题2 的相关命中：' + autocorrelation.map((hit) => hit.page.permalink).join(' | '));
}
console.log(`✓ 2.3 课程号/边界/别名/高亮 · STAT 501=${stat501.length} 条全在回归分析，STAT 510=${stat510.length} 条全在时间序列分析，stat=${statToken.length} 条整词`);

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
console.log(`▸ 搜索基础首包 ${(basePayload / 1024).toFixed(1)} KiB gzip；单课程分片最大 ${(shardMax / 1024).toFixed(1)} KiB；全课程最坏 ${(worstPayload / 1024).toFixed(1)} KiB gzip；长文尾部 ${fullMain.filter((page) => page.tail).length} 份按需取`);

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

// ---------------------------------------------------------------------------
// 运行时回归：直接执行构建出的 search.<hash>.js（含 Fuse 与 fastsearch），
// 用最小 DOM 桩在 Node 里重放真实查询。静态索引检查发现不了“主索引已有完整
// 命中就不再取另一门课分片”这类加载策略回归，所以这里必须跑真实运行时：
// Cochrane-Orcutt 在 all/courses 范围下都要同时返回回归专题 2 与 TS 第 8 课；
// 只命中标签/项目时不额外拉课程全文分片。DOM 桩只实现 fastsearch.js 用到
// 的那部分 API，避免给校验引入 jsdom / Playwright 依赖。

class RuntimeNode {
    constructor(tag = '#text', text = '') {
        this.tagName = String(tag).toUpperCase();
        this.children = [];
        this.parentNode = null;
        this.attributes = new Map();
        this.dataset = {};
        this.listeners = new Map();
        this.className = '';
        this.id = '';
        this.href = '';
        this.value = '';
        this.maxLength = 0;
        this.hidden = false;
        this.disabled = false;
        this._text = text;
        this.isFragment = tag === '#fragment';
    }
    get textContent() { return this._text + this.children.map((child) => child.textContent).join(''); }
    set textContent(value) { this._text = String(value ?? ''); this.children = []; }
    get childElementCount() { return this.children.filter((child) => child.tagName !== '#TEXT').length; }
    append(...nodes) { for (const node of nodes) this._insert(node); }
    _insert(node) {
        if (node == null) return;
        if (typeof node === 'string') {
            const text = new RuntimeNode('#text', node);
            text.parentNode = this;
            this.children.push(text);
            return;
        }
        if (node.isFragment) {
            for (const child of [...node.children]) this._insert(child);
            node.children = [];
            return;
        }
        if (node.parentNode) node.remove();
        node.parentNode = this;
        this.children.push(node);
    }
    remove() {
        if (!this.parentNode) return;
        const at = this.parentNode.children.indexOf(this);
        if (at >= 0) this.parentNode.children.splice(at, 1);
        this.parentNode = null;
    }
    _siblings(nodes, offset) {
        if (!this.parentNode) return;
        const parent = this.parentNode;
        let at = parent.children.indexOf(this) + offset;
        for (const raw of nodes) {
            for (const item of (raw?.isFragment ? [...raw.children] : [raw])) {
                if (item == null) continue;
                const node = typeof item === 'string' ? new RuntimeNode('#text', item) : item;
                if (node.parentNode) node.remove();
                node.parentNode = parent;
                parent.children.splice(at++, 0, node);
            }
        }
    }
    before(...nodes) { this._siblings(nodes, 0); }
    after(...nodes) { this._siblings(nodes, 1); }
    replaceChildren(...nodes) {
        for (const child of this.children) child.parentNode = null;
        this.children = [];
        this._text = '';
        this.append(...nodes);
    }
    setAttribute(name, value) {
        this.attributes.set(name, String(value));
        if (name === 'href') this.href = String(value);
        if (name === 'class') this.className = String(value);
        if (name === 'id') this.id = String(value);
    }
    getAttribute(name) {
        if (this.attributes.has(name)) return this.attributes.get(name);
        return name === 'href' && this.href ? this.href : null;
    }
    removeAttribute(name) { this.attributes.delete(name); }
    addEventListener(type, fn) {
        if (!this.listeners.has(type)) this.listeners.set(type, []);
        this.listeners.get(type).push(fn);
    }
    matches(selector) {
        if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
        if (selector.startsWith('#')) return this.id === selector.slice(1);
        if (selector.startsWith('[')) {
            const match = selector.match(/^\[([^=\]]+)(?:=["']?([^"'\]]*)["']?)?\]$/);
            return Boolean(match && this.attributes.has(match[1]) && (match[2] === undefined || this.attributes.get(match[1]) === match[2]));
        }
        return this.tagName === selector.toUpperCase();
    }
    querySelectorAll(selector) {
        const out = [];
        const walk = (node) => {
            for (const child of node.children) {
                if (child.tagName !== '#TEXT' && child.matches(selector)) out.push(child);
                walk(child);
            }
        };
        walk(this);
        return out;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    contains(node) {
        for (let at = node; at; at = at.parentNode) if (at === this) return true;
        return false;
    }
    focus() {}
    scrollIntoView() {}
}

class RuntimeSelect extends RuntimeNode {
    constructor() {
        super('select');
        this.options = [];
        this._value = '';
    }
    add(option) { this.options.push(option); }
    get selectedIndex() { return this.options.findIndex((option) => String(option.value) === String(this._value)); }
    get value() { return this._value; }
    set value(value) {
        this._value = (this.options || []).some((option) => String(option.value) === String(value)) ? String(value) : '';
    }
}

class RuntimeDocument {
    constructor(dataset) {
        this.activeElement = null;
        this.configElement = new RuntimeNode('script');
        this.configElement.dataset = dataset;
        this.box = new RuntimeNode('div');
        this.box.id = 'searchbox';
        this.input = new RuntimeNode('input');
        this.input.maxLength = 64;
        this.list = new RuntimeNode('ul');
        this.list.id = 'searchResults';
        this.box.append(this.input, this.list);
    }
    querySelector(selector) {
        if (selector === '[data-search-index]') return this.configElement;
        return null;
    }
    getElementById(id) { return id === 'searchbox' ? this.box : null; }
    createElement(tag) { return String(tag).toLowerCase() === 'select' ? new RuntimeSelect() : new RuntimeNode(tag); }
    createDocumentFragment() { return new RuntimeNode('#fragment'); }
}

function runtimeAttributes(tag) {
    const attributes = {};
    for (const match of tag.matchAll(/([a-z0-9-]+)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
        attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4];
    }
    return attributes;
}

function runtimeLinks(node, out = []) {
    for (const child of node.children) {
        if (child.tagName === 'A') out.push(child.href);
        runtimeLinks(child, out);
    }
    return out;
}

async function runSearchRuntime(query, scope) {
    const html = readFileSync(join(out, 'search', 'index.html'), 'utf8');
    const configTag = html.match(/<script\b[^>]*\bdata-search-index=[^>]*>/)?.[0];
    if (!configTag) throw new Error('搜索页缺少 data-search-index 脚本');
    const dataset = {};
    for (const [name, value] of Object.entries(runtimeAttributes(configTag))) {
        if (!name.startsWith('data-')) continue;
        dataset[name.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = value;
    }
    const siteBase = dataset.searchIndex.replace(/index\.json$/, '');
    const toFile = (url) => {
        const pathname = decodeURIComponent(new URL(url, 'https://local.invalid/').pathname);
        if (!pathname.startsWith(siteBase)) throw new Error('搜索资源不在站点子路径下：' + url);
        return join(out, pathname.slice(siteBase.length));
    };
    const bundleTag = [...html.matchAll(/<script\b[^>]*>/gi)]
        .map((match) => match[0])
        .find((tag) => /\/assets\/js\/search\.[0-9a-f]+\.js/.test(runtimeAttributes(tag).src || ''));
    if (!bundleTag) throw new Error('搜索页未找到 search.<hash>.js 运行时');
    const bundleFile = toFile(runtimeAttributes(bundleTag).src);
    if (!existsSync(bundleFile)) throw new Error('搜索运行时文件不存在：' + bundleFile);

    const requests = [];
    const doc = new RuntimeDocument(dataset);
    const location = new URL('http://127.0.0.1:8841' + siteBase + 'search/');
    if (query) location.searchParams.set('q', query);
    if (scope && scope !== 'all') location.searchParams.set('scope', scope);
    const sandbox = {
        document: doc,
        location,
        history: { state: undefined, replaceState() {} },
        matchMedia: () => ({ matches: false }),
        Option: class Option {
            constructor(text, value) { this.text = text; this.value = value; }
        },
        fetch: async (input) => {
            const raw = String(input);
            const url = new URL(raw, location.href);
            requests.push(url.pathname + url.search);
            const file = toFile(raw);
            if (!existsSync(file)) return { ok: false, status: 404, json: async () => ({}) };
            const text = readFileSync(file, 'utf8');
            return { ok: true, status: 200, json: async () => JSON.parse(text) };
        },
        URL,
        URLSearchParams,
        setTimeout,
        clearTimeout,
        console,
        queueMicrotask,
    };
    runInNewContext(readFileSync(bundleFile, 'utf8'), sandbox, { filename: bundleFile });

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
        const feedback = doc.box.querySelector('[role="status"]')?.textContent || '';
        const busy = doc.list.getAttribute('aria-busy') === 'true';
        if (!busy && doc.list.dataset.mode === 'results' && feedback &&
            feedback !== dataset.loading && feedback !== dataset.quick &&
            (doc.list.childElementCount > 0 || feedback === dataset.none || feedback === dataset.indexError)) {
            return { feedback, paths: runtimeLinks(doc.list).map((href) => new URL(href).pathname), requests };
        }
        await sleep(5);
    }
    throw new Error(`运行时搜索未在 15 秒内结束：${query} (${scope})`);
}

const runtimeBookPaths = new Set(Object.values(bookMap).flat()
    .map((url) => decodeURIComponent(new URL(url, 'https://local.invalid/').pathname)));
const runtimeCombinedPath = decodeURIComponent(new URL(booksURL, 'https://local.invalid/').pathname);
const runtimeMainHits = createSearchEngine(main, Fuse).searchDetailed('Cochrane-Orcutt');
if (!runtimeMainHits.some((hit) => hit.page.permalink.endsWith('/courses/regression-analysis/optional-topic-02/')) ||
    runtimeMainHits.some((hit) => hit.page.permalink.endsWith('/courses/time-series-analysis/lesson-08/'))) {
    throw new Error('Cochrane-Orcutt 跨课程运行时用例的前提已变：主索引应只有回归专题 2、不应已有 TS 第 8 课');
}
const runtimeCases = [
    {
        name: '全站 Cochrane-Orcutt 跨课程召回',
        query: 'Cochrane-Orcutt',
        scope: 'all',
        expect: ['/courses/regression-analysis/optional-topic-02/', '/courses/time-series-analysis/lesson-08/'],
        shards: 'all',
    },
    {
        name: '课程范围 Cochrane-Orcutt 跨课程召回',
        query: 'Cochrane-Orcutt',
        scope: 'courses',
        expect: ['/courses/regression-analysis/optional-topic-02/', '/courses/time-series-analysis/lesson-08/'],
        shards: 'all',
    },
    {
        name: '课程目录命中仍排第一并取全部分片',
        query: '回归分析',
        scope: 'all',
        expect: ['/courses/regression-analysis/'],
        first: '/courses/regression-analysis/',
        shards: 'all',
    },
    {
        name: '标签/项目命中保留快路径，不拉课程全文',
        query: 'Go',
        scope: 'all',
        expect: ['/tags/go-template/', '/projects/my-blog/'],
        shards: 'none',
    },
];
for (const item of runtimeCases) {
    const result = await runSearchRuntime(item.query, item.scope);
    const requested = result.requests.map((url) => decodeURIComponent(new URL(url, 'https://local.invalid/').pathname));
    for (const expected of item.expect) {
        if (!result.paths.some((path) => path.endsWith(expected))) {
            throw new Error(`${item.name} 缺少命中：${expected}；实际：${result.paths.join(' | ')}`);
        }
    }
    if (item.first && !result.paths[0]?.endsWith(item.first)) {
        throw new Error(`${item.name} 首条不再是 ${item.first}：${result.paths[0] || '无结果'}`);
    }
    if (requested.includes(runtimeCombinedPath)) {
        throw new Error(`${item.name} 不应加载合并读本索引 textbooks-reader`);
    }
    if (item.shards === 'all') {
        for (const shard of runtimeBookPaths) {
            if (!requested.includes(shard)) throw new Error(`${item.name} 未加载课程分片：${shard}`);
        }
    } else {
        for (const shard of runtimeBookPaths) {
            if (requested.includes(shard)) throw new Error(`${item.name} 不应加载课程分片：${shard}`);
        }
    }
    console.log(`✓ 运行时 · ${item.name} · ${result.feedback} · 请求 ${requested.length} 个 JSON`);
}
