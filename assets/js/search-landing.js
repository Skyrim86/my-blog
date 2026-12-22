// 全站搜索落地：从 ?find=查询&hit=上下文片段 找到正文块，滚动、聚焦并标出词项。
// 不改公式、代码复制控件或脚注编号；所有文字都经 DOM 文本节点写入。
import { analyzeQuery, highlightParts, matchText, normalizeQuery } from './search-rank.mjs';

const params = new URLSearchParams(location.search);
const rawQuery = params.get('find')?.trim().slice(0, 64) || '';
if (rawQuery) {
    const query = analyzeQuery(rawQuery);
    const hit = normalizeQuery(params.get('hit') || '');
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

    if (root && query.clauses.length) {
        const candidates = [];
        for (const element of root.querySelectorAll('p, li, blockquote, td, th, h1, h2, h3, h4, h5, h6, figcaption, dt, dd, pre')) {
            if (element.closest(skip)) continue;
            const text = normalizeQuery(textOf(element));
            if (!text) continue;
            // 落地页块级判定与全站搜索共用同一套词边界、课程号与词项覆盖规则。
            const match = matchText(text, query);
            const coverage = match.coverage;
            const phrase = match.phrase;
            if (!coverage && !phrase) continue;
            let score = coverage * 10 + (phrase ? 2 : 0);
            if (hit && text.includes(hit)) score += 3;
            // 同覆盖时选更贴近命中的短块，避免一整条列表抢走段落。
            score -= Math.min(text.length, 2000) / 10000;
            candidates.push({ element, score, match });
        }
        candidates.sort((left, right) => right.score - left.score);
        const best = candidates[0];
        const target = best?.element;
        const allowWords = Boolean(best) && best.match.clauseCoverage < 1;
        if (target) {
            for (let details = target.closest('details'); details; details = details.parentElement?.closest('details')) {
                details.open = true;
            }
            const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) {
                const node = walker.currentNode;
                if (!node.parentElement || node.parentElement.closest(skip)) continue;
                nodes.push(node);
            }
            for (const node of nodes) {
                const source = node.nodeValue;
                const parts = highlightParts(source, query, allowWords);
                if (!parts.some((part) => part.mark)) continue;
                const pieces = document.createDocumentFragment();
                for (const part of parts) {
                    if (!part.text) continue;
                    if (!part.mark) {
                        pieces.append(part.text);
                        continue;
                    }
                    const mark = document.createElement('mark');
                    mark.className = 'search-landing-mark';
                    mark.textContent = part.text;
                    pieces.append(mark);
                }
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
