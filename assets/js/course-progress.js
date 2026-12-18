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
    // 直接使用目录选中的小节，避免再次测量整篇长文。
    let current;
    function save() {
      if (!current || document.visibilityState === 'hidden') return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          version: 1,
          courseId,
          path: location.pathname,
          title: chapterTitle,
          heading: current.id,
          section: current.label,
          part: track.querySelector('.reader-content')?.dataset.part,
        }));
      } catch {
        /* 隐私模式或存储已满时不影响阅读。 */
      }
    }
    document.addEventListener('course-section', event => {
      current = event.detail;
      save();
    });
    document.addEventListener('visibilitychange', save);
    window.addEventListener('pageshow', save);
  }

  function refresh(button) {
    button.hidden = true;
    const saved = readProgress();
    if (!saved || saved.courseId !== button.dataset.courseId) return;
    let paths = [];
    try {
      paths = JSON.parse(button.dataset.coursePaths || '[]');
    } catch {
      return;
    }
    if (!Array.isArray(paths) || !paths.includes(saved.path)) return;

    let href = saved.path;
    if (saved.heading) href += '#' + saved.heading;
    try {
      const target = new URL(href, location.origin);
      if (target.origin !== location.origin) return;
      if (typeof saved.part === 'string') target.searchParams.set('part', saved.part);
      button.href = target.pathname + target.search + target.hash;
    } catch {
      return;
    }
    button.textContent = button.dataset.label;
    const position = document.createElement('small');
    const parts = [saved.title, saved.section].filter(Boolean);
    position.textContent = parts.join(' · ');
    const note = document.createElement('small');
    note.textContent = button.dataset.position;
    button.append(position, note);
    button.hidden = false;
  }

  const buttons = document.querySelectorAll('[data-course-resume]');
  if (buttons.length) {
    const update = () => buttons.forEach(refresh);
    update();
    window.addEventListener('pageshow', update);
    window.addEventListener('storage', update);
  }
})();
