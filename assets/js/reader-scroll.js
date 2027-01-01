/* ITERLIGHT reader — horizontal scroll regions and inline math.
 *
 * Wide tables and display formulas get a right-edge fade and a quiet hint
 * above them; both disappear once that block is scrolled to its end. Wide
 * tables also pin their first column so row labels stay beside the numbers.
 *
 * Inline math stays ordinary inline math. Only a formula that is genuinely
 * wider than its text column is marked as a keyboard-focusable scroll region
 * with a readable label, so a page with hundreds of short formulas does not
 * gain hundreds of tab stops. Measurements run again after web fonts,
 * viewport changes, and reader width / font-size changes (the content box is
 * observed, not the window alone).
 *
 * Without JS the CSS fallback in 31-reader.css keeps inline math scrollable;
 * the template already wraps table scroll regions server-side.
 */
(() => {
  'use strict';

  const script = document.currentScript;
  const label = (script && script.dataset.scrollLabel) || '';
  const root = document.querySelector('#study-text .reader-content');
  if (!root) return;

  const HOSTS = 'p, li, dd, blockquote';
  const REGIONS = '.table-scroll, .katex-display';
  let frame = 0;

  function contentWidth(host) {
    const style = getComputedStyle(host);
    return host.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
  }

  // The widest text column an inline formula lives in. A formula may sit
  // inside <em>/<strong> (an inline box with no width of its own), so walk up
  // to the nearest block-level text host instead of measuring its parent.
  function textHost(el) {
    let node = el.parentElement;
    while (node && node !== root) {
      if (node.matches && node.matches(HOSTS)) return node;
      node = node.parentElement;
    }
    return null;
  }

  function markInlineMath() {
    for (const el of root.querySelectorAll('.katex')) {
      if (el.closest('.katex-display, .table-scroll')) continue;
      const host = textHost(el);
      if (!host) continue;
      const avail = contentWidth(host);
      if (!(avail > 0)) continue;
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

  function wrapRegion(el) {
    const parent = el.parentElement;
    if (parent && parent.classList.contains('reader-scroll')) return parent;
    const wrapper = document.createElement('div');
    wrapper.className = 'reader-scroll';
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
    const hint = document.createElement('span');
    hint.className = 'reader-scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = label ? `\u2194 ${label}` : '\u2194';
    wrapper.appendChild(hint);
    return wrapper;
  }

  function syncEnd(el, wrapper) {
    wrapper.dataset.atEnd = String(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }

  function markRegions() {
    for (const el of root.querySelectorAll(REGIONS)) {
      // Display math inside a table is already reachable through the table's
      // own scroll region; do not nest a second scroll region and hint.
      if (el.classList.contains('katex-display') && el.closest('.table-scroll')) continue;
      const wrapper = wrapRegion(el);
      // Any real overflow (even a fraction of a pixel) must be focusable for
      // the scroll-region audit; sub-pixel cases simply never show the hint
      // because they are already at their end position.
      const overflow = el.scrollWidth > el.clientWidth;
      wrapper.dataset.overflow = String(overflow);
      if (!overflow) {
        wrapper.dataset.atEnd = 'true';
        if (el.dataset.readerScrollFocus === '1') {
          delete el.dataset.readerScrollFocus;
          el.removeAttribute('tabindex');
          el.removeAttribute('role');
          el.removeAttribute('aria-label');
        }
        continue;
      }
      syncEnd(el, wrapper);
      // KaTeX renders display math as a block-level <span>; make the
      // overflow case an explicit, labelled keyboard region (browsers differ
      // on whether scrollable blocks are natively focusable).
      if (el.classList.contains('katex-display') && el.dataset.readerScrollFocus !== '1') {
        el.dataset.readerScrollFocus = '1';
        el.tabIndex = 0;
        el.setAttribute('role', 'group');
        if (label) el.setAttribute('aria-label', label);
      }
    }
  }

  function mark() {
    markRegions();
    markInlineMath();
  }

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; mark(); });
  }

  // Scroll events do not bubble, but they do pass through ancestors in the
  // capture phase. One listener keeps every region's end state current.
  root.addEventListener('scroll', event => {
    const el = event.target;
    if (!(el instanceof Element) || !el.matches(REGIONS)) return;
    const wrapper = el.parentElement;
    if (!wrapper || !wrapper.classList.contains('reader-scroll') || wrapper.dataset.overflow !== 'true') return;
    syncEnd(el, wrapper);
  }, { capture: true, passive: true });

  mark();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  window.addEventListener('load', schedule, { once: true });
  window.addEventListener('resize', schedule, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(root);
})();
