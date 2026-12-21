/* Personal knowledge interactions.
   1. Inline references in course readers are resolved at build time by
      tools/knowledge/gen-links.mjs. This file only opens the already-rendered
      card from the embedded <template>; it does no term matching and cannot
      create links for concepts that do not exist.
   2. Links in the library/notes pages preview the same card; if no template is
      present (for example on the library index) the real page is fetched once.
   All visitor-facing labels come from data-* attributes rendered by Hugo. */
(() => {
  'use strict';

  // ---- Library filter/search helpers (used by knowledge.js) ----------------
  const normalize = text => String(text || '').normalize('NFKC').toLowerCase()
    .replaceAll('\\mid', '|').replaceAll('$', '').replace(/\s*\|\s*/g, '|');
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    return el;
  }
  function results(box, links, query) {
    const q = normalize(String(query || '').trim());
    const words = q.split(/\s+/).filter(Boolean);
    const ranked = [];
    for (const link of links) {
      const d = link.dataset;
      if (!words.every(w => normalize(d.terms).includes(w))) continue;
      const title = normalize(d.name), alias = normalize(d.alias);
      const rank = !q ? 0 : title === q ? 6 : alias === q ? 5 : title.startsWith(q) ? 4 : title.includes(q) ? 3 : alias.includes(q) ? 2 : 1;
      ranked.push({ link, rank });
    }
    ranked.sort((a, b) => b.rank - a.rank);
    box.replaceChildren();
    if (!ranked.length) { box.append(node('p', document.documentElement.dataset.kbNoMatch || 'No matching entries')); return; }
    for (const { link, rank } of ranked) {
      const d = link.dataset;
      const item = node('a', '', 'kb-result');
      item.href = link.href; item.dataset.concept = d.id || '';
      const tag = node('small', d.kind, 'kb-badge');
      tag.dataset.kind = d.kind;
      item.append(node('strong', d.name), tag);
      let hint = d.path || '';
      if (d.course) hint += ' · ' + d.course;
      if (rank === 2 || rank === 5) hint += ' · ' + d.alias;
      if (rank === 1) {
        const word = words.find(w => !normalize(hint).includes(w));
        const raw = String(d.terms || '').replace(/\s+/g, ' ');
        const i = word ? raw.toLowerCase().indexOf(word) : -1;
        if (i >= 0) hint += ' · …' + raw.slice(Math.max(0, i - 9), i + word.length + 18) + '…';
      }
      item.append(node('span', hint));
      box.append(item);
    }
  }
  window.kbSearch = { normalize, results };

  // ---- Knowledge card dialog ------------------------------------------------
  const dialog = document.getElementById('conceptLookup');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const body = dialog.querySelector('[data-concept-body]');
  const scroller = dialog.querySelector('.concept-dialog-scroll');
  const noteLink = dialog.querySelector('[data-concept-note]');
  const pageLink = dialog.querySelector('[data-concept-page]');
  const closeButton = dialog.querySelector('[data-concept-close]');
  const templates = new Map();
  for (const t of document.querySelectorAll('template[data-concept-template]')) {
    templates.set(t.dataset.conceptTemplate, t);
  }
  const pageCache = new Map();
  let opener = null;
  let requestSeq = 0;

  function setLinks(note, page) {
    const noteLabel = noteLink.dataset.label || '';
    const pageLabel = pageLink.dataset.label || '';
    if (note) {
      noteLink.hidden = false;
      noteLink.href = note;
      noteLink.innerHTML = `${noteLabel} <span aria-hidden="true">↗</span>`;
    } else noteLink.hidden = true;
    if (page) {
      pageLink.hidden = false;
      pageLink.href = page;
      pageLink.innerHTML = `${pageLabel} <span aria-hidden="true">↗</span>`;
    } else pageLink.hidden = true;
  }

  function showCard(content, note, page, trigger) {
    opener = trigger || document.activeElement;
    body.replaceChildren(content);
    setLinks(note, page);
    if (!dialog.open) dialog.showModal();
    scroller.scrollTop = 0;
    closeButton.focus({ preventScroll: true });
  }

  function showCached(id, trigger) {
    const t = templates.get(id);
    if (!t) return false;
    const content = t.content.cloneNode(true);
    const fallbackNote = content.querySelector('.concept-source[href*="/notes/"]')?.getAttribute('href') || '';
    showCard(content, t.dataset.conceptNote || fallbackNote, t.dataset.conceptUrl || '', trigger);
    return true;
  }

  async function fetchCard(link) {
    const href = link.href.split('#')[0];
    if (!pageCache.has(href)) {
      const response = await fetch(href, { headers: { Accept: 'text/html' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const card = doc.querySelector('.concept-body');
      if (!card) throw new Error('NO_CARD');
      const note = card.querySelector('.concept-source[href*="/notes/"]')?.getAttribute('href') || link.dataset.note || '';
      pageCache.set(href, { card, note, page: href });
    }
    return pageCache.get(href);
  }

  document.addEventListener('click', async event => {
    const link = event.target.closest('a.concept-inline[data-concept], a[data-concept]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // The inline reader link is always served from the embedded template.
    if (link.classList.contains('concept-inline') && showCached(link.dataset.concept, link)) {
      event.preventDefault();
      return;
    }
    if (link.classList.contains('kb-quick') || !link.closest('.kb-shelf, .study-block, .kb-result, .concept-links')) return;
    event.preventDefault();
    const seq = ++requestSeq;
    try {
      const card = await fetchCard(link);
      if (seq === requestSeq) showCard(card.card.cloneNode(true), card.note, card.page, link);
    } catch {
      // A failed preview must never trap navigation.
      if (seq === requestSeq) location.href = link.href;
    }
  });

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  // Links inside the card navigate normally (or open the full note/page).
  dialog.addEventListener('click', event => {
    if (event.target.closest('a[href]')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    requestSeq++;
    body.replaceChildren();
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
})();
