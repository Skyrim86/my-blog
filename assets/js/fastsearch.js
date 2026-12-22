// 全站搜索。普通页索引只带短首包，尾部由独立指纹资源按需补入；所有来源先合并再排序。
import { analyzeQuery, createSearchEngine, indexLoader } from './search-rank.mjs';

const config = document.querySelector('[data-search-index]').dataset;
const box = document.getElementById('searchbox');
const input = document.getElementById('searchInput');
const list = document.getElementById('searchResults');
const scope = document.createElement('select');
const routes = JSON.parse(config.routes);
const params = new URLSearchParams(location.search);
let resume = history.state?.searchHit;
let terms = [];
let currentQuery = '';
let version = 0;
let timer;
let lastFailed = false;
scope.setAttribute('aria-label', config.scope);
scope.add(new Option(config.all, 'all'));
for (const route of routes) {
    if (['courses', 'projects', 'tags', 'notes', 'library', 'posts'].includes(route.key)) {
        scope.add(new Option(route.title, route.key));
    }
}
scope.value = params.get('scope') || 'all';
if (scope.selectedIndex < 0) scope.value = 'all';
const fields = document.createElement('div');
fields.className = 'local-fields';
input.before(fields);
fields.append(input, scope);
const feedback = document.createElement('p');
feedback.setAttribute('role', 'status');
feedback.hidden = true;
list.before(feedback);
const retry = document.createElement('button');
retry.type = 'button';
retry.className = 'search-retry';
retry.textContent = config.retry;
retry.hidden = true;
feedback.after(retry);
retry.addEventListener('click', () => schedule(0));
scope.addEventListener('change', () => { save(null); schedule(0); });

const loadSite = indexLoader(config.searchIndex);
const loadTerms = indexLoader(config.termsIndex);
const loadBooks = config.booksIndex ? indexLoader(config.booksIndex) : null;
const booksMap = config.booksMap ? JSON.parse(config.booksMap) : null;
const bookLoaders = new Map();
const booksByCourse = new Map();
const tailLoaders = new Map();
const deepLoaded = new Set();
const docsByScope = new Map();

function tailLoader(url) {
    if (!tailLoaders.has(url)) tailLoaders.set(url, indexLoader(url));
    return tailLoaders.get(url)();
}

async function loadDocs(field) {
    if (docsByScope.has(field)) return docsByScope.get(field);
    const p = (async () => {
        const includeTerms = field === 'courses' || field === 'all';
        const [all, termsData] = await Promise.all([
            loadSite(),
            includeTerms ? loadTerms().catch(() => []) : [],
        ]);
        const selected = field === 'all' ? all : all.filter((page) => page.scope === field);
        const docs = selected.concat(includeTerms ? termsData : []);
        return docs;
    })();
    docsByScope.set(field, p);
    p.catch(() => docsByScope.delete(field));
    return p;
}

function bookUrlsFor(courseIds) {
    if (!booksMap) return config.booksIndex ? ['__combined'] : [];
    const urls = [];
    for (const id of courseIds) {
        const entry = booksMap[id];
        for (const url of (Array.isArray(entry) ? entry : [entry])) {
            if (url && !urls.includes(url)) urls.push(url);
        }
    }
    return urls;
}

function allBookCourseIds() {
    return booksMap ? Object.keys(booksMap) : [];
}

