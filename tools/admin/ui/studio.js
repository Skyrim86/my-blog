/* ITERLIGHT Studio · 课程工作区的嵌入接线。
   Course Studio 仍是独立的 Python 本地服务（默认 127.0.0.1:1416）；这里负责：
   - 首次切到「课程」时探活并按需设置 iframe 地址（?embed=1&theme=…）
   - 课程 tab 激活时每 6 秒探活 /api/studio/course-status：子进程退出后立即显示离线 fallback / 重试
   - 课程工作台 postMessage 上报当前站内路径；父页用管理页右栏预览（HugoPreview）显示真实页面
   - 主题切换时 postMessage 给 iframe；不重载 iframe，避免丢掉未保存的章节编辑
   - 重试 / 重新载入 / 新标签打开 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const POLL_MS = 6000;
  const COURSE_DEFAULT_URL = 'http://127.0.0.1:1416/';
  const course = {
    url: null,
    origin: null,
    loaded: false,
    initialized: false,
    busy: false,
    bound: false,
    alive: null,
    timer: null,
    retryQueued: false,
    lastHash: '',
    hooks: false,
    preview: {
      path: null,
      dirty: false,
      basePath: '/',
      enabled: null,
      running: null,
      ready: false,
      port: null,
      envLoaded: false,
      seq: 0,
    },
  };

  async function getJson(path) {
    const res = await fetch(path, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function theme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function embedUrl(extra = '') {
    const url = new URL(course.url || COURSE_DEFAULT_URL);
    url.searchParams.set('embed', '1');
    url.searchParams.set('theme', theme());
    if (extra) url.searchParams.set('_r', String(Date.now()));
    if (course.lastHash) url.hash = course.lastHash;
    return url.toString();
  }

  // “新标签打开”仍可用，但打开的是管理页收口后的嵌入外壳（?embed=1），
  // 不再暴露带旧 --all 发布表单的完整旧壳。
  function standaloneUrl() {
    const url = new URL(course.url || COURSE_DEFAULT_URL);
    url.searchParams.set('embed', '1');
    url.searchParams.set('theme', theme());
    if (course.lastHash) url.hash = course.lastHash;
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
      const title = fallback.querySelector('strong');
      if (title) title.textContent = '课程工作台未启动';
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

  // 隐藏并真正离开 iframe 当前文档：否则杀掉的子进程页面还会停在原地显示旧的“已连接”。
  function stopFrame() {
    const frame = $('course-frame');
    if (!frame) return;
    frame.hidden = true;
    if (frame.hasAttribute('src')) {
      frame.src = 'about:blank';
      frame.removeAttribute('src');
    }
    course.loaded = false;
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

  function applyCourseUrl(value) {
    if (!value) return;
    let url;
    try {
      url = new URL(value, location.origin);
    } catch {
      return;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (course.url === url.toString()) return;
    course.url = url.toString();
    course.origin = url.origin;
    const label = $('course-url-label');
    if (label) label.textContent = course.url;
    const open = $('course-open');
    if (open) open.dataset.url = course.url;
  }

  async function probeCourseStatus({ forceFrame = false, manual = false } = {}) {
    if (course.busy) {
      if (forceFrame || manual) course.retryQueued = true;
      return;
    }
    course.busy = true;
    const wasAlive = course.alive;
    if (manual || wasAlive !== true) setState('正在连接课程工作台…');
    try {
      const info = await getJson('/api/studio/course-status');
      applyCourseUrl(info.url || '');
      if (info.running) {
        course.alive = true;
        if (!course.loaded || forceFrame || wasAlive !== true) {
          await loadFrame({ force: forceFrame || !course.loaded || wasAlive === false });
        } else {
          showFrame();
        }
        setState(`课程工作台已连接${info.detail ? ` · ${info.detail}` : ''}`, 'ok');
      } else {
        course.alive = false;
        setState('课程工作台未启动', 'warn');
        showFallback(`没有在 ${course.url || '配置的地址'} 找到课程工作台（${info.detail || '未响应'}）。请用「启动 ITERLIGHT Studio.bat」同时启动管理页和课程工作台，或单独运行「启动课程工作台.bat」后再点重试。`);
        stopFrame();
      }
    } catch (err) {
      course.alive = false;
      setState('课程工作台状态读取失败', 'warn');
      showFallback(`无法读取课程工作台状态：${err.message}`);
      stopFrame();
    } finally {
      course.busy = false;
      if (course.retryQueued) {
        course.retryQueued = false;
        setTimeout(() => { void probeCourseStatus({ forceFrame: true, manual: true }); }, 0);
      }
    }
  }

  /* ---------- 管理页右栏预览（课程工作台在 iframe 内上报当前站内路径） ---------- */

  function normalizeBase(value) {
    let base = typeof value === 'string' && value ? value : '/';
    if (!base.startsWith('/')) base = `/${base}`;
    if (!base.endsWith('/')) base += '/';
    return base;
  }

  function compactPath(path) {
    const parts = String(path || '').split('/').filter(Boolean);
    if (parts.length <= 3) return `/${parts.join('/')}/`;
    return `…/${parts.slice(-2).join('/')}/`;
  }

  function isCoursePath(value) {
    if (typeof value !== 'string' || value.length > 600) return false;
    if (!value.startsWith('/courses/') || value.startsWith('//')) return false;
    if (/[\s\\?#]/.test(value) || value.includes('..')) return false;
    return true;
  }

  function setPreviewFact(text, tone = 'idle', dirty = false) {
    const shell = window.XingjianShell;
    if (shell?.setPreviewFact) {
      shell.setPreviewFact({ text, tone, dirty });
      return;
    }
    const status = $('preview-status');
    if (status) {
      status.dataset.tone = tone;
      status.textContent = text;
    }
    const badge = $('preview-dirty-badge');
    if (badge) badge.hidden = !dirty;
  }

  function previewHref() {
    const p = course.preview;
    if (!p.port || !p.path) return '';
    const base = normalizeBase(p.basePath);
    return `http://127.0.0.1:${p.port}${base}${p.path.replace(/^\//, '')}`;
  }

  // 用缓存的状态渲染课程预览。绝不把“未运行 / --no-preview”显示成可用；未保存只标记、不假装即时。
  function applyCoursePreview({ refresh = false } = {}) {
    const p = course.preview;
    const frame = $('preview-frame');
    const open = $('preview-open');
    if (!frame || !p.path) return;
    const stage = frame.closest('.preview-stage');
    const disabled = p.enabled === false && !p.running;
    let text = '预览：读取状态…';
    let tone = 'busy';
    let dirty = false;
    let src = '';
    if (p.running === null) {
      text = '预览：读取状态…';
    } else if (disabled) {
      text = '预览已关闭（--no-preview）';
      tone = 'idle';
    } else if (!p.running) {
      text = '预览未运行（点「重启」启动）';
      tone = 'idle';
    } else if (!p.ready) {
      text = '预览启动中…';
      tone = 'busy';
    } else {
      src = previewHref();
      text = `预览 :${p.port} · 已保存版本 · ${compactPath(p.path)}${p.dirty ? ' · 未含未保存改动' : ''}`;
      tone = p.dirty ? 'warn' : 'ok';
      dirty = p.dirty;
    }
    setPreviewFact(text, tone, dirty);
    if (stage) {
      let state = 'empty';
      if (disabled || (p.running === false && p.enabled !== false)) state = 'off';
      else if (p.running === true && !p.ready) state = 'course-starting';
      else if (p.running === true && p.ready && src) state = 'ready';
      stage.dataset.preview = state;
    }
    if (src) {
      const current = frame.getAttribute('src') || '';
      const currentBase = current.split('?')[0];
      if (refresh || currentBase !== src) {
        let url = src;
        if (refresh || current) {
          url += (url.includes('?') ? '&' : '?') + `_studio=${Date.now()}`;
        }
        frame.src = url;
      }
      open?.setAttribute('href', src);
    } else {
      if (frame.hasAttribute('src')) frame.removeAttribute('src');
      open?.setAttribute('href', '#');
    }
  }

  async function refreshCoursePreview({ refresh = false } = {}) {
    const p = course.preview;
    const seq = ++p.seq;
    try {
      if (!p.envLoaded) {
        const state = await getJson('/api/state');
        if (seq !== p.seq) return;
        p.basePath = normalizeBase(state.basePath);
        p.enabled = state.previewEnabled !== false;
        p.port = state.preview?.port ?? state.previewPort ?? null;
        p.running = Boolean(state.preview?.running);
        p.ready = Boolean(state.preview?.ready);
        p.envLoaded = true;
      } else {
        const status = await getJson('/api/preview/status');
        if (seq !== p.seq) return;
        p.port = status.port ?? p.port;
        p.running = Boolean(status.running);
        p.ready = Boolean(status.ready);
      }
      applyCoursePreview({ refresh });
    } catch (err) {
      if (seq !== p.seq) return;
      setPreviewFact(`预览状态读取失败：${err.message}`, 'warn', p.dirty);
    }
  }

  function setCoursePreview(path, { dirty = false, hash = '', refresh = false } = {}) {
    if (!isCoursePath(path)) return;
    course.preview.path = path;
    course.preview.dirty = Boolean(dirty);
    if (hash && /^#[^\s]*$/.test(hash)) course.lastHash = hash;
    applyCoursePreview(); // 先用缓存状态立即更新路径（不等待下一轮探活）
    void refreshCoursePreview({ refresh });
  }

  /* ---------- 在 app.js 的共享预览栏上接入课程语义（不改 app.js） ---------- */

  function installPreviewHooks() {
    if (course.hooks) return;
    course.hooks = true;
    const originalRender = window.renderPreviewStatus;
    if (typeof originalRender === 'function' && !originalRender.__iterlightCourse) {
      const wrapped = function (...args) {
        if (document.body.dataset.tab === 'course' && course.preview.path) {
          applyCoursePreview();
          return;
        }
        return originalRender.apply(this, args);
      };
      wrapped.__iterlightCourse = true;
      window.renderPreviewStatus = wrapped;
    }
    const originalRestart = window.restartPreview;
    if (typeof originalRestart === 'function' && !originalRestart.__iterlightCourse) {
      const wrapped = async function (...args) {
        const result = await originalRestart.apply(this, args);
        if (document.body.dataset.tab === 'course' && course.preview.path) {
          await refreshCoursePreview({ refresh: true });
        }
        return result;
      };
      wrapped.__iterlightCourse = true;
      window.restartPreview = wrapped;
    }
  }

  /* ---------- 课程子进程探活与 iframe 生命周期 ---------- */

  function courseTick() {
    if (document.hidden || document.body.dataset.tab !== 'course') return;
    void probeCourseStatus();
    void refreshCoursePreview();
  }

  function startPolling() {
    if (course.timer) return;
    course.timer = setInterval(courseTick, POLL_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && document.body.dataset.tab === 'course') courseTick();
    });
  }

  function onChildMessage(ev) {
    const frame = $('course-frame');
    if (!frame || ev.source !== frame.contentWindow) return;
    if (course.origin && ev.origin !== course.origin) return;
    const data = ev.data || {};
    if (data.type === 'iterlight-ready') {
      postTheme();
      return;
    }
    if (data.type === 'iterlight-course-offline') {
      void probeCourseStatus({ manual: true });
      return;
    }
    if (data.type === 'iterlight-course-preview') {
      setCoursePreview(data.path, {
        dirty: Boolean(data.dirty),
        hash: typeof data.hash === 'string' ? data.hash : '',
        refresh: Boolean(data.refresh),
      });
    }
  }

  async function initCourseWorkspace() {
    installPreviewHooks();
    if (!course.bound) bind();
    if (!course.initialized) {
      course.initialized = true;
      try {
        const info = await getJson('/api/studio');
        applyCourseUrl(info.courseStudioUrl || COURSE_DEFAULT_URL);
      } catch {
        applyCourseUrl(COURSE_DEFAULT_URL);
      }
      if (!course.url) applyCourseUrl(COURSE_DEFAULT_URL);
      if (!course.preview.path) course.preview.path = '/courses/';
      startPolling();
      await Promise.all([
        probeCourseStatus({ manual: true }),
        refreshCoursePreview(),
      ]);
      return;
    }
    // 切回课程 tab：立即探活（不等待 6 秒轮询），并刷新右栏预览状态。
    await Promise.all([
      probeCourseStatus({ manual: course.alive !== true }),
      refreshCoursePreview(),
    ]);
  }

  function bind() {
    if (course.bound) return;
    course.bound = true;
    $('course-retry')?.addEventListener('click', () => {
      void probeCourseStatus({ forceFrame: true, manual: true });
    });
    $('course-reload')?.addEventListener('click', () => {
      void probeCourseStatus({ forceFrame: true, manual: true });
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
    window.addEventListener('message', onChildMessage);
  }

  window.initCourseWorkspace = initCourseWorkspace;
  window.iterlightCourse = course;
})();
