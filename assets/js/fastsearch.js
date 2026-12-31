// 全站搜索。普通页索引只带短首包，尾部由独立指纹资源按需补入；所有来源先合并再排序。
import { analyzeQuery, createSearchEngine, findHighlights, highlightParts, indexLoader } from './search-rank.mjs';

const config = document.querySelector('[data-search-index]').dataset;
const panel = document.querySelector('.il-search-dialog');
const box = panel || document.getElementById('searchbox');
const input = box.querySelector('input');
const list = box.querySelector('ul');
const ranges = panel?.querySelectorAll('[data-range]') || [];
const inBook = () => panel?.querySelector('[data-range="book"][aria-pressed="true"]');
const fullPage = panel?.querySelector('.il-search-more');
const scope = document.createElement('select');
const routes = JSON.parse(config.routes);
const params = new URLSearchParams(location.search);
let resume = panel ? null : history.state?.searchHit;
let parsedQuery = analyzeQuery('');
let currentQuery = '';
let version = 0;
let timer;
scope.setAttribute('aria-label', config.scope);
scope.add(new Option(config.all, 'all'));
for (const route of routes) {
    if (['courses', 'projects', 'tags', 'notes', 'library', 'posts'].includes(route.key)) {
        scope.add(new Option(route.title, route.key));
    }
}
scope.value = params.get('scope') || 'all';
if (scope.selectedIndex < 0) scope.value = 'all';
if (panel) {
    input.after(scope);
} else {
    const fields = document.createElement('div');
    fields.className = 'local-fields';
    input.before(fields);
    fields.append(input, scope);
}
const feedback = panel?.querySelector('[role="status"]') || document.createElement('p');
const retry = panel?.querySelector('.il-search-retry') || document.createElement('button');
if (!panel) {
    feedback.setAttribute('role', 'status');
    feedback.hidden = true;
    list.before(feedback);
    retry.type = 'button';
    retry.className = 'search-retry';
    retry.textContent = config.retry;
    retry.hidden = true;
    feedback.after(retry);
}
retry.addEventListener('click', () => schedule(0));
scope.addEventListener('change', () => { save(null); schedule(0); });

const loadSite = indexLoader(config.searchIndex);
const loadTerms = indexLoader(config.termsIndex);
const loadBooks = config.booksIndex ? indexLoader(config.booksIndex) : null;
const booksMap = config.booksMap ? JSON.parse(config.booksMap) : null;
const bookLoaders = new Map();
const currentBook = panel?.dataset.index;
if (currentBook) bookLoaders.set(currentBook, indexLoader(currentBook));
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
            includeTerms ? loadTerms().catch(() => null) : [],
        ]);
        const selected = field === 'all' ? all : all.filter((page) => page.scope === field);
        const docs = selected.concat(termsData || []);
        if (!termsData) docsByScope.delete(field);
        return { docs, partial: !termsData };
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
    // A failed course must not discard another course's successful download.
    const loaded = await Promise.allSettled(pending.map(async (url) => {
        if (!bookLoaders.has(url)) bookLoaders.set(url, url === '__combined' ? loadBooks : indexLoader(url));
        const docs = await bookLoaders.get(url)();
        booksByCourse.set(url, docs);
    }));
    return loaded.some(result => result.status === 'rejected');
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
        if (deepLoaded.has(page.tail)) return;
        page.content = [page.content, result.value.content].filter(Boolean).join(' ');
        deepLoaded.add(page.tail);
    });
    return failed;
}

// 高亮范围由 search-rank 用同一套词边界/课程号规则算出；不在这里另写一条正则。
function appendHighlighted(parent, text, allowWords) {
    const source = String(text ?? '');
    if (!source || typeof document === 'undefined') {
        parent.append(source);
        return;
    }
    for (const part of highlightParts(source, parsedQuery, allowWords)) {
        if (!part.text) continue;
        if (!part.mark) {
            parent.append(part.text);
            continue;
        }
        const mark = document.createElement('mark');
        mark.textContent = part.text;
        parent.append(mark);
    }
}

function locator(snippet) {
    const clean = String(snippet || '').replace(/^…|…$/g, '').trim();
    const ranges = findHighlights(clean, parsedQuery);
    const at = ranges.length ? ranges[0].start : 0;
    return clean.slice(Math.max(0, at - 12), Math.max(0, at - 12) + 48).trim();
}

function resultURL(page, query, snippet) {
    const url = new URL(page.permalink, location.href);
    url.searchParams.set('find', query.trim());
    const near = locator(snippet);
    if (near) url.searchParams.set('hit', near);
    return url.href;
}

