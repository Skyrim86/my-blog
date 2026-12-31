/* Project documents (CMC solution pages): a long inline formula such as a
 * coordinate list cannot wrap and was extending the page past the phone
 * viewport. Mark only formulas that are actually wider than their column as
 * local scroll regions (CSS: .il-detail-body .katex.il-katex-wide). Ordinary
 * inline math keeps its natural inline baseline, and the marked region is
 * keyboard-focusable and labelled like the other horizontal scroll regions.
 * Re-checks after web fonts load and when the column width changes. */
(() => {
  const script = document.currentScript;
  const label = script && script.dataset.scrollLabel;
  const root = document.querySelector('.il-detail-body');
  if (!root) return;
  const toc = document.querySelector('.il-doc-toc');
  if (toc) {
    const compact = matchMedia('(max-width: 980px)');
    const syncToc = () => { toc.open = !compact.matches; };
    syncToc();
    compact.addEventListener('change', syncToc);
    toc.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || !compact.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      toc.open = false;
    });
  }
  const HOSTS = 'p, li, dd, blockquote';
  let frame = 0;

  function mark() {
    for (const el of root.querySelectorAll('.katex')) {
      const host = el.parentElement;
      if (!host || !host.matches(HOSTS)) continue;
      const cs = getComputedStyle(host);
      const avail = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      if (!avail) continue;
      const marked = el.classList.contains('il-katex-wide');
      const natural = marked ? el.scrollWidth : el.getBoundingClientRect().width;
      const wide = natural > avail + 1;
      if (wide === marked) continue;
      if (wide) {
        el.classList.add('il-katex-wide');
        el.tabIndex = 0;
        el.setAttribute('role', 'group');
        if (label) el.setAttribute('aria-label', label);
      } else {
        el.classList.remove('il-katex-wide');
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
        el.removeAttribute('aria-label');
      }
    }
  }
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; mark(); });
  }

  mark();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule, { once: true });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(root);
})();
