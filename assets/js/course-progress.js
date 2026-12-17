/* 课程续读：只在浏览器本地保存最近阅读的已发布章节与当前小节，不发网络请求。 */
(() => {
  'use strict';

  const STORAGE_KEY = 'skyrim-course-progress-v1';
  const track = document.querySelector('[data-course-track]');

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return value && value.version === 1 ? value : null;
    } catch {
      return null;
    }
  }

  if (track) {
    const courseId = track.dataset.courseId || '';
    const chapterTitle = track.dataset.chapterTitle || '';
    const headings = Array.from(document.querySelectorAll(
      '.reader-content h2[id], .reader-content h3[id], .reader-content h4[id]'
    ));
    let pending = 0;
    let lastSaved = '';

    const save = () => {
      pending = 0;
      let heading = '';
      for (const item of headings) {
        if (!item.getClientRects().length) continue;
        const top = item.getBoundingClientRect().top;
        if (top <= 150) heading = item.id;
        else break;
      }
      const payload = JSON.stringify({
        version: 1,
        courseId,
        path: location.pathname,
        heading,
        title: chapterTitle,
      });
      if (payload === lastSaved) return;
      lastSaved = payload;
      try {
        localStorage.setItem(STORAGE_KEY, payload);
      } catch {
        /* 隐私模式或存储已满时不影响阅读。 */
      }
    };
    const scheduleSave = () => {
      if (!pending) pending = requestAnimationFrame(save);
    };

    window.addEventListener('scroll', scheduleSave, { passive: true });
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') save();
    });
    save();
  }

  for (const button of document.querySelectorAll('[data-course-resume]')) {
    const saved = readProgress();
    if (!saved || saved.courseId !== button.dataset.courseId) continue;
    let paths = [];
    try {
      paths = JSON.parse(button.dataset.coursePaths || '[]');
    } catch {
      continue;
    }
    if (!Array.isArray(paths) || !paths.includes(saved.path)) continue;

    let href = saved.path;
    if (saved.heading) href += '#' + saved.heading;
    try {
      const target = new URL(href, location.origin);
      if (target.origin !== location.origin) continue;
      button.href = target.pathname + target.search + target.hash;
    } catch {
      continue;
    }
    button.textContent = (button.dataset.label || '继续上次阅读') +
      (saved.title ? ' · ' + saved.title : '');
    button.hidden = false;
  }
})();