// Theme navigation may add ?tone=… to an anchor before the click handler.
function hitKey(link) {
    const url = new URL(link.href);
    url.searchParams.delete('tone');
    return url.pathname + url.search + url.hash;
}

function renderQuick() {
    parsedQuery = analyzeQuery('');
    const pages = routes.filter((route) => scope.value === 'all' || scope.value === route.key);
    render(pages.map((page) => ({ page, snippets: [] })), '', false, true);
    feedback.textContent = config.quick;
    if (!panel) feedback.className = 'search-empty';
    feedback.hidden = !feedback.textContent;
    retry.hidden = true;
}

function render(hits, message = '', append = false, quick = false) {
    const rows = document.createDocumentFragment();
    for (const hit of hits) {
        const page = hit.page;
        // 整短语命中的结果不在标题里退到分词高亮（“偏自相关”≠“自相关函数”的命中）。
        const allowWords = hit.matchType === 'words' || hit.matchType === 'partial';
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
        appendHighlighted(label, page.title, allowWords);
        for (const snippet of (hit.snippets || []).slice(0, panel ? 1 : 2)) {
            const context = document.createElement('span');
            context.className = 'search-snippet';
            appendHighlighted(context, snippet, allowWords);
            label.append(context);
        }
        const accessible = [page.title, page.section, (hit.snippets || []).join(' ')].filter(Boolean).join(' · ');
        link.setAttribute('aria-label', accessible);
        if (panel) {
            link.className = inBook() ? 'reader-search-hit' : 'il-search-hit';
            link.append(label, arrow);
            item.append(link);
        } else {
            item.append(label, arrow, link);
        }
        rows.append(item);
    }
    const active = list.contains(document.activeElement) ? document.activeElement.closest('a') : null;
    const activeHref = active?.getAttribute('href');
    if (append) list.append(rows);
    else list.replaceChildren(rows);
    list.dataset.mode = quick ? 'quick' : 'results';
    if (activeHref) {
        Array.from(list.querySelectorAll('a')).find((a) => a.getAttribute('href') === activeHref)?.focus();
    }
    const count = list.childElementCount;
    if (!panel) feedback.className = count ? 'search-count' : 'search-empty';
    feedback.textContent = count
        ? message ? config.count.replace('{count}', String(count)) + ' · ' + message : config.count.replace('{count}', String(count))
        : message;
    feedback.hidden = !feedback.textContent;
    if (resume) {
        const hit = Array.from(list.querySelectorAll('a')).find((a) => {
            const saved = resume;
            return hitKey(a) === saved ||
                (saved && a.pathname + a.hash === saved && !saved.includes('?'));
        });
        if (hit) {
            hit.focus({ preventScroll: true });
            if (panel) list.scrollTop = history.state?.searchPanel?.scroll || 0;
            else hit.scrollIntoView({ block: 'center', behavior: 'instant' });
            resume = null;
        }
    }
}

