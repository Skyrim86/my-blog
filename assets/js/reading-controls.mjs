/* Aa 阅读设置：字号、正文宽度、目录显隐、沉浸阅读、公式源码复制、打印与 PDF。 */
export function initReading() {
  const tools = document.querySelector('.reading-controls');
  const article = document.querySelector('article.reader-main');
  if (!tools || !article) return;
  const get = s => tools.querySelector(s);
  const shell = article.closest('.reader-shell');
  const side = shell?.querySelector('.reader-side') || document.getElementById('book-contents');
  const panel = get('#reading-panel');
  const open = get('.reading-open');
  const focus = get('[data-focus-mode]');
  const copy = get('[data-copy-math]');
  const choose = get('.reading-choose');
  const status = get('[role="status"]');
  const compact = matchMedia('(max-width: 900px)');
  const prefs = 'reader-font-percent';
  const widthPrefs = 'reader-width';
  const leadingPrefs = 'reader-leading';
  const sidePrefs = 'reader-sidebar';
  const scale = [90, 100, 110, 120, 130, 140];
  const widths = ['standard', 'wide', 'max'];
  const leadings = ['compact', 'normal', 'relaxed'];
  const sideButtons = [...document.querySelectorAll('[data-side-toggle], .study-collapse')];
  let timer;
  let sidebarShown = true;
  let focusSideOpen = false;

  function readPref(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }
  function writePref(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Optional preference */ }
  }
  function notify(text) {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => { status.textContent = ''; }, 2400);
  }
  function expand(show) {
    panel.hidden = !show;
    // Reopening starts from the top: on short viewports the panel scrolls
    // internally, and it must not stay halfway down from the previous visit.
    if (show) panel.scrollTop = 0;
    open.setAttribute('aria-expanded', String(show));
  }
  function resize(value) {
    if (!scale.includes(value)) value = 100;
    article.style.setProperty('--reader-zoom', String(value / 100));
    get('output').textContent = value + '%';
    for (const button of tools.querySelectorAll('[data-step-size]')) {
      const next = scale[scale.indexOf(value) + Number(button.dataset.stepSize)];
      button.disabled = !next;
      button.onclick = () => save(next);
    }
  }
  function save(value) {
    resize(value);
    writePref(prefs, String(value));
  }
  let initial = Number(readPref(prefs, 100));
  resize(initial);
  get('[data-reset-size]').onclick = () => save(100);

  // 正文宽度：标准 / 宽屏 / 最大化，只改变版心；普通段落仍受可读行长约束。
  function setWidth(value, persist = true) {
    if (value === 'narrow') value = 'standard';
    if (!widths.includes(value)) value = 'standard';
    if (shell) shell.dataset.width = value;
    for (const button of tools.querySelectorAll('[data-reader-width]')) {
      button.setAttribute('aria-pressed', String(button.dataset.readerWidth === value));
    }
    if (persist) writePref(widthPrefs, value);
  }
  setWidth(readPref(widthPrefs, 'standard'), false);
  for (const button of tools.querySelectorAll('[data-reader-width]')) {
    button.onclick = () => setWidth(button.dataset.readerWidth);
  }

  // 行距：紧凑 / 适中 / 宽松。写入阅读器内层，标题与公式间距保持比例。
  function setLeading(value, persist = true) {
    if (!leadings.includes(value)) value = 'normal';
    article.dataset.leading = value;
    for (const button of tools.querySelectorAll('[data-reader-leading]')) {
      button.setAttribute('aria-pressed', String(button.dataset.readerLeading === value));
    }
    if (persist) writePref(leadingPrefs, value);
  }
  setLeading(readPref(leadingPrefs, 'normal'), false);
  for (const button of tools.querySelectorAll('[data-reader-leading]')) {
    button.onclick = () => setLeading(button.dataset.readerLeading);
  }

  // 桌面端目录显隐；窄屏仍使用原生 dialog 抽屉，不把同一棵树复制两份。
  function applySidebar(show) {
    sidebarShown = show;
    if (shell) shell.classList.toggle('is-side-hidden', !show && !compact.matches);
    for (const button of sideButtons) {
      button.setAttribute('aria-expanded', String(show));
      if (button.classList.contains('study-collapse')) {
        button.title = show ? tools.dataset.hideContents || '' : tools.dataset.showContents || '';
      }
      if (button.classList.contains('reading-side-btn')) {
        button.setAttribute('aria-label', (show ? tools.dataset.hideContents : tools.dataset.showContents) || '');
        button.title = button.getAttribute('aria-label');
      }
    }
  }
  // Hiding/showing the contents changes the sheet width. Keep the first
  // visible character of body text under the sticky header at the same
  // viewport height. A block-top anchor drifts when a long paragraph reflows;
  // a character-range anchor stays on the line the reader was actually at.
  // This only adjusts window scroll: hash, lesson, reading mode and stored
  // preferences are untouched, and the sidebar's own scroll is never moved.
  function charRect(node, index) {
    const range = document.createRange();
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    return range.getBoundingClientRect();
  }
  function readingAnchor() {
    const root = article.querySelector('.post-content');
    if (!root) return null;
    const header = document.querySelector('.il-header');
    // In focus mode the sticky header is hidden, but exiting focus brings it
    // back. Use the same content-top reserve in both layouts so the anchored
    // line never lands underneath the returning header.
    const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--il-header-h'));
    const safeTop = Math.max(8, header && header.getClientRects().length
      ? header.getBoundingClientRect().bottom + 0.5
      : (Number.isFinite(headerH) ? headerH + 0.5 : 70.5));
    // Inline math and Chinese text share a baseline but have different glyph
    // box tops, and DOM order is not visual order once a formula wraps. Pick
    // the topmost visible glyph on the first readable line, not simply the
    // first node encountered in DOM order.
    let best = null;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const value = node.nodeValue || '';
      if (!value.trim() || node.parentElement?.closest('.katex-mathml, .il-sr, .sr-only, .part-off, [hidden]')) continue;
      const whole = document.createRange();
      whole.selectNodeContents(node);
      const rects = whole.getClientRects();
      if (!rects.length || rects[rects.length - 1].bottom <= safeTop) continue;
      if (rects[0].top >= innerHeight) break;
      if (best && rects[0].top > Math.min(innerHeight, safeTop + 140)) break;
      let lo = 0, hi = value.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (charRect(node, mid).bottom > safeTop) hi = mid; else lo = mid + 1;
      }
      while (lo < value.length && /\s/.test(value[lo])) lo++;
      if (lo >= value.length) continue;
      const rect = charRect(node, lo);
      if (!rect.width && !rect.height) continue;
      if (!best || rect.top < best.top - 0.5) best = { node, offset: lo, top: rect.top };
    }
    return best;
  }
  function keepReadingAnchor(snapshot) {
    if (!snapshot || !snapshot.node.isConnected) return;
    const delta = charRect(snapshot.node, snapshot.offset).top - snapshot.top;
    // The page opts into smooth scrolling for intentional nav/anchor jumps;
    // this compensation must land before the next paint, not animate there.
    if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, left: 0, behavior: 'instant' });
  }
  sidebarShown = readPref(sidePrefs, 'shown') !== 'hidden';
  applySidebar(sidebarShown);
  for (const button of sideButtons) {
    button.onclick = () => {
      if (document.body.classList.contains('reading-focus')) { toggleFocusSide(); return; }
      const drawer = button.closest('.study-drawer');
      if (drawer) { drawer.close(); return; }
      if (compact.matches) return;
      const anchor = readingAnchor();
      applySidebar(!sidebarShown);
      writePref(sidePrefs, sidebarShown ? 'shown' : 'hidden');
      keepReadingAnchor(anchor);
    };
  }
  compact.addEventListener('change', () => applySidebar(sidebarShown));

  // 专注模式下的目录是覆盖在正文上的抽屉；普通模式侧栏偏好不被改写。
  function syncFocusSide() {
    if (!shell) return;
    shell.classList.toggle('is-focus-side-open', focusSideOpen);
    for (const button of sideButtons) {
      if (document.body.classList.contains('reading-focus')) {
        button.setAttribute('aria-expanded', String(focusSideOpen));
      }
    }
  }
  function toggleFocusSide(open = !focusSideOpen) {
    focusSideOpen = Boolean(open);
    syncFocusSide();
    if (focusSideOpen) {
      get('.study-close')?.focus({ preventScroll: true });
    } else {
      get('.reading-side-btn')?.focus({ preventScroll: true });
    }
  }
  side?.addEventListener('click', event => {
    if (!focusSideOpen || !event.target.closest('a[href]')) return;
    focusSideOpen = false;
    syncFocusSide();
  });
  // Clicking the scrim closes the focus-mode contents overlay without
  // activating anything underneath it.
  document.addEventListener('click', event => {
    if (!focusSideOpen) return;
    if (side?.contains(event.target) || event.target.closest('.reading-controls, .study-drawer')) return;
    event.preventDefault();
    event.stopPropagation();
    toggleFocusSide(false);
  }, true);

  const focusExit = get('[data-focus-exit]');
  function setFocus(on) {
    // Toggling chrome changes layout height; keep the first visible reading line anchored.
    const anchor = readingAnchor();
    document.body.classList.toggle('reading-focus', on);
    if (on) focusSideOpen = false;
    syncFocusSide();
    focus.textContent = on ? tools.dataset.exit : tools.dataset.focus;
    focus.setAttribute('aria-pressed', String(on));
    if (focusExit) focusExit.hidden = !on;
    expand(false);
    keepReadingAnchor(anchor);
    (on ? focusExit || open : open).focus({ preventScroll: true });
  }
  focus.onclick = () => setFocus(!document.body.classList.contains('reading-focus'));
  focusExit.onclick = () => setFocus(false);

  // Only expose original TeX. Imported PDF glyphs do not carry a reliable TeX source.
  const tex = '.katex:has(annotation[encoding="application/x-tex"])';
  const targets = new Set();
  function stopCopy() {
    for (const node of targets) {
      node.removeAttribute('tabindex');
      node.classList.remove('reading-target');
    }
    targets.clear();
    choose.hidden = true;
  }
  function startCopy() {
    expand(false);
    for (const node of article.querySelectorAll(tex)) {
      if (node.hasAttribute('tabindex') || node.closest('a,button,summary')) continue;
      node.tabIndex = 0;
      node.classList.add('reading-target');
      targets.add(node);
    }
    choose.hidden = false;
    get('[data-stop-copy]').focus({ preventScroll: true });
  }
  async function copyFormula(event) {
    if (choose.hidden) return;
    const target = event.target.closest('.reading-target');
    if (!target || !targets.has(target)) return;
    event.preventDefault();
    const raw = target.querySelector('annotation[encoding="application/x-tex"]').textContent.trim();
    stopCopy();
    try {
      await navigator.clipboard.writeText(raw);
      notify(tools.dataset.copied);
    } catch { window.prompt(tools.dataset.manual, raw); }
  }
  copy.hidden = !article.querySelector(tex);
  copy.onclick = startCopy;
  get('[data-stop-copy]').onclick = () => { stopCopy(); open.focus({ preventScroll: true }); };
  article.addEventListener('click', copyFormula);
  article.addEventListener('keydown', event => {
    if (['Enter', ' '].includes(event.key)) void copyFormula(event);
  });

  // Code blocks: the fresh reader bundle does not load a11y-controls.js, so
  // the copy buttons are added here. Chroma renders its line-number column as
  // an earlier <code> cell; read the final code cell, which is the untouched
  // source (newlines and tabs intact, no line numbers), and never re-render or
  // trim it. A copy entry is only added where the original text exists.
  const codeLabel = tools.dataset.codeCopy || '';
  const codeCopied = tools.dataset.codeCopied || '';
  function copyPlainText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); }
      catch (error) { reject(error); }
      finally { area.remove(); }
    });
  }
  if (codeLabel) {
    for (const block of article.querySelectorAll('.reader-content .code-block')) {
      const bar = block.querySelector('.code-head');
      const cells = block.querySelectorAll('.highlight pre > code');
      const code = cells.length ? cells[cells.length - 1] : block.querySelector('pre > code');
      if (!bar || !code || bar.querySelector('.copy-code')) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-code';
      button.textContent = codeLabel;
      const hint = (block.querySelector('.code-file')?.textContent || block.querySelector('.code-lang')?.textContent || '').trim();
      const fullLabel = text => hint ? `${text} — ${hint}` : text;
      button.setAttribute('aria-label', fullLabel(codeLabel));
      let labelTimer;
      button.addEventListener('click', () => {
        copyPlainText(code.textContent).then(() => {
          button.textContent = codeCopied || codeLabel;
          button.setAttribute('aria-label', fullLabel(codeCopied || codeLabel));
          clearTimeout(labelTimer);
          labelTimer = setTimeout(() => {
            button.textContent = codeLabel;
            button.setAttribute('aria-label', fullLabel(codeLabel));
          }, 2000);
        }).catch(() => { window.prompt(codeLabel, code.textContent); });
      });
      bar.appendChild(button);
    }
  }

  open.onclick = () => { stopCopy(); expand(panel.hidden); };
  document.addEventListener('click', event => {
    if (!panel.hidden && !tools.contains(event.target)) expand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || document.querySelector('dialog[open], .reader-search:not([hidden])')) return;
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'f' &&
        !event.target.closest('input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      setFocus(!document.body.classList.contains('reading-focus'));
      return;
    }
    if (event.key !== 'Escape') return;
    if (document.body.classList.contains('reading-focus') && focusSideOpen) {
      toggleFocusSide(false);
      return;
    }
    if (!choose.hidden || !panel.hidden) {
      stopCopy();
      expand(false);
      open.focus({ preventScroll: true });
    } else if (document.body.classList.contains('reading-focus')) setFocus(false);
  });
  const print = get('[data-print-page]');
  print.onclick = async () => {
    expand(false);
    print.disabled = true;
    try {
      if (article.querySelector('[data-reader-text]')) {
        notify(tools.dataset.loading);
        await article.preparePrint?.();
        if (article.querySelector('[data-reader-text]')) return notify(tools.dataset.retry);
      }
      const images = [...article.querySelectorAll('img')];
      for (const img of images) img.loading = 'eager';
      await Promise.allSettled(images.map(image => image.decode()));
      await document.fonts.ready;
      window.print();
    } finally { print.disabled = false; }
  };
  if (shell) {
    shell.before(tools);
  }
  tools.hidden = false;
}
