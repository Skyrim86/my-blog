/* 行间学社 · Course Studio 前端。原生 ES module，无构建步骤。
   发布链与数据校验都在 Python 一侧；这里只管理状态、表单与预览。
   嵌入 ITERLIGHT Studio 时用 ?embed=1：隐藏自己的顶栏 / 侧栏，主题由 ?theme= 或父窗口
   postMessage({ type: 'iterlight-theme', theme }) 驱动；直接 --all 发布按钮停用，
   发布统一走管理页「发布」工作区的已审阅流程。独立打开（旧启动器）时一切照旧。 */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clone = value => JSON.parse(JSON.stringify(value));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STUDIO_PARAMS = new URLSearchParams(location.search);
const STUDIO_EMBEDDED = STUDIO_PARAMS.get('embed') === '1';
// 只有真正嵌入管理页 iframe 时，预览才统一由父页右栏提供；新标签里打开 ?embed=1 仍是独立页面。
const STUDIO_IN_FRAME = STUDIO_EMBEDDED && window.parent !== window;
function applyStudioTheme(theme) {
  if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
}
(function initStudioBridge() {
  const asked = STUDIO_PARAMS.get('theme');
  const prefersDark = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  applyStudioTheme(asked === 'dark' || asked === 'light' ? asked : (prefersDark ? 'dark' : 'light'));
  if (STUDIO_EMBEDDED) document.documentElement.classList.add('embed');
  if (STUDIO_IN_FRAME) document.documentElement.classList.add('embed-no-preview');
  window.addEventListener('message', event => {
    const data = event.data;
    if (data && data.type === 'iterlight-theme') applyStudioTheme(data.theme);
  });
  if (!STUDIO_EMBEDDED && window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', event => {
      if (!STUDIO_PARAMS.get('theme')) applyStudioTheme(event.matches ? 'dark' : 'light');
    });
  }
  const announce = () => {
    if (!STUDIO_EMBEDDED || window.parent === window) return;
    try { window.parent.postMessage({ type: 'iterlight-ready' }, '*'); } catch { /* 父窗口不可达时忽略 */ }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', announce, { once: true });
  else announce();
})();

const STATUS = { draft: '草稿', reviewing: '审阅中', published: '已发布' };
const KIND = { reader: '站内读本', link: '外部链接', download: '下载文件', video: '视频' };
const REVIEW = { passed: '通过', failed: '未通过', in_review: '审阅中', not_reviewed: '未审', not_applicable: '不适用', withdrawn: '已撤回' };

const S = {
  overview: null,
  course: null,
  courseDraft: null,
  courseTab: 'info',
  chapter: null,
  draft: { title: '', description: '', body: '' },
  dirty: false,
  view: 'courses',
  chapterMode: 'source',
  visual: null,
  visualModule: null,
  previewRunning: false,
  previewBase: '',
  previewPath: null,
  previewCollapsed: false,
  lastHash: location.hash || '#courses',
  validateBusy: false,
  publishBusy: false,
  readerSourceId: '',
};

function statusChip(status) {
  const key = status in STATUS ? status : 'draft';
  return `<span class="chip status-${key}">${esc(STATUS[key] || status)}</span>`;
}
function kindLabel(kind) { return KIND[kind] || kind || ''; }
function toast(message, error = false) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.toggle('error', error);
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 3800);
}
async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['X-Course-Studio'] = '1';
  }
  let response;
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (err) {
    if (STUDIO_IN_FRAME) {
      try { window.parent.postMessage({ type: 'iterlight-course-offline' }, '*'); } catch { /* 父窗口不可达时忽略 */ }
    }
    throw new Error('无法连接本地 Course Studio 服务。请确认 server.py 仍在运行。');
  }
  let data = null;
  try { data = await response.json(); } catch { /* handled below */ }
  if (!response.ok || !data || data.ok === false) {
    const error = new Error((data && data.error) || `请求失败（HTTP ${response.status}）`);
    error.code = data && data.code;
    error.data = data;
    throw error;
  }
  return data;
}

/* ---------- modals ---------- */
function openModal({ title, subtitle = '', html = '', confirmLabel = '确定', cancelLabel = '取消', onConfirm = null, hideCancel = false, onOpen = null }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'cs-modal';
  dialog.innerHTML = `
    <div class="cs-modal-inner">
      <div class="modal-head">
        <div><h3>${esc(title)}</h3>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
        <button type="button" class="icon-btn" data-modal-close aria-label="关闭">×</button>
      </div>
      <form class="modal-form" novalidate>
        <div class="modal-body">${html}<p class="modal-error" hidden></p></div>
        <div class="modal-foot">
          <span class="spacer"></span>
          ${hideCancel ? '' : `<button type="button" class="btn" data-modal-close>${esc(cancelLabel)}</button>`}
          <button type="submit" class="btn primary">${esc(confirmLabel)}</button>
        </div>
      </form>
    </div>`;
  const close = () => { try { dialog.close(); } catch { /* already closed */ } };
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('[data-modal-close]')) close();
  });
  dialog.addEventListener('close', () => dialog.remove());
  const form = dialog.querySelector('form');
  const errorEl = dialog.querySelector('.modal-error');
  const submit = dialog.querySelector('button[type="submit"]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    errorEl.hidden = true;
    if (!onConfirm) { close(); return; }
    submit.disabled = true;
    try {
      const keepOpen = await onConfirm(dialog);
      if (keepOpen !== false) close();
    } catch (err) {
      errorEl.textContent = err.message || String(err);
      errorEl.hidden = false;
    } finally { submit.disabled = false; }
  });
  document.getElementById('modalRoot').append(dialog);
  dialog.showModal();
  if (onOpen) onOpen(dialog);
  const first = dialog.querySelector('input:not([type="checkbox"]):not([readonly]), select, textarea');
  if (first) first.focus();
  return dialog;
}
function modalError(dialog, message) {
  const el = dialog.querySelector('.modal-error');
  el.textContent = message;
  el.hidden = false;
}

/* ---------- preview ---------- */
function previewDisabled() {
  return Boolean(S.overview && S.overview.preview && S.overview.preview.enabled === false && !S.previewRunning);
}
// 独立入口：--no-preview 时不再保留一整列起不来的预览；有新预览时可在顶栏收起/展开。
// 嵌入管理页（iframe）：预览由 Studio 右栏提供，本页始终只保留一个内容滚动区。
function syncPreviewChrome() {
  const disabled = previewDisabled();
  const embed = STUDIO_EMBEDDED;
  const toggle = $('#previewToggle');
  if (toggle) {
    toggle.hidden = embed || disabled;
    toggle.setAttribute('aria-pressed', String(S.previewCollapsed));
    toggle.textContent = S.previewCollapsed ? '展开预览' : '收起预览';
  }
  document.documentElement.classList.toggle('no-preview', !embed && disabled);
  document.documentElement.classList.toggle('embed-preview-off', embed && !STUDIO_IN_FRAME && disabled);
  if (STUDIO_IN_FRAME) document.documentElement.classList.add('embed-no-preview');
}
function setPreviewCollapsed(collapsed) {
  S.previewCollapsed = Boolean(collapsed);
  const app = $('#app');
  if (app) app.classList.toggle('preview-collapsed', S.previewCollapsed);
  const toggle = $('#previewToggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(S.previewCollapsed));
    toggle.textContent = S.previewCollapsed ? '展开预览' : '收起预览';
  }
  const collapse = $('#previewCollapse');
  if (collapse) {
    collapse.textContent = S.previewCollapsed ? '↗' : '×';
    collapse.title = S.previewCollapsed ? '展开预览' : '收起预览';
    collapse.setAttribute('aria-label', collapse.title);
  }
}
function previewChip() {
  syncPreviewChrome();
  const chip = $('#previewChip');
  const link = $('#siteLink');
  if (STUDIO_IN_FRAME) {
    // 统一 Studio 只有管理页右侧一个预览栏，子页不再自己加载旧端口。
    chip.textContent = '预览：已统一到管理页';
    chip.classList.add('is-on');
    chip.classList.remove('is-off');
    if (link) {
      link.href = '#';
      link.textContent = '管理页右侧预览';
      link.title = '预览统一显示在 ITERLIGHT Studio 管理页右侧（已保存版本）';
    }
    return;
  }
  const disabled = S.overview && S.overview.preview && S.overview.preview.enabled === false;
  chip.textContent = S.previewRunning ? '预览运行中' : (disabled ? '预览已关闭' : '预览未启动');
  chip.classList.toggle('is-on', S.previewRunning);
  chip.classList.toggle('is-off', !S.previewRunning && !disabled);
  if (link) {
    if (disabled) {
      link.href = '#';
      link.title = '这个课程工作台以 --no-preview 启动；预览由 ITERLIGHT Studio 管理页提供';
    } else {
      link.href = (S.previewRunning ? S.previewBase : 'http://127.0.0.1:1317') + '/courses/';
    }
  }
}
function currentPreviewPath() {
  if (S.view === 'chapter' && S.chapter) return `${S.chapter.route}${S.chapter.slug}/`;
  if (S.view === 'course' && S.course) return `/courses/${S.course.course.id}/`;
  return '/courses/';
}
function updateEmbedPreviewState() {
  const el = $('#embedPreviewState');
  if (!el) return;
  if (!STUDIO_IN_FRAME) { el.textContent = '独立标签：预览由 ITERLIGHT Studio 管理页右侧提供'; return; }
  const path = S.previewPath || currentPreviewPath();
  const dirty = Boolean(S.dirty || (S.view === 'course' && courseDirty()));
  el.textContent = `真实预览：管理页右侧 · ${path}${dirty ? ' · 未含未保存改动' : ''}`;
  el.title = '右侧预览由 ITERLIGHT Studio 管理页提供，只显示上次保存到磁盘的版本。';
}
function reportPreview({ refresh = false } = {}) {
  if (!STUDIO_IN_FRAME) return;
  updateEmbedPreviewState();
  try {
    window.parent.postMessage({
      type: 'iterlight-course-preview',
      path: S.previewPath || currentPreviewPath(),
      dirty: Boolean(S.dirty || (S.view === 'course' && courseDirty())),
      view: S.view,
      hash: location.hash || '',
      refresh: refresh ? Date.now() : 0,
    }, '*');
  } catch { /* 父窗口不可达时忽略 */ }
}
function setPreview(path = currentPreviewPath(), { refresh = false } = {}) {
  S.previewPath = path;
  if (STUDIO_IN_FRAME) {
    // 嵌入管理页：隐藏自己这块起不来的预览，只上报当前站内路径，由父页右栏渲染真实 Hugo 页面。
    document.documentElement.classList.add('embed-no-preview');
    syncPreviewChrome();
    updateEmbedPreviewState();
    reportPreview({ refresh });
    return;
  }
  document.documentElement.classList.remove('embed-no-preview');
  syncPreviewChrome();
  const frame = $('#previewFrame');
  const fallback = $('#previewFallback');
  const urlLabel = $('#previewUrl');
  previewChip();
  if (previewDisabled()) {
    // --no-preview（统一启动器的固定参数）：说明预览在哪，不再显示点了也没用的「启动本地预览」。
    frame.hidden = true;
    frame.removeAttribute('src');
    fallback.hidden = false;
    urlLabel.textContent = '本服务已关闭预览（--no-preview）';
    fallback.innerHTML = '<p>这个课程工作台以 <code>--no-preview</code> 启动，自己没有预览服务。统一启动时，预览显示在 ITERLIGHT Studio 管理页右侧（只含已保存版本）。</p><p class="muted-note">请从管理页的「课程」工作区进入；直接打开本页不会自动获得预览。</p>';
    return;
  }
  if (S.previewRunning && S.previewBase) {
    fallback.hidden = true;
    frame.hidden = false;
    const url = S.previewBase + path;
    urlLabel.textContent = url;
    frame.src = url + (url.includes('?') ? '&' : '?') + 'studio=' + Date.now();
    $('#siteLink').href = url;
  } else {
    frame.hidden = true;
    fallback.hidden = false;
    urlLabel.textContent = '预览未启动';
    fallback.innerHTML = `<p>本地 Hugo 预览尚未运行。启动后，这里显示已经保存的页面；编辑器中的未保存内容不会出现在预览里。</p><button type="button" class="btn primary" id="previewStartBtn">启动本地预览</button><p class="muted-note">${S.overview && S.overview.preview && S.overview.preview.error ? esc(S.overview.preview.error) : '需要本机 PATH 中有 hugo。'}</p>`;
    const start = $('#previewStartBtn');
    if (start) start.onclick = startPreview;
  }
}
async function startPreview() {
  if (STUDIO_IN_FRAME) { reportPreview({ refresh: true }); return; }
  if (S.overview && S.overview.preview && S.overview.preview.enabled === false) {
    toast('这个课程工作台以 --no-preview 启动；统一启动时请在 ITERLIGHT Studio 管理页右侧查看预览。', true);
    return;
  }
  try {
    const result = await api('/api/preview/start', { method: 'POST', body: {} });
    await refreshOverview();
    if (S.overview.preview.running) { S.previewRunning = true; S.previewBase = S.overview.preview.url; setPreview(); }
    else if (result.error) toast(result.error, true);
  } catch (err) { toast(err.message, true); }
}
function refreshPreview() { setPreview(S.previewPath || currentPreviewPath(), { refresh: true }); }
async function pollPreview() {
  if (STUDIO_IN_FRAME || S.previewRunning) return;
  if (S.overview && S.overview.preview && S.overview.preview.enabled === false) return;
  try {
    const status = await api('/api/preview/status');
    if (status.running) {
      S.previewRunning = true;
      S.previewBase = status.url;
      if (S.overview) S.overview.preview = status;
      previewChip();
      setPreview();
    }
  } catch { /* server might be restarting */ }
}

