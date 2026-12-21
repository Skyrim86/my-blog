/* ITERLIGHT theme controller: header button, saved tone, optional View Transition.
   html[data-theme] + skyrim-tone-v1 remain the only state chain. */
(() => {
  const root = document.documentElement;
  const scrollLabel = document.currentScript && document.currentScript.dataset.scrollLabel;
  const header = document.querySelector('.il-header');
  const brand = header && header.querySelector('.il-brand');
  const base = brand ? new URL(brand.href, location.href).pathname : '/';
  const isNight = () => root.dataset.theme === 'dark';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = null;
  let nightWarmed = false;

  // Keep the floating music player's fallback discs pointing at current art.
  const discBase = new URL('./', brand ? brand.href : location.href);
  for (const mood of ['light', 'dark']) {
    root.style.setProperty('--disc-art-' + mood,
      'url("' + new URL('bell/disc-' + (mood === 'dark' ? 'night' : 'day') + '.webp', discBase).href + '")');
  }

  function withTone(url, dark) {
    if (dark) url.searchParams.set('tone', 'dark');
    else {
      url.searchParams.delete('tone');
      if (url.hash === '#night') url.hash = '';
      try { if (localStorage.getItem('skyrim-tone-v1') === 'dark') url.searchParams.set('tone', 'light'); } catch {}
    }
    return url.href;
  }

  document.addEventListener('click', (event) => {
    const musicTrigger = event.target.closest && event.target.closest('[data-music-open]');
    if (musicTrigger) {
      const host = document.getElementById('music-host');
      const mini = host && host.shadowRoot && host.shadowRoot.querySelector('.mini');
      if (mini) mini.click();
      return;
    }
    const a = event.composedPath().find((v) => v.tagName === 'A');
    if (!a || !a.href || a.getAttribute('href')?.startsWith('#')) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(base) || !url.pathname.endsWith('/')) return;
    a.href = withTone(url, isNight());
  }, true);

  // Warm the other theme's artwork only after first paint or on intent.
  function warmNight() {
    if (nightWarmed) return;
    nightWarmed = true;
    document.querySelectorAll('img.il-art-night[data-src]').forEach((img) => {
      if (img.dataset.activated === '1') return;
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.dataset.activated = '1';
    });
  }
  if (isNight()) warmNight();
  if (document.body.dataset.nightHero && !reduced.matches) {
    if ('requestIdleCallback' in window) requestIdleCallback(warmNight, { timeout: 2200 });
    else setTimeout(warmNight, 1200);
  }

  const button = header && header.querySelector('.toggle');
  // Wide equations, code blocks and data tables are horizontal scroll regions.
  // Make the ones that actually scroll reachable by keyboard (axe: scrollable-region-focusable).
  function syncScrollRegions() {
    document.querySelectorAll('.katex-display, .il-detail-body table, .il-detail-body pre, .reader-content table, .reader-content pre, .reader-content .katex-display, .post-content table').forEach((el) => {
      const scrolls = el.scrollWidth > el.clientWidth + 1;
      if (scrolls) {
        if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
        if (!el.hasAttribute('role')) el.setAttribute('role', 'group');
        if (!el.hasAttribute('aria-label') && scrollLabel) el.setAttribute('aria-label', scrollLabel);
        el.dataset.ilAutoRegion = '1';
      } else if (el.dataset.ilAutoRegion === '1') {
        el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label');
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncScrollRegions);
  else syncScrollRegions();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncScrollRegions);
  addEventListener('load', syncScrollRegions);
  addEventListener('resize', syncScrollRegions, { passive: true });
  if (!button) return;
  const commit = (dark) => window.applyBlogTone(dark, true);
  function switchTheme() {
    if (running) {
      if (typeof running.skipTransition === 'function') running.skipTransition();
      commit(!isNight());
      return;
    }
    const nextDark = !isNight();
    if (nextDark) warmNight();
    if (reduced.matches || !document.startViewTransition || document.hidden) { commit(nextDark); return; }
    try {
      const transition = document.startViewTransition(() => commit(nextDark));
      running = transition;
      const finish = () => { if (running === transition) running = null; };
      transition.finished.then(finish, finish);
    } catch { commit(nextDark); }
  }
  button.addEventListener('click', switchTheme);
  button.addEventListener('pointerenter', warmNight, { passive: true });
  button.addEventListener('focus', warmNight);
  const href = withTone(new URL(location.href), isNight());
  if (href !== location.href) history.replaceState(history.state, '', href);
})();
