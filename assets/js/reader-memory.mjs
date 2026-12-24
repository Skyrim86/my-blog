/* 阅读位置：只在本机浏览器记住“上次读到哪一章、哪个小节、小节的相对位置”。
   不记录完成度、评分或学习时长；不向服务器发送数据。
   结构：localStorage["ais-reader-position:v1"] = { [readerId]: {slug, headingId, offset, y, text, updated} }
*/
export function initReaderMemory() {
  const article = document.querySelector('article.reader-main');
  const content = article?.querySelector('.reader-content');
  if (!article || !content) return;
  const key = 'ais-reader-position:v1';
  const storage = (() => { try { return window.localStorage; } catch { return null; } })();
  const readerId = document.querySelector('.reader-shell.study-reader')?.dataset.readerId
    || document.querySelector('[data-reader-resume]')?.dataset.readerId
    || 'course';
  const slug = location.pathname;
  let states = {};
  try { states = JSON.parse(storage?.getItem(key) || '{}') || {}; } catch { states = {}; }
  const saved = states[readerId];
  const headings = [...content.querySelectorAll('h2[id], h3[id]')];
  let armed = false;
  let lastSave = 0;
  let frame = 0;

  function currentHeading() {
    const marker = window.scrollY + 150;
    let found = null;
    for (const heading of headings) {
      const top = heading.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) found = heading;
      else break;
    }
    return found;
  }

  function snapshot() {
    const heading = currentHeading();
    const top = heading ? heading.getBoundingClientRect().top + window.scrollY : 0;
    return {
      slug,
      headingId: heading?.id || '',
      offset: Math.max(0, Math.round(window.scrollY - top)),
      y: Math.max(0, Math.round(window.scrollY)),
      text: (heading?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90),
      updated: Date.now(),
    };
  }

  function persist() {
    if (!storage || !armed) return;
    try {
      states[readerId] = snapshot();
      storage.setItem(key, JSON.stringify(states));
    } catch { /* 私密模式或配额已满：位置记忆是可选增强 */ }
  }

  function scheduleSave() {
    if (!armed) return;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const now = Date.now();
      if (now - lastSave < 700) return;
      lastSave = now;
      persist();
    });
  }

  function scrollToSaved(state) {
    const heading = state.headingId ? document.getElementById(state.headingId) : null;
    if (heading) {
      const top = heading.getBoundingClientRect().top + window.scrollY + Number(state.offset || 0);
      window.scrollTo({ top, behavior: 'instant' });
    } else {
      window.scrollTo({ top: Number(state.y || 0), behavior: 'instant' });
    }
  }

  // Hiding the strip with a keyboard-activated button would otherwise leave
  // focus on <body>. Put it on the section the reader is actually at, or on
  // the chapter title when the strip was at the top of the page.
  function focusReadingPosition() {
    const target = currentHeading() || article.querySelector('.reader-head h1') || article;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }

  const banner = article.querySelector('[data-reader-resume]');
  // 有 URL hash 时尊重显式跳转；?resume=1 时自动恢复；否则只提供轻量的“回到上次位置”。
  const hash = location.hash;
  const autoResume = new URL(location.href).searchParams.get('resume') === '1';
  const sameChapter = saved && saved.slug === slug && (saved.y > 260 || saved.headingId);
  function writeState(state) {
    if (!storage) return;
    try {
      if (state) states[readerId] = state;
      else delete states[readerId];
      storage.setItem(key, JSON.stringify(states));
    } catch { /* 私密模式或配额已满：位置记忆是可选增强 */ }
  }
  function alreadyThere() {
    // On history traversal the browser can restore scroll after this module
    // starts, and the previous page's pagehide may have refreshed localStorage
    // since load. Compare against the latest saved state, never only the
    // load-time snapshot, so a restored position does not show the prompt.
    let latest = saved;
    try {
      latest = JSON.parse(storage?.getItem(key) || '{}')?.[readerId] || saved;
    } catch { /* use the load-time snapshot */ }
    if (!latest) return false;
    const here = snapshot();
    // Browser history restores the scroll position, then lazy figures / the
    // resume strip itself may move content a little.  If the reader is at or
    // past where they left off, offering to "go back" is noise.  Only offer
    // the strip when the current position is meaningfully before the saved
    // heading/offset (or the reader moved to a different heading).
    if (Number(here.y || 0) >= Number(latest.y || 0) - 180) return true;
    if (latest.headingId && here.headingId === latest.headingId) {
      return Math.abs(Number(latest.offset || 0) - here.offset) < 160;
    }
    return !latest.headingId && Math.abs(here.y - Number(latest.y || 0)) < 160;
  }

  function hidePromptIfAlreadyThere() {
    if (banner && !banner.hidden && sameChapter && !hash && alreadyThere()) {
      banner.hidden = true;
    }
  }

  if (sameChapter && !hash && !alreadyThere()) {
    if (autoResume) {
      // 让首屏内容和字体先就位，再恢复位置。
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToSaved(saved)));
    } else if (banner) {
      const text = saved.text || banner.dataset.labelTop;
      banner.querySelector('[data-reader-resume-text]').textContent = text;
      banner.hidden = false;
      banner.querySelector('[data-reader-resume-go]').onclick = () => {
        banner.hidden = true;
        scrollToSaved(saved);
        const heading = saved.headingId ? document.getElementById(saved.headingId) : null;
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      };
      banner.querySelector('[data-reader-resume-dismiss]').onclick = () => {
        banner.hidden = true;
        writeState(snapshot());
        focusReadingPosition();
      };
      banner.querySelector('[data-reader-resume-top]').onclick = () => {
        banner.hidden = true;
        window.scrollTo({ top: 0, behavior: 'instant' });
        writeState(null);
        focusReadingPosition();
      };
    }
  }

  setTimeout(() => { armed = true; }, 1000);
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(() => requestAnimationFrame(hidePromptIfAlreadyThere));
    // Fonts and lazy images can settle slightly later on a history restore.
    setTimeout(hidePromptIfAlreadyThere, 380);
  });
  window.addEventListener('scroll', hidePromptIfAlreadyThere, { passive: true });
  window.addEventListener('scroll', scheduleSave, { passive: true });
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
}
