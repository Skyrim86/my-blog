// Full-site index popover: keep keyboard focus inside the open panel and make
// the page behind it inert. Native popovertarget handles open/close and Esc;
// this file only adds the modal-like focus contract the visual backdrop
// implies. If the API is unavailable the native button and links still work.
(() => {
  const menu = document.getElementById('il-index');
  const trigger = document.querySelector('.il-menu-btn');
  if (!menu || !trigger || typeof menu.showPopover !== 'function') return;

  let background = [];
  const isOpen = () => menu.matches(':popover-open');
  const items = () => Array.from(menu.querySelectorAll('a[href], button:not([disabled])'))
    .filter((el) => !el.hidden && el.getClientRects().length > 0);

  function setBackgroundInert(on) {
    if (on) {
      background = [];
      for (const el of Array.from(document.body.children)) {
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK') continue;
        if (el.tagName === 'HEADER') {
          const inner = el.querySelector('.il-header-inner');
          if (inner && !inner.inert) {
            background.push(inner);
            inner.inert = true;
          }
          continue;
        }
        if (!el.inert) {
          background.push(el);
          el.inert = true;
        }
      }
      return;
    }
    for (const el of background) el.inert = false;
    background = [];
  }

  function restoreFocus() {
    if (document.querySelector('dialog[open]')) return;
    const active = document.activeElement;
    if (active === document.body || active === document.documentElement || active === trigger || menu.contains(active)) {
      trigger.focus({ preventScroll: true });
    }
  }

  menu.addEventListener('toggle', () => {
    if (isOpen()) {
      setBackgroundInert(true);
      trigger.setAttribute('aria-expanded', 'true');
      requestAnimationFrame(() => {
        const first = menu.querySelector('.il-index-head button') || items()[0];
        if (first) first.focus({ preventScroll: true });
      });
    } else {
      setBackgroundInert(false);
      trigger.setAttribute('aria-expanded', 'false');
      restoreFocus();
    }
  });

  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = items();
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !menu.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
