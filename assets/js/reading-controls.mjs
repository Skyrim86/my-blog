/* Aa 阅读设置：字号、正文宽度、目录显隐、沉浸阅读、公式源码复制、打印与 PDF。 */
export function initReading() {
  const tools = document.querySelector('.reading-controls');
  const article = document.querySelector('article.reader-main');
  if (!tools || !article) return;
  const get = s => tools.querySelector(s);
  const shell = article.closest('.reader-shell');
  const panel = get('#reading-panel');
  const open = get('.reading-open');
  const focus = get('[data-focus-mode]');
  const copy = get('[data-copy-math]');
  const choose = get('.reading-choose');
  const status = get('[role="status"]');
  const compact = matchMedia('(max-width: 900px)');
  const prefs = 'reader-font-percent';
  const widthPrefs = 'reader-width';
  const sidePrefs = 'reader-sidebar';
  const scale = [90, 100, 110, 120, 130, 140];
  const widths = ['narrow', 'standard', 'wide'];
  const sideButtons = [...document.querySelectorAll('[data-side-toggle], .study-collapse')];
  let timer;
  let sidebarShown = true;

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

  // 正文宽度：窄 / 标准 / 宽，只改变版心；普通段落仍受可读行长约束。
  function setWidth(value, persist = true) {
    if (!widths.includes(value)) value = 'standard';
    if (shell) shell.dataset.width = value;
    for (const button of tools.querySelectorAll('[data-reader-width]')) {
      button.setAttribute('aria-pressed', String(button.dataset.readerWidth === value));
    }
    if (persist) writePref(widthPrefs, value);
  }
  setWidth(widths.includes(readPref(widthPrefs, 'standard')) ? readPref(widthPrefs, 'standard') : 'standard', false);
  for (const button of tools.querySelectorAll('[data-reader-width]')) {
    button.onclick = () => setWidth(button.dataset.readerWidth);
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
  sidebarShown = readPref(sidePrefs, 'shown') !== 'hidden';
  applySidebar(sidebarShown);
  for (const button of sideButtons) {
    button.onclick = () => {
      const drawer = button.closest('.study-drawer');
      if (drawer) { drawer.close(); return; }
      if (compact.matches) return;
      applySidebar(!sidebarShown);
      writePref(sidePrefs, sidebarShown ? 'shown' : 'hidden');
    };
  }
  compact.addEventListener('change', () => applySidebar(sidebarShown));

  function setFocus(on) {
    document.body.classList.toggle('reading-focus', on);
    focus.textContent = on ? tools.dataset.exit : tools.dataset.focus;
    focus.setAttribute('aria-pressed', String(on));
    expand(false);
    open.focus({ preventScroll: true });
  }
  focus.onclick = () => setFocus(!document.body.classList.contains('reading-focus'));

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
  open.onclick = () => { stopCopy(); expand(panel.hidden); };
  document.addEventListener('click', event => {
    if (!panel.hidden && !tools.contains(event.target)) expand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open], .reader-search:not([hidden])')) return;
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
    const menu = shell.querySelector('.study-menu');
    if (menu) tools.prepend(menu);
    shell.before(tools);
  }
  tools.hidden = false;
}