/* ---------- overview + router ---------- */
async function refreshOverview() {
  const data = await api('/api/overview');
  S.overview = data;
  S.previewRunning = Boolean(data.preview.running);
  S.previewBase = S.previewRunning ? data.preview.url : '';
  previewChip();
  renderCourseList();
  if (S.view === 'courses') renderCoursesHome();
  if (S.view === 'publish') renderPublish();
  applyPublishUi();
  renderEmbedBar();
}
function renderCourseList() {
  const list = $('#courseList');
  if (!S.overview) return;
  if (!S.overview.courses.length) {
    list.innerHTML = '<li><div class="muted" style="padding:10px 3px;">还没有课程。</div></li>';
    return;
  }
  list.innerHTML = S.overview.courses.map(course => `
    <li><button type="button" data-course-id="${esc(course.id)}" class="${S.view === 'course' && S.course && S.course.course.id === course.id ? 'active' : ''}">
      <span class="cl-title">${esc(course.title)}</span>
      <span class="cl-meta"><span>${esc(course.subjectName || '')}</span><span>${esc(STATUS[course.status] || course.status)}</span></span>
    </button></li>`).join('');
}
function routeInfo() {
  const bits = (location.hash || '#courses').slice(1).split('/');
  return { name: bits[0] || 'courses', params: bits.slice(1).map(decodeURIComponent) };
}
function courseDirty() {
  if (S.view !== 'course' || !S.course || !S.courseDraft) return false;
  return JSON.stringify(S.course.course) !== JSON.stringify(S.courseDraft);
}
function confirmLeave() {
  if (S.dirty && S.view === 'chapter') return window.confirm('本章有未保存的修改。离开会丢失这些修改，继续吗？');
  if (courseDirty()) return window.confirm('课程设置尚未保存。离开会丢失这些修改，继续吗？');
  return true;
}
function go(hash) {
  if (location.hash === hash) { void router(); return; }
  location.hash = hash;
}
async function router() {
  const { name, params } = routeInfo();
  if (S.dirty && S.view === 'chapter') {
    if (!window.confirm('本章有未保存的修改。离开会丢失这些修改，继续吗？')) {
      history.replaceState(null, '', S.lastHash);
      return;
    }
    // 确认离开后旧编辑已丢弃：清掉脏标记，别让下一个页面的预览继续显示「未含未保存改动」。
    S.dirty = false;
    updateDirtyUI();
  } else if (S.view === 'course' && courseDirty()) {
    if (!window.confirm('课程设置尚未保存。离开会丢失这些修改，继续吗？')) {
      history.replaceState(null, '', S.lastHash);
      return;
    }
  }
  S.lastHash = location.hash || '#courses';
  resetMainScroll();
  try {
    if (name === 'course') {
      await loadCourse(params[0], params[1] || 'info');
    } else if (name === 'chapter' && params.length >= 2) {
      await loadChapter(params[0], params[1]);
    } else if (name === 'validate') {
      showView('validate');
      S.view = 'validate';
      setActiveNav('validate');
      renderCourseList();
      setPreview('/courses/');
    } else if (name === 'publish') {
      showView('publish');
      S.view = 'publish';
      setActiveNav('publish');
      renderCourseList();
      setPreview('/courses/');
      await renderPublish();
    } else {
      showView('courses');
      S.view = 'courses';
      setActiveNav('');
      renderCourseList();
      renderCoursesHome();
      setPreview('/courses/');
    }
    renderEmbedBar();
  } catch (err) {
    toast(err.message, true);
    showView('courses');
    S.view = 'courses';
    setActiveNav('');
    renderCoursesHome();
    renderEmbedBar();
  }
}
function showView(name) {
  $$('.view').forEach(view => { view.hidden = view.id !== `view-${name}`; });
  document.title = name === 'chapter' ? '编辑章节 · 行间学社课程工作台' : name === 'course' ? '编辑课程 · 行间学社课程工作台' : '行间学社 · 课程工作台';
}
function setActiveNav(view) {
  $$('.side-nav button').forEach(button => button.classList.toggle('active', button.dataset.view === view));
}

/* ---------- courses overview ---------- */
function renderCoursesHome() {
  const root = $('#view-courses');
  if (!root || !S.overview) return;
  const courses = S.overview.courses;
  // 嵌入 Studio 时，「课程」工作区标题与说明已由外层给出：这里不再重复大标题，
  // 只保留一条紧凑的课程库工具行。独立入口仍保留自己的页面标题。
  const embed = STUDIO_EMBEDDED;
  root.innerHTML = `
    ${embed ? `
      <div class="library-bar">
        <p><strong>课程库</strong><span>${courses.length} 门课程</span><span class="lb-safety">草稿与审阅中内容不会进入公开站点</span></p>
        <button type="button" class="btn small" id="newCourseHero">＋ 新建课程</button>
      </div>` : `
      <header class="page-head">
        <div><p class="eyebrow">COURSE LIBRARY</p><h2>课程库</h2><p>维护这个仓库里的课程资料、读本与章节。</p></div>
      </header>
      <p class="dash-lead">${courses.length} 门课程。修改先保存到本地，再在「修改与发布」里校验、提交并推送。</p>`}
    <div class="course-cards">
      ${courses.length ? courses.map(course => `
        <div class="course-card-row">
          <div>
            <div class="cc-meta"><span>${esc(course.subjectName || course.subject)}</span>${statusChip(course.status)}</div>
            <h3><a href="#course/${encodeURIComponent(course.id)}/info">${esc(course.title)}</a></h3>
            <p>${esc(course.intro || '')}</p>
            <p class="muted-note">${course.readerCount} 份读本 · ${course.publishedChapters} 个已发布章节</p>
          </div>
          </div>`).join('') : '<div class="empty-state">还没有课程。点击「＋ 新建课程」新建第一门课程。</div>'}
    </div>
    ${embed ? '' : '<div class="form-actions"><button type="button" class="btn primary" id="newCourseHero">＋ 新建课程</button></div>'}`;
  const newBtn = $('#newCourseHero');
  if (newBtn) newBtn.onclick = openNewCourseModal;
}
function openNewCourseModal() {
  if (!S.overview) return;
  const subjects = S.overview.subjects.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  openModal({
    title: '新建课程',
    subtitle: '先建立草稿；读本与章节可稍后添加，或由 CourseForge 制作后合入。',
    confirmLabel: '建立草稿',
    html: `
      <div class="form-grid">
        <label class="field"><span>课程标识（slug）</span><input name="id" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="例如 applied-regression"><small class="field-hint">小写字母、数字与连字符；建立后不改，用于 URL 与文件名。</small></label>
        <label class="field"><span>课程名称</span><input name="title" required placeholder="例如 应用回归分析"></label>
        <label class="field"><span>所属学科</span><select name="subject">${subjects}</select></label>
        <label class="field wide"><span>课程介绍</span><textarea name="intro" rows="4" required placeholder="这门课读什么、为何值得读。"></textarea></label>
      </div>`,
    onConfirm: async dialog => {
      const values = Object.fromEntries(new FormData(dialog.querySelector('form')).entries());
      for (const key of ['id', 'title', 'intro']) if (!String(values[key] || '').trim()) throw new Error('请填写完整。');
      const data = await api('/api/course/new', { method: 'POST', body: values });
      dialog.close();
      await refreshOverview();
      go(`#course/${encodeURIComponent(data.course.id)}/info`);
    },
  });
}

