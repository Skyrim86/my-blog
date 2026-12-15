// PaperMod loads this project asset with its vendored Fuse.js on the search page.
import { createSearch, findReaderPages, indexLoader, shouldLoadReader } from './search-rank.mjs';

const config = document.querySelector('[data-search-index]').dataset;
const box = document.getElementById('searchbox');
const input = document.getElementById('searchInput');
const list = document.getElementById('searchResults');
const scope = document.createElement('select');
const routes = JSON.parse(config.routes);
const params = new URLSearchParams(location.search);
let resume = history.state?.searchHit;
scope.setAttribute('aria-label',config.scope);
scope.add(new Option(config.all,'all'));
for (const route of routes) {
    if (['courses','projects','tags','notes','library','posts'].includes(route.key)) {
        scope.add(new Option(route.title,route.key));
    }
}
scope.value = params.get('scope') || 'all';
if (scope.selectedIndex < 0) scope.value = 'all';
const fields = document.createElement('div');
fields.className='local-fields';
input.before(fields);
fields.append(input,scope);
scope.addEventListener('change',()=>{search=null;schedule(0)});
const feedback = document.createElement('p');
feedback.setAttribute('role', 'status');
feedback.hidden = true;
list.before(feedback);

const loadSite = indexLoader(config.searchIndex);
const loadTerms = indexLoader(config.termsIndex);
const loadReader = config.readerIndex ? indexLoader(config.readerIndex) : null;
const loadBooks = config.booksIndex ? indexLoader(config.booksIndex) : null;
const loadCalculus = config.calculusIndex ? indexLoader(config.calculusIndex) : null;
let search;
let version = 0;
let timer;

function render(pages, message = '', append = false) {
    const rows = document.createDocumentFragment();
    for (const page of pages) {
        const item = document.createElement('li');
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        const link = document.createElement('a');
        link.className = 'entry-link';
        link.href = page.permalink;
        link.setAttribute('aria-label', page.title);
        const label = document.createElement('span');
        label.className = 'search-title';
        if (page.section) {
            const section = document.createElement('small');
            section.textContent = page.section;
            label.append(section);
            link.setAttribute('aria-label', page.title + ' · ' + page.section);
        }
        const term = input.value.trim();
        const start = page.title.indexOf(term);
        if (start >= 0 && term) {
            const mark = document.createElement('mark');
            mark.textContent = term;
            label.append(page.title.slice(0, start), mark, page.title.slice(start + term.length));
        } else {
            label.append(page.title);
        }
        if (page.snippet) {
            const snippet = document.createElement('span');
            snippet.className = 'search-snippet';
            snippet.textContent = page.snippet;
            label.append(snippet);
        }
        item.append(label, arrow, link);
        rows.append(item);
    }
    if (append) list.append(rows);
    else list.replaceChildren(rows);
    const count = list.childElementCount;
    feedback.className = count ? 'search-count' : 'search-empty';
    feedback.textContent = count ? config.count.replace('{count}', String(count)) : message;
    feedback.hidden = !feedback.textContent;
    if (resume) {
        const hit = Array.from(list.querySelectorAll('a')).find(a => a.pathname + a.hash === resume);
        if (hit) {
            hit.focus({preventScroll:true});
            hit.scrollIntoView({block:'center',behavior:'instant'});
            resume = null;
        }
    }
}

async function update(query, request) {
    try {
        if (!search) {
            const field = scope.value;
            const includeTerms = field === 'courses' || field === 'all';
            const [all, terms] = await Promise.all([
                loadSite(), includeTerms ? loadTerms().catch(() => null) : []
            ]);
            if (request !== version) return;
            const selected = field === 'all' ? all : all.filter(p => p.scope === field);
            if (!terms) {
                render(createSearch(selected, Fuse)(query), config.indexError);
                return;
            }
            search = createSearch(selected.concat(terms), Fuse);
        }
        if (request !== version) return;
        const pages = search(query);
        const inCourses = ['all','courses'].includes(scope.value);
        const deepQuery = shouldLoadReader(query);
        if (inCourses && deepQuery && pages.length < 20) {
            // Keep the primary results usable while fetching chapters, including keyboard focus.
            if (pages.length) render(pages);
            else render([], config.loading);
            const indexes = [];
            if (loadReader) indexes.push(loadReader());
            if (loadBooks) indexes.push(loadBooks());
            if (loadCalculus) indexes.push(loadCalculus());
            const results = await Promise.allSettled(indexes);
            if (request !== version) return;
            const seen = new Set(pages.map(page => page.permalink));
            const additional = [];
            for (const result of results) {
                if (result.status !== 'fulfilled') continue;
                for (const hit of findReaderPages(result.value, query)) {
                    if (seen.has(hit.permalink)) continue;
                    seen.add(hit.permalink);
                    additional.push(hit.permalink.includes('#') && !hit.section ? {...hit, section: config.calculusLabel} : hit);
                }
            }
            const empty = results.some(result => result.status === 'rejected') ? config.indexError : config.none;
            return render(additional.slice(0, 20 - pages.length), empty, pages.length > 0);
        }
        if (request === version) render(pages, config.none);
    } catch {
        if (request === version) render([], config.indexError);
    }
}

function schedule(delay = 110) {
    clearTimeout(timer);
    const request = ++version;
    const query = input.value.trim();
    render([], query && !search ? config.loading : '');
    if (query) timer = setTimeout(() => update(query, request), delay);
    else {
        render(routes.filter(r => scope.value === 'all' || scope.value === r.key));
        feedback.textContent = config.quick;
    }
}

// Keep the search in this history entry. Never store queries in local storage.
function save(hit) {
    const url = new URL(location.href);
    const q = input.value.trim();
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    if (scope.value === 'all') url.searchParams.delete('scope');
    else url.searchParams.set('scope', scope.value);
    history.replaceState({...history.state, searchHit:hit}, '', url);
}
list.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link) save(link.pathname + link.hash);
}, true);
input.addEventListener('change', () => save(null));
scope.addEventListener('change', () => save(null));
input.disabled = false;
input.value = (new URLSearchParams(location.search).get('q') ?? '').slice(0, input.maxLength);
if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
loadSite().catch(() => {}); // Start with the search script, before the window load event.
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
