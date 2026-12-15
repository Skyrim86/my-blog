// 站内搜索与回归检查共享的匹配规则。
export const normalizeQuery = (text) => String(text ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
const han = /\p{Script=Han}/u;
const compactCode = (text) => text.replace(/[^a-z0-9]/g, '');
const courseCode = (text) => /^[a-z0-9 .-]+$/.test(text) && (text.match(/\d/g) ?? []).length >= 2;

export function createSearch(data, Fuse) {
    const entries = data.map((page) => {
        const title = normalizeQuery(page.title);
        return {
            page,
            title,
            titleParts: title.split(' · '),
            code: normalizeQuery(page.code),
            words: (page.keywords ?? []).map(normalizeQuery),
            headings: normalizeQuery(page.headings),
            tags: (page.tags ?? []).map(normalizeQuery),
            text: [page.summary, page.content].map(normalizeQuery).join(' '),
        };
    });
    let fuzzy;

    function score(entry, query, code) {
        if (entry.titleParts.includes(query) || entry.title === query) return 0;
        if (entry.code === query || (code && courseCode(entry.code) && compactCode(entry.code) === code)) return 1;
        if (entry.words.includes(query)) return 2;
        if (entry.title.startsWith(query)) return 3;
        if (entry.title.includes(query)) return 4;
        if (entry.words.some((word) => word.includes(query))) return 5;
        if (entry.tags.includes(query) || entry.headings.includes(query)) return 6;
        if (entry.text.includes(query)) return 7;
        return Infinity;
    }

    return function search(text) {
        const query = normalizeQuery(text);
        if (!query) return [];
        const code = courseCode(query) ? compactCode(query) : '';
        const exact = entries.map((entry) => ({ page: entry.page, score: score(entry, query, code) }))
            .filter((hit) => Number.isFinite(hit.score));
        if (exact.length) {
            return exact.sort((a, b) => a.score - b.score).slice(0, 20).map((hit) => hit.page);
        }
        if (han.test(query) || query.length < 3) return [];
        fuzzy ??= new Fuse(data, {
            ignoreLocation: true,
            threshold: 0.3,
            keys: [{ name: 'title', weight: 3 }, { name: 'code', weight: 2 }, 'keywords'],
        });
        return fuzzy.search(query, { limit: 20 }).map((hit) => hit.item);
    };
}

export function maySearchReader(text) {
    return /\p{Script=Han}{3}/u.test(normalizeQuery(text));
}

// 正文索引是懒加载的：中文至少三字、英文至少三字母时再取。
// 三字母缩写（KKT、SVM、GDA）和英文术语（Euler、heap）都要能进入读本索引。
export function shouldLoadReader(text) {
    const query = normalizeQuery(text);
    return maySearchReader(query) || /[a-z]{3}/i.test(query);
}

function excerpt(source, query) {
    const text = String(source ?? '').replace(/\s+/g, ' ').trim();
    if (!text) return '';
    const haystack = text.normalize('NFKC').toLowerCase();
    const at = haystack.indexOf(query);
    if (at < 0) return text.length > 120 ? text.slice(0, 120).trim() + '…' : text;
    const start = Math.max(0, at - 40);
    const end = Math.min(text.length, at + query.length + 80);
    return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

export function findReaderPages(data, text) {
    const query = normalizeQuery(text);
    if (!query) return [];
    return data.map((page) => {
        const title = normalizeQuery(page.title);
        const summary = normalizeQuery(page.summary);
        const content = normalizeQuery(page.content);
        const match = title.includes(query) ? 0
            : summary.includes(query) ? 1
            : content.includes(query) ? 2
            : -1;
        const context = match === 1 ? page.summary : page.content || page.summary;
        return { page: {...page, snippet: excerpt(context, query)}, match };
    }).filter((hit) => hit.match >= 0)
        .sort((a, b) => a.match - b.match)
        .slice(0, 20).map((hit) => hit.page);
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