function candidateCourseIds(hits) {
    if (!booksMap) return [];
    const ids = new Set();
    for (const hit of hits) {
        if (hit.coverage !== 1) continue;
        const match = String(hit.page?.permalink || '').match(/\/courses\/([^/]+)\//);
        if (match && booksMap[match[1]]) ids.add(match[1]);
    }
    return [...ids];
}

function loadedBookDocs() {
    return [...booksByCourse.values()].flat();
}

async function loadBookUrls(urls) {
    const pending = urls.filter((url) => !booksByCourse.has(url));
    if (!pending.length) return;
    const loaded = await Promise.all(pending.map(async (url) => {
        if (!bookLoaders.has(url)) bookLoaders.set(url, url === '__combined' ? loadBooks : indexLoader(url));
        return [url, await bookLoaders.get(url)()];
    }));
    for (const [url, docs] of loaded) booksByCourse.set(url, docs);
}

// 内容尾部只在“现有首包没有完整命中”时补取；已取到的尾部在本页内复用。
async function deepen(docs) {
    const pending = docs.filter((page) => page.tail && !deepLoaded.has(page.tail));
    if (!pending.length) return false;
    const results = await Promise.allSettled(pending.map((page) => tailLoader(page.tail)));
    let failed = false;
    results.forEach((result, index) => {
        if (result.status !== 'fulfilled') {
            failed = true;
            return;
        }
        const page = pending[index];
        page.content = [page.content, result.value.content].filter(Boolean).join(' ');
        deepLoaded.add(page.tail);
    });
    return failed;
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function appendHighlighted(parent, text, words) {
    const source = String(text ?? '');
    const unique = [...new Set(words.filter(Boolean))].sort((a, b) => b.length - a.length);
    if (!source || !unique.length || typeof document === 'undefined') {
        parent.append(source);
        return;
    }
    let pattern;
    try {
        pattern = new RegExp(unique.map(escapeRegExp).join('|'), 'giu');
    } catch {
        parent.append(source);
        return;
    }
    let at = 0;
    for (const match of source.matchAll(pattern)) {
        if (!match[0]) break;
        if (match.index > at) parent.append(source.slice(at, match.index));
        const mark = document.createElement('mark');
        mark.textContent = match[0];
        parent.append(mark);
        at = match.index + match[0].length;
    }
    if (at < source.length) parent.append(source.slice(at));
}

function locator(snippet) {
    const clean = String(snippet || '').replace(/^…|…$/g, '').trim();
    const lower = clean.normalize('NFKC').toLowerCase();
    const positions = terms.map((term) => lower.indexOf(term)).filter((at) => at >= 0);
    const at = positions.length ? Math.min(...positions) : 0;
    return clean.slice(Math.max(0, at - 12), Math.max(0, at - 12) + 48).trim();
}

function resultURL(page, query, snippet) {
    const url = new URL(page.permalink, location.href);
    url.searchParams.set('find', query.trim());
    const near = locator(snippet);
    if (near) url.searchParams.set('hit', near);
    return url.href;
}

function renderQuick() {
    terms = [];
    const pages = routes.filter((route) => scope.value === 'all' || scope.value === route.key);
    render(pages.map((page) => ({ page, snippets: [] })), '', false, true);
    feedback.textContent = config.quick;
    feedback.className = 'search-empty';
    feedback.hidden = !feedback.textContent;
    retry.hidden = true;
}

function render(hits, message = '', append = false, quick = false) {
    const rows = document.createDocumentFragment();
    for (const hit of hits) {
        const page = hit.page;
        const item = document.createElement('li');
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        const link = document.createElement('a');
        link.className = 'entry-link';
        link.href = quick ? page.permalink : resultURL(page, currentQuery, hit.snippets[0]);
        const label = document.createElement('span');
        label.className = 'search-title';
        if (page.section) {
            const section = document.createElement('small');
            section.textContent = page.section;
            label.append(section);
        }
        appendHighlighted(label, page.title, terms);
        for (const snippet of (hit.snippets || []).slice(0, 2)) {
            const context = document.createElement('span');
            context.className = 'search-snippet';
            appendHighlighted(context, snippet, terms);
            label.append(context);
        }
        const accessible = [page.title, page.section, (hit.snippets || []).join(' ')].filter(Boolean).join(' · ');
        link.setAttribute('aria-label', accessible);
        item.append(label, arrow, link);
        rows.append(item);
    }
    const active = document.activeElement?.closest?.('#searchResults a');
    const activeHref = active?.getAttribute('href');
    if (append) list.append(rows);
    else list.replaceChildren(rows);
    list.dataset.mode = quick ? 'quick' : 'results';
    if (activeHref) {
        Array.from(list.querySelectorAll('a')).find((a) => a.getAttribute('href') === activeHref)?.focus();
    }
    const count = list.childElementCount;
    feedback.className = count ? 'search-count' : 'search-empty';
    feedback.textContent = count
        ? message ? config.count.replace('{count}', String(count)) + ' · ' + message : config.count.replace('{count}', String(count))
        : message;
    feedback.hidden = !feedback.textContent;
    if (resume) {
        const hit = Array.from(list.querySelectorAll('a')).find((a) => {
            const saved = resume;
            return a.pathname + a.search + a.hash === saved ||
                (saved && a.pathname + a.hash === saved && !saved.includes('?'));
        });
        if (hit) {
            hit.focus({ preventScroll: true });
            hit.scrollIntoView({ block: 'center', behavior: 'instant' });
            resume = null;
        }
    }
}

async function update(query, request) {
    const field = scope.value;
    const includeBooks = !!loadBooks && (field === 'all' || field === 'courses');
    const parsed = analyzeQuery(query);
    terms = parsed.terms;
    currentQuery = query;
    try {
        let docs = await loadDocs(field);
        if (request !== version) return;
        let engine = createSearchEngine(docs, Fuse);
        let hits = engine.searchDetailed(query);
        let incomplete = false;
        if (docs.some((page) => page.tail && !deepLoaded.has(page.tail)) &&
            (!hits.length || !hits.some((hit) => hit.coverage === 1))) {
            if (!hits.length) render([], config.loading);
            list.setAttribute('aria-busy', 'true');
            const failed = await deepen(docs);
            if (request !== version) return;
            incomplete = failed;
            engine = createSearchEngine(docs, Fuse);
            hits = engine.searchDetailed(query);
        }
        // Full textbook bodies are a second tier.  They are fetched only when
        // the user is searching courses / all, and then only for the course
        // indexes implicated by the lightweight site index.  A reader page's
        // own search remains a separate, single-book request.
        if (includeBooks) {
            let candidateIds = booksMap ? candidateCourseIds(hits) : [];
            if (booksMap && field === 'courses' && !candidateIds.length) candidateIds = allBookCourseIds();
            let urls = booksMap ? bookUrlsFor(candidateIds) : ['__combined'];
            let pending = urls.filter((url) => !booksByCourse.has(url));
            if (pending.length) {
                if (!hits.length) render([], config.loading);
                list.setAttribute('aria-busy', 'true');
                try {
                    await loadBookUrls(pending);
                    if (request !== version) return;
                    docs = docs.concat(loadedBookDocs());
                    engine = createSearchEngine(docs, Fuse);
                    hits = engine.searchDetailed(query);
                } catch {
                    if (!hits.length) throw new Error(config.indexError);
                    incomplete = true;
                }
            }
            // If the candidate pass still has no complete hit, widen once to
            // the remaining course indexes (the long-tail search guarantee).
            if (booksMap && (!hits.length || !hits.some((hit) => hit.coverage === 1))) {
                const remainingIds = allBookCourseIds().filter((id) =>
                    bookUrlsFor([id]).some((url) => !booksByCourse.has(url)));
                if (remainingIds.length) {
                    list.setAttribute('aria-busy', 'true');
                    try {
                        await loadBookUrls(bookUrlsFor(remainingIds));
                        if (request !== version) return;
                        docs = docs.concat(loadedBookDocs());
                        engine = createSearchEngine(docs, Fuse);
                        hits = engine.searchDetailed(query);
                    } catch {
                        if (!hits.length) throw new Error(config.indexError);
                        incomplete = true;
                    }
                }
            }
        }
        list.removeAttribute('aria-busy');
        if (incomplete && !hits.length) throw new Error(config.indexError);
        render(hits, incomplete ? config.partial : '', false, false);
        retry.hidden = !incomplete;
        if (!hits.length) feedback.textContent = config.none;
    } catch {
        if (request !== version) return;
        list.removeAttribute('aria-busy');
        render([], config.indexError);
        retry.hidden = false;
    }
}

function schedule(delay = 110) {
    clearTimeout(timer);
    const request = ++version;
    const query = input.value.trim();
    currentQuery = query;
    list.setAttribute('aria-busy', 'false');
    if (!query) {
        renderQuick();
        return;
    }
    render([], config.loading);
    timer = setTimeout(() => { void update(query, request); }, delay);
}

// Keep the search in this history entry. Never store queries in local storage.
function save(hit) {
    const url = new URL(location.href);
    const q = input.value.trim();
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    if (scope.value === 'all') url.searchParams.delete('scope');
    else url.searchParams.set('scope', scope.value);
    history.replaceState({ ...history.state, searchHit: hit }, '', url);
}
list.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link) save(link.pathname + link.search + link.hash);
}, true);
input.addEventListener('change', () => save(null));
input.disabled = false;
input.value = (new URLSearchParams(location.search).get('q') ?? '').slice(0, input.maxLength);
if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
schedule(0);

input.addEventListener('input', (event) => {
    if (!event.isComposing) schedule();
});
input.addEventListener('compositionend', () => schedule());
input.addEventListener('search', () => { if (!input.value) schedule(0); });

box.addEventListener('keydown', (event) => {
    if (event.isComposing || event.target === scope) return;
    const active = document.activeElement;
    if (event.key === 'Escape') {
        event.preventDefault();
        input.value = '';
        save(null);
        input.focus();
        schedule(0);
        return;
    }
    const links = Array.from(list.querySelectorAll('a'));
    if (!links.length) return;
    const index = links.indexOf(active);
    if (event.key === 'Enter' && active === input && input.value.trim()) {
        event.preventDefault();
        links[0].click();
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        links[Math.min(index + 1, links.length - 1)].focus();
    } else if (event.key === 'ArrowUp' && index >= 0) {
        event.preventDefault();
        (links[index - 1] ?? input).focus();
    } else if (event.key === 'ArrowRight' && index >= 0) {
        event.preventDefault();
        active.click();
    }
});
