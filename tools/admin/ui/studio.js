/* ITERLIGHT Studio · 课程工作区的嵌入接线。
   Course Studio 仍是独立的 Python 本地服务（默认 127.0.0.1:1416）；这里只负责：
   - 首次切到「课程」时探活并按需设置 iframe 地址（?embed=1&theme=…）
   - 主题切换时 postMessage 给 iframe；不重载 iframe，避免丢掉未保存的章节编辑
   - 重试 / 重新载入 / 新标签打开 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const course = { url: null, origin: null, loaded: false, initialized: false, busy: false, bound: false };

  function theme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function embedUrl(extra = '') {
    const url = new URL(course.url || 'http://127.0.0.1:1416/');
    url.searchParams.set('embed', '1');
    url.searchParams.set('theme', theme());
    if (extra) url.searchParams.set('_r', String(Date.now()));
    return url.toString();
  }

  function standaloneUrl() {
    const url = new URL(course.url || 'http://127.0.0.1:1416/');
    url.searchParams.set('theme', theme());
    return url.toString();
  }

  function postTheme() {
    const frame = $('course-frame');
    if (!frame || !course.loaded || !course.origin) return;
    try {
      frame.contentWindow?.postMessage({ type: 'iterlight-theme', theme: theme() }, course.origin);
    } catch { /* iframe 还没就绪时忽略；load 后会再发一次 */ }
  }

  function setState(text, tone = '') {
    const chip = $('course-embed-state');
    if (!chip) return;
    chip.textContent = text;
    chip.dataset.tone = tone;
  }

  function showFallback(message) {
    const frame = $('course-frame');
    const fallback = $('course-fallback');
    if (frame) frame.hidden = true;
    if (fallback) {
      fallback.hidden = false;
      const p = fallback.querySelector('[data-course-msg]');
      if (p) p.textContent = message;
    }
  }

  function showFrame() {
    const frame = $('course-frame');
    const fallback = $('course-fallback');
    if (fallback) fallback.hidden = true;
    if (frame) frame.hidden = false;
  }

  async function loadFrame({ force = false } = {}) {
    const frame = $('course-frame');
    if (!frame || !course.url) return;
    showFrame();
    if (!course.loaded || force) {
      course.loaded = true;
      frame.src = embedUrl(force ? 'reload' : '');
    }
  }

  async function probeAndLoad({ force = false } = {}) {
    if (course.busy) return;
    course.busy = true;
    setState('正在连接课程工作台…');
    try {
      const info = await (await fetch('/api/studio/course-status')).json();
      if (info.url) {
        course.url = info.url;
        course.origin = new URL(info.url).origin;
      }
      const label = $('course-url-label');
      if (label && course.url) label.textContent = course.url;
      if (info.running) {
        const state = $('course-embed-state');
        if (state) state.dataset.tone = 'ok';
        setState(`课程工作台已连接 · ${info.detail || ''}`.trim(), 'ok');
        await loadFrame({ force: force || !course.loaded });
      } else {
        setState('课程工作台未启动', 'warn');
        showFallback(`没有在 ${course.url || '配置的地址'} 找到课程工作台（${info.detail || '未响应'}）。请用「启动 ITERLIGHT Studio.bat」同时启动管理页和课程工作台，或单独运行「启动课程工作台.bat」后再点重试。`);
      }
    } catch (err) {
      setState('课程工作台状态读取失败', 'warn');
      showFallback(`无法读取课程工作台状态：${err.message}`);
    } finally {
      course.busy = false;
    }
  }

  async function initCourseWorkspace() {
    if (!course.bound) bind();
    if (course.initialized) return;
    course.initialized = true;
    try {
      const info = await (await fetch('/api/studio')).json();
      course.url = info.courseStudioUrl || 'http://127.0.0.1:1416/';
      course.origin = new URL(course.url).origin;
      const label = $('course-url-label');
      if (label) label.textContent = course.url;
      const open = $('course-open');
      if (open) open.dataset.url = course.url;
    } catch {
      course.url = 'http://127.0.0.1:1416/';
    }
    await probeAndLoad();
  }

  function bind() {
    if (course.bound) return;
    course.bound = true;
    $('course-retry')?.addEventListener('click', () => probeAndLoad({ force: true }));
    $('course-reload')?.addEventListener('click', () => {
      if (course.loaded) loadFrame({ force: true });
      else probeAndLoad({ force: true });
    });
    $('course-open')?.addEventListener('click', () => {
      window.open(standaloneUrl(), '_blank', 'noopener');
    });
    $('course-frame')?.addEventListener('load', () => {
      if (!course.loaded) return;
      postTheme();
      const state = $('course-embed-state');
      if (state && state.dataset.tone === 'ok') state.textContent = '课程工作台已连接';
    });
    // 管理页主题切换 → 只发消息给 iframe（不重载，保留未保存编辑）。
    new MutationObserver(() => postTheme()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('message', (ev) => {
      const data = ev.data || {};
      if (data.type === 'iterlight-ready') postTheme();
    });
  }

  window.initCourseWorkspace = initCourseWorkspace;
  window.iterlightCourse = course;
})();