/* ---------- course editor ---------- */
async function loadCourse(id, tab = 'info') {
  const data = await api(`/api/course?id=${encodeURIComponent(id)}`);
  S.course = data;
  S.courseDraft = clone(data.course);
  S.courseTab = ['info', 'resources', 'readers', 'pdf'].includes(tab) ? tab : 'info';
  S.view = 'course';
  showView('course');
  setActiveNav('');
  renderCourseList();
  renderCourseView();
  setPreview(`/courses/${data.course.id}/`);
  renderEmbedBar();
}
function shortHash(value) {
  return String(value || '').slice(0, 8);
}
function courseFactsHTML() {
  if (!S.course) return '';
  const readers = S.course.readers || [];
  const chapters = readers.flatMap(reader => reader.chapters || []);
  const count = status => chapters.filter(chapter => chapter.status === status).length;
  const reviewing = count('reviewing');
  const draft = count('draft');
  const bits = [
    `<span class="fact-id" title="课程标识">${esc(S.course.course.id)}</span>`,
    `<span>${readers.length} 份读本</span>`,
    `<span>${count('published')} 章已发布</span>`,
  ];
  if (reviewing) bits.push(`<span class="fact-reviewing" title="状态为审阅中，等待复核与发布">待审核 ${reviewing} 章</span>`);
  if (draft) bits.push(`<span>${draft} 章草稿</span>`);
  return bits.join('<span class="fact-sep" aria-hidden="true"> · </span>');
}
function setCourseSaveError(message) {
  const el = $('#courseSaveError');
  if (!el) return;
  el.textContent = message || '';
  el.hidden = !message;
}
function renderCourseView() {
  if (!S.course || !S.courseDraft) return;
  const course = S.courseDraft;
  const view = $('#view-course');
  view.innerHTML = `
    <header class="course-head">
      <p class="eyebrow">COURSE</p>
      <div class="course-title-row"><h2>${esc(course.title)}</h2>${statusChip(course.status)}<span class="chip course-version" title="课程目录版本（SHA-256）：${esc(S.course.version || '')}">目录 ${esc(shortHash(S.course.version))}</span></div>
      <p class="course-facts">${courseFactsHTML()}</p>
      <p class="course-intro">${esc(course.intro)}</p>
      <div class="course-tabs" role="tablist" aria-label="课程设置">
        <button type="button" role="tab" data-course-tab="info" aria-selected="${S.courseTab === 'info'}">课程信息</button>
        <button type="button" role="tab" data-course-tab="resources" aria-selected="${S.courseTab === 'resources'}">资源组织</button>
        <button type="button" role="tab" data-course-tab="readers" aria-selected="${S.courseTab === 'readers'}">读本与章节</button>
        <button type="button" role="tab" data-course-tab="pdf" aria-selected="${S.courseTab === 'pdf'}">PDF 出版</button>
      </div>
    </header>
    <div id="coursePanel" class="course-panel"></div>
    <p id="courseSaveError" class="inline-error" role="alert" hidden></p>`;
  $$('[data-course-tab]', view).forEach(button => {
    button.onclick = () => switchCourseTab(button.dataset.courseTab);
  });
  renderCoursePanel();
}
async function switchCourseTab(tab) {
  if (tab === S.courseTab) return;
  setCourseSaveError('');
  S.courseTab = tab;
  const state = history.state;
  history.replaceState(state, '', `#course/${encodeURIComponent(S.course.course.id)}/${tab}`);
  S.lastHash = location.hash;
  $$('[data-course-tab]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.courseTab === tab)));
  resetMainScroll();
  renderEmbedBar();
  if (tab === 'readers' && !courseDirty()) {
    try {
      const fresh = await api(`/api/course?id=${encodeURIComponent(S.course.course.id)}`);
      S.course = fresh;
      S.courseDraft = clone(fresh.course);
    } catch (err) { toast(err.message, true); }
  }
  renderCoursePanel();
  renderEmbedBar();
}
function renderCoursePanel() {
  const panel = $('#coursePanel');
  if (!panel) return;
  if (S.courseTab === 'info') renderCourseInfo(panel);
  else if (S.courseTab === 'resources') renderCourseResources(panel);
  else if (S.courseTab === 'pdf') renderCoursePdf(panel);
  else renderCourseReaders(panel);
}
function renderCourseInfo(panel) {
  const course = S.courseDraft;
  panel.innerHTML = `
    <div class="form-grid">
      <label class="field"><span>课程名称</span><input data-course-field="title" value="${esc(course.title)}"></label>
      <label class="field"><span>所属学科</span><select data-course-field="subject">${S.course.subjects.map(s => `<option value="${esc(s.id)}" ${s.id === course.subject ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field"><span>发布状态</span><select data-course-field="status">${Object.entries(STATUS).map(([key, label]) => `<option value="${key}" ${key === course.status ? 'selected' : ''}>${label}</option>`).join('')}</select><small class="field-hint">已发布才进入公开目录；保存后仍需推送站点。</small></label>
      <label class="field wide"><span>课程介绍</span><textarea rows="5" data-course-field="intro">${esc(course.intro)}</textarea><small class="field-hint">保持简洁：说明内容范围与学习方式即可。</small></label>
    </div>
    <div class="form-actions"><button type="button" class="btn primary" id="saveCourseBtn">保存课程信息</button></div>`;
  panel.oninput = event => {
    const field = event.target.dataset.courseField;
    if (field) {
      S.courseDraft[field] = event.target.value;
      reportPreview();
    }
  };
  const save = $('#saveCourseBtn');
  if (save) save.onclick = () => saveCourse();
}
function resourceGroupsHTML(course) {
  return course.resource_groups.map((group, gi) => {
    const resources = course.resources.filter(r => r.group === group.id);
    return `<section class="group-editor" data-group="${esc(group.id)}">
      <header class="group-head">
        <span class="group-index">${String(gi + 1).padStart(2, '0')}</span>
        <input class="group-title-input" data-group-title="${esc(group.id)}" value="${esc(group.title)}" aria-label="分组标题">
        <span class="muted">${resources.length}</span>
        <div class="group-tools">
          <button type="button" class="btn small ghost" data-action="group-up" data-group="${esc(group.id)}" ${gi === 0 ? 'disabled' : ''} title="上移分组" aria-label="上移分组">↑</button>
          <button type="button" class="btn small ghost" data-action="group-down" data-group="${esc(group.id)}" ${gi === course.resource_groups.length - 1 ? 'disabled' : ''} title="下移分组" aria-label="下移分组">↓</button>
          <button type="button" class="btn small danger" data-action="group-delete" data-group="${esc(group.id)}" title="删除分组">删除分组</button>
        </div>
      </header>
      ${resources.length ? resources.map(resource => resourceEditorHTML(resource, course)).join('') : '<div class="group-empty">这个分组还没有资源。空分组在公开页面不会显示。</div>'}
    </section>`;
  }).join('');
}
function resourceEditorHTML(resource, course) {
  const ri = resource.id;
  const groups = course.resource_groups.map(g => `<option value="${esc(g.id)}" ${g.id === resource.group ? 'selected' : ''}>${esc(g.title)}</option>`).join('');
  const statuses = Object.entries(STATUS).map(([key, label]) => `<option value="${key}" ${key === resource.status ? 'selected' : ''}>${label}</option>`).join('');
  if (resource.kind === 'reader') {
    return `<div class="resource-editor" data-resource="${esc(ri)}">
      <div class="res-head"><span class="res-kind-tag">站内读本</span><span class="res-title">${esc(resource.title)}</span>${resource.primary ? '<span class="chip">主资源</span>' : ''}<span class="muted">${esc(resource.reader)}</span></div>
      <div class="res-fields">
        <label class="field wide"><span>读本标题</span><input data-res-field="title" value="${esc(resource.title)}"></label>
        <label class="field wide"><span>读本说明</span><textarea rows="2" data-res-field="description">${esc(resource.description || '')}</textarea></label>
        <label class="field"><span>所属分组</span><select data-res-field="group">${groups}</select></label>
        <label class="field"><span>状态</span><select data-res-field="status">${statuses}</select></label>
        <div class="field"><span>主要读本</span><label class="check-label"><input type="checkbox" data-res-field="primary" ${resource.primary ? 'checked' : ''}> 设为该课程的 primary 读本</label></div>
        <div class="field"><span>读本标识</span><div class="muted-note">${esc(resource.reader)} · 由读本文件决定</div></div>
      </div>
      <div class="res-actions"><button type="button" class="btn small ghost" data-action="resource-up" data-resource="${esc(ri)}">↑ 上移</button><button type="button" class="btn small ghost" data-action="resource-down" data-resource="${esc(ri)}">↓ 下移</button><span class="spacer"></span><button type="button" class="btn small danger" data-action="resource-delete" data-resource="${esc(ri)}">移出课程</button></div>
    </div>`;
  }
  const kindOptions = ['link', 'download', 'video'].map(key => `<option value="${key}" ${key === resource.kind ? 'selected' : ''}>${KIND[key]}</option>`).join('');
  return `<div class="resource-editor" data-resource="${esc(ri)}">
    <div class="res-head"><span class="res-kind-tag">${esc(kindLabel(resource.kind))}</span><span class="res-title">${esc(resource.title)}</span>${resource.official ? '<span class="chip">官方资料</span>' : ''}</div>
    <div class="res-fields">
      <label class="field wide"><span>资料标题</span><input data-res-field="title" value="${esc(resource.title)}"></label>
      <label class="field wide"><span>一句说明</span><textarea rows="2" data-res-field="description">${esc(resource.description || '')}</textarea></label>
      <label class="field wide"><span>地址（URL 或站内路径）</span><input data-res-field="url" value="${esc(resource.url || '')}"></label>
      <label class="field"><span>类型</span><select data-res-field="kind">${kindOptions}</select></label>
      <label class="field"><span>所属分组</span><select data-res-field="group">${groups}</select></label>
      <label class="field"><span>状态</span><select data-res-field="status">${statuses}</select></label>
      <div class="field"><span>官方资料</span><label class="check-label"><input type="checkbox" data-res-field="official" ${resource.official ? 'checked' : ''}> 标为官方资料/参考书</label></div>
    </div>
    <div class="res-actions"><button type="button" class="btn small ghost" data-action="resource-up" data-resource="${esc(ri)}">↑ 上移</button><button type="button" class="btn small ghost" data-action="resource-down" data-resource="${esc(ri)}">↓ 下移</button><span class="spacer"></span><button type="button" class="btn small danger" data-action="resource-delete" data-resource="${esc(ri)}">移出课程</button></div>
  </div>`;
}
function renderCourseResources(panel) {
  const course = S.courseDraft;
  panel.innerHTML = `
    <p class="panel-lead">资源按分组与顺序显示在课程页；草稿与审阅中资源不公开。</p>
    <div id="resourceList">${resourceGroupsHTML(course)}</div>
    <div class="add-row">
      <button type="button" class="btn" data-action="add-link">＋ 添加外部资料</button>
      <button type="button" class="btn" data-action="add-group">＋ 新增资源分组</button>
      <span class="muted-note">新的站内读本请在「读本与章节」里创建。</span>
    </div>
    <div class="form-actions"><button type="button" class="btn primary" id="saveResourcesBtn">保存资源组织</button><span class="spacer"></span><span class="muted-note">${course.resources.length} 个资源 · ${course.resource_groups.length} 个分组</span></div>`;
  const list = $('#resourceList');
  panel.oninput = event => {
    if (event.target.matches('[data-group-title]')) {
      const group = course.resource_groups.find(g => g.id === event.target.dataset.groupTitle);
      if (group) group.title = event.target.value;
    } else if (event.target.matches('[data-res-field]')) updateResourceField(event.target, false);
    reportPreview();
  };
  panel.onchange = event => {
    if (event.target.matches('[data-res-field]')) {
      updateResourceField(event.target, true);
      if (['kind', 'group', 'primary'].includes(event.target.dataset.resField)) {
        const state = S.courseDraft;
        if (event.target.dataset.resField === 'primary' && event.target.checked) {
          state.resources.forEach(item => { if (item !== findResource(state, event.target.closest('[data-resource]').dataset.resource)) delete item.primary; });
        }
        renderCourseResources(panel);
      }
    }
    reportPreview();
  };
  panel.onclick = event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    handleResourceAction(button, panel);
    reportPreview();
  };
  $('#saveResourcesBtn').onclick = () => saveCourse();
}
function pdfDownloadsHTML(course) {
  const downloads = (course.resources || []).filter(r => r.kind === 'download' && String(r.url || '').startsWith('/downloads/courses/'));
  if (!downloads.length) {
    return '<p class="empty-inline">还没有登记站内 PDF。生成后会在这里出现下载资源。</p>';
  }
  return `<ul class="pdf-downloads">${downloads.map(r => {
    const href = S.previewRunning && S.previewBase ? S.previewBase + r.url : '';
    return `<li>
      <div class="pdf-download-head">${statusChip(r.status)}<strong>${esc(r.title)}</strong></div>
      <code>${esc(r.url)}</code>
      ${r.description ? `<p>${esc(r.description)}</p>` : ''}
      ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener">在预览中查看 PDF ↗</a>` : ''}
    </li>`;
  }).join('')}</ul>`;
}
async function renderCoursePdf(panel) {
  const course = S.courseDraft || S.course.course;
  const courseId = S.course.course.id;
  const existing = (course.resources || []).find(r => r.kind === 'download' && String(r.url || '').startsWith('/downloads/courses/'));
  panel.oninput = null;
  panel.onchange = null;
  panel.onclick = null;
  panel.innerHTML = `
    <p class="panel-lead">由 CourseForge 构建（沿用其审批与门禁），再把生成的 A4 PDF 复制到站内下载目录并登记为课程资源。</p>
    <section class="pdf-existing">
      <h3>当前站内 PDF</h3>
      ${pdfDownloadsHTML(course)}
    </section>
    <section class="pdf-builder">
      <h3>生成并登记 PDF</h3>
      <form id="pdfBuildForm" class="form-grid">
        <label class="field wide"><span>CourseForge 课程库路径</span><input id="pdfLibrary" name="library" autocomplete="off" spellcheck="false" placeholder="例如 D:\\Workspace\\02_Work\\Projects\\courseforge-library"></label>
        <label class="field wide"><span>CourseForge 课程</span><input id="pdfCfCourse" name="courseforgeCourse" list="pdfCfCourses" autocomplete="off" spellcheck="false" placeholder="选择课程库中的课程 ID"><datalist id="pdfCfCourses"></datalist><small class="field-hint" id="pdfCfHint">正在读取 CourseForge 课程库…</small></label>
        <label class="field wide"><span>下载资源标题</span><input id="pdfTitle" name="title" value="${esc(existing ? existing.title : `${course.title} 读本 PDF`)}" aria-label="下载资源标题"></label>
        <label class="field wide"><span>下载说明</span><textarea id="pdfDescription" name="description" rows="2">${esc(existing ? existing.description : '由 CourseForge 构建的 A4 打印版。')}</textarea></label>
        <label class="check-line wide"><input type="checkbox" id="pdfPublish" name="publish"> 生成后设为「已发布」并出现在课程页 <small>（需先检查构建输出；不勾选则保存为「审阅中」）</small></label>
        <div class="form-actions wide"><button type="submit" class="btn primary" id="pdfBuildBtn">生成 PDF 并登记</button><span class="spacer"></span><span class="muted-note" id="pdfBuildStatus" role="status"></span></div>
      </form>
      <pre id="pdfBuildOutput" class="pdf-build-output" hidden></pre>
    </section>`;
  const form = $('#pdfBuildForm');
  const libraryInput = $('#pdfLibrary');
  const cfInput = $('#pdfCfCourse');
  const hint = $('#pdfCfHint');
  const status = $('#pdfBuildStatus');
  const output = $('#pdfBuildOutput');
  let options = null;
  try {
    options = await api(`/api/pdf/options?course=${encodeURIComponent(courseId)}`);
    if (S.courseTab !== 'pdf' || !document.body.contains(form)) return;
    if (options.library) libraryInput.value = options.library;
    if (options.target && options.target.courseforgeCourse) cfInput.value = options.target.courseforgeCourse;
    $('#pdfCfCourses').innerHTML = (options.courses || []).map(c => `<option value="${esc(c.id)}">${esc(c.title)}${c.stage ? ` · ${esc(c.stage)}` : ''}</option>`).join('');
    const describe = () => {
      const picked = (options.courses || []).find(c => c.id === cfInput.value.trim());
      hint.textContent = picked
        ? `已识别：${picked.title}${picked.stage ? ` · ${picked.stage}` : ''}`
        : (options.courses || []).length ? `课程库中有 ${options.courses.length} 门课程；请选择一个课程 ID。` : '课程库中没有可选课程。';
    };
    describe();
    cfInput.oninput = describe;
    if (!options.courseforgeHome) hint.textContent = '未找到 CourseForge。请设置环境变量 COURSEFORGE_HOME 后重启 Course Studio。';
  } catch (err) {
    hint.textContent = err.message;
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const button = $('#pdfBuildBtn');
    if (button.disabled) return;
    const library = libraryInput.value.trim();
    const courseforgeCourse = cfInput.value.trim();
    if (!library || !courseforgeCourse) { toast('请填写课程库路径并选择 CourseForge 课程。', true); return; }
    const body = { courseId, library, courseforgeCourse, title: $('#pdfTitle').value.trim(), description: $('#pdfDescription').value.trim(), publish: $('#pdfPublish').checked };
    button.disabled = true;
    status.textContent = '正在调用 CourseForge 构建，通常需要 1–3 分钟…';
    output.hidden = true;
    output.textContent = '';
    try {
      const data = await api('/api/pdf/build', { method: 'POST', body });
      S.course = { version: data.version, course: data.course, subjects: data.subjects, subjectName: data.subjectName, readers: data.readers };
      S.courseDraft = clone(data.course);
      S.courseTab = 'pdf';
      renderCourseView();
      setPreview(`/courses/${courseId}/`);
      toast(`PDF 已生成并登记（${data.pdf.bytes.toLocaleString()} 字节，${STATUS[data.pdf.status] || data.pdf.status}）。`);
    } catch (err) {
      button.disabled = false;
      status.textContent = `构建或登记未完成：${String(err.message || err).split('\n')[0].slice(0, 160)}`;
      output.hidden = false;
      output.textContent = err.message;
      toast(err.message, true);
    }
  };
}
function findResource(course, id) { return course.resources.find(item => item.id === id); }
function updateResourceField(target, committing) {
  const editor = target.closest('[data-resource]');
  if (!editor) return;
  const resource = findResource(S.courseDraft, editor.dataset.resource);
  if (!resource) return;
  const field = target.dataset.resField;
  const value = target.type === 'checkbox' ? target.checked : target.value;
  if (field === 'primary') {
    if (value) {
      S.courseDraft.resources.forEach(item => { if (item.kind === 'reader' && item !== resource) delete item.primary; });
      resource.primary = true;
    } else delete resource.primary;
  } else if (field === 'official') {
    if (value) resource.official = true; else delete resource.official;
  } else {
    resource[field] = value;
  }
  if (!committing) {
    const title = editor.querySelector('.res-title');
    if (title && field === 'title') title.textContent = value || '（未命名）';
  }
}
function handleResourceAction(button, panel) {
  const course = S.courseDraft;
  const action = button.dataset.action;
  if (action === 'add-link') {
    const group = course.resource_groups.find(g => g.id === 'main') || course.resource_groups[0];
    if (!group) { toast('请先新增一个资源分组。', true); return; }
    const id = `link-${Date.now().toString(36)}`;
    const resource = { id, group: group.id, kind: 'link', title: '新资料', description: '', status: 'draft', url: 'https://' };
    course.resources.push(resource);
    renderCourseResources(panel);
    const input = panel.querySelector(`[data-resource="${id}"] [data-res-field="title"]`);
    if (input) { input.focus(); input.select(); }
    return;
  }
  if (action === 'add-group') {
    const title = window.prompt('新分组标题（例如「补充学习资源」）');
    if (!title || !title.trim()) return;
    let n = course.resource_groups.length + 1;
    let id = `group-${n}`;
    while (course.resource_groups.some(g => g.id === id)) { n += 1; id = `group-${n}`; }
    course.resource_groups.push({ id, title: title.trim() });
    renderCourseResources(panel);
    return;
  }
  if (action === 'group-up' || action === 'group-down') {
    const id = button.dataset.group;
    const i = course.resource_groups.findIndex(g => g.id === id);
    const j = action === 'group-up' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= course.resource_groups.length) return;
    [course.resource_groups[i], course.resource_groups[j]] = [course.resource_groups[j], course.resource_groups[i]];
    renderCourseResources(panel);
    return;
  }
  if (action === 'group-delete') {
    if (course.resource_groups.length <= 1) { toast('至少保留一个资源分组。', true); return; }
    const id = button.dataset.group;
    const group = course.resource_groups.find(g => g.id === id);
    const members = course.resources.filter(r => r.group === id);
    if (!window.confirm(`删除分组「${group.title}」？${members.length ? `其中 ${members.length} 个资源会移到第一个分组。` : ''}`)) return;
    const fallback = course.resource_groups.find(g => g.id !== id);
    members.forEach(r => { r.group = fallback.id; });
    course.resource_groups = course.resource_groups.filter(g => g.id !== id);
    renderCourseResources(panel);
    return;
  }
  if (action === 'resource-delete') {
    const id = button.dataset.resource;
    const resource = findResource(course, id);
    if (!window.confirm(`将「${resource.title}」移出课程目录？${resource.kind === 'reader' ? '读本文件不会被删除。' : ''}`)) return;
    course.resources = course.resources.filter(r => r.id !== id);
    renderCourseResources(panel);
    return;
  }
  if (action === 'resource-up' || action === 'resource-down') {
    const id = button.dataset.resource;
    const resource = findResource(course, id);
    if (!resource) return;
    const siblings = course.resources.filter(r => r.group === resource.group);
    const k = siblings.indexOf(resource);
    const m = action === 'resource-up' ? k - 1 : k + 1;
    if (m < 0 || m >= siblings.length) return;
    const a = course.resources.indexOf(siblings[k]);
    const b = course.resources.indexOf(siblings[m]);
    [course.resources[a], course.resources[b]] = [course.resources[b], course.resources[a]];
    renderCourseResources(panel);
  }
}
async function saveCourse() {
  const buttons = $$('#saveCourseBtn, #saveResourcesBtn');
  buttons.forEach(b => { b.disabled = true; });
  setCourseSaveError('');
  try {
    const data = await api('/api/course/save', { method: 'POST', body: { expected_version: S.course.version, course: S.courseDraft } });
    S.course = data;
    S.courseDraft = clone(data.course);
    toast('课程已保存。');
    await refreshOverview();
    renderCourseView();
    refreshPreview();
  } catch (err) {
    setCourseSaveError(err.message || String(err));
    toast(err.message, true);
  } finally { buttons.forEach(b => { b.disabled = false; }); }
}
function renderCourseReaders(panel) {
  const readers = S.course.readers || [];
  panel.innerHTML = `
    <p class="panel-lead">保存章节会撤回为「审阅中」并让旧审校失效；重新复核后才能发布。</p>
    <div class="add-row" style="margin:0 0 15px"><button type="button" class="btn" id="newReaderBtn">＋ 新建草稿读本</button></div>
    <div id="readerBlocks">${readers.length ? readers.map(readerBlockHTML).join('') : '<div class="empty-state">这门课还没有读本。先新建一个，或通过资源组织把已有读本挂到这里。</div>'}</div>
    <div class="form-actions"><button type="button" class="btn" id="refreshReadersBtn">刷新读本状态</button></div>`;
  $('#newReaderBtn').onclick = () => openNewReaderModal();
  $('#refreshReadersBtn').onclick = async () => {
    try {
      const fresh = await api(`/api/course?id=${encodeURIComponent(S.course.course.id)}`);
      S.course = fresh; S.courseDraft = clone(fresh.course); renderCourseReaders(panel);
    } catch (err) { toast(err.message, true); }
  };
  panel.onclick = event => {
    const edit = event.target.closest('[data-edit-chapter]');
    if (edit) {
      const { reader, slug } = edit.dataset;
      go(`#chapter/${encodeURIComponent(reader)}/${encodeURIComponent(slug)}`);
      return;
    }
    const add = event.target.closest('[data-add-chapter]');
    if (add) openNewChapterModal(add.dataset.addChapter);
    const preview = event.target.closest('[data-preview-reader]');
    if (preview) setPreview(preview.dataset.previewReader);
  };
}
function readerBlockHTML(reader) {
  const chapters = reader.chapters || [];
  const rows = chapters.map(ch => `
    <li>
      <div><span class="ch-title">${esc(ch.title)}</span><small>${esc(ch.slug)} · ${esc(ch.has_body ? 'Markdown 已存在' : '缺少正文文件')}</small></div>
      <div>${statusChip(ch.status)}</div>
      <div><button type="button" class="btn small" data-edit-chapter data-reader="${esc(reader.reader)}" data-slug="${esc(ch.slug)}">编辑章节</button></div>
    </li>`).join('');
  const manifestOnly = (reader.manifestOnly || []).slice(0, 12);
  return `<section class="reader-block">
    <header class="reader-head">
      <h3>${esc(reader.title)}</h3>
      <span class="reader-id">${esc(reader.reader)}</span>
      ${reader.primary ? '<span class="chip">主要读本</span>' : ''}
      ${statusChip(reader.resourceStatus)}
      ${reader.book && reader.book.published ? `<span class="reader-version" title="读本数据中的发布日期">读本 ${esc(reader.book.published)}</span>` : ''}
      <span class="spacer"></span>
      <button type="button" class="btn small ghost" data-preview-reader="${esc(reader.route)}">预览读本</button>
    </header>
    <p class="reader-meta">${esc(reader.description || '')}</p>
    ${reader.hasManifest ? '' : '<p class="manifest-only">还没有章节清单，读本文件已建立但无法发布。</p>'}
    ${chapters.length ? `<ul class="chapter-rows">${rows}</ul>` : '<div class="group-empty">这份读本还没有章节。</div>'}
    <div class="reader-actions">
      <button type="button" class="btn small" data-add-chapter="${esc(reader.reader)}" ${reader.sourceCount === 0 ? 'disabled title="先补充来源记录后才能新增章节"' : ''}>＋ 新增章节</button>
      ${reader.sourceCount === 0 ? '<span class="muted-note">该读本还没有来源记录。请用 CourseForge 或手工补齐 sources 后再添加章节。</span>' : ''}
    </div>
    ${manifestOnly.length ? `<details class="manifest-only"><summary>清单中尚未写入读本的单元（${reader.manifestOnly.length}）</summary><ul>${manifestOnly.map(m => `<li><code>${esc(m.id)}</code> · ${esc(m.original_title || '')} · ${esc(m.status)}</li>`).join('')}</ul></details>` : ''}
  </section>`;
}
function openNewReaderModal() {
  if (!S.course) return;
  openModal({
    title: '新建草稿读本',
    subtitle: '建立读本元数据、空章节清单与目录；默认草稿，补齐来源与审阅后才能发布。',
    confirmLabel: '建立读本',
    html: `<div class="form-grid">
      <label class="field"><span>读本标识（reader id）</span><input name="reader" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="例如 regression-notes"></label>
      <label class="field"><span>读本标题</span><input name="title" required placeholder="例如 应用回归分析中文读本"></label>
      <label class="field wide"><span>读本说明</span><textarea name="description" rows="3"></textarea></label>
    </div>`,
    onConfirm: async dialog => {
      const values = Object.fromEntries(new FormData(dialog.querySelector('form')).entries());
      if (!values.reader || !values.title) throw new Error('读本标识与标题不能为空。');
      const data = await api('/api/reader/new', { method: 'POST', body: { courseId: S.course.course.id, ...values } });
      dialog.close();
      S.course = data; S.courseDraft = clone(data.course); S.courseTab = 'readers';
      await refreshOverview();
      renderCourseView();
    },
  });
}
function openNewChapterModal(readerId) {
  const reader = (S.course.readers || []).find(r => r.reader === readerId);
  if (!reader) return;
  openModal({
    title: '新增章节草稿',
    subtitle: `写入读本 ${reader.title}。新章节默认是草稿，不会进入公开页面。`,
    confirmLabel: '建立章节',
    html: `<div class="form-grid">
      <label class="field"><span>章节标识（slug）</span><input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="例如 lesson-05"></label>
      <label class="field"><span>章节标题</span><input name="title" required placeholder="例如 多元线性回归入门"></label>
      <label class="field wide"><span>章节简介</span><textarea name="description" rows="2"></textarea></label>
      <label class="field wide"><span>初始正文（Markdown）</span><textarea name="body" rows="9" required placeholder="## 概述&#10;&#10;从这里开始写……"></textarea></label>
    </div><p class="muted-note" style="margin:10px 0 0">新增章节会登记到章节清单，原始标题暂时沿用中文标题；请对照来源把它改成原文标题。</p>`,
    onConfirm: async dialog => {
      const values = Object.fromEntries(new FormData(dialog.querySelector('form')).entries());
      for (const key of ['slug', 'title', 'body']) if (!String(values[key] || '').trim()) throw new Error('请填写 slug、标题与正文。');
      const data = await api('/api/chapter/new', { method: 'POST', body: { reader: readerId, ...values } });
      dialog.close();
      await refreshOverview();
      go(`#chapter/${encodeURIComponent(readerId)}/${encodeURIComponent(values.slug)}`);
    },
  });
}

/* ---------- chapter editor ---------- */
async function loadChapter(reader, slug) {
  const data = await api(`/api/chapter?reader=${encodeURIComponent(reader)}&slug=${encodeURIComponent(slug)}`);
  await ensureCourseForChapter(data);
  clearChapterConflict();
  setChapterError('');
  S.chapter = data;
  S.draft = { title: data.title || '', description: data.description || '', body: data.body || '' };
  S.dirty = false;
  S.view = 'chapter';
  S.chapterMode = 'source';
  showView('chapter');
  setActiveNav('');
  await destroyVisual();
  fillChapterView();
  // 短视口的嵌入工作区默认收起标题/简介，把首屏留给正文编辑器；需要时点摘要展开。
  const metaDetails = $('#chapterMetaDetails');
  if (metaDetails) metaDetails.open = !STUDIO_EMBEDDED || window.innerHeight >= 660;
  renderCourseList();
  setPreview(`${data.route}${data.slug}/`);
  renderEmbedBar();
  resetMainScroll();
  window.scrollTo({ top: 0 });
}
async function ensureCourseForChapter(chapter) {
  if (S.course && S.course.course.id === chapter.courseId) return;
  if (!chapter.courseId) return;
  try {
    const fresh = await api(`/api/course?id=${encodeURIComponent(chapter.courseId)}`);
    S.course = fresh;
    S.courseDraft = clone(fresh.course);
  } catch { /* course summary is only for labels */ }
}
function fillChapterView() {
  const chapter = S.chapter;
  if (!chapter) return;
  const courseTitle = S.course ? S.course.course.title : '';
  $('#chapterReader').textContent = `${courseTitle || '课程'} / ${chapter.reader}`;
  $('#chapterHeading').textContent = S.draft.title || chapter.title || '编辑章节';
  $('#chapterTitle').value = S.draft.title;
  $('#chapterDescription').value = S.draft.description;
  const metaTitle = $('#chapterMetaTitle');
  if (metaTitle) metaTitle.textContent = S.draft.title || chapter.title || '';
  $('#chapterBody').value = S.draft.body;
  $('#chapterSaveMode').value = 'reviewing';
  $('#chapterManifest').textContent = JSON.stringify(chapter.manifest, null, 2);
  const manifest = chapter.manifestState || {};
  const review = manifest.review || {};
  const reviewKeys = ['fidelity', 'mathematics', 'language'];
  const knownReview = reviewKeys.some(key => review[key]);
  const passed = reviewKeys.filter(key => review[key] === 'passed').length;
  const stateBits = [statusChip(chapter.status)];
  if (chapter.status === 'published') {
    if (chapter.published) stateBits.push(`<span class="muted">发布于 ${esc(chapter.published)}</span>`);
    const consistent = knownReview && passed === 3 && manifest.translation === 'approved' && manifest.publication === 'published';
    stateBits.push(consistent
      ? '<span class="muted">三项复核通过</span>'
      : `<span class="state-warn" title="清单译本 ${esc(manifest.translation || 'unknown')} / 发布 ${esc(manifest.publication || 'unknown')} · 复核 ${passed}/3 通过">清单待复核</span>`);
    stateBits.push('<span class="muted state-hint">再保存会撤回审校</span>');
  } else if (chapter.status === 'reviewing') {
    stateBits.push(knownReview ? `<span class="muted">待复核 ${Math.max(0, 3 - passed)} 项</span>` : '<span class="muted">未完成复核</span>');
    stateBits.push('<span class="muted state-hint">发布前需三项确认</span>');
  } else {
    stateBits.push('<span class="muted state-hint">未送审</span>');
  }
  $('#chapterState').innerHTML = stateBits.join(' ');
  updateEditorModeUI();
  updateDirtyUI();
}
function setDirty(value) {
  S.dirty = Boolean(value);
  updateDirtyUI();
  reportPreview();
}
function updateDirtyUI() {
  const el = $('#editorStatus');
  el.textContent = S.dirty ? '有未保存修改' : '已保存';
  el.classList.toggle('dirty', S.dirty);
}
function updateEditorModeUI() {
  $$('[data-chapter-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.chapterMode === S.chapterMode)));
  const visual = S.chapterMode === 'visual';
  $('#chapterBody').hidden = visual;
  $('#visualEditor').hidden = !visual;
  $('#editorHint').textContent = visual
    ? '即时排版 · 短代码与语义块按源码显示，保存写回同一份 Markdown；版式以真实预览为准。'
    : 'Markdown 源码 · 保存写回同一 Markdown。';
}
function getCurrentBody() {
  if (S.visual) S.draft.body = S.visual.getDoc();
  else S.draft.body = $('#chapterBody').value;
  return S.draft.body;
}
async function mountVisual() {
  if (S.visual) return;
  let mod;
  try {
    if (!S.visualModule) S.visualModule = await import('/static/vendor/openmarkdown/openmarkdown-editor.browser.js');
    mod = S.visualModule;
  } catch (err) {
    console.warn('OpenMarkdown editor unavailable', err);
    toast('即时排版编辑器加载失败，已保留 Markdown 源码模式。', true);
    S.chapterMode = 'source';
    updateEditorModeUI();
    return;
  }
  const container = $('#visualEditor');
  container.replaceChildren();
  try {
    if (typeof mod.configureEditorEnvironment === 'function') mod.configureEditorEnvironment({ language: 'zh' });
    S.visual = mod.mountEditor(container, mod.createEditorState({
      doc: S.draft.body,
      mode: 'live',
      height: 'fill',
      host: {
        onChange: (doc, isUserEdit) => {
          if (isUserEdit) { S.draft.body = doc; setDirty(true); }
        },
        resolveImage: src => new URL(src, location.origin + '/').href,
      },
    }));
  } catch (err) {
    console.error(err);
    container.replaceChildren();
    S.chapterMode = 'source';
    updateEditorModeUI();
    toast('即时排版模式初始化失败，请使用 Markdown 源码模式。', true);
  }
}
async function destroyVisual() {
  if (!S.visual) return;
  try { S.visual.destroy(); } catch { /* ignore */ }
  S.visual = null;
  $('#visualEditor').replaceChildren();
}
async function switchChapterMode(mode) {
  if (mode === S.chapterMode) return;
  if (mode === 'visual') {
    S.draft.body = $('#chapterBody').value;
    S.chapterMode = 'visual';
    updateEditorModeUI();
    await mountVisual();
  } else {
    if (S.visual) S.draft.body = S.visual.getDoc();
    await destroyVisual();
    $('#chapterBody').value = S.draft.body;
    S.chapterMode = 'source';
    updateEditorModeUI();
  }
}
function resetChapterEditorBody(newBody) {
  S.draft.body = newBody || '';
  const wasVisual = S.chapterMode === 'visual';
  if (S.visual) { try { S.visual.destroy(); } catch { /* ignore */ } S.visual = null; $('#visualEditor').replaceChildren(); }
  $('#chapterBody').value = S.draft.body;
  S.chapterMode = 'source';
  updateEditorModeUI();
  if (wasVisual) void switchChapterMode('visual');
}
async function saveChapter(mode = null, { silent = false } = {}) {
  const chosen = mode || $('#chapterSaveMode').value || 'reviewing';
  const body = getCurrentBody();
  const payload = {
    reader: S.chapter.reader,
    slug: S.chapter.slug,
    title: S.draft.title.trim(),
    description: S.draft.description.trim(),
    body,
    mode: chosen,
    bodyVersion: S.chapter.bodyVersion,
    metaVersion: S.chapter.metaVersion,
  };
  let data;
  try {
    if (!payload.title || !payload.body.trim()) throw new Error('章节标题与正文不能为空。');
    data = await api('/api/chapter/save', { method: 'POST', body: payload });
  } catch (err) {
    // 409 不自动重试、不合并、不覆盖磁盘：本地草稿保留，给一条持续可操作的恢复条。
    if (err.code === 'VERSION_CONFLICT') { setChapterError(''); showChapterConflict(err); }
    else setChapterError(err.message || String(err));
    throw err;
  }
  clearChapterConflict();
  setChapterError('');
  S.chapter = data.chapter;
  S.draft = { title: data.chapter.title, description: data.chapter.description, body: data.chapter.body };
  S.dirty = false;
  fillChapterView();
  if (!silent) {
    toast(chosen === 'reviewing' ? '已保存到审阅中：旧审校已失效，公开页面暂不展示这一章的新改动。' : '已保存为草稿。');
  }
  refreshPreview();
  return data.chapter;
}

/* ---------- 409 外部修改冲突：持续恢复条（只读重载 / 复制本地正文，不破坏本地草稿） ---------- */
let chapterConflictNode = null;
function setChapterError(message) {
  const el = $('#chapterSaveError');
  if (!el) return;
  el.textContent = message || '';
  el.hidden = !message;
}
function ensureChapterConflictBar() {
  if (chapterConflictNode && chapterConflictNode.isConnected) return chapterConflictNode;
  const view = $('#view-chapter');
  if (!view) return null;
  chapterConflictNode = document.createElement('div');
  chapterConflictNode.id = 'chapterConflict';
  chapterConflictNode.className = 'chapter-conflict';
  chapterConflictNode.hidden = true;
  chapterConflictNode.setAttribute('role', 'alert');
  chapterConflictNode.innerHTML = `
    <div class="conflict-copy">
      <strong>磁盘已被其他程序修改，本次保存没有写入</strong>
      <p>你的本地编辑仍保留在下方编辑器中。可以先复制本地正文，再重新载入磁盘版本；重载会丢弃未保存的本地修改。</p>
    </div>
    <div class="conflict-actions">
      <button type="button" class="btn small" id="chapterConflictCopy">复制本地正文</button>
      <button type="button" class="btn small ghost" id="chapterConflictReload">重新载入磁盘正文</button>
      <button type="button" class="btn small ghost" id="chapterConflictDismiss">关闭提示</button>
    </div>`;
  const anchor = view.querySelector('#chapterMetaDetails, .chapter-meta-grid');
  if (anchor) anchor.before(chapterConflictNode); else view.append(chapterConflictNode);
  chapterConflictNode.querySelector('#chapterConflictCopy').onclick = () => void copyLocalChapterBody();
  chapterConflictNode.querySelector('#chapterConflictReload').onclick = () => void reloadChapterFromDisk();
  chapterConflictNode.querySelector('#chapterConflictDismiss').onclick = () => { chapterConflictNode.hidden = true; };
  return chapterConflictNode;
}
function showChapterConflict(err) {
  setChapterError('');
  const bar = ensureChapterConflictBar();
  if (!bar) return;
  const p = bar.querySelector('p');
  if (p) {
    p.textContent = `${err && err.message ? err.message : '章节或章节清单已被其他程序修改，请重新加载后再保存'} 你的本地编辑仍保留在下方编辑器中。可以先复制本地正文，再重新载入磁盘版本；重载会丢弃未保存的本地修改。`;
  }
  bar.hidden = false;
}
function clearChapterConflict() {
  if (chapterConflictNode) chapterConflictNode.hidden = true;
}
async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through to legacy textarea copy */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
async function copyLocalChapterBody() {
  const body = getCurrentBody();
  const ok = await copyTextToClipboard(body);
  toast(ok ? `已复制本地正文（${body.length} 字符）；未保存的修改仍留在编辑器里。` : '复制失败：浏览器不允许访问剪贴板，请在编辑器中手动全选复制。', !ok);
}
async function reloadChapterFromDisk() {
  if (!S.chapter) return;
  if (!window.confirm('重新载入会用磁盘上的版本替换当前编辑器，未保存的本地修改会丢失。建议先点「复制本地正文」。继续吗？')) return;
  const { reader, slug } = S.chapter;
  try {
    await loadChapter(reader, slug);
    toast('已重新载入磁盘上的章节版本。');
  } catch (err) { toast(err.message, true); }
}
async function publishChapter() {
  if (S.dirty) {
    try { await saveChapter('reviewing', { silent: true }); toast('已先保存当前修改到审阅中。'); }
    catch (err) { toast(err.message, true); return; }
  }
  openModal({
    title: '发布这一章',
    subtitle: '发布前请确认你已对照原始材料完成复核。这个确认会写入章节清单；不确定时请先保存为审阅中。',
    confirmLabel: '确认并发布',
    html: `<div>
      <label class="modal-check"><input type="checkbox" name="fidelity"> 忠实度：我已对照主来源核对内容、顺序与术语。</label>
      <label class="modal-check"><input type="checkbox" name="mathematics"> 数学：我已核对公式、符号、推导与数值。</label>
      <label class="modal-check"><input type="checkbox" name="language"> 中文：我已通读译文，表述准确、清楚。</label>
      <p class="muted-note" style="margin:10px 0 0">发布只更新本地课程文件，公开站点仍需在「修改与发布」里推送后才会改变。</p>
    </div>`,
    onConfirm: async dialog => {
      const checks = $$('input[type="checkbox"]', dialog);
      if (!checks.every(input => input.checked)) throw new Error('请先勾选三项复核确认。');
      const data = await api('/api/chapter/publish', {
        method: 'POST',
        body: {
          reader: S.chapter.reader, slug: S.chapter.slug, confirm_review: true,
          bodyVersion: S.chapter.bodyVersion, metaVersion: S.chapter.metaVersion,
        },
      });
      dialog.close();
      S.chapter = data.chapter;
      S.draft = { title: data.chapter.title, description: data.chapter.description, body: data.chapter.body };
      S.dirty = false;
      fillChapterView();
      toast('章节已发布。修改仍需在「修改与发布」里校验、提交并推送。');
      refreshPreview();
    },
  });
}
async function validateChapterFromEditor() {
  toast('正在运行课程门禁…');
  try {
    const data = await api('/api/validate?level=source');
    openModal({
      title: data.ok ? '章节与课程门禁通过' : '校验发现问题',
      subtitle: '校验会检查课程目录、章节清单、已发布读本与公式；它不能替代你对照原稿的学术复核。',
      html: validationHTML(data),
      confirmLabel: '知道了',
      hideCancel: true,
      onConfirm: () => true,
    });
  } catch (err) { toast(err.message, true); }
}
function b64FromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}
async function importChapterFile(file) {
  if (!file) return;
  try {
    const base64 = await b64FromFile(file);
    const data = await api('/api/import', { method: 'POST', body: { filename: file.name, dataBase64: base64 } });
    const result = data.result;
    if (result.kind === 'chapter') {
      applyImportedChapter(result);
    } else if (result.kind === 'zip') {
      openModal({
        title: `ZIP 中的文稿（${result.items.length}）`,
        subtitle: result.notes,
        confirmLabel: '载入所选文件',
        html: `<label class="field"><span>选择一份 Markdown/MDX 文稿</span><select name="index">${result.items.map((item, index) => `<option value="${index}">${esc(item.path)}（${item.bytes} 字节）</option>`).join('')}</select></label>`,
        onConfirm: async dialog => {
          const selected = Number(new FormData(dialog.querySelector('form')).get('index'));
          const item = result.items[selected];
          dialog.close();
          applyImportedChapter({ title: item.title, description: '', body: item.body });
        },
      });
    }
  } catch (err) { toast(err.message, true); }
  finally { $('#chapterImportFile').value = ''; }
}
function applyImportedChapter(result) {
  if (S.dirty && !window.confirm('导入会替换编辑器中的当前内容，尚未保存的修改会丢失。继续吗？')) return;
  S.draft.title = result.title || S.draft.title;
  S.draft.description = result.description || S.draft.description;
  resetChapterEditorBody(result.body || '');
  $('#chapterTitle').value = S.draft.title;
  $('#chapterDescription').value = S.draft.description;
  $('#chapterHeading').textContent = S.draft.title;
  setDirty(true);
  toast('已载入导入内容。它还没有保存到磁盘，请核对后点击“保存”。');
}

/* ---------- validation view ---------- */
function validationHTML(data) {
  return (data.results || []).map(result => `
    <article class="check-card ${result.ok ? 'ok' : 'fail'}">
      <header class="check-head"><span class="check-mark">${result.ok ? '✓ 通过' : '✗ 未通过'}</span><strong>${esc(result.name)}</strong><time>${result.seconds ?? '?'}s</time><code>退出码 ${result.code}</code></header>
      <pre class="check-output">${esc(result.output || '')}</pre>
    </article>`).join('');
}
async function runValidation(level) {
  if (S.validateBusy) return;
  S.validateBusy = true;
  const status = $('#validateStatus');
  status.classList.remove('status-ok', 'status-fail');
  status.textContent = level === 'full' ? '正在构建并运行全站校验，大约需要几十秒…' : '正在运行课程门禁…';
  $$('#view-validate .btn').forEach(button => { button.disabled = true; });
  try {
    const data = await api(`/api/validate?level=${level}`);
    $('#validateResults').innerHTML = validationHTML(data);
    const results = data.results || [];
    const failed = results.filter(result => !result.ok);
    if (data.ok) {
      status.textContent = `${level === 'full' ? '完整校验通过' : '快速校验通过'}（${results.length} 项）`;
      status.classList.add('status-ok');
    } else {
      const names = failed.map(result => result.name).filter(Boolean).join('、');
      status.textContent = `校验未通过：${failed.length || results.length} 项未通过${names ? `（${names}）` : ''}；详见下方结果。`;
      status.classList.add('status-fail');
    }
  } catch (err) {
    status.textContent = `校验未能完成：${err.message}`;
    status.classList.add('status-fail');
    toast(err.message, true);
  } finally {
    S.validateBusy = false;
    $$('#view-validate .btn').forEach(button => { button.disabled = false; });
  }
}

/* ---------- publish view ---------- */
async function renderPublish() {
  const box = $('#publishGit');
  if (!box) return;
  try {
    const git = await api('/api/git-status');
    const changed = git.changed || [];
    box.innerHTML = `<div class="git-summary"><strong>${esc(git.branch)} · 工作区改动</strong>${git.clean ? '<span class="chip">干净</span>' : git.onlyCoursePaths ? '<span class="chip status-published">仅课程相关路径</span>' : '<span class="chip is-off">存在课程范围外改动</span>'}</div>
      ${changed.length ? `<ul class="changed-list">${changed.map(item => `<li class="${item.allowed ? '' : 'blocked'}"><code>${esc(item.code)}</code><code>${esc(item.path)}</code><span class="muted">${item.allowed ? '可发布' : '需先处理'}</span></li>`).join('')}</ul>` : '<div class="git-empty">工作区没有待发布的改动。</div>'}`;
    updatePublishButton();
    if (S.course && S.course.course) {
      const msg = $('#publishMessage');
      if (!msg.value) msg.value = `feat(courses): 更新「${S.course.course.title}」课程内容`;
    }
  } catch (err) { box.textContent = err.message; }
}
function updatePublishButton() {
  const button = $('#publishBtn');
  if (!button) return;
  if (publishLocked()) { button.disabled = true; return; }
  const confirm = $('#publishConfirm').checked;
  const message = $('#publishMessage').value.trim();
  button.disabled = S.publishBusy || !confirm || message.length < 4;
}
function publishLocked() {
  return STUDIO_EMBEDDED || Boolean(S.overview && S.overview.publishDisabled);
}
async function publishSite() {
  if (S.publishBusy) return;
  if (publishLocked()) {
    toast('嵌入模式下已停用课程工作台的直接发布；请在 ITERLIGHT Studio 的「发布」工作区统一发布。', true);
    return;
  }
  const message = $('#publishMessage').value.trim();
  if (!message) { toast('请填写提交说明。', true); return; }
  if (!$('#publishConfirm').checked) { toast('请先确认改动属于本次课程发布。', true); return; }
  S.publishBusy = true;
  const button = $('#publishBtn');
  button.disabled = true;
  const status = $('#publishStatus');
  status.textContent = '正在校验、构建、提交并推送；完成后还要等 CI 复核，请保持页面开着…';
  $('#publishOutput').hidden = true;
  try {
    const data = await api('/api/publish', { method: 'POST', body: { message, confirm: true } });
    $('#publishOutput').hidden = false;
    $('#publishOutput').textContent = data.output || '';
    status.textContent = data.ok ? '发布脚本已完成并通过 CI 复核。' : '发布脚本未通过，请查看输出。';
    toast(data.ok ? '发布完成。' : '发布未通过，详见下方输出。', !data.ok);
    await refreshOverview();
    await renderPublish();
  } catch (err) {
    status.textContent = err.message;
    toast(err.message, true);
  } finally { S.publishBusy = false; updatePublishButton(); }
}
function updatePublishControls() {
  updatePublishButton();
}

/* ---------- 嵌入 ITERLIGHT Studio：统一外壳下的导航、预览状态与发布说明 ---------- */
// 发布是否收口只认 publishLocked()：嵌入模式，或服务端 /api/overview 的 publishDisabled=true
// （统一启动器带 --disable-publish）。独立旧入口两者都不满足时保留原发布表单与 --all 说明。
function applyPublishUi() {
  const view = $('#view-publish');
  if (!view) return;
  const locked = publishLocked();
  const form = $('.publish-form', view);
  const head = $('.page-head', view);
  const h2 = $('h2', view);
  // 注意第一段 <p> 是 eyebrow（“发布”），正文说明是其后不带 .eyebrow 的那段。
  const desc = $('.page-head p:not(.eyebrow)', view);
  let note = $('.embed-publish-note', view);
  if (!locked) {
    if (form) form.hidden = false;
    if (note) note.remove();
    if (h2) h2.textContent = '修改与发布';
    if (desc) {
      desc.hidden = false;
      desc.innerHTML = '只接受课程相关路径的改动；发布调用 <code>scripts/push-blog.sh --all</code>（校验 → 提交 → 推送 → 复核 CI）。';
    }
    return;
  }
  if (form) form.hidden = true;
  if (!note) {
    note = document.createElement('div');
    note.className = 'embed-publish-note';
    if (head) head.after(note); else view.prepend(note);
  }
  if (h2) h2.textContent = '修改与发布（只读）';
  if (desc) desc.hidden = true;
  note.innerHTML = '<strong>发布统一走 ITERLIGHT Studio 管理页</strong><p>发布统一在 ITERLIGHT Studio 完成：这里只读查看课程路径改动；直接 <code>--all</code> 发布已停用。校验、预览、PDF 出版与章节发布仍可用。</p>';
}
// 嵌入模式下的唯一工作区导航：课程切换、课程子视图（信息/资源/读本/PDF）、校验与发布。
// 它取代旧版「← 课程库 / 课程工作台 · 嵌入 ITERLIGHT Studio」重复标题条，也让嵌入时
// 被隐藏的侧栏入口仍然可达。
function embedCourseId() {
  if (S.view === 'course' && S.course) return S.course.course.id;
  if (S.view === 'chapter' && S.chapter) return S.chapter.courseId || (S.course && S.course.course.id) || '';
  return '';
}
function renderEmbedBar() {
  if (!STUDIO_EMBEDDED) return;
  const select = $('#embedCourseSelect');
  if (select && S.overview) {
    const current = embedCourseId();
    select.innerHTML = '<option value="">全部课程</option>' + S.overview.courses.map(course =>
      `<option value="${esc(course.id)}"${course.id === current ? ' selected' : ''}>${esc(course.title)}</option>`).join('');
  }
  const tabs = $('#embedTabs');
  const contextId = embedCourseId();
  const showTabs = Boolean(contextId) && (S.view === 'course' || S.view === 'chapter');
  if (tabs) {
    tabs.hidden = !showTabs;
    const active = S.view === 'chapter' ? 'readers' : S.courseTab;
    $$('[data-embed-tab]', tabs).forEach(button => {
      const on = button.dataset.embedTab === active;
      button.classList.toggle('active', on);
      if (on) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
  }
  $$('[data-embed-go]').forEach(button => {
    const on = button.dataset.embedGo === S.view;
    button.classList.toggle('active', on);
    if (on) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  updateEmbedPreviewState();
}
function setupEmbedUi() {
  // embed-bar 是 index.html 里的静态节点（html:not(.embed) 下不显示），不再往主区塞重复标题。
  renderEmbedBar();
  applyPublishUi();
}
function resetMainScroll() {
  const main = $('#main');
  if (main) main.scrollTop = 0;
}

/* ---------- boot + wiring ---------- */
function wireStatic() {
  $('#newCourseBtn').onclick = openNewCourseModal;
  $$('.side-nav button').forEach(button => {
    button.onclick = () => go(`#${button.dataset.view}`);
  });
  $('#siteLink').onclick = event => {
    if (STUDIO_IN_FRAME) {
      event.preventDefault();
      reportPreview({ refresh: true });
      return;
    }
    if (!S.previewRunning) return;
    event.preventDefault();
    window.open(S.previewBase + (S.previewPath || currentPreviewPath()), '_blank', 'noopener');
  };
  $('#previewReload').onclick = async () => {
    if (STUDIO_IN_FRAME) { reportPreview({ refresh: true }); return; }
    if (!S.previewRunning) {
      if (S.overview && S.overview.preview && S.overview.preview.enabled === false) return;
      await startPreview();
      return;
    }
    setPreview(S.previewPath || currentPreviewPath(), { refresh: true });
  };
  $('#previewCollapse').onclick = () => {
    setPreviewCollapsed(!S.previewCollapsed);
  };
  const previewToggle = $('#previewToggle');
  if (previewToggle) previewToggle.onclick = () => setPreviewCollapsed(!S.previewCollapsed);
  const embedSelect = $('#embedCourseSelect');
  if (embedSelect) {
    embedSelect.onchange = () => {
      const id = embedSelect.value;
      go(id ? `#course/${encodeURIComponent(id)}/info` : '#courses');
    };
  }
  $$('[data-embed-tab]').forEach(button => {
    button.onclick = () => {
      const id = embedCourseId();
      if (!id) return;
      if (S.view === 'course') void switchCourseTab(button.dataset.embedTab);
      else go(`#course/${encodeURIComponent(id)}/${button.dataset.embedTab}`);
    };
  });
  $$('[data-embed-go]').forEach(button => { button.onclick = () => go(`#${button.dataset.embedGo}`); });
  $('#chapterBack').onclick = () => {
    const courseId = S.chapter && S.chapter.courseId || (S.course && S.course.course.id) || '';
    go(courseId ? `#course/${encodeURIComponent(courseId)}/readers` : '#courses');
  };
  $('#chapterTitle').addEventListener('input', () => {
    S.draft.title = $('#chapterTitle').value;
    $('#chapterHeading').textContent = S.draft.title || '编辑章节';
    const metaTitle = $('#chapterMetaTitle');
    if (metaTitle) metaTitle.textContent = S.draft.title || '编辑章节';
    setDirty(true);
  });
  $('#chapterDescription').addEventListener('input', () => { S.draft.description = $('#chapterDescription').value; setDirty(true); });
  $('#chapterBody').addEventListener('input', () => { S.draft.body = $('#chapterBody').value; setDirty(true); });
  $$('[data-chapter-mode]').forEach(button => { button.onclick = () => void switchChapterMode(button.dataset.chapterMode); });
  $('#chapterSaveBtn').onclick = async () => {
    const button = $('#chapterSaveBtn');
    button.disabled = true;
    try { await saveChapter(); } catch (err) {
      if (err.code !== 'VERSION_CONFLICT') setChapterError(err.message || String(err));
      toast(err.message, true);
    } finally { button.disabled = false; }
  };
  $('#chapterPublishBtn').onclick = async () => {
    const button = $('#chapterPublishBtn');
    button.disabled = true;
    try { await publishChapter(); } catch (err) { toast(err.message, true); } finally { button.disabled = false; }
  };
  $('#chapterValidateBtn').onclick = async () => {
    const button = $('#chapterValidateBtn');
    button.disabled = true;
    try { await validateChapterFromEditor(); } finally { button.disabled = false; }
  };
  $('#chapterImportBtn').onclick = () => $('#chapterImportFile').click();
  $('#chapterImportFile').onchange = event => void importChapterFile(event.target.files[0]);
  $('#validateSourceBtn').onclick = () => void runValidation('source');
  $('#validateFullBtn').onclick = () => void runValidation('full');
  $('#publishMessage').addEventListener('input', updatePublishControls);
  $('#publishConfirm').addEventListener('change', updatePublishControls);
  $('#publishBtn').onclick = () => void publishSite();
  $('#courseList').onclick = event => {
    const button = event.target.closest('[data-course-id]');
    if (button) go(`#course/${encodeURIComponent(button.dataset.courseId)}/info`);
  };
  window.addEventListener('hashchange', () => void router());
  window.addEventListener('beforeunload', event => {
    if (S.dirty || courseDirty()) { event.preventDefault(); event.returnValue = ''; }
  });
}
async function boot() {
  setupEmbedUi();
  wireStatic();
  try {
    await refreshOverview();
    await router();
    if (STUDIO_IN_FRAME) {
      reportPreview();
    } else if (!S.previewRunning) {
      await new Promise(resolve => setTimeout(resolve, 800));
      await pollPreview();
      setPreview();
    }
  } catch (err) {
    $('#view-courses').innerHTML = `<div class="empty-state">无法连接 Course Studio 服务：${esc(err.message)}</div>`;
    toast(err.message, true);
  }
  if (!STUDIO_IN_FRAME && !(S.overview && S.overview.preview && S.overview.preview.enabled === false)) {
    setInterval(() => { if (!S.previewRunning) void pollPreview(); }, 2600);
  }
}
void boot();
