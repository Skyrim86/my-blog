// 站内搜索、搜索页和读本内搜索共用的匹配规则。
// 中文按词/短语匹配（没有分词器时退到汉字二元组）；英文按词边界匹配，
// 只有长度和覆盖度都够的单词前缀才允许扩展，拼写模糊仍在精确结果为空时交给 Fuse。
// 课程号（如 STAT 501）作为原子子句处理：不拆成 stat / 501 再做宽松的“任一命中”。
export const normalizeQuery = (text) => String(text ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
const han = /\p{Script=Han}/u;
const separator = /[\s\p{P}\p{S}]+/u;
const separators = /[\s\p{P}\p{S}]+/gu;
const compactCode = (text) => text.replace(/[^a-z0-9]/g, '');
const latinToken = /[a-z0-9]+/g;
const asciiWord = /^[a-z0-9]+$/;
const stopWords = new Set(['的', '了', '是', '在', '和', '与', '及', '中', '为', '或', '对', '把', '被', '等', '之', '其', '而', '于', '就', '都', '也', '很', '将', '到', '从', '可', '以', '这', '那']);
// 整条查询就是一个课程号时才启用原子课程号规则（STAT 501 / STAT-501 / STAT501）。
const codeQuery = /^[a-z]{2,5}[\s._-]*\d{2,4}$/;
// 文本里的课程号：STAT 501、STAT-501、STAT501；两边不能再挨着字母或数字。
const codeInText = /(^|[^a-z0-9])([a-z]{2,5})[\s._-]*(\d{2,4})(?=$|[^a-z0-9])/g;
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

function clauseWords(text) {
    const words = [];
    for (const chunk of text.split(separators).filter(Boolean)) {
        if (han.test(chunk)) words.push(...chineseTerms(chunk));
        else words.push(chunk);
    }
    let result = unique(words);
    if (result.length > 1) {
        const meaningful = result.filter((word) => !(word.length === 1 && stopWords.has(word)));
        if (meaningful.length) result = meaningful;
    }
    return result;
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

    // 双引号（含弯引号）内是显式短语：先摘出来，剩余文字仍按空白/标点切词。
    const quoted = [];
    const quote = /"([^"]+)"|“([^”]+)”/g;
    let remainder = '';
    let last = 0;
    let match;
    while ((match = quote.exec(normalized))) {
        const inner = normalizeQuery(match[1] ?? match[2] ?? '');
        if (inner) quoted.push(inner);
        remainder += normalized.slice(last, match.index) + ' ';
        last = quote.lastIndex;
    }
    remainder += normalized.slice(last);

    const clauseMap = new Map();
    const addClause = (text, kind) => {
        if (!text) return;
        const key = `${kind}\u0000${text}`;
        if (clauseMap.has(key)) return;
        const clause = { text, kind };
        if (kind === 'code') clause.compact = compactCode(text);
        clause.words = kind === 'latin' ? [text] : clauseWords(text);
        clauseMap.set(key, clause);
    };
    if (!quoted.length && codeQuery.test(normalized)) {
        addClause(normalized, 'code');
    } else {
        for (const phrase of quoted) addClause(phrase, han.test(phrase) ? 'han' : 'phrase');
        for (const chunk of remainder.split(separators).filter(Boolean)) {
            if (han.test(chunk)) addClause(chunk, 'han');
            else if (asciiWord.test(chunk)) addClause(chunk, 'latin');
            else addClause(chunk, 'phrase');
        }
    }
    let clauses = [...clauseMap.values()];
    if (clauses.length > 1) {
        const meaningful = clauses.filter((clause) => !(clause.text.length === 1 && stopWords.has(clause.text)));
        if (meaningful.length) clauses = meaningful;
    }
    return {
        normalized,
        phrase: normalized.replace(separators, ''),
        chunks,
        terms,
        clauses,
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

function alnumAt(text, at) {
    return at >= 0 && at < text.length && /[a-z0-9]/.test(text[at]);
}

// 英文/数字词项只在词边界上直接出现；句点、连字符、空白、汉字都可作边界。
// needle 两端只有原本是 ASCII 字母数字的一端才要求边界，中文子串不受影响。
function countSubstring(text, needle) {
    if (!needle || !text) return 0;
    const startsWord = /[a-z0-9]/.test(needle[0]);
    const endsWord = /[a-z0-9]/.test(needle[needle.length - 1]);
    let count = 0;
    let at = 0;
    while ((at = text.indexOf(needle, at)) >= 0) {
        const end = at + needle.length;
        const leftOk = !startsWord || !alnumAt(text, at - 1);
        const rightOk = !endsWord || !alnumAt(text, end);
        if (leftOk && rightOk) count++;
        at = end;
    }
    return count;
}

// 英文词项与单词的匹配强度：整词/常见单复数记 1，有限前缀记 0.75。
// 前缀至少 5 个字母且要覆盖目标词 60% 以上，所以 stat 不会扩成 state/statistics，
// 而 regres → regression、statis → statistics 仍然可用。
function latinMatchKind(term, token) {
    if (term === token) return 1;
    // 单复数只对五个字母以上的词开放：统计缩写 stat 不应顺手吃掉 stats / state / statistics。
    if (term.length >= 5 && (token === term + 's' || token === term + 'es')) return 1;
    if (term.length > 4 && term.endsWith('s') && token === term.slice(0, -1)) return 1;
    if (term.length >= 5 && token.length > term.length && token.startsWith(term) && term.length / token.length >= 0.6) return 0.75;
    return 0;
}

function latinMatches(text, term) {
    let count = 0;
    let strength = 0;
    latinToken.lastIndex = 0;
    let match;
    while ((match = latinToken.exec(text))) {
        const kind = latinMatchKind(term, match[0]);
        if (kind) {
            count++;
            if (kind > strength) strength = kind;
        }
    }
    return { count, strength };
}

function latinRanges(text, term) {
    const ranges = [];
    latinToken.lastIndex = 0;
    let match;
    while ((match = latinToken.exec(text))) {
        if (latinMatchKind(term, match[0])) ranges.push({ start: match.index, end: match.index + match[0].length });
    }
    return ranges;
}

function scanCodes(text) {
    const found = [];
    codeInText.lastIndex = 0;
    let match;
    while ((match = codeInText.exec(text))) {
        const end = match.index + match[0].length;
        const start = match.index + match[1].length;
        found.push({ start, end, compact: match[2] + match[3] });
        codeInText.lastIndex = end;
    }
    return found;
}

function countCode(text, compact) {
    let count = 0;
    for (const hit of scanCodes(text)) if (hit.compact === compact) count++;
    return count;
}

function countClause(text, clause) {
    if (clause.kind === 'code') return countCode(text, clause.compact);
    if (clause.kind === 'latin') return latinMatches(text, clause.text).count;
    return countSubstring(text, clause.text);
}

function countTerm(text, term) {
    if (!asciiWord.test(term)) return countSubstring(text, term);
    return latinMatches(text, term).count;
}

function clauseRanges(text, clause) {
    if (clause.kind === 'code') return scanCodes(text).filter((item) => item.compact === clause.compact);
    if (clause.kind === 'latin') return latinRanges(text, clause.text);
    const ranges = [];
    const needle = clause.text;
    const startsWord = /[a-z0-9]/.test(needle[0]);
    const endsWord = /[a-z0-9]/.test(needle[needle.length - 1]);
    let at = 0;
    while ((at = text.indexOf(needle, at)) >= 0) {
        const end = at + needle.length;
        if ((!startsWord || !alnumAt(text, at - 1)) && (!endsWord || !alnumAt(text, end))) ranges.push({ start: at, end });
        at = end;
    }
    return ranges;
}

function termRanges(text, term) {
    if (!asciiWord.test(term)) return clauseRanges(text, { text: term, kind: 'phrase' });
    return latinRanges(text, term);
}

function foldDisplay(source) {
    const text = source.normalize('NFKC').toLowerCase();
    if (text.length === source.length) return { text, map: null };
    // 少数 NFKC/大小写会改变 UTF-16 长度（合字、İ 等）：逐码元记录回原文的区间。
    let folded = '';
    const starts = [];
    const ends = [];
    let at = 0;
    for (const char of source) {
        const from = at;
        at += char.length;
        const piece = char.normalize('NFKC').toLowerCase();
        for (let i = 0; i < piece.length; i++) {
            starts.push(from);
            ends.push(at);
            folded += piece[i];
        }
    }
    return { text: folded, map: { starts, ends } };
}

function mergeRanges(ranges) {
    const sorted = ranges.filter((range) => range.end > range.start).sort((a, b) => a.start - b.start || a.end - b.end);
    const merged = [];
    for (const range of sorted) {
        const last = merged[merged.length - 1];
        if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
        else merged.push({ ...range });
    }
    return merged;
}

// 高亮和匹配用同一套词边界/课程号规则；返回原文坐标，调用方只做文本节点写入。
// allowWords=false 用于整句/整短语命中的结果：标题里碰巧出现“偏自相关”不能
// 被拆成“自相关”来高亮，只有整短语才算；分词退路命中（words/partial）才打开。
export function findHighlights(text, queryOrText, allowWords = true) {
    const query = typeof queryOrText === 'string' ? analyzeQuery(queryOrText) : queryOrText;
    const source = String(text ?? '');
    if (!source || !query?.clauses?.length) return [];
    const folded = foldDisplay(source);
    const found = [];
    for (const clause of query.clauses) {
        let ranges = clauseRanges(folded.text, clause);
        if (allowWords && clause.kind !== 'code' && !ranges.length) {
            // 整词/短语没出现时才退回它切出来的词项，不能把没命中的整词悄悄高亮。
            for (const word of clause.words || []) {
                if (word === clause.text) continue;
                ranges = ranges.concat(termRanges(folded.text, word));
            }
        }
        for (const range of ranges) {
            if (folded.map) found.push({ start: folded.map.starts[range.start], end: folded.map.ends[range.end - 1] });
            else found.push(range);
        }
    }
    return mergeRanges(found);
}

export function highlightParts(text, queryOrText, allowWords = true) {
    const source = String(text ?? '');
    const parts = [];
    let at = 0;
    for (const range of findHighlights(source, queryOrText, allowWords)) {
        if (range.start > at) parts.push({ text: source.slice(at, range.start), mark: false });
        parts.push({ text: source.slice(range.start, range.end), mark: true });
        at = range.end;
    }
    if (at < source.length) parts.push({ text: source.slice(at), mark: false });
    return parts;
}

// 供落地页分块与摘录复用：同一份子句/词项判定，coverage 是实际可用的覆盖度。
export function matchText(text, queryOrText) {
    const query = typeof queryOrText === 'string' ? analyzeQuery(queryOrText) : queryOrText;
    const normalized = normalizeQuery(text);
    const clauseFlags = query.clauses.map((clause) => countClause(normalized, clause) > 0);
    const termFlags = query.terms.map((term) => countTerm(normalized, term) > 0);
    const clauseCoverage = query.clauses.length ? clauseFlags.filter(Boolean).length / query.clauses.length : 0;
    const wordCoverage = query.terms.length ? termFlags.filter(Boolean).length / query.terms.length : 0;
    const codeOk = query.clauses.every((clause, index) => clause.kind !== 'code' || clauseFlags[index]);
    const phrase = Boolean(query.phrase) && (
        countSubstring(normalized, query.phrase) > 0 ||
        (query.normalized !== query.phrase && countSubstring(normalized, query.normalized) > 0)
    );
    return {
        clauseCoverage,
        wordCoverage,
        coverage: codeOk ? Math.max(clauseCoverage, wordCoverage) : 0,
        phrase,
        codeOk,
        clauses: clauseFlags,
        terms: termFlags,
    };
}

function scoreEntry(entry, query, coverage) {
    const { normalized, phrase, terms, clauses } = query;
    const wordsText = entry.words.join(' ');
    let score = coverage * 1000;
    if (entry.title === normalized) score += 10000;
    if (entry.titleParts.includes(normalized)) score += 9400;
    if (phrase && phrase !== normalized && entry.titleParts.includes(phrase)) score += 9000;
    if (entry.title.startsWith(normalized)) score += 7200;
    if (countSubstring(entry.title, normalized)) score += 6800;
    else if (phrase && phrase !== normalized && countSubstring(entry.title, phrase)) score += 6200;

    const codeClause = clauses.find((clause) => clause.kind === 'code');
    if (codeClause) {
        if (entry.code && compactCode(entry.code) === codeClause.compact) score += 9600;
        if (countCode(entry.title, codeClause.compact)) score += 8500;
        if (countCode(wordsText, codeClause.compact)) score += 5600;
        if (countCode(entry.headings, codeClause.compact)) score += 2200;
        const codeOccurrences = countCode(entry.text, codeClause.compact);
        if (codeOccurrences) score += 1600 + Math.min(codeOccurrences, 8) * 120;
    }

    // 关键词就是索引里的别名：STAT 501 · Regression Methods、Applied Time Series Analysis 等。
    if (countSubstring(wordsText, normalized)) score += 6500;
    else if (phrase && phrase !== normalized && countSubstring(wordsText, phrase)) score += 5900;
    if (countSubstring(entry.headings, normalized) || (phrase && phrase !== normalized && countSubstring(entry.headings, phrase))) score += 1600;
    if (countSubstring(entry.tags.join(' '), normalized) || (phrase && phrase !== normalized && countSubstring(entry.tags.join(' '), phrase))) score += 2000;

    let occurrences = countSubstring(entry.text, normalized);
    if (!occurrences && phrase && phrase !== normalized) occurrences = countSubstring(entry.text, phrase);
    if (occurrences) score += 3000 + Math.min(occurrences, 20) * 120;
    else if (clauses.length > 1) {
        // 没有连续短语时，只给分散命中的子句一点加分；不能盖过真正的连续命中。
        const spread = clauses.reduce((sum, clause) => sum + Math.min(3, countClause(entry.text, clause)), 0);
        score += Math.min(spread, 9) * 120;
    }

    for (const term of terms) {
        if (countTerm(entry.title, term)) score += 180;
        if (countTerm(entry.headings, term)) score += 80;
        if (countTerm(wordsText, term)) score += 110;
        if (countTerm(entry.text, term)) score += 35;
    }
    return score;
}

function windowStarts(display, range) {
    let start = Math.max(0, range.start - 54);
    const sentence = Math.max(
        display.lastIndexOf('。', range.start - 1),
        display.lastIndexOf('！', range.start - 1),
        display.lastIndexOf('？', range.start - 1),
        display.lastIndexOf('；', range.start - 1),
    );
    if (sentence >= start && sentence < range.start) start = sentence + 1;
    return { start, end: Math.min(display.length, range.start + 128) };
}

function snippetsFrom(display, query, limit) {
    if (!display) return [];
    const ranges = findHighlights(display, query);
    if (!ranges.length) return [];
    const spans = [];
    for (const range of ranges.slice(0, 40)) {
        const { start, end } = windowStarts(display, range);
        const visible = display.slice(start, end);
        const info = matchText(visible, query);
        const hits = ranges.filter((item) => item.start >= start && item.start < end).length;
        spans.push({
            start,
            end,
            coverage: info.coverage,
            phrase: info.phrase,
            hits,
        });
    }
    spans.sort((a, b) => b.coverage - a.coverage || Number(b.phrase) - Number(a.phrase) || b.hits - a.hits || a.start - b.start);
    const chosen = [];
    for (const span of spans) {
        if (chosen.some((item) => span.start < item.end && span.end > item.start)) continue;
        if (chosen.some((item) => item.start === span.start && item.end === span.end)) continue;
        chosen.push(span);
        if (chosen.length === limit) break;
    }
    chosen.sort((a, b) => a.start - b.start);
    return chosen.map(({ start, end }) =>
        (start > 0 ? '…' : '') + display.slice(start, end).trim() + (end < display.length ? '…' : ''));
}

function makeSnippets(entry, query, limit = 2) {
    const content = String(entry.page.content || entry.page.summary || '').replace(/\s+/g, ' ').trim();
    let snippets = snippetsFrom(content, query, limit);
    if (snippets.length) return snippets;
    // 关键词命中（如 STAT 501）也要有可核对的上下文，而不是展示一段毫无关系的正文开头。
    const keyword = Array.isArray(entry.page.keywords) ? entry.page.keywords.join(' · ').trim() : '';
    snippets = snippetsFrom(keyword, query, limit);
    if (snippets.length) return snippets;
    const fallback = content || keyword;
    if (!fallback) return [];
    return [fallback.length > 132 ? fallback.slice(0, 132).trim() + '…' : fallback];
}

function evaluateClauses(entry, query) {
    const flags = query.clauses.map((clause) => countClause(entry.all, clause) > 0);
    const matched = flags.filter(Boolean).length;
    return {
        flags,
        matched,
        full: flags.length > 0 && matched === flags.length,
        coverage: flags.length ? matched / flags.length : 0,
    };
}

function evaluateTerms(entry, query) {
    const flags = query.terms.map((term) => countTerm(entry.all, term) > 0);
    const matched = flags.filter(Boolean).length;
    return {
        flags,
        matched,
        full: flags.length > 0 && matched === flags.length,
        coverage: flags.length ? matched / flags.length : 0,
    };
}

function findExact(entries, query) {
    if (!query.normalized || !query.clauses.length) return [];
    const evaluated = entries.map((entry) => {
        const clauses = evaluateClauses(entry, query);
        const codeOk = query.clauses.every((clause, index) => clause.kind !== 'code' || clauses.flags[index]);
        return { entry, clauses, codeOk, terms: null };
    });

    // 1) 所有子句都在：整词/整短语（或中文短语）优先，不再混入只满足一半的弱结果。
    let tier = evaluated.filter((item) => item.clauses.full);
    let matchType = 'clauses';
    if (!tier.length) {
        for (const item of evaluated) item.terms = evaluateTerms(item.entry, query);
        // 2) 整短语不出现时，才退到“分词后的全部词项都在”。
        tier = evaluated.filter((item) => item.terms.full && item.codeOk);
        matchType = 'words';
    }
    if (!tier.length) {
        // 3) 部分覆盖：必须有门槛（≥ 50%），且课程号子句不可缺省；否则宁可不显示。
        tier = evaluated.filter((item) => {
            if (!item.codeOk) return false;
            if (!item.terms) item.terms = evaluateTerms(item.entry, query);
            const coverage = Math.max(item.clauses.coverage, item.terms.coverage);
            return coverage >= 0.5 && coverage < 1;
        });
        matchType = 'partial';
    }

    const hits = tier.map((item) => {
        const coverage = matchType === 'partial'
            ? Math.max(item.clauses.coverage, item.terms?.coverage ?? 0)
            : 1;
        return {
            page: item.entry.page,
            score: scoreEntry(item.entry, query, coverage),
            coverage,
            matchType,
            snippets: makeSnippets(item.entry, query),
        };
    });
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
        if (!query.normalized || !query.clauses.length) return [];
        let hits = findExact(entries, query);
        if (hits.length) return hits;
        // 拼写模糊只在没有任何精确/部分命中时启用；三四个字母的短词不扩写成别的词。
        if (!Fuse || han.test(query.normalized) || query.normalized.length < 5) return [];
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
                matchType: 'fuzzy',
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
    return createSearchEngine(data, null).searchDetailed(text).slice(0, 20).map((hit) => ({
        ...hit.page,
        snippet: hit.snippets[0] || hit.page.snippet || '',
        matchType: hit.matchType,
    }));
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
