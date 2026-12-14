// PaperMod loads this project asset with its vendored Fuse.js on the search page.
import { createSearch, findReaderPages, indexLoader, maySearchReader } from './search-rank.mjs';

const config = document.querySelector('[data-search-index]').dataset;
const box = document.getElementById('searchbox');
const input = document.getElementById('searchInput');
const list = document.getElementById('searchResults');
const scope = document.createElement('select');
scope.setAttribute('aria-label','搜索范围');
for (const [key, label] of Object.entries({all:'全部内容', courses:'课程', projects:'工坊', tags:'标签', notes:'笔记', library:'知识库'})) scope.add(new Option(label,key));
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
const loadReader = config.readerIndex ? indexLoader(config.readerIndex) : null;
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
        item.append(label, arrow, link);
        rows.append(item);
    }
    if (append) list.append(rows);
    else list.replaceChildren(rows);
    const count = list.childElementCount;
    feedback.className = count ? 'search-count' : 'search-empty';
    feedback.textContent = count ? config.count.replace('{count}', String(count)) : message;
    feedback.hidden = !feedback.textContent;
}

async function update(query, request) {
    try {
        if (!search) {
            const all = await loadSite();
            if (request !== version) return;
            search = createSearch(scope.value==='all'?all:all.filter(p=>p.permalink.includes('/'+scope.value+'/')), Fuse);
        }
        if (request !== version) return;
        const pages = search(query);
        const inCourses = ['all','courses'].includes(scope.value);
        const deepQuery = maySearchReader(query) || /[a-z]{5}/i.test(query);
        if (inCourses && deepQuery && pages.length < 20) {
            // Keep the primary results usable while fetching chapters, including keyboard focus.
            if (pages.length) render(pages);
            const indexes = [];
            if (!pages.length) {
                render([], config.loading);
                if (loadReader && maySearchReader(query)) indexes.push(loadReader());
            }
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
                    additional.push(hit.permalink.includes('#') ? {...hit, section: config.calculusLabel} : hit);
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
}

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
    if (event.isComposing) return;
    const active = document.activeElement;
    if (event.key === 'Escape') {
        event.preventDefault();
        input.value = '';
        input.focus();
        schedule(0);
        return;
    }
    const links = Array.from(list.querySelectorAll('a'));
    if (!links.length) return;
    const index = links.indexOf(active);
    if (event.key === 'ArrowDown') {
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
