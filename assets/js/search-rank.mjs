// 站内搜索、搜索页和读本内搜索共用的匹配规则。
// 中文先按词切分；运行环境没有分词器时退到汉字二元组。匹配永远按字面处理。
export const normalizeQuery = (text) => String(text ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
const han = /\p{Script=Han}/u;
const separator = /[\s\p{P}\p{S}]+/u;
const separators = /[\s\p{P}\p{S}]+/gu;
const compactCode = (text) => text.replace(/[^a-z0-9]/g, '');
const courseCode = (text) => /^[a-z0-9 .-]+$/.test(text) && (text.match(/\d/g) ?? []).length >= 2;
const stopWords = new Set(['的', '了', '是', '在', '和', '与', '及', '中', '为', '或', '对', '把', '被', '等', '之', '其', '而', '于', '就', '都', '也', '很', '将', '到', '从', '可', '以', '这', '那']);
const segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
    : null;

function unique(items) {
    return [...new Set(items.filter(Boolean))];
}

function chineseTerms(chunk) {
    if (segmenter) {
        const parts = Array.from(segmenter.segment(chunk), (part) => normalizeQuery(part.segment))
            .filter((part) => part && !separator.test(part) && (han.test(part) || /[a-z0-9]/i.test(part)));
        // 词典会把“二乘”“三体”切成两个单字；相邻单字合回去，不能把逐字散查冒充词项。
        const merged = [];
        let singles = '';
        for (const part of parts) {
            if (part.length === 1 && han.test(part)) {
                singles += part;
            } else {
                if (singles) merged.push(singles);
                singles = '';
                merged.push(part);
            }
        }
        if (singles) merged.push(singles);
        return merged;
    }
    if (chunk.length < 2) return [chunk];
    return Array.from({ length: chunk.length - 1 }, (_, i) => chunk.slice(i, i + 2));
}

// 查询解析结果也是界面高亮的唯一词项来源；不把空格当成一个整词去比正文。
export function analyzeQuery(text) {
    const normalized = normalizeQuery(text);
    const chunks = normalized.split(separators).filter(Boolean);
    let terms = [];
    for (const chunk of chunks) {
        if (han.test(chunk)) terms.push(...chineseTerms(chunk));
        else terms.push(chunk);
    }
    terms = unique(terms);
    if (terms.length > 1) {
        const meaningful = terms.filter((term) => !(term.length === 1 && stopWords.has(term)));
        if (meaningful.length) terms = meaningful;
    }
    if (!terms.length) terms = unique(chunks);
    return {
        normalized,
        phrase: normalized.replace(separators, ''),
        chunks,
        terms,
    };
}

function canonicalKey(page) {
    return page.permalink || page.url || `missing:${page.title || ''}`;
}

function mergePages(data) {
    const merged = new Map();
    for (const raw of data ?? []) {
        if (!raw || typeof raw !== 'object') continue;
        const key = canonicalKey(raw);
        const current = merged.get(key);
        if (!current) {
            merged.set(key, {
                ...raw,
                tags: Array.isArray(raw.tags) ? [...raw.tags] : raw.tags,
                keywords: Array.isArray(raw.keywords) ? [...raw.keywords] : raw.keywords,
            });
            continue;
        }
        const next = { ...current, ...raw };
        for (const field of ['title', 'permalink', 'url', 'scope', 'section', 'code', 'summary']) {
            next[field] = current[field] ?? raw[field];
        }
        next.content = unique([current.content, raw.content].map((value) => String(value ?? '').trim())).join(' ');
        next.headings = unique([current.headings, raw.headings].map((value) => Array.isArray(value) ? value.join(' ') : String(value ?? '')).filter(Boolean)).join(' ');
        next.tags = unique([...(Array.isArray(current.tags) ? current.tags : []), ...(Array.isArray(raw.tags) ? raw.tags : [])]);
        next.keywords = unique([...(Array.isArray(current.keywords) ? current.keywords : []), ...(Array.isArray(raw.keywords) ? raw.keywords : [])]);
        next.scope = next.scope || (String(next.permalink || '').includes('/courses/') ? 'courses' : '');
        merged.set(key, next);
    }
    return [...merged.values()];
}

function makeEntry(page) {
    const title = normalizeQuery(page.title);
    const normList = (items) => (Array.isArray(items) ? items : [items]).map(normalizeQuery).filter(Boolean);
    const words = normList(page.keywords);
    const tags = normList(page.tags);
    const headings = normalizeQuery(Array.isArray(page.headings) ? page.headings.join(' ') : page.headings);
    const code = normalizeQuery(page.code);
    const text = normalizeQuery([page.summary, page.content].filter(Boolean).join(' '));
    return {
        page,
        title,
        titleParts: title.split(' · '),
        code,
        words,
        headings,
        tags,
        text,
        all: [title, code, words.join(' '), headings, tags.join(' '), text].join(' '),
    };
}

function countOccurrences(haystack, needle) {
    if (!needle || !haystack) return 0;
    let count = 0;
    let at = 0;
    while ((at = haystack.indexOf(needle, at)) >= 0) {
        count++;
        at += needle.length;
    }
    return count;
}

function scoreEntry(entry, query, coverage) {
    const { normalized, phrase, terms } = query;
    let score = coverage * 1000;
    if (entry.title === normalized) score += 10000;
    if (entry.titleParts.includes(normalized)) score += 9400;
    if (entry.titleParts.includes(phrase)) score += 9000;
    if (entry.title.startsWith(normalized)) score += 7200;
    if (entry.title.includes(normalized)) score += 6800;
    if (phrase && entry.title.includes(phrase)) score += 6200;
    if (entry.code === normalized) score += 9600;
    const compact = courseCode(normalized) ? compactCode(normalized) : '';
    if (compact && entry.code && compactCode(entry.code) === compact) score += 9500;
    if (entry.words.includes(phrase) || entry.words.includes(normalized)) score += 8400;
    if (entry.words.some((word) => word.includes(phrase))) score += 7600;
    if (entry.headings.includes(phrase) || entry.headings.includes(normalized)) score += 5400;
    if (entry.tags.includes(phrase) || entry.tags.includes(normalized)) score += 5200;
    const occurrences = countOccurrences(entry.text, phrase) || countOccurrences(entry.text, normalized);
    if (occurrences) score += 3500 + Math.min(occurrences, 8) * 75;
    for (const term of terms) {
        if (entry.title.includes(term)) score += 180;
        if (entry.headings.includes(term)) score += 80;
        if (entry.words.some((word) => word.includes(term))) score += 110;
        if (entry.text.includes(term)) score += 35;
    }
    return score;
}

function makeSnippets(entry, query, limit = 2) {
    const source = String(entry.page.content || entry.page.summary || '').replace(/\s+/g, ' ').trim();
    if (!source) return [];
    const display = entry.page.content ? source : source;
    const hay = normalizeQuery(display);
    const terms = query.terms.length ? query.terms : [query.normalized];
    const windows = [];
    for (const term of terms) {
        let at = 0;
        let seen = 0;
        while (seen < 4 && (at = hay.indexOf(term, at)) >= 0) {
            windows.push({ at, term });
            at += Math.max(1, term.length);
            seen++;
        }
    }
    if (!windows.length) {
        const excerpt = display.length > 132 ? display.slice(0, 132).trim() + '…' : display;
        return [excerpt];
    }
    const spans = windows.map(({ at }) => {
        let start = Math.max(0, at - 54);
        const sentence = Math.max(
            display.lastIndexOf('。', at - 1),
            display.lastIndexOf('！', at - 1),
            display.lastIndexOf('？', at - 1),
            display.lastIndexOf('；', at - 1),
        );
        if (sentence >= start && sentence < at) start = sentence + 1;
        const end = Math.min(display.length, at + 128);
        const visible = normalizeQuery(display.slice(start, end));
        return {
            start,
            end,
            coverage: terms.filter((term) => visible.includes(term)).length,
            phrase: query.phrase.length > 1 && visible.replace(separators, '').includes(query.phrase),
            hits: terms.reduce((sum, term) => sum + countOccurrences(visible, term), 0),
        };
    }).sort((a, b) => b.coverage - a.coverage || Number(b.phrase) - Number(a.phrase) || b.hits - a.hits || a.start - b.start);
    const chosen = [];
    for (const span of spans) {
        if (chosen.some((item) => span.start < item.end && span.end > item.start)) continue;
        chosen.push(span);
        if (chosen.length === limit) break;
    }
    chosen.sort((a, b) => a.start - b.start);
    return chosen.map(({ start, end }) =>
        (start > 0 ? '…' : '') + display.slice(start, end).trim() + (end < display.length ? '…' : ''));
}

function findExact(entries, query) {
    if (!query.normalized) return [];
    const hits = [];
    for (const entry of entries) {
        let matched = 0;
        for (const term of query.terms) if (entry.all.includes(term)) matched++;
        const coverage = query.terms.length ? matched / query.terms.length : 0;
        if (!matched && !(query.phrase && entry.all.includes(query.phrase))) continue;
        const effective = query.terms.length ? coverage : 1;
        hits.push({
            page: entry.page,
            score: scoreEntry(entry, query, effective),
            coverage: effective,
            snippets: makeSnippets(entry, query),
        });
    }
    hits.sort((a, b) => b.coverage - a.coverage || b.score - a.score ||
        String(a.page.title || '').localeCompare(String(b.page.title || ''), 'zh-CN'));
    return hits.slice(0, 20);
}

export function createSearchEngine(data, Fuse) {
    const pages = mergePages(data);
    const entries = pages.map(makeEntry);
    let fuzzy;

    function searchDetailed(text) {
        const query = analyzeQuery(text);
        if (!query.normalized) return [];
        let hits = findExact(entries, query);
        if (hits.length) return hits;
        if (!Fuse || han.test(query.normalized) || query.normalized.length < 3) return [];
        fuzzy ??= new Fuse(pages, {
            ignoreLocation: true,
            threshold: 0.3,
            keys: [{ name: 'title', weight: 3 }, { name: 'code', weight: 2 }, 'keywords'],
        });
        hits = fuzzy.search(query.normalized, { limit: 20 }).map((hit, index) => {
            const entry = makeEntry(hit.item);
            return {
                page: hit.item,
                score: -index,
                coverage: 0,
                snippets: makeSnippets(entry, query),
            };
        });
        return hits;
    }

    function search(text) {
        return searchDetailed(text).map((hit) => ({
            ...hit.page,
            snippet: hit.snippets[0] || hit.page.snippet || '',
        }));
    }

    return { search, searchDetailed };
}

export function createSearch(data, Fuse) {
    return createSearchEngine(data, Fuse).search;
}

export function maySearchReader(text) {
    return /\p{Script=Han}{3}/u.test(normalizeQuery(text));
}

// 读本内搜索入口仍按原阈值决定是否提示“输入更多字”；全站合并排序不由它决定。
export function shouldLoadReader(text) {
    const query = normalizeQuery(text);
    return maySearchReader(query) || /[a-z]{3}/i.test(query);
}

// 读本内搜索沿用同一个多词规则与摘录生成，不加载 Fuse 做中文模糊扩召回。
export function findReaderPages(data, text) {
    return createSearchEngine(data, null).search(text).slice(0, 20);
}

// 失败后清掉缓存，让后一次输入有机会重取索引。
export function indexLoader(url) {
    let pending;
    return () => {
        pending ??= fetch(url).then((response) => {
            if (!response.ok) throw new Error(String(response.status));
            return response.json();
        }).catch((error) => {
            pending = undefined;
            throw error;
        });
        return pending;
    };
}
