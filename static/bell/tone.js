/* ITERLIGHT 2.2 — theme controller.
   html[data-theme] + skyrim-tone-v1 remain the only state chain.
   Theme switching uses one native View Transition: the new light (or night)
   is revealed as a circle growing from the switch button.  Browsers without
   the API get an honest, stable colour transition; reduced motion commits
   immediately.  The other theme's art is decoded before it is revealed, so
   the circle never uncovers a blank portrait. */
(() => {
  const root = document.documentElement;
  const script = document.currentScript;
  const scrollLabel = script && script.dataset.scrollLabel;
  const header = document.querySelector('.il-header');
  const brand = header && header.querySelector('.il-brand');
  const base = brand ? new URL(brand.href, location.href).pathname : '/';
  const isNight = () => root.dataset.theme === 'dark';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = null;
  let nightWarmed = false;
  let nightPromise = null;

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

  // Only the active theme's art is fetched up front.  The other theme is
  // warmed on pointer/focus intent and awaited before the reveal begins.
  function warmNight() {
    if (nightWarmed) return Promise.resolve();
    if (nightPromise) return nightPromise;
    const imgs = Array.from(document.querySelectorAll('img.il-art-night[data-src]'));
    if (!imgs.length) { nightWarmed = true; return Promise.resolve(); }
    nightPromise = Promise.all(imgs.map((img) => {
      if (img.dataset.activated === '1' && img.complete) return Promise.resolve();
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.dataset.activated = '1';
      return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    })).then(() => { nightWarmed = true; });
    return nightPromise;
  }
  if (isNight()) warmNight();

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

  const commit = (dark) => {
    window.applyBlogTone(dark, true);
    // Once the user has made a choice, the saved preference is the source of
    // truth.  A stale ?tone= transport parameter must not win after reload.
    const url = new URL(location.href);
    url.searchParams.delete('tone');
    if (url.hash === '#night') url.hash = '';
    if (url.href !== location.href) history.replaceState(history.state, '', url.href);
  };

  function eclipseOrigin(event) {
    const rect = button.getBoundingClientRect();
    let x = rect.left + rect.width / 2;
    let y = rect.top + rect.height / 2;
    if (event && event.detail && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      x = event.clientX; y = event.clientY;
    }
    const r = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
    return { x, y, r };
  }

  async function switchTheme(event) {
    if (running) {
      try { running.skipTransition(); } catch {}
      running = null;
      commit(!isNight());
      return;
    }
    const nextDark = !isNight();
    if (nextDark) await warmNight();
    if (reduced.matches || !document.startViewTransition || document.hidden) {
      commit(nextDark);
      return;
    }
    const { x, y, r } = eclipseOrigin(event);
    root.style.setProperty('--il-eclipse-x', x + 'px');
    root.style.setProperty('--il-eclipse-y', y + 'px');
    root.style.setProperty('--il-eclipse-r', r + 'px');
    root.style.setProperty('--il-eclipse-duration', document.body.classList.contains('il-home') ? '600ms' : '460ms');
    // Reader / focus mode uses a quiet crossfade; other pages use the eclipse.
    const quiet = document.body.classList.contains('reading-focus') || !!document.querySelector('.study-reader');
    root.classList.add('theme-switching', quiet ? 'theme-quiet' : 'theme-reveal');
    let transition;
    try {
      transition = document.startViewTransition(() => commit(nextDark));
    } catch {
      root.classList.remove('theme-switching', 'theme-quiet', 'theme-reveal');
      commit(nextDark);
      return;
    }
    running = transition;
    const finish = () => {
      root.classList.remove('theme-switching', 'theme-quiet', 'theme-reveal');
      if (running === transition) running = null;
    };
    transition.finished.then(finish, finish);
  }
  button.addEventListener('click', switchTheme);
  button.addEventListener('pointerenter', warmNight, { passive: true });
  button.addEventListener('pointerdown', warmNight, { passive: true });
  button.addEventListener('focus', warmNight);
})();