async function update(query, request) {
    const field = scope.value;
    const includeBooks = !!loadBooks && (field === 'all' || field === 'courses');
    const parsed = analyzeQuery(query);
    parsedQuery = parsed;
    currentQuery = query;
    try {
        if (inBook()) {
            const pages = await bookLoaders.get(currentBook)();
            if (request !== version) return;
            const hits = createSearchEngine(pages, null).searchDetailed(query).slice(0, 20);
            list.removeAttribute('aria-busy');
            render(hits, hits.length ? '' : config.none);
            return;
        }
        const base = await loadDocs(field);
        let docs = base.docs;
        const baseDocs = docs;
        if (request !== version) return;
        let engine = createSearchEngine(docs, Fuse);
        let hits = engine.searchDetailed(query);
        let incomplete = base.partial;
        if (docs.some((page) => page.tail && !deepLoaded.has(page.tail)) &&
            (!hits.length || !hits.some((hit) => hit.coverage === 1))) {
            if (!hits.length) render([], config.loading);
            list.setAttribute('aria-busy', 'true');
            const failed = await deepen(docs);
            if (request !== version) return;
            incomplete = incomplete || failed;
            engine = createSearchEngine(docs, Fuse);
            hits = engine.searchDetailed(query);
        }
        // Full textbook bodies are a second tier.  They are fetched only when
        // the user is searching courses / all, and then only for the course
        // indexes implicated by the lightweight site index.  A reader page's
        // own search remains a separate, single-book request.
        if (includeBooks) {
            const useLoadedBooks = () => {
                const loaded = loadedBookDocs();
                if (!loaded.length) return;
                docs = baseDocs.concat(loaded);
                engine = createSearchEngine(docs, Fuse);
                hits = engine.searchDetailed(query);
            };
            let candidateIds = booksMap ? candidateCourseIds(hits) : [];
            if (booksMap && field === 'courses' && !candidateIds.length) candidateIds = allBookCourseIds();
            const urls = booksMap ? bookUrlsFor(candidateIds) : ['__combined'];
            const pending = urls.filter((url) => !booksByCourse.has(url));
            if (pending.length) {
                if (!hits.length) render([], config.loading);
                list.setAttribute('aria-busy', 'true');
                const failed = await loadBookUrls(pending);
                if (request !== version) return;
                incomplete = incomplete || failed;
            }
            if (booksByCourse.size) {
                // 第二次搜索时两门课的分片都已在缓存里，或者本次取新片失败但旧片仍在：
                // 都要把已取到的分片并回索引，不能只拿主索引重查而悄悄丢掉正文。
                useLoadedBooks();
            }
            // If the candidate pass still has no complete hit, widen once to
            // the remaining course indexes (the long-tail search guarantee).
            if (booksMap && (!hits.length || !hits.some((hit) => hit.coverage === 1))) {
                const remaining = bookUrlsFor(allBookCourseIds()).filter(url =>
                    !booksByCourse.has(url) && !pending.includes(url));
                if (remaining.length) {
                    list.setAttribute('aria-busy', 'true');
                    const failed = await loadBookUrls(remaining);
                    if (request !== version) return;
                    incomplete = incomplete || failed;
                    useLoadedBooks();
                }
            }
        }
        list.removeAttribute('aria-busy');
        if (incomplete && !hits.length) throw new Error(config.indexError);
        render(hits, incomplete ? config.partial : hits.length ? '' : config.none);
        retry.hidden = !incomplete;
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
    retry.hidden = true;
    if (panel) {
        const url = new URL(config.searchUrl, location.href);
        if (query) url.searchParams.set('q', query);
        if (scope.value !== 'all') url.searchParams.set('scope', scope.value);
        fullPage.href = url.href;
        fullPage.hidden = Boolean(inBook());
    }
    list.setAttribute('aria-busy', 'false');
    if (!query) {
        if (inBook()) render([], config.bookHint);
        else renderQuick();
        return;
    }
    render([], config.loading);
    timer = setTimeout(() => { void update(query, request); }, delay);
}

// Keep the search in this history entry. Never store queries in local storage.
function save(hit) {
    const q = input.value.trim();
    if (panel) {
        const searchPanel = hit ? {
            hit, q, scope: scope.value, range: inBook() ? 'book' : 'site', scroll: list.scrollTop,
        } : null;
        history.replaceState({ ...history.state, searchPanel }, '');
        return;
    }
    const url = new URL(location.href);
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    if (scope.value === 'all') url.searchParams.delete('scope');
    else url.searchParams.set('scope', scope.value);
    history.replaceState({ ...history.state, searchHit: hit }, '', url);
}
list.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) save(hitKey(link));
}, true);
input.addEventListener('change', () => save(null));
input.disabled = false;
if (panel) {
    function selectRange(range) {
        for (const button of ranges) {
            button.setAttribute('aria-pressed', String(button.dataset.range === range));
        }
        scope.hidden = Boolean(inBook());
        input.placeholder = inBook() ? config.bookPlaceholder : config.sitePlaceholder;
    }

    for (const button of ranges) {
        button.addEventListener('click', () => {
            selectRange(button.dataset.range);
            resume = null;
            input.focus({ preventScroll: true });
            schedule(0);
        });
    }
    panel.addEventListener('search-open', event => {
        const saved = event.detail ? history.state?.searchPanel : null;
        if (saved) {
            input.value = saved.q;
            scope.value = saved.scope;
            resume = saved.hit;
        }
        selectRange(saved?.range || (currentBook ? 'book' : 'site'));
        schedule(0);
    });
    panel.addEventListener('close', () => {
        if (panel.open) return;
        version++;
        clearTimeout(timer);
        resume = null;
        save(null);
    });
} else {
    input.value = (params.get('q') ?? '').slice(0, input.maxLength);
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    schedule(0);
}

input.addEventListener('input', (event) => {
    if (!event.isComposing) schedule();
});
input.addEventListener('compositionend', () => schedule());
input.addEventListener('search', () => { if (!input.value) schedule(0); });

box.addEventListener('keydown', (event) => {
    if (event.isComposing || event.target === scope) return;
    const active = document.activeElement;
    if (event.key === 'Escape' && panel) {
        event.preventDefault();
        panel.close();
        return;
    }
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
