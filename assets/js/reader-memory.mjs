/* 阅读位置：只在本机浏览器记住“上次读到哪一章、哪个小节、小节的相对位置”。
   不记录完成度、评分或学习时长；不向服务器发送数据。
   结构：localStorage["ais-reader-position:v1"] = { [readerId]: {slug, headingId, offset, inset?, y, text, updated} }
*/
import { canResume, positionKey, readerPositions } from './reader-position.mjs';

export function initReaderMemory() {
  const article = document.querySelector('article.reader-main');
  const content = article?.querySelector('.reader-content');
  if (!article || !content) return;
  const readerId = document.querySelector('.reader-shell.study-reader')?.dataset.readerId
    || document.querySelector('[data-reader-resume]')?.dataset.readerId
    || 'course';
  const slug = location.pathname;
  const saved = readerPositions()[readerId];
  const headings = [...content.querySelectorAll('h2[id], h3[id]')];
  let armed = false;
  let saveTimer;
  let pendingAt = 0;

  function currentHeading() {
    const marker = window.scrollY + 150;
    let found = null;
    for (const heading of headings) {
      if (!heading.getClientRects().length) continue;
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
      // Keep a heading just below the sticky header visible on return.
      inset: Math.max(0, Math.round(top - window.scrollY)),
      y: Math.max(0, Math.round(window.scrollY)),
      text: (heading?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90),
      updated: Date.now(),
    };
  }

  function persist() {
    // Leaving an untouched tab must not replace another chapter's bookmark.
    if (!pendingAt) return;
    clearTimeout(saveTimer);
    const updated = pendingAt;
    pendingAt = 0;
    if (window.scrollY <= 260 || (banner && !banner.hidden)) return;
    writeState({ ...snapshot(), updated });
  }

  function scheduleSave() {
    if (!armed || document.hidden) return;
    if (!pendingAt) saveTimer = setTimeout(persist, 650);
    pendingAt = Date.now();
  }

  function scrollToSaved(state) {
    const heading = headings.find(item => item.id === state.headingId);
    if (heading) {
      const inset = Number.isFinite(state.inset) && state.inset > 0 ? Math.min(state.inset, 150) : 0;
      const top = heading.getBoundingClientRect().top + window.scrollY + state.offset - inset;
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
  const params = new URLSearchParams(location.search);
  const explicitTarget = location.hash || params.get('find') || params.get('hit') || params.get('part');
  const autoResume = params.get('resume') === '1';
  const sameChapter = canResume(saved) && saved.slug === slug;
  function writeState(state) {
    try {
      const states = readerPositions();
      if (state && states[readerId]?.updated > state.updated) return;
      if (state) states[readerId] = state;
      else delete states[readerId];
      localStorage.setItem(positionKey, JSON.stringify(states));
    } catch { /* 私密模式或配额已满：位置记忆是可选增强 */ }
  }
  function alreadyThere() {
    // On history traversal the browser can restore scroll after this module
    // starts, and the previous page's pagehide may have refreshed localStorage
    // since load. Compare against the latest saved state, never only the
    // load-time snapshot, so a restored position does not show the prompt.
    const latest = readerPositions()[readerId] || saved;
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
    if (banner && !banner.hidden && sameChapter && !explicitTarget && alreadyThere()) {
      banner.hidden = true;
    }
  }

  if (sameChapter && !explicitTarget && !alreadyThere()) {
    if (autoResume) {
      // Show the saved viewport immediately, then align the section once the
      // real fonts have settled. A manual move or explicit URL wins either way.
      if (window.scrollY === 0) {
        window.scrollTo({ top: saved.y, behavior: 'instant' });
        const initialY = window.scrollY;
        const intent = new AbortController();
        for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide']) {
          window.addEventListener(type, () => intent.abort(), { passive: true, signal: intent.signal });
        }
        document.fonts.ready.then(() => {
          if (intent.signal.aborted) return;
          intent.abort();
          const query = new URLSearchParams(location.search);
          if (!location.hash && !query.get('find') && !query.get('hit') && window.scrollY === initialY) {
            scrollToSaved(saved);
          }
        });
      }
    } else if (banner) {
      const text = typeof saved.text === 'string' && saved.text || banner.dataset.labelTop;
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

  // Scroll restoration, a search result and an explicit anchor are navigation,
  // not reading gestures. A real gesture can start saving even during load.
  function arm() { armed = true; }
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, arm, { passive: true });
  }
  if (!explicitTarget && !autoResume && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    setTimeout(arm, 500);
  }
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== positionKey) return;
    const latest = readerPositions()[readerId];
    if (!latest || latest.updated >= pendingAt) {
      clearTimeout(saveTimer);
      pendingAt = 0;
    }
    if (banner && (!latest || latest.slug !== slug || latest.updated !== saved?.updated)) {
      banner.hidden = true;
    }
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) armed = false;
    requestAnimationFrame(() => requestAnimationFrame(hidePromptIfAlreadyThere));
    // Fonts and lazy images can settle slightly later on a history restore.
    setTimeout(hidePromptIfAlreadyThere, 380);
  });
  window.addEventListener('scroll', hidePromptIfAlreadyThere, { passive: true });
  window.addEventListener('scroll', scheduleSave, { passive: true });
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
}
