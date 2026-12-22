// Keep the original heading IDs and DOM order for links, search and printing.
export function initCourseMode() {
  const bar = document.querySelector('.mode-bar');
  if (!bar) return;
  const content = document.querySelector('.reader-content');
  // Print the complete lesson and restore the reader's disclosure choices.
  let closed = [];
  window.addEventListener('beforeprint', () => {
    closed = [...content.querySelectorAll('.reading-exercise details:not([open])')];
    for (const answer of closed) answer.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const answer of closed) answer.open = false;
    closed = [];
  });
  const heads = [...content.querySelectorAll(':scope > h2[id]')];
  if (!heads.length) return;
  const select = bar.querySelector('select');
  const nav = document.querySelector('.part-links');
  const whole = bar.querySelector('#whole');
  const single = bar.querySelector('#single');
  const panel = document.querySelector('#reading-panel');
  panel.firstElementChild.after(bar.querySelector('.mode-switch'));
  const groups = new Map();
  let part = 0;
  for (const node of content.children) {
    if (node.matches('h2[id]')) part = heads.indexOf(node);
    groups.set(node, part);
  }
  const indexOf = node => {
    while (node && node.parentElement !== content) node = node.parentElement;
    return groups.get(node);
  };
  const makeURL = (i, split) => {
    const u = new URL(location.href);
    if (split) u.searchParams.set('part', heads[i].id);
    else u.searchParams.delete('part');
    u.hash = split ? '' : heads[i].id;
    return u;
  };
  heads.forEach((h,i) => select.add(new Option(h.textContent, i)));
  const requested = new URL(location.href).searchParams.get('part');
  const selected = heads.findIndex(h => h.id === requested);
  const split = selected >= 0;
  const setLinks = i => {
    select.value = i;
    whole.href = makeURL(i,false);
    single.href = makeURL(i,true);
  };
  setLinks(split ? selected : 0);
  const current = split ? single : whole;
  current.setAttribute('aria-current','true');
  current.addEventListener('click', event => {
    event.preventDefault();
    const toggle = document.querySelector('.reading-open');
    toggle.click();
    toggle.focus({preventScroll:true});
  });
  bar.hidden = false;
  select.onchange = () => location.assign(makeURL(Number(select.value),split));
  if (!split) {
    document.addEventListener('course-section', e => setLinks(indexOf(document.getElementById(e.detail.id)) ?? 0));
  } else {
    // 分节阅读时，全书目录中指向其他课的小节链接也保留分节模式：
    // 目标 URL 形如 /.../lesson-02/?part=<heading-id>#<heading-id>。
    for (const link of document.querySelectorAll('.study-outline-sections nav > ul > li > a[href*="#"]')) {
      const target = new URL(link.href, location.href);
      if (target.origin !== location.origin || target.pathname === location.pathname) continue;
      let id = target.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* keep the literal fragment */ }
      if (!id) continue;
      target.searchParams.set('part', id);
      link.href = target.href;
    }
    function show(i) {
      setLinks(i);
      content.dataset.part = heads[i].id;
      for (const [node,n] of groups) node.classList.toggle('part-off', n !== i);
      nav.hidden = false;
      nav.nextElementSibling.classList.toggle('at-end', i === heads.length - 1);
      [i-1,i+1].forEach((n,k) => {
        const a = nav.children[k];
        a.hidden = !heads[n];
        if (!heads[n]) return;
        a.href = makeURL(n,true);
        a.querySelector('strong').textContent = heads[n].textContent;
      });
      document.dispatchEvent(new Event('course-part-change'));
    }
    function hashIndex(hash) {
      try { return indexOf(document.getElementById(decodeURIComponent(hash.slice(1)))); }
      catch { return undefined; }
    }
    const sync = () => show(hashIndex(location.hash) ?? selected);
    // In split mode a TOC/hash jump switches the visible part. Keep ?part= in
    // step with that part (the hash itself is kept, including h3 anchors) so
    // the address stays shareable and reload/forward land on the same section.
    function syncURL() {
      const i = hashIndex(location.hash);
      if (i === undefined || i < 0) return;
      const url = new URL(location.href);
      if (url.searchParams.get('part') === heads[i].id) return;
      url.searchParams.set('part', heads[i].id);
      history.replaceState(history.state, '', url);
    }
    sync();
    addEventListener('popstate', () => { sync(); syncURL(); });
    addEventListener('hashchange', () => { sync(); syncURL(); });
    document.addEventListener('click', e => {
      // The theme measures the destination before calling history.pushState.
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const i = hashIndex(a.hash);
      if (i !== undefined && content.dataset.part !== heads[i].id) show(i);
    },true);
  }
}
