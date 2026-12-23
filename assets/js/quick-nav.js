/* ITERLIGHT quick navigation: one light viewport-following pair for the real
   document scroll. Buttons never navigate or touch history/URL, the sidebar,
   dialogs, reading mode, or the music state. Disabled at the matching edge;
   hidden when the page has no vertical travel. */
(() => {
  const nav = document.querySelector('[data-quick-nav]');
  if (!nav || nav.dataset.quickReady) return;
  nav.dataset.quickReady = '1';
  const top = nav.querySelector('[data-quick-go="top"]');
  const bottom = nav.querySelector('[data-quick-go="bottom"]');
  const host = document.getElementById('music-host');
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  // «Bottom» means the real end of the page, not the end measured before
  // late content (lazy comments, images) made the page taller. A click on
  // bottom keeps that edge as its intent for a short settle window and
  // retargets if the document grows while we are heading there or just
  // arrived; any real user scroll/pointer/scroll-key input cancels it.
  let intent = null;

  function area() {
    const se = document.scrollingElement || root;
    const max = Math.max(0, se.scrollHeight - window.innerHeight);
    return { max, y: Math.max(0, Math.min(max, window.scrollY)) };
  }
  function travel(edge, target) {
    const behavior = reduced.matches ? 'auto' : 'smooth';
    window.scrollTo({ top: edge === 'top' ? 0 : target, left: window.scrollX, behavior });
  }
  function sync() {
    frame = 0;
    const { max, y } = area();
    const room = max > 2;
    nav.hidden = !room;
    if (host) host.classList.toggle('has-quick-nav', room);
    top.disabled = !room || y <= 1;
    bottom.disabled = !room || y >= max - 1;
    nav.dataset.atTop = String(top.disabled);
    nav.dataset.atBottom = String(bottom.disabled);
    if (intent) {
      const now = performance.now();
      if (now > intent.expires) intent = null;
      else if (intent.edge === 'bottom' && max > intent.target + 2 && y < max - 1) {
        intent.target = max;
        intent.expires = now + 1600;
        travel('bottom', max);
      }
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  function go(edge) {
    const { max } = area();
    if (max <= 2) return;
    if (edge === 'top') { intent = null; travel('top', 0); return; }
    intent = { edge: 'bottom', target: max, expires: performance.now() + 2600 };
    travel('bottom', max);
  }
  function interrupt(event) {
    if (intent && event.target && event.target.closest && event.target.closest('[data-quick-nav]')) return;
    intent = null;
  }
  top.addEventListener('click', () => go('top'));
  bottom.addEventListener('click', () => go('bottom'));
  window.addEventListener('wheel', interrupt, { passive: true, capture: true });
  window.addEventListener('touchstart', interrupt, { passive: true, capture: true });
  window.addEventListener('pointerdown', interrupt, { passive: true, capture: true });
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interrupt(event);
  }, { capture: true });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);
  window.addEventListener('pageshow', schedule);
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(document.body);
  }
  if (document.fonts?.ready) document.fonts.ready.then(schedule);
  sync();
})();
