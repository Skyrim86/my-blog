// Only move the inner scroll container. Never move the document or keyboard focus.
export function reveal(rail, link) {
  if (!rail || !link || !link.getClientRects().length || rail.scrollHeight <= rail.clientHeight) return;
  const box = rail.getBoundingClientRect();
  const item = link.getBoundingClientRect();
  if (item.top < box.top + 4 || item.bottom > box.bottom - 4) {
    rail.scrollTop += item.top - box.top - (rail.clientHeight - item.height) / 2;
  }
}

export function followPage(rail) {
  if (!rail) return;
  const current = rail.querySelector('[aria-current="page"]');
  if (!current) return;
  const align = () => reveal(rail, current);
  document.fonts.ready.then(align);
  new ResizeObserver(align).observe(rail);
}

// A single navigation tree remains in the course shell at every width.
export function setupStudyRail(side) {
  const menu = document.querySelector('.study-menu');
  const compact = matchMedia('(max-width: 900px)');
  const drawer = document.createElement('dialog');
  drawer.className = 'study-drawer';
  drawer.setAttribute('aria-label', side.getAttribute('aria-label'));
  side.before(drawer);

  // Chapter titles are native <details>/<summary> disclosures. The markup opens
  // only the current chapter; here we keep that choice user-driven: opening one
  // chapter closes the others, and scrolling only updates the reading highlight
  // (it never changes which chapter is expanded). aria-expanded mirrors the
  // native open state for assistive tech; without JS the native disclosure works.
  const outlines = [...side.querySelectorAll('.book-navigation > details.study-outline')];
  const syncOutlineAria = () => {
    for (const item of outlines) {
      const summary = item.querySelector(':scope > summary');
      if (summary) summary.setAttribute('aria-expanded', String(item.open));
    }
  };
  for (const item of outlines) {
    item.addEventListener('toggle', () => {
      if (item.open) {
        for (const other of outlines) if (other !== item && other.open) other.open = false;
      }
      syncOutlineAria();
    });
  }
  syncOutlineAria();
  // A bfcache/back-forward restore can bring back the DOM exactly as it was
  // (another chapter expanded, current one closed). On such a history restore
  // reset the tree to the page the reader is actually on: only the current
  // chapter open. Same-document/hash history entries are untouched.
  const currentChapterOutline = side.querySelector('.book-navigation > details.study-outline.is-current');
  window.addEventListener('pageshow', event => {
    if (!event.persisted || !currentChapterOutline) return;
    for (const item of outlines) item.open = item === currentChapterOutline;
    syncOutlineAria();
    reveal(side, currentChapterOutline.querySelector(':scope > summary'));
  });

  function resize() {
    if (compact.matches) {
      drawer.append(side);
    } else {
      drawer.close();
      drawer.after(side);
    }
  }
  resize();
  compact.addEventListener('change', resize);
  menu.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    drawer.showModal();
    side.querySelector('.study-close').focus({ preventScroll: true });
    const active = side.querySelector('[aria-current="location"]');
    if (active?.getClientRects().length) {
      side.scrollTop += active.getBoundingClientRect().top - side.getBoundingClientRect().top - side.clientHeight / 2;
    }
  }, true);
  drawer.addEventListener('click', event => {
    if (event.target === drawer || event.target.closest('.study-close')) {
      event.preventDefault();
      event.stopPropagation();
      drawer.close();
    }
  }, true);
  // Expand before the theme's anchor listener measures the scroll destination.
  side.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.matches('.study-close') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (drawer.open) drawer.close();
    if (link.getAttribute('href').startsWith('#')) {
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      // Clicking an already selected fragment does not fire hashchange.
      if (target) {
        expandSection(target);
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
  }, true);
  function expandSection(target) {
    const details = target.closest('details') || target.querySelector(':scope > details');
    if (details) details.open = true;
  }
  function followFragment() {
    const id = location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    if (side.contains(target)) {
      if (compact.matches && !drawer.open) drawer.showModal();
      for (let group = target.closest('details'); group; group = group.parentElement.closest('details')) group.open = true;
      reveal(side, target.querySelector('summary') || target);
    } else if (target.closest('#study-text')) {
      expandSection(target);
    }
  }
  followFragment();
  window.addEventListener('hashchange', followFragment);
  return drawer;
}
