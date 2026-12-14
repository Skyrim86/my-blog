#!/usr/bin/env node
// 用生产索引和浏览器同一份排序实现验证常用入口。可选第二个产物目录用于旧版对照。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createSearch, findReaderPages, maySearchReader } from '../assets/js/search-rank.mjs';

const [out = 'public', baseline] = process.argv.slice(2);
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const context = {};
runInNewContext(readFileSync('themes/PaperMod/assets/js/fuse.basic.min.js', 'utf8'), context);
const Fuse = context.Fuse;
const searchHTML = readFileSync(join(out, 'search', 'index.html'), 'utf8');
const readerURL = searchHTML.match(/\bdata-reader-index=["']?([^"' >]+)/)?.[1];
const resource = readerURL?.match(/search\/6-042-reader\.[a-f0-9]+\.json$/)?.[0];
if (!resource) throw new Error('搜索页未绑定 6.042J 读本索引');
const reader = read(out, resource);
const calculusIndex = searchHTML.match(/\bdata-calculus-index=["']?[^"'> ]*?(search\/18-01sc-reader\.[a-f0-9]+\.json)/)?.[1];
if (!calculusIndex) throw new Error('搜索页未绑定微积分读本');
const calculus = read(out, calculusIndex);
for (const query of ['Cauchy Criterion', '柯西收敛准则', '逆否命题', '一致连续性']) {
    const matches = findReaderPages(calculus, query).filter(page => page.permalink.includes('#'));
    if (!matches.length) throw new Error('读本缺少小节定位 ' + query);
}
for (const page of calculus.filter(page => page.permalink.includes('#'))) {
    const [path, id] = page.permalink.split('#');
    const file = join(out, path.slice(path.indexOf('courses/')), 'index.html');
    const html = readFileSync(file, 'utf8');
    if (!html.includes('id="' + id + '"') && !html.includes('id=' + id + '>')) {
        throw new Error('微积分小节链接失效 ' + page.permalink);
    }
}
const readerHTML = readFileSync(join(out, 'courses', '6-042', '08-number-theory', 'index.html'), 'utf8');
if (readerHTML.match(/\bdata-index=["']?([^"' >]+)/)?.[1] !== readerURL || readerHTML.includes('readerSearchData')) {
    throw new Error('搜索页与读本应使用同一份独立索引');
}
const primary = createSearch(read(out, 'index.json'), Fuse);
const old = baseline ? new Fuse(read(baseline, 'index.json'), {
    isCaseSensitive: false, shouldSort: true, location: 0, distance: 1000, threshold: 0.4,
    minMatchCharLength: 1, ignoreLocation: true,
    keys: ['title', 'permalink', 'summary', 'headings', 'tags', 'content'],
}) : null;

const cases = [
    ['数据结构', 'data-structures-algorithms'],
    ['数据结构与算法', 'data-structures-algorithms'],
    ['6.006', 'data-structures-algorithms/mit-6-006'],
    ['MIT 6.006', 'data-structures-algorithms/mit-6-006'],
    ['CPSC223', 'data-structures-algorithms/yale-cpsc-223'],
    ['Yale CPSC 223', 'data-structures-algorithms/yale-cpsc-223'],
    ['Hello 算法', 'data-structures-algorithms'],
    ['Open Data Structures', 'data-structures-algorithms'],
    ['VisuAlgo', 'data-structures-algorithms'],
    ['代码随想录', 'data-structures-algorithms'],
    ['CS 229', 'machine-learning'],
    ['CS224N', 'natural-language-processing'],
    ['CS336', 'modern-llms'],
    ['18.06SC', 'linear-algebra'],
    ['Interactive Linear Algebra', 'linear-algebra'],
    ['Stanford CS144', 'computer-networks'],
    ['OSTEP 中文阅读', 'operating-systems'],
    ['6.042J', 'discrete-mathematics'],
    ['Mathematics for Computer Science', 'discrete-mathematics'],
    ['MIT 6.042J 中文翻译', '6-042'],
    ['CS 61C', 'computer-organization'],
    ['STAT 501', 'regression-analysis'],
    ['BDA', 'bayesian-statistics'],
    ['Convex Optimization', 'mathematical-optimization'],
    ['归纳法', '6-042/05-induction'],
    ['数论与模运算', '6-042/08-number-theory'],
    ['中国剩余定理', '6-042/08-number-theory', true],
    ['同余于两个互素模数', '6-042/08-number-theory', true],
    ['玻璃鲸鱼谱系', null],
    ['zzqqxx', null],
];
const order = (items, expected) => items.findIndex((p) => p.permalink.endsWith('/courses/' + expected + '/')) + 1;
let failed = 0;
let oldTop = 0;
let newTop = 0;
let primaryCases = 0;
for (const [query, expected, fallback] of cases) {
    const site = primary(query);
    const didFallback = !site.length && maySearchReader(query);
    const found = didFallback ? findReaderPages(reader, query) : site;
    const rank = expected ? order(found, expected) : 0;
    const before = expected && old ? order(old.search(query).map((hit) => hit.item), expected) : 0;
    if (expected && !fallback) {
        primaryCases++;
        if (before && before <= 3) oldTop++;
        if (rank && rank <= 3) newTop++;
    }
    const pass = expected ? rank > 0 && rank <= 3 && (!fallback || didFallback) : found.length === 0;
    if (!pass) failed++;
    console.log(`${pass ? '✓' : '✗'} ${query} · ${expected ? '第 ' + (rank || '–') + ' 位' : found.length + ' 条'}${old && expected ? '（旧版 ' + (before || '–') + '）' : ''}${fallback ? ' · 读本正文' : ''}`);
}
if (primary('数据结构')[0]?.permalink.endsWith('/courses/data-structures-algorithms/') !== true) {
    console.error('✗ 类目名应将课程总览排在课程选项前面');
    failed++;
}
console.log(`▸ 常用查询 Top 3：${newTop}/${primaryCases}${old ? '，旧版 ' + oldTop + '/' + primaryCases : ''}`);
process.exitCode = failed ? 1 : 0;
