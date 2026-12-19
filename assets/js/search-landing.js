// 全站搜索落地：从 ?find=查询&hit=上下文片段 找到正文块，滚动、聚焦并标出词项。
// 不改公式、代码复制控件或脚注编号；所有文字都经 DOM 文本节点写入。
import { analyzeQuery, normalizeQuery } from './search-rank.mjs';

const params = new URLSearchParams(location.search);
const rawQuery = params.get('find')?.trim().slice(0, 64) || '';
if (rawQuery) {
    const query = analyzeQuery(rawQuery);
    const hit = normalizeQuery(params.get('hit') || '');
    const compact = (text) => normalizeQuery(text).replace(/[\s\p{P}\p{S}]+/gu, '');
    const roots = [
        '.post-content',
        '.reader-content',
        '.course-front',
        '.project-home',
        '.knowledge',
        '.reader-main',
        'main#main-content article',
        'main article',
        'main#main-content',
        'main',
    ];
    const root = roots.map((selector) => document.querySelector(selector)).find(Boolean);
    const skip = 'nav, aside, button, script, style, noscript, template, .katex, math, [hidden], [aria-hidden="true"]';
    const textOf = (element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let text = '';
        while (walker.nextNode()) {
            const node = walker.currentNode;
            if (!node.parentElement || node.parentElement.closest(skip)) continue;
            text += ' ' + node.nodeValue + ' ';
        }
        return text.replace(/\s+/g, ' ').trim();
    };

    if (root && query.terms.length) {
        const candidates = [];
        for (const element of root.querySelectorAll('p, li, blockquote, td, th, h1, h2, h3, h4, h5, h6, figcaption, dt, dd, pre')) {
            if (element.closest(skip)) continue;
            const text = normalizeQuery(textOf(element));
            if (!text) continue;
            const matched = query.terms.filter((term) => text.includes(term)).length;
            const coverage = matched / query.terms.length;
            const compactText = compact(text);
            const phrase = Boolean(query.phrase && compactText.includes(query.phrase));
            if (!coverage && !phrase) continue;
            let score = coverage * 10 + (phrase ? 2 : 0);
            if (hit && text.includes(hit)) score += 3;
            // 同覆盖时选更贴近命中的短块，避免一整条列表抢走段落。
            score -= Math.min(text.length, 2000) / 10000;
            candidates.push({ element, score });
        }
        candidates.sort((left, right) => right.score - left.score);
        const target = candidates[0]?.element;
        if (target) {
            for (let details = target.closest('details'); details; details = details.parentElement?.closest('details')) {
                details.open = true;
            }
            const pattern = new RegExp(
                [...new Set(query.terms)].sort((a, b) => b.length - a.length).map(escape).join('|'),
                'giu',
            );
            const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) {
                const node = walker.currentNode;
                if (!node.parentElement || node.parentElement.closest(skip)) continue;
                nodes.push(node);
            }
            for (const node of nodes) {
                const source = node.nodeValue;
                const pieces = document.createDocumentFragment();
                let at = 0;
                pattern.lastIndex = 0;
                for (const match of source.matchAll(pattern)) {
                    if (!match[0]) break;
                    if (match.index > at) pieces.append(source.slice(at, match.index));
                    const mark = document.createElement('mark');
                    mark.className = 'search-landing-mark';
                    mark.textContent = match[0];
                    pieces.append(mark);
                    at = match.index + match[0].length;
                }
                if (!at) continue;
                if (at < source.length) pieces.append(source.slice(at));
                node.replaceWith(pieces);
            }
            target.classList.add('search-landing-target');
            target.tabIndex = -1;
            requestAnimationFrame(() => {
                target.scrollIntoView({
                    block: 'center',
                    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                });
                target.focus({ preventScroll: true });
            });
            document.documentElement.dataset.searchLanding = 'matched';
        }
    }
}

function escape(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
