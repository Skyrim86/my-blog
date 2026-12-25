/* ITERLIGHT Studio 3.0 · R2-3 课程工坊
   真实状态只来自 /api/course-workshop/*（写操作全部 POST + X-Admin-Request）。
   本文件只渲染数据，不调用 AI、不生成正文、不代替所有者填写确认原话、不自动发布。
   所有来自后端/文件的文本都通过 textContent / DOM API 写入；不使用 innerHTML。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const SESSION_KEY = 'cw:selectedCourse';

  const ALL_KINDS = [
    'source_research', 'source_intake', 'plan_draft', 'sample_chapters', 'batch_manuscript',
    'chapter_review', 'batch_review', 'full_book_review', 'revision', 'preview_build', 'publish_verify',
  ];
  const KIND_LABELS = {
    source_research: '来源调研',
    source_intake: '来源归档与权利登记',
    plan_draft: '教学计划草案',
    sample_chapters: '代表样章',
    batch_manuscript: '批次正文',
    chapter_review: '章审',
    batch_review: '批次终审',
    full_book_review: '整书审阅',
    revision: '修订',
    preview_build: '预览构建',
    publish_verify: '发布核验',
  };
  const TASK_STATUS_LABELS = {
    ready: '待执行',
    completed: '已完成',
    stale: '基线已变化',
    partial: '部分完成',
    blocked: '阻塞',
    cancelled: '已取消',
  };
  const STAGE_LABELS = {
    interview: '需求访谈',
    discovery: '需求就绪',
    selection: '主来源选择',
    research: '来源研究',
    planning: '教学规划',
    plan_approval: '计划确认',
    chapter_production: '章节制作',
    chapter_review: '章节审阅',
    chapter_approval: '章节交付确认',
    full_book_review: '全书审阅',
    build: '构建',
    release_approval: '发布确认',
    release_ready: '发布就绪',
    published: '已发布',
    verified: '部署核验已记录',
  };
  const DECISION_LABELS = {
    course_selection: '主来源选择',
    teaching_plan: '教学计划',
    chapter_delivery: '章节交付',
    publish: '发布',
  };
  const ISSUE_STATUS_LABELS = {
    open: '开放',
    resolved: '已关闭',
    accepted_not_blocking: '已接受但不阻断',
  };
  const ALLOWED_FEEDBACK_KINDS = new Set(['course', 'plan', 'candidate', 'chapter', 'build']);
  const NO_SCOPE_KINDS = new Set(['source_research', 'source_intake', 'plan_draft', 'publish_verify']);
  const ALL_SCOPE_KINDS = new Set(['full_book_review', 'preview_build']);
  const RIGHTS_FIELDS = [
    ['private_use', '私人使用'],
    ['translation', '翻译'],
    ['adaptation', '改编'],
    ['public_distribution', '公开分发'],
  ];
  const STATIC_CLEAR_FIELDS = [
    'cw-source-request', 'cw-plan-request', 'cw-plan-quote', 'cw-batch-title', 'cw-batch-note',
    'cw-generic-title', 'cw-generic-request', 'cw-result-json', 'cw-release-category',
    'cw-release-quality', 'cw-publish-confirm', 'cw-issue-summary', 'cw-task-viewer-pre',
    'cw-task-viewer-text',
  ];
  const INLINE_IDS = [
    'cw-brief-status', 'cw-source-status', 'cw-candidates-status', 'cw-plan-request-status',
    'cw-plan-status', 'cw-sample-status', 'cw-task-op-status', 'cw-generic-status',
    'cw-result-status', 'cw-batch-status', 'cw-batch-task-status', 'cw-issue-op-status',
    'cw-issue-status', 'cw-feedback-op-status', 'cw-build-task-status', 'cw-release-status',
    'cw-publish-status',
  ];

  const state = {
    courseId: null,
    data: null,
    loading: false,
    busy: false,
    requestId: 0,
    summaries: [],
    populatedCourseId: null,
    lastLoadOk: false,
    drafts: Object.create(null),
    openCandidateId: null,
    cancelOpenTaskId: null,
    selectedUnits: new Set(),
    selectedTaskIssues: new Set(),
    resultTaskId: null,
    lookalike: null,
    mounted: false,
  };

  function clear(node) {
    if (node) node.replaceChildren();
  }

  function append(parent, children) {
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return parent;
  }

  function E(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function make(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (value === null || value === undefined || value === false) continue;
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = String(value);
        else if (key === 'dataset') Object.assign(node.dataset, value);
        else if (key === 'attrs') {
          for (const [name, attrValue] of Object.entries(value)) {
            if (attrValue === null || attrValue === undefined || attrValue === false) continue;
            node.setAttribute(name, attrValue === true ? '' : String(attrValue));
          }
        } else if (key === 'for') node.htmlFor = value;
        else if (key === 'checked' || key === 'disabled' || key === 'hidden' || key === 'required'
          || key === 'readOnly' || key === 'selected' || key === 'multiple' || key === 'open') {
          if (value) node[key] = true;
        } else if (key === 'value') node.value = String(value);
        else if (key === 'role' || key.startsWith('aria-')) node.setAttribute(key, String(value));
        else if (key in node) node[key] = value;
        else node.setAttribute(key, String(value));
      }
    }
    return append(node, children);
  }

  function button(label, action, options) {
    const opts = options || {};
    return make('button', {
      type: 'button',
      class: opts.class || 'cw-btn',
      text: label,
      dataset: Object.assign({ cwAction: action }, opts.dataset || {}),
      disabled: Boolean(opts.disabled),
      attrs: opts.attrs || {},
    });
  }

  function badge(text, tone) {
    const node = E('span', 'cw-badge', text);
    node.dataset.tone = tone || 'muted';
    return node;
  }

  function empty(text) {
    return E('p', 'cw-empty', text);
  }

  function shortHash(value) {
    const text = String(value || '');
    return text.length > 14 ? `${text.slice(0, 12)}…` : text || '—';
  }

  function fmtTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    try {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false,
      }).format(date);
    } catch {
      return String(value);
    }
  }

  function stageLabel(stage) {
    return STAGE_LABELS[stage] ? `${STAGE_LABELS[stage]}（${stage}）` : String(stage || '—');
  }

  function textValue(value, fallback) {
    if (value === null || value === undefined || value === '') return fallback === undefined ? '—' : fallback;
    return String(value);
  }

  function listText(value, fallback) {
    if (Array.isArray(value)) return value.length ? value.map((item) => String(item)).join('、') : (fallback || '—');
    return textValue(value, fallback || '—');
  }

  function formatError(err) {
    if (!err) return '未知错误';
    const message = err.message ? String(err.message) : String(err);
    let out = message + (err.code ? `（${err.code}）` : '');
    if (err.details !== undefined && err.details !== null && err.code !== 'COURSE_LOOKALIKE_EXISTS') {
      try {
        const raw = JSON.stringify(err.details);
        if (raw && raw !== '{}') out += ` 详情：${raw.length > 500 ? `${raw.slice(0, 500)}…` : raw}`;
      } catch {
        /* 忽略不可序列化详情；主错误仍显示 */
      }
    }
    return out;
  }

  function safeHttpUrl(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href;
    } catch {
      /* 非 http(s) 地址只作为文本显示 */
    }
    return '';
  }

  function linkOrText(url, label) {
    const safe = safeHttpUrl(url);
    if (!safe) return E('span', 'cw-break', textValue(url));
    return make('a', {
      class: 'cw-link cw-break', href: safe, target: '_blank', rel: 'noopener noreferrer',
      text: label || url,
    });
  }

  function setStatus(text, tone) {
    const box = $('cw-status');
    if (!box) return;
    box.textContent = text || '';
    box.dataset.tone = tone || '';
  }

  function setInline(id, text, tone) {
    const box = $(id);
    if (!box) return;
    box.textContent = text || '';
    box.dataset.tone = tone || '';
  }

  function reportError(message, inlineId) {
    setStatus(message, 'error');
    if (inlineId) setInline(inlineId, message, 'error');
  }

  function hasDraft(key) {
    return Object.prototype.hasOwnProperty.call(state.drafts, key);
  }

  function draftValue(key, fallback) {
    return hasDraft(key) ? state.drafts[key] : (fallback === undefined ? '' : fallback);
  }

  function attachDraft(node, key, fallback) {
    node.dataset.cwDraft = key;
    node.value = hasDraft(key) ? state.drafts[key] : (fallback === undefined ? '' : fallback);
    state.drafts[key] = node.value;
    const remember = () => { state.drafts[key] = node.value; };
    node.addEventListener('input', remember);
    node.addEventListener('change', remember);
    return node;
  }

  function clearDraft(key) {
    delete state.drafts[key];
  }

  function readSessionCourse() {
    try { return sessionStorage.getItem(SESSION_KEY) || null; } catch { return null; }
  }

  function rememberSessionCourse(id) {
    try {
      if (id) sessionStorage.setItem(SESSION_KEY, id);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* 隐私模式禁用存储时只影响“记住上次选择”，不阻断工坊 */
    }
  }

  function currentCourse() {
    return state.data && state.data.course ? state.data.course : null;
  }

  function planChapters() {
    const plan = currentCourse()?.plan;
    return Array.isArray(plan?.chapters) ? plan.chapters : [];
  }

  function allPlanUnits() {
    return planChapters().map((chapter) => chapter.id).filter(Boolean);
  }

  function selectedUnits() {
    return Array.from(state.selectedUnits);
  }

  function courseIssues() {
    const issues = currentCourse()?.issues?.issues;
    return Array.isArray(issues) ? issues : [];
  }

  function courseTasks() {
    const tasks = currentCourse()?.tasks;
    return Array.isArray(tasks) ? tasks : [];
  }

  function findTask(taskId) {
    return courseTasks().find((task) => task.task_id === taskId) || null;
  }

  function findIssue(issueId) {
    return courseIssues().find((issue) => issue.issue_id === issueId) || null;
  }

  function parseApiError(status, payload) {
    const error = new Error(payload && payload.error ? payload.error : `HTTP ${status}`);
    error.code = payload && payload.code ? payload.code : '';
    error.status = status;
    error.details = payload ? payload.details : undefined;
    return error;
  }

  async function readJson(response) {
    let payload = null;
    try { payload = await response.json(); } catch { payload = null; }
    return payload;
  }

  async function apiJson(url, options) {
    const response = await fetch(url, Object.assign({ cache: 'no-store' }, options || {}));
    const payload = await readJson(response);
    if (!response.ok) throw parseApiError(response.status, payload);
    if (!payload || typeof payload !== 'object') {
      const error = new Error('管理服务返回了无法解析的响应。');
      error.code = 'CW_INVALID_RESPONSE';
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function postJson(path, body) {
    return apiJson(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
      body: JSON.stringify(body),
    });
  }

  async function fetchManuscript(courseId, unit) {
    const url = `/api/course-workshop/manuscript?courseId=${encodeURIComponent(courseId)}&unit=${encodeURIComponent(unit)}`;
    const response = await fetch(url, { cache: 'no-store' });
    const payload = await readJson(response);
    if (!response.ok) throw parseApiError(response.status, payload);
    if (!payload || typeof payload.text !== 'string') {
      const error = new Error('正文接口没有返回 text 文本。');
      error.code = 'CW_INVALID_RESPONSE';
      throw error;
    }
    return payload;
  }

  function artifactUrl(courseId, kind) {
    return `/api/course-workshop/artifact?courseId=${encodeURIComponent(courseId)}&kind=${encodeURIComponent(kind)}`;
  }

  function artifactPathUrl(courseId, relPath) {
    return `/api/course-workshop/artifact?courseId=${encodeURIComponent(courseId)}&path=${encodeURIComponent(relPath)}`;
  }

  function isPreviewArtifact(relPath) {
    const raw = String(relPath || '');
    const lower = raw.toLowerCase();
    return raw.startsWith('builds/')
      && !raw.split('/').includes('..')
      && (lower.endsWith('.html') || lower.endsWith('.htm') || lower.endsWith('.pdf') || lower.endsWith('.zip'));
  }

  function blockerText(blocker) {
    if (typeof blocker === 'string') return blocker;
    if (!blocker || typeof blocker !== 'object') return String(blocker || '未知阻断');
    return `${blocker.code ? `${blocker.code}：` : ''}${blocker.message || '未提供说明'}`;
  }

  function blockersBlock(blockers, title) {
    if (!Array.isArray(blockers) || !blockers.length) return null;
    const box = make('div', { class: 'cw-notice cw-notice-danger', dataset: { tone: 'danger' } },
      make('strong', { text: title || '当前阻断' }));
    const list = make('ul', { class: 'cw-list' });
    for (const blocker of blockers) list.append(make('li', { text: blockerText(blocker) }));
    box.append(list);
    return box;
  }

  function field(labelText, control, hintText) {
    return make('label', { class: 'cw-field' },
      make('span', { class: 'cw-label', text: labelText }),
      control,
      hintText ? make('span', { class: 'cw-hint', text: hintText }) : null,
    );
  }

  function checkField(labelText, control, className) {
    return make('label', { class: `cw-check ${className || ''}`.trim() }, control, make('span', { text: labelText }));
  }

  function stepHead(number, title, titleId, hint) {
    return make('header', { class: 'cw-step-head' },
      make('span', { class: 'cw-step-no', text: number, attrs: { 'aria-hidden': 'true' } }),
      make('div', { class: 'cw-step-copy' },
        make('h3', { id: titleId, text: title }),
        hint ? make('p', { class: 'cw-hint', text: hint }) : null,
      ),
    );
  }

  /* ---------- 静态工坊骨架（由 index.html 的空 #cw-mount 承载） ---------- */

  function buildCoursesAside() {
    const lookalikeAck = make('input', { id: 'cw-create-ack', type: 'checkbox' });
    const lookalike = make('div', { id: 'cw-lookalike', class: 'cw-lookalike', hidden: true },
      make('p', { class: 'cw-lookalike-title', text: '发现同名或相近课程。请先打开并核对既有记录，再决定是否另建：' }),
      make('div', { id: 'cw-lookalike-matches', class: 'cw-stack' }),
      checkField('我已核对既有记录，确需另建独立课程', lookalikeAck),
      make('p', { class: 'cw-hint', text: '只有勾选本项后再次提交，才会附带 allowSimilar:true；修改名称或课程 ID 会清除本次确认。' }),
    );
    const createForm = make('form', { id: 'cw-create-form', class: 'cw-form' },
      field('课程名称', make('input', {
        id: 'cw-create-title', type: 'text', maxlength: '200', required: true, autocomplete: 'off',
        placeholder: '例如：应用回归分析',
      })),
      field('课程 ID（可选）', make('input', {
        id: 'cw-create-id', type: 'text', maxlength: '64', autocomplete: 'off',
        placeholder: '留空自动生成，如 stat-501-new',
      }), '只接受小写字母、数字与连字符；留空由后端生成。'),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-create-submit', type: 'submit', class: 'cw-btn cw-btn-primary', text: '创建课程' }),
      ),
      make('div', { id: 'cw-create-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      lookalike,
      make('p', { class: 'cw-hint', text: '新建只初始化空白课程；不会预选 ML、来源或任何批准。' }),
    );

    return make('aside', { class: 'cw-side', attrs: { 'aria-label': '课程选择与新建' } },
      make('section', { class: 'cw-side-card' },
        make('h3', { class: 'cw-side-title', text: '课程' }),
        make('p', { class: 'cw-hint', text: '选择真实课程；当前状态来自 CourseForge 课程库。' }),
        make('div', { id: 'cw-course-list', class: 'cw-course-list' }, empty('正在准备课程列表…')),
      ),
      make('details', { id: 'cw-create-details', class: 'cw-side-card cw-create-details' },
        make('summary', { text: '新建课程' }),
        createForm,
      ),
    );
  }

  function buildBriefStep() {
    const briefForm = make('form', { id: 'cw-brief-form', class: 'cw-form' },
      make('div', { class: 'cw-grid cw-grid-2' },
        field('学习目标', make('textarea', {
          id: 'cw-brief-goal', rows: '3', placeholder: '想解决什么学习问题、达到什么结果',
        })),
        field('目标范围', make('textarea', {
          id: 'cw-brief-scope', rows: '3', placeholder: '覆盖哪些主题、哪些明确不覆盖',
        })),
        field('先修基础', make('textarea', {
          id: 'cw-brief-prior', rows: '2', placeholder: '已有知识、工具或课程基础',
        })),
        field('目标水平', make('input', {
          id: 'cw-brief-level', type: 'text', autocomplete: 'off', placeholder: '例如：本科高年级 / 应用型研究生',
        })),
        field('教学取向', make('textarea', {
          id: 'cw-brief-orientation', rows: '2', placeholder: '例如：应用优先、忠实于原课程结构',
        })),
        field('偏好', make('textarea', {
          id: 'cw-brief-preferences', rows: '2', placeholder: '语言、练习、案例、阅读负担等偏好',
        })),
        field('限制条件', make('textarea', {
          id: 'cw-brief-constraints', rows: '2', placeholder: '时间、许可、篇幅、工具或不可妥协条件',
        })),
        field('开放问题', make('textarea', {
          id: 'cw-brief-questions', rows: '3', placeholder: '每行一条；尚未确定、需要调研的问题',
        }), '每行一条，空行会被忽略。'),
      ),
      checkField('需求已可进入来源调研（仅记录 readiness，不确认来源）', make('input', { id: 'cw-brief-ready', type: 'checkbox' })),
      make('p', { class: 'cw-hint', text: '未就绪或未确认的候选不会被界面当作已确认来源；主来源与教学计划仍要单独填写原话确认。' }),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-brief-save', type: 'submit', class: 'cw-btn cw-btn-primary', text: '保存需求' }),
        make('span', { id: 'cw-brief-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
    );

    const sourceBlock = make('div', { class: 'cw-sub' },
      make('h4', { text: '来源调研任务' }),
      make('p', { class: 'cw-hint', text: '仅生成提示词，不自动写正文。Studio 不调用 AI；外部 Agent 执行后再把真实结果回填到下方任务区。' }),
      field('给外部 Agent 的来源调研要求（可编辑，留空也可生成）', make('textarea', {
        id: 'cw-source-request', rows: '2',
        placeholder: '示例：优先近年官方课程或开放许可教材；核对版本、覆盖范围与可再利用许可，给出处链接；不要替我选定来源。',
      })),
      make('div', { class: 'cw-actions' },
        button('生成来源调研任务', 'source-research', { class: 'cw-btn cw-btn-primary', attrs: { id: 'cw-source-research-btn' } }),
        button('生成来源归档与权利登记任务', 'source-intake', { attrs: { id: 'cw-source-intake-btn' } }),
        make('span', { id: 'cw-source-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
      make('p', { class: 'cw-hint', text: '来源归档任务会要求外部 Agent 获取官方原件、核对许可并登记权利证据；只有真实回填与通过门禁后才能视为已清权。' }),
    );

    const candidateBlock = make('div', { class: 'cw-sub' },
      make('h4', {}, '候选来源 ', make('span', { id: 'cw-candidate-count', class: 'cw-count' })),
      make('p', { class: 'cw-hint', text: '候选只是调研记录，不等于已选择或已获授权。主来源由你在下方显式填写确认原话后记录。' }),
      make('div', { id: 'cw-candidates-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      make('div', { id: 'cw-candidates', class: 'cw-stack' }, empty('读取课程后显示真实候选。')),
    );

    const sourceListBlock = make('div', { class: 'cw-sub' },
      make('h4', {}, '已登记来源与权利 ', make('span', { id: 'cw-source-count', class: 'cw-count' })),
      make('p', { class: 'cw-hint', text: '四类权利（私人使用、翻译、改编、公开分发）任一未确认或受限，都按未清权显示，不会当作已批准来源。' }),
      make('div', { id: 'cw-sources', class: 'cw-stack' }, empty('读取课程后显示真实来源与权利状态。')),
    );

    return make('section', {
      id: 'cw-step-brief', class: 'cw-step', attrs: { 'aria-labelledby': 'cw-brief-title' },
    },
      stepHead('①', '需求与方向', 'cw-brief-title', '先把真实需求写下来；未就绪、未确认的状态会如实显示。'),
      briefForm,
      sourceBlock,
      candidateBlock,
      sourceListBlock,
    );
  }

  function buildPlanStep() {
    return make('section', {
      id: 'cw-step-plan', class: 'cw-step', attrs: { 'aria-labelledby': 'cw-plan-title' },
    },
      stepHead('②', '目录与样章', 'cw-plan-title', '目录来自真实 plan；单元勾选由样章、批次、任务共用。'),
      make('div', { id: 'cw-plan', class: 'cw-stack' }, empty('读取课程后显示真实教学计划。')),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '生成计划任务' }),
        field('给外部 Agent 的目录/调整要求，或你的修改意见（可留空）', make('textarea', {
          id: 'cw-plan-request', rows: '3',
          placeholder: '示例：按官方章节顺序出目录，先列目标与来源映射；有争议处列开放问题，不要直接写正文。',
        })),
        make('div', { class: 'cw-actions' },
          button('生成计划任务', 'plan-task', { class: 'cw-btn cw-btn-primary' }),
          make('span', { id: 'cw-plan-request-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        ),
        make('p', { class: 'cw-hint', text: '生成计划任务仍需满足真实阶段与门禁；不自动生成或改写 plan.yaml。' }),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '确认教学计划' }),
        make('p', { id: 'cw-plan-confirm-note', class: 'cw-notice', text: '尚未读取教学计划。' }),
        field('我的确认原话（必填，由你实际输入）', make('textarea', {
          id: 'cw-plan-quote', rows: '2',
          required: true, maxlength: '4000',
          placeholder: '请先核对目录，再写下你的确认原话（本操作仅确认计划，不批准正文）。',
        })),
        make('div', { class: 'cw-actions' },
          button('确认计划', 'confirm-plan', { class: 'cw-btn cw-btn-primary', attrs: { id: 'cw-plan-confirm' } }),
          make('span', { id: 'cw-plan-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        ),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '代表样章' }),
        make('p', { class: 'cw-hint', text: '在上方目录或下方批次/任务区勾选 2–4 个单元，再生成代表样章任务；超出范围不会提交。' }),
        make('div', { class: 'cw-actions' },
          button('生成代表样章任务', 'sample-task', { attrs: { id: 'cw-plan-sample' } }),
          make('span', { id: 'cw-sample-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        ),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '已记录决定（只读）' }),
        make('p', { class: 'cw-hint', text: '这里只显示真实 decisions；最新记录在上方。历史确认不会因刷新或重新查看而重写。' }),
        make('div', { id: 'cw-decisions', class: 'cw-stack' }, empty('读取课程后显示决定记录。')),
      ),
    );
  }

  function buildTasksStep() {
    const viewer = make('section', { id: 'cw-task-viewer', class: 'cw-viewer', hidden: true, attrs: { 'aria-live': 'polite' } },
      make('div', { class: 'cw-viewer-head' },
        make('strong', { id: 'cw-viewer-title' }),
        button('关闭显示', 'close-viewer', { class: 'cw-btn cw-btn-small' }),
      ),
      make('pre', { id: 'cw-viewer-pre', class: 'cw-pre' }),
      make('textarea', {
        id: 'cw-viewer-text', class: 'cw-textarea cw-textarea-code', rows: '12', readOnly: true,
        hidden: true, attrs: { 'aria-label': '可手动复制的任务文本' },
      }),
    );

    const genericForm = make('form', { id: 'cw-generic-task-form', class: 'cw-form' },
      make('div', { class: 'cw-grid cw-grid-2' },
        field('任务类型', make('select', { id: 'cw-generic-kind' },
          ...ALL_KINDS.map((kind) => make('option', { value: kind, text: `${KIND_LABELS[kind]}（${kind}）` })),
        )),
        field('任务标题（可选）', make('input', {
          id: 'cw-generic-title', type: 'text', maxlength: '240', autocomplete: 'off', placeholder: '留空使用后端默认标题',
        })),
      ),
      field('请求说明（可选）', make('textarea', {
        id: 'cw-generic-request', rows: '3',
        placeholder: '写给外部 Agent 的具体要求；不要写“已批准”或让 Agent 伪造结果。',
      })),
      make('fieldset', { class: 'cw-fieldset' },
        make('legend', { text: '作用单元（来自当前 plan）' }),
        make('p', { id: 'cw-generic-scope-hint', class: 'cw-hint', text: '按任务类型使用下方勾选的单元。' }),
        make('div', { id: 'cw-generic-units', class: 'cw-check-grid' }, empty('读取教学计划后显示可勾选单元。')),
      ),
      make('fieldset', { class: 'cw-fieldset' },
        make('legend', { text: '关联问题（可选）' }),
        make('div', { id: 'cw-generic-issues', class: 'cw-check-grid' }, empty('读取问题台账后显示可关联的问题。')),
      ),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-generic-submit', type: 'submit', class: 'cw-btn cw-btn-primary', text: '生成阶段任务' }),
        make('span', { id: 'cw-generic-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
      make('p', { class: 'cw-hint', text: '只会创建任务并生成完整提示词；不调用 AI、不自动写正文。真实前置条件由后端校验并原样报错。' }),
    );

    const resultForm = make('div', { id: 'cw-result-form', class: 'cw-sub' },
      make('h4', { text: '回填外部 Agent 的真实结果' }),
      make('p', { class: 'cw-hint', text: '只能选择 effective_status=ready 的任务。结果只作数据校验，不执行其中内容；没有自动生成正文的按钮。' }),
      make('div', { class: 'cw-grid cw-grid-2' },
        field('选择 ready 任务', make('select', { id: 'cw-result-task' }, make('option', { value: '', text: '当前没有 ready 任务' }))),
        make('div', { class: 'cw-field' },
          make('span', { class: 'cw-label', text: '从 .json 文件读入（可选）' }),
          make('div', { class: 'cw-actions' },
            button('载入模板', 'load-template', { attrs: { id: 'cw-result-template' } }),
            make('label', { class: 'cw-file-label' }, '选择 JSON 文件',
              make('input', { id: 'cw-result-file', type: 'file', accept: '.json,application/json' }),
            ),
          ),
        ),
      ),
      field('回填 JSON（严格按任务模板；可含 content_base64，仅作数据处理）', make('textarea', {
        id: 'cw-result-json', class: 'cw-textarea cw-textarea-code', rows: '10', spellcheck: 'false',
        placeholder: '{"task_id":"…","outcome":"completed","summary":"…","changed_files":[]}',
      })),
      make('div', { class: 'cw-actions' },
        button('校验并回填真实结果', 'submit-result', { class: 'cw-btn cw-btn-primary', attrs: { id: 'cw-result-submit' } }),
        make('span', { id: 'cw-result-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
      make('p', { class: 'cw-hint', text: '载入模板会绑定当前任务基线；请由实际执行者填写真实结果。成功后刷新任务列表，失败会显示后端错误与错误码。' }),
    );

    return make('section', {
      id: 'cw-step-tasks', class: 'cw-step', attrs: { 'aria-labelledby': 'cw-tasks-title' },
    },
      stepHead('③', '阶段任务与真实回填', 'cw-tasks-title', '阶段任务只生成提示词；真实执行由外部 Agent 完成，回填必须是对应基线的真实结果。'),
      make('div', { class: 'cw-sub' },
        make('h4', {}, '任务列表 ', make('span', { id: 'cw-task-count', class: 'cw-count' })),
        make('div', { id: 'cw-task-op-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        make('div', { id: 'cw-tasks', class: 'cw-stack' }, empty('读取课程后显示真实任务。')),
      ),
      viewer,
      make('details', { id: 'cw-generic-task-details', class: 'cw-details' },
        make('summary', { text: '生成其他阶段任务（全部 11 种）' }),
        genericForm,
      ),
      resultForm,
    );
  }

  function buildBatchesStep() {
    const batchForm = make('form', { id: 'cw-batch-form', class: 'cw-form' },
      field('批次标题', make('input', {
        id: 'cw-batch-title', type: 'text', maxlength: '200', required: true, autocomplete: 'off',
        placeholder: '例如：第一批 · 前两章样章',
      })),
      make('fieldset', { class: 'cw-fieldset' },
        make('legend', { text: '本批单元（从 plan 选择，至少 1 个）' }),
        make('div', { id: 'cw-batch-units', class: 'cw-check-grid' }, empty('读取教学计划后显示可勾选单元。')),
      ),
      field('备注（可选）', make('textarea', { id: 'cw-batch-note', rows: '2', placeholder: '记录本批范围选择的原因；不是审批意见。' })),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-batch-submit', type: 'submit', class: 'cw-btn cw-btn-primary', text: '创建制作批次' }),
        make('span', { id: 'cw-batch-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
    );

    const issueForm = make('form', { id: 'cw-issue-form', class: 'cw-form' },
      make('div', { class: 'cw-grid cw-grid-2' },
        field('优先级', make('select', { id: 'cw-issue-stage' },
          ['P0', 'P1', 'P2', 'P3'].map((stage) => make('option', { value: stage, text: stage, selected: stage === 'P2' })),
        )),
        field('目标（仅当前课程真实 targets）', make('select', { id: 'cw-issue-target' },
          make('option', { value: '', text: '读取课程后显示可登记目标' }),
        )),
      ),
      make('p', { id: 'cw-issue-target-meta', class: 'cw-hint', text: '只允许选择真实反馈目标；登记时绑定该目标当前 SHA-256。' }),
      field('问题摘要', make('textarea', {
        id: 'cw-issue-summary', rows: '3', required: true,
        placeholder: '描述可复验的问题；不要只写“有问题”。',
      })),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-issue-submit', type: 'submit', class: 'cw-btn cw-btn-primary', text: '登记开放问题' }),
        make('span', { id: 'cw-issue-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
    );

    return make('section', {
      id: 'cw-step-batches', class: 'cw-step', attrs: { 'aria-labelledby': 'cw-batches-title' },
    },
      stepHead('④', '批次、审阅与问题', 'cw-batches-title', '批次只派生范围进度，不是审批或整书通过；问题台账保留历史证据与过期提示。'),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '制作批次' }),
        make('p', { class: 'cw-hint', text: '本批范围核验不代表整书通过或审批；不批准正文。批次状态只根据真实 plan、正文与审阅派生。' }),
        make('div', { id: 'cw-batches', class: 'cw-stack' }, empty('读取课程后显示真实批次。')),
        batchForm,
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '制作与审阅任务快捷入口' }),
        make('p', { class: 'cw-hint', text: '使用当前勾选的单元。章审必须且只能选 1 个；整书审阅覆盖全部 plan 单元，不受勾选限制。' }),
        make('div', { class: 'cw-actions' },
          button('生成批次正文任务', 'batch-manuscript-task'),
          button('生成章审任务', 'chapter-review-task'),
          button('生成批次终审任务', 'batch-review-task'),
          button('生成整书审阅任务', 'full-review-task'),
          make('span', { id: 'cw-batch-task-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        ),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', {}, '问题台账 ', make('span', { id: 'cw-issue-count', class: 'cw-count' })),
        make('p', { class: 'cw-hint', text: 'target_current=false 会显著标记为“目标已变化/历史证据”；关闭或重开都需要填写实际说明。' }),
        make('div', { id: 'cw-issue-op-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        make('div', { id: 'cw-issues', class: 'cw-stack' }, empty('读取课程后显示真实问题台账。')),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '协作反馈转问题' }),
        make('p', { class: 'cw-hint', text: '只把 target_kind 为 course/plan/candidate/chapter/build 的真实协作反馈显示为可转问题；点击后才提交，不会自动把原话当问题。' }),
        make('div', { id: 'cw-feedback-op-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        make('div', { id: 'cw-feedback-to-issue', class: 'cw-stack' }, empty('读取课程后显示真实协作反馈。')),
      ),
      make('details', { id: 'cw-manual-issue-details', class: 'cw-details' },
        make('summary', { text: '手动登记开放问题' }),
        issueForm,
      ),
    );
  }

  function buildReleaseStep() {
    const releaseForm = make('form', { id: 'cw-release-form', class: 'cw-form' },
      make('div', { class: 'cw-grid cw-grid-2' },
        field('分类 ID（可空，按现有）', make('input', {
          id: 'cw-release-category', type: 'text', autocomplete: 'off', placeholder: 'statistics',
        })),
        field('质量证据路径（可选，由你填写仓库相对路径）', make('input', {
          id: 'cw-release-quality', type: 'text', autocomplete: 'off',
          placeholder: 'docs/course-collection/reviews/<reader>-3.0/<reader>-3.0.yaml',
        })),
      ),
      checkField('保留已有公开正文（仅显式身份映射更新）', make('input', { id: 'cw-release-preserve', type: 'checkbox' })),
      make('div', { class: 'cw-actions' },
        make('button', { id: 'cw-release-prepare', type: 'submit', class: 'cw-btn cw-btn-primary', text: '隔离发布预检' }),
        make('span', { id: 'cw-release-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
      make('p', { class: 'cw-hint', text: '预检只在显式提交时调用 release prepare；不会自动发布，也不会把预检返回当成批准。' }),
    );

    const dangerZone = make('div', { class: 'cw-danger-zone', attrs: { 'aria-labelledby': 'cw-publish-danger-title' } },
      make('h4', { id: 'cw-publish-danger-title', text: '正式发布（危险操作）' }),
      make('p', { class: 'cw-hint', text: '只有输入精确的确认文本、按钮可用，并在点击后再次通过浏览器确认框，才会 POST action=publish。页面不会自动点击，也不会自动撤销。' }),
      field('输入 PUBLISH_TO_BLOG 以确认', make('input', {
        id: 'cw-publish-confirm', type: 'text', autocomplete: 'off', spellcheck: 'false',
        placeholder: '输入 PUBLISH_TO_BLOG 以确认',
      }), '必须与大小写完全一致；默认空，不自动填写。'),
      make('div', { class: 'cw-actions' },
        button('正式发布到 Blog 并推送', 'publish', {
          class: 'cw-btn cw-btn-danger', attrs: { id: 'cw-publish-btn' }, disabled: true,
        }),
        make('span', { id: 'cw-publish-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
      ),
      make('p', { class: 'cw-hint', text: '即使接口返回成功，也只能说明本次请求已返回；仍需核对部署与线上结果，界面不会宣称 CI 或线上已验证。' }),
    );

    return make('section', {
      id: 'cw-step-release', class: 'cw-step', attrs: { 'aria-labelledby': 'cw-release-title' },
    },
      stepHead('⑤', '构建、预览与发布', 'cw-release-title', '预览和发布只通过真实接口与构建记录；没有真实构建时不伪造预览。'),
      make('div', { id: 'cw-release-overview', class: 'cw-stack' }, empty('读取课程后显示构建与发布状态。')),
      make('div', { id: 'cw-build-actions', class: 'cw-actions' }),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '构建与发布核验任务' }),
        make('div', { class: 'cw-actions' },
          button('生成预览/构建任务', 'preview-build-task'),
          button('生成发布核验任务', 'publish-verify-task'),
          make('span', { id: 'cw-build-task-status', class: 'cw-inline', role: 'status', attrs: { 'aria-live': 'polite' } }),
        ),
        make('p', { class: 'cw-hint', text: '仅生成提示词；外部 Agent 必须按真实工具链构建并回填真实产物与日志，不能伪造 PDF/HTML/源包。' }),
      ),
      make('div', { class: 'cw-sub' },
        make('h4', { text: '发布预检与正式发布' }),
        releaseForm,
        make('div', { id: 'cw-release-result', class: 'cw-release-result' }),
        dangerZone,
      ),
      make('details', { class: 'cw-details' },
        make('summary', { text: '旧协作反馈入口保留在下方' }),
        make('p', { class: 'cw-hint', text: '原「协作与反馈」记录、表单与历史仍保留在工坊下方；它只追加 collaboration.yaml 反馈，不改变审批、构建或发布状态，也不替代本工坊的阶段任务与决定。' }),
      ),
    );
  }

  function buildMain() {
    return make('div', { class: 'cw-main' },
      make('section', { id: 'cw-overview', class: 'cw-overview', attrs: { 'aria-label': '当前课程状态' } }, empty('切到本页后读取当前课程真实状态…')),
      buildBriefStep(),
      buildPlanStep(),
      buildTasksStep(),
      buildBatchesStep(),
      buildReleaseStep(),
    );
  }

  /* ---------- 渲染与状态同步：只替换动态列表/卡片，不重写静态草稿输入 ---------- */

  function stageOf(value) {
    if (value && typeof value === 'object') return value.stage || '';
    return value || '';
  }

  function factGrid(entries) {
    const dl = make('dl', { class: 'cw-facts' });
    for (const [label, value] of entries) {
      if (value === null || value === undefined) continue;
      dl.append(make('div', { class: 'cw-fact' },
        make('dt', { text: label }),
        make('dd', {}, value instanceof Node ? value : textValue(value)),
      ));
    }
    return dl;
  }

  function renderLookalike() {
    const box = $('cw-lookalike');
    const list = $('cw-lookalike-matches');
    const ack = $('cw-create-ack');
    const details = $('cw-create-details');
    if (!box || !list || !ack) return;
    const matches = state.lookalike && Array.isArray(state.lookalike.matches) ? state.lookalike.matches : [];
    if (!matches.length) {
      box.hidden = true;
      clear(list);
      if (!state.lookalike) ack.checked = false;
      return;
    }
    box.hidden = false;
    if (details) details.open = true;
    clear(list);
    for (const match of matches) {
      const stage = stageOf(match.status);
      const label = `${match.title || match.id} · ${match.id}${stage ? ` · ${stageLabel(stage)}` : ''}`;
      list.append(make('button', {
        type: 'button',
        class: 'cw-btn cw-course-match',
        text: label,
        dataset: { cwAction: 'select-course', cwCourse: match.id, cwLookalikeMatch: '1' },
      }));
    }
  }

  function renderCourseList() {
    const list = $('cw-course-list');
    if (!list) return;
    clear(list);
    if (state.data === null) {
      list.append(empty(state.loading ? '正在读取课程库…' : '课程库暂不可用，未显示旧课程。'));
      return;
    }
    const summaries = Array.isArray(state.summaries) ? state.summaries : [];
    if (!summaries.length) {
      list.append(empty('课程库中还没有课程。展开下方「新建课程」开始。'));
      return;
    }
    for (const summary of summaries) {
      const stage = stageOf(summary.status);
      const statusObj = summary.status && typeof summary.status === 'object' ? summary.status : {};
      const blockers = Array.isArray(statusObj.blockers) ? statusObj.blockers.length : 0;
      const ready = summary.task_counts && Number.isFinite(summary.task_counts.ready) ? summary.task_counts.ready : 0;
      list.append(make('button', {
        type: 'button',
        class: 'cw-course-btn',
        dataset: { cwAction: 'select-course', cwCourse: summary.id },
        attrs: { 'aria-pressed': String(summary.id === state.courseId), title: summary.title || summary.id },
      },
        make('span', { class: 'cw-course-title', text: summary.title || summary.id }),
        make('span', { class: 'cw-course-id', text: summary.id }),
        make('span', { class: 'cw-course-meta' },
          make('span', { text: stage ? stageLabel(stage) : '阶段未记录' }),
          make('span', { text: `待办 ${ready}` }),
          blockers ? make('span', { class: 'cw-course-warn', text: `阻断 ${blockers}` }) : null,
        ),
      ));
    }
  }

  function renderOverview() {
    const box = $('cw-overview');
    if (!box) return;
    clear(box);
    if (state.data === null) {
      box.append(empty(state.loading ? '正在读取当前课程的真实状态…' : '当前课程状态读取失败；未显示旧缓存。'));
      return;
    }
    const course = currentCourse();
    if (!course) {
      box.append(empty('课程库中还没有课程；请在左侧新建课程后开始。'));
      return;
    }
    const status = course.status && typeof course.status === 'object' ? course.status : {};
    const blockers = Array.isArray(status.blockers) ? status.blockers : [];
    const summary = state.summaries.find((item) => item.id === course.id) || {};
    const counts = summary.task_counts || {};
    const active = course.active_selection_id;
    const explicitIdentity = Boolean(summary.identity_explicit);
    box.append(make('div', { class: 'cw-overview-head' },
      make('div', {},
        make('p', { class: 'cw-eyebrow', text: `COURSE · ${course.id}` }),
        make('h3', { class: 'cw-overview-title', text: course.title || course.id }),
        make('p', { class: 'cw-hint', text: `课程 ID ${course.id} · 公开 ID ${summary.public_course_id || course.public_course_id || '—'}${explicitIdentity ? '（显式身份映射）' : '（未显式映射）'}` }),
      ),
      make('div', { class: 'cw-chiprow' },
        badge(stageLabel(status.stage), blockers.length ? 'danger' : 'info'),
        blockers.length ? badge(`${blockers.length} 项阻断`, 'danger') : badge('无阻断', 'ok'),
        badge(explicitIdentity ? '公开身份显式映射' : '公开身份未显式映射', explicitIdentity ? 'ok' : 'warn'),
      ),
    ));
    box.append(factGrid([
      ['当前阶段', stageLabel(status.stage)],
      ['下一步', status.next_action ? make('code', { text: status.next_action }) : '—'],
      ['当前主来源', active ? make('code', { text: active }) : badge('尚未确认主来源', 'warn')],
      ['需求就绪', summary.brief_ready ? badge('已标记可进入来源调研', 'info') : badge('未标记就绪', 'warn')],
      ['候选 / 章节', `${summary.candidate_count ?? (course.candidates || []).length} / ${summary.chapter_count ?? (planChapters().length || 0)}`],
      ['任务', counts.ready !== undefined
        ? `ready ${counts.ready || 0} · completed ${counts.completed || 0} · stale ${counts.stale || 0}`
        : '—'],
      ['开放 P0–P2 问题', `${summary.open_issues ?? course.issues?.blocking_open ?? 0}`],
      ['批次 / 全书审阅', `${summary.batch_count ?? course.batches?.count ?? 0} 批 · 全书审阅${course.book_review_current ? '对应当前书稿' : '未对应当前书稿'}`],
    ]));
    const blockerNode = blockersBlock(blockers, '当前阶段阻断（必须按真实门禁处理）');
    if (blockerNode) box.append(blockerNode);
  }

  function rightsTone(status) {
    if (status === 'ALLOWED') return 'ok';
    if (status === 'UNKNOWN' || status === 'PENDING') return 'warn';
    return 'danger';
  }

  function renderCandidates() {
    const box = $('cw-candidates');
    const count = $('cw-candidate-count');
    if (!box) return;
    clear(box);
    const course = currentCourse();
    const candidates = course && Array.isArray(course.candidates) ? course.candidates : [];
    if (count) count.textContent = candidates.length ? `${candidates.length} 条` : '';
    if (!course) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有候选数据。'));
      return;
    }
    if (!candidates.length) {
      box.append(empty('尚无候选记录。可生成来源调研任务，由外部 Agent 调研并回填后再登记候选。'));
      return;
    }
    for (const candidate of candidates) {
      const active = candidate.id === course.active_selection_id;
      const card = make('article', { class: `cw-item cw-candidate${active ? ' cw-candidate-active' : ''}` });
      card.append(make('div', { class: 'cw-item-head' },
        make('div', { class: 'cw-item-title' },
          make('span', { class: 'cw-course-id', text: candidate.id }),
          make('strong', { text: candidate.title || candidate.id }),
        ),
        make('div', { class: 'cw-chiprow' },
          active ? badge('当前主来源选择', 'ok') : null,
          badge(candidate.edition ? `版本 ${candidate.edition}` : '未登记版本', 'muted'),
        ),
      ));
      const entries = [
        ['机构', candidate.institution],
        ['版本', candidate.edition],
        ['材料', listText(candidate.materials)],
        ['覆盖', candidate.coverage],
        ['评价', candidate.assessment],
        ['权利', candidate.rights],
        ['质量证据', candidate.quality_evidence],
        ['官方 URL', candidate.official_url ? linkOrText(candidate.official_url, candidate.official_url) : '—'],
      ];
      if (candidate.course_number) entries.splice(2, 0, ['课程号', candidate.course_number]);
      if (Array.isArray(candidate.instructors) && candidate.instructors.length) {
        entries.splice(2, 0, ['讲师', candidate.instructors.join('、')]);
      }
      card.append(factGrid(entries));
      if (active) {
        card.append(make('p', { class: 'cw-hint', text: '这是当前 active_selection_id；它来自真实决定记录。候选被选中不代表权利已清或来源已归档。' }));
      } else if (state.openCandidateId === candidate.id) {
        const draftKey = `candidate:${candidate.id}`;
        const quote = attachDraft(make('textarea', {
          id: `cw-candidate-quote-${candidate.id}`,
          rows: '2',
          required: true,
          placeholder: '写下你实际核对后的确认原话（必填，不能由系统代填）',
          attrs: { 'aria-label': `候选 ${candidate.id} 的我的确认原话` },
        }), draftKey);
        card.append(make('div', { class: 'cw-inline-form' },
          make('label', { class: 'cw-field' },
            make('span', { class: 'cw-label', text: '我的确认原话（必填）' }),
            quote,
          ),
          make('div', { class: 'cw-actions' },
            button('确认选择此候选', 'confirm-candidate', {
              class: 'cw-btn cw-btn-primary',
              dataset: { candidateId: candidate.id, cwRequiresDraft: draftKey },
            }),
          ),
          make('p', { class: 'cw-hint', text: '仅把这段原话记录为 course_selection 决定；不会自动选择 ML 或绕过来源清权门禁。' }),
        ));
      } else {
        card.append(make('div', { class: 'cw-actions' },
          button('选择为主来源', 'open-candidate', { dataset: { candidateId: candidate.id } }),
        ));
      }
      box.append(card);
    }
  }

  function renderSources() {
    const box = $('cw-sources');
    const count = $('cw-source-count');
    if (!box) return;
    clear(box);
    const course = currentCourse();
    const sources = course && Array.isArray(course.sources) ? course.sources : [];
    if (count) count.textContent = sources.length ? `${sources.length} 条` : '';
    if (!course) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有来源数据。'));
      return;
    }
    if (!sources.length) {
      box.append(empty('尚无已登记来源。候选不等于已归档来源，也不等于已清权。'));
      return;
    }
    const unclearSources = sources.filter((source) => {
      const rights = source.rights && typeof source.rights === 'object' ? source.rights : {};
      return RIGHTS_FIELDS.some(([key]) => String(rights[key] || 'UNKNOWN') !== 'ALLOWED');
    });
    if (unclearSources.length) {
      box.append(make('div', { class: 'cw-notice cw-notice-danger', dataset: { tone: 'danger' } },
        make('strong', { text: `来源权利未清：${unclearSources.length} 条来源存在未确认或受限权利。` }),
        make('p', { class: 'cw-hint', text: '界面不会把未清权来源显示成已批准；请按 status.blockers 处理，只有真实审查与决定才能解除门禁。' }),
      ));
    }
    for (const source of sources) {
      const rights = source.rights && typeof source.rights === 'object' ? source.rights : {};
      const statuses = RIGHTS_FIELDS.map(([key, label]) => ({
        key, label, status: String(rights[key] || 'UNKNOWN'),
      }));
      const unclear = statuses.some((entry) => entry.status !== 'ALLOWED');
      const card = make('article', { class: `cw-item cw-source${unclear ? ' cw-source-unclear' : ''}` });
      card.append(make('div', { class: 'cw-item-head' },
        make('div', { class: 'cw-item-title' },
          make('span', { class: 'cw-course-id', text: source.id || '—' }),
          make('strong', { text: source.title || source.id || '未命名来源' }),
        ),
        make('div', { class: 'cw-chiprow' },
          badge(unclear ? '权利未清' : '四项权利均 ALLOWED', unclear ? 'danger' : 'ok'),
          source.role ? badge(`角色 ${source.role}`, 'muted') : null,
        ),
      ));
      card.append(factGrid([
        ['官方 URL', source.official_url ? linkOrText(source.official_url, source.official_url) : '—'],
        ['许可', rights.license || source.license || '—'],
        ['SHA-256', make('code', { text: shortHash(source.sha256) })],
        ['审查来源', [rights.reviewed_by, rights.reviewed_at ? fmtTime(rights.reviewed_at) : ''].filter(Boolean).join(' · ') || '未记录审查来源'],
        ['原件', source.original_file || '—'],
        ['检索时间', source.retrieved_at ? fmtTime(source.retrieved_at) : '—'],
      ]));
      const rightsRow = make('div', { class: 'cw-rights-grid' });
      for (const entry of statuses) {
        rightsRow.append(make('div', { class: 'cw-right', dataset: { tone: rightsTone(entry.status) } },
          make('span', { class: 'cw-right-name', text: entry.label }),
          badge(entry.status === 'UNKNOWN' ? 'UNKNOWN · 未确认' : entry.status, rightsTone(entry.status)),
        ));
      }
      card.append(rightsRow);
      if (rights.evidence_note) card.append(make('p', { class: 'cw-hint', text: `权利证据备注：${rights.evidence_note}` }));
      box.append(card);
    }
  }

  function handleUnitToggle(event) {
    const input = event.currentTarget;
    const unit = input.dataset.cwUnit;
    if (!unit) return;
    if (input.checked) state.selectedUnits.add(unit);
    else state.selectedUnits.delete(unit);
    syncUnitCheckboxes();
    syncAllControls();
  }

  function unitCheckbox(chapter) {
    const cb = make('input', {
      type: 'checkbox', checked: state.selectedUnits.has(chapter.id),
      attrs: { 'aria-label': `选择单元 ${chapter.id}：${chapter.title || ''}` },
    });
    cb.dataset.cwUnit = chapter.id;
    cb.addEventListener('change', handleUnitToggle);
    return cb;
  }

  function syncUnitCheckboxes() {
    const root = $('cw-app');
    if (!root) return;
    for (const cb of root.querySelectorAll('[data-cw-unit]')) {
      cb.checked = state.selectedUnits.has(cb.dataset.cwUnit);
    }
  }

  function renderPlan() {
    const box = $('cw-plan');
    if (!box) return;
    clear(box);
    const course = currentCourse();
    const plan = course?.plan;
    const chapters = Array.isArray(plan?.chapters) ? plan.chapters : [];
    const hasPlan = chapters.length > 0;
    const note = $('cw-plan-confirm-note');
    if (note) {
      note.textContent = hasPlan
        ? '已有真实 plan：请先核对目录再确认；本操作仅记录你的确认，不批准正文。'
        : '尚无 plan.yaml：请先生成计划任务并由外部 Agent 回填真实计划，再记录确认。';
      note.dataset.tone = hasPlan ? '' : 'warn';
    }
    if (!course) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有教学计划。'));
      return;
    }
    if (!plan || !hasPlan) {
      box.append(empty('尚无真实教学计划。生成「计划任务」，由外部 Agent 产出并回填 plan.yaml 后再确认目录。'));
      return;
    }
    box.append(factGrid([
      ['书名', plan.book_title || '—'],
      ['章节数', String(plan.chapter_count ?? chapters.length)],
      ['范围', plan.scope || '—'],
      ['更新时间', plan.updated_at ? fmtTime(plan.updated_at) : '—'],
    ]));
    const chapterList = make('div', { class: 'cw-chapters' });
    for (const chapter of chapters) {
      const chapterCard = make('article', { class: 'cw-chapter' });
      const check = make('label', { class: 'cw-chapter-check' },
        unitCheckbox(chapter),
        make('span', { class: 'cw-chapter-main' },
          make('code', { text: chapter.id }),
          make('strong', { text: chapter.title || '未命名章节' }),
        ),
        make('span', { class: 'cw-chapter-select-hint', text: '选入样章 / 批次 / 任务' }),
      );
      const details = make('details', { class: 'cw-chapter-details' },
        make('summary', { text: '目标与来源' }),
        make('div', { class: 'cw-chapter-body' },
          make('div', { class: 'cw-chiprow' },
            chapter.manuscript_sha256 ? badge('正文已存在', 'ok') : badge('尚无正文', 'muted'),
            chapter.reviews_current ? badge('审阅对应当前版本', 'ok') : badge('审阅未对应当前版本', 'muted'),
          ),
          make('h5', { text: '学习目标' }),
          Array.isArray(chapter.goals) && chapter.goals.length
            ? make('ul', { class: 'cw-list' }, chapter.goals.map((goal) => make('li', { text: goal })))
            : make('p', { class: 'cw-hint', text: '未登记目标。' }),
          factGrid([
            ['引用来源', listText(chapter.source_refs)],
            ['来源 ID', chapter.source_id || '—'],
            ['备注', chapter.notes || '—'],
          ]),
        ),
      );
      chapterCard.append(check, details);
      chapterList.append(chapterCard);
    }
    box.append(chapterList);
  }

  function renderDecisions() {
    const box = $('cw-decisions');
    if (!box) return;
    clear(box);
    const decisions = Array.isArray(currentCourse()?.decisions) ? currentCourse().decisions : [];
    if (!decisions.length) {
      box.append(empty('暂无已记录决定。主来源与教学计划都需要你亲自填写确认原话。'));
      return;
    }
    for (const decision of [...decisions].reverse()) {
      const card = make('article', { class: 'cw-item cw-decision' });
      const tone = decision.decision === 'approved' ? 'ok' : 'warn';
      card.append(make('div', { class: 'cw-item-head' },
        make('strong', { text: DECISION_LABELS[decision.stage] || decision.stage || '决定' }),
        make('div', { class: 'cw-chiprow' },
          badge(decision.decision || '—', tone),
          badge(decision.stage || '—', 'muted'),
        ),
      ));
      card.append(factGrid([
        ['对象', decision.subject || '—'],
        ['目标', decision.target || '—'],
        ['记录时间', decision.recorded_at ? fmtTime(decision.recorded_at) : '—'],
        ['目标哈希', shortHash(decision.target_sha256)],
      ]));
      card.append(make('blockquote', { class: 'cw-quote', text: decision.quote || '（未记录原话）' }));
      box.append(card);
    }
  }

  function taskTone(status) {
    if (status === 'completed') return 'ok';
    if (status === 'ready') return 'info';
    if (status === 'partial') return 'warn';
    if (status === 'stale' || status === 'blocked') return 'danger';
    return 'muted';
  }

  function artifactPreviewLink(courseId, relPath) {
    if (!isPreviewArtifact(relPath)) return null;
    const ext = String(relPath).toLowerCase().endsWith('.pdf') ? 'PDF' : String(relPath).toLowerCase().endsWith('.zip') ? 'ZIP' : 'HTML';
    return make('a', {
      class: 'cw-btn cw-btn-small',
      href: artifactPathUrl(courseId, relPath),
      target: '_blank',
      rel: 'noopener noreferrer',
      text: `查看产物/预览 · ${ext}`,
    });
  }

  function renderTaskList() {
    const box = $('cw-tasks');
    const count = $('cw-task-count');
    if (!box) return;
    clear(box);
    const tasks = courseTasks();
    if (count) count.textContent = tasks.length ? `${tasks.length} 条` : '';
    if (!currentCourse()) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有任务。'));
      return;
    }
    if (!tasks.length) {
      box.append(empty('尚无阶段任务。使用上方入口生成提示词，或展开「生成其他阶段任务」。'));
      return;
    }
    for (const task of tasks) {
      const taskId = String(task.task_id || '');
      const status = String(task.effective_status || task.status || 'unknown');
      const scope = Array.isArray(task.scope_units) ? task.scope_units.filter((unit) => typeof unit === 'string') : [];
      const card = make('article', { class: 'cw-item cw-task', dataset: { taskId } });
      card.append(make('div', { class: 'cw-item-head' },
        make('div', { class: 'cw-item-title' },
          make('strong', { text: task.title || KIND_LABELS[task.kind] || taskId || '未命名任务' }),
          make('span', { class: 'cw-chiprow' },
            badge(KIND_LABELS[task.kind] || task.kind || '未知类型', 'info'),
            make('code', { text: task.kind || '—' }),
          ),
        ),
        badge(`${status} · ${TASK_STATUS_LABELS[status] || '未知状态'}`, taskTone(status)),
      ));
      card.append(make('div', { class: 'cw-meta-line' },
        make('code', { text: taskId || '—' }),
        make('span', { text: fmtTime(task.created_at) }),
        make('span', { text: `基线 ${shortHash(task.base_sha256)}` }),
        task.prompt_chars !== undefined ? make('span', { text: `提示词 ${task.prompt_chars} 字符` }) : null,
        task.created_by ? make('span', { text: `创建者 ${task.created_by}` }) : null,
      ));
      card.append(make('p', { class: 'cw-task-scope' },
        make('strong', { text: '作用单元：' }),
        scope.length ? scope.join('、') : '未限定 / 不适用（仍以完整提示词与后端契约为准）',
      ));
      if (Array.isArray(task.stale_reasons) && task.stale_reasons.length) {
        const stale = make('div', { class: 'cw-notice', dataset: { tone: 'warn' } },
          make('strong', { text: '基线已变化（stale）：' }),
          make('ul', { class: 'cw-list' }, task.stale_reasons.map((reason) => make('li', { text: reason }))),
        );
        card.append(stale);
      }
      if (task.completion_summary || task.completion_outcome) {
        const completion = make('div', { class: 'cw-completion' },
          make('div', { class: 'cw-chiprow' },
            make('strong', { text: '完成摘要' }),
            task.completion_outcome ? badge(task.completion_outcome, task.completion_outcome === 'completed' ? 'ok' : 'warn') : null,
            task.result_hash ? make('code', { text: `result ${shortHash(task.result_hash)}` }) : null,
          ),
          make('p', { text: task.completion_summary || '（未提供摘要）' }),
        );
        const files = Array.isArray(task.completion_changed_files) ? task.completion_changed_files : [];
        if (files.length) {
          completion.append(make('p', { class: 'cw-label', text: `完成文件 / 产物（${files.length}）` }));
          const fileList = make('ul', { class: 'cw-file-list' });
          for (const file of files) {
            const relPath = String(file.path || '');
            const li = make('li', { class: 'cw-file-row' });
            li.append(make('code', { class: 'cw-break', text: relPath || '—' }));
            const pieces = [];
            if (Number.isFinite(file.bytes)) pieces.push(`${file.bytes} bytes`);
            if (file.sha256) pieces.push(shortHash(file.sha256));
            if (pieces.length) li.append(make('span', { class: 'cw-file-meta', text: pieces.join(' · ') }));
            const link = artifactPreviewLink(state.courseId, relPath);
            if (link) li.append(link);
            fileList.append(li);
          }
          completion.append(fileList);
        }
        card.append(completion);
      }
      const actions = make('div', { class: 'cw-actions' },
        button('复制提示词', 'copy-prompt', { dataset: { taskId } }),
        button('导出任务包', 'export-package', { dataset: { taskId } }),
        button('查看回填模板', 'view-template', { dataset: { taskId } }),
      );
      if (status === 'ready') {
        actions.append(button(
          state.cancelOpenTaskId === taskId ? '收起取消输入' : '取消任务',
          'toggle-cancel',
          { dataset: { taskId } },
        ));
      }
      for (const unit of scope) {
        actions.append(button(`查看正文 · ${unit}`, 'view-manuscript', {
          dataset: { taskId, unit },
          class: 'cw-btn cw-btn-small',
        }));
      }
      card.append(actions);
      if (status === 'ready' && state.cancelOpenTaskId === taskId) {
        const reasonKey = `cancel:${taskId}`;
        card.append(make('div', { class: 'cw-inline-form' },
          make('label', { class: 'cw-field' },
            make('span', { class: 'cw-label', text: '取消原因（必填）' }),
            attachDraft(make('textarea', { rows: '2', required: true, placeholder: '说明为什么要取消这个 ready 任务' }), reasonKey),
          ),
          make('div', { class: 'cw-actions' },
            button('确认取消', 'confirm-cancel', {
              class: 'cw-btn cw-btn-danger',
              dataset: { taskId, cwRequiresDraft: reasonKey },
            }),
          ),
          make('p', { class: 'cw-hint', text: '取消只改变该任务状态，不删除历史或其他任务。' }),
        ));
      }
      box.append(card);
    }
  }

  function renderGenericUnits() {
    const box = $('cw-generic-units');
    if (!box) return;
    clear(box);
    const chapters = planChapters();
    if (!chapters.length) {
      box.append(empty('当前没有 plan 章节；此任务类型的作用单元列表为空。'));
      return;
    }
    for (const chapter of chapters) {
      box.append(make('label', { class: 'cw-check cw-check-card' },
        unitCheckbox(chapter),
        make('span', {}, make('code', { text: chapter.id }), ' ', chapter.title || '未命名章节'),
      ));
    }
  }

  function renderGenericIssues() {
    const box = $('cw-generic-issues');
    if (!box) return;
    clear(box);
    const issues = courseIssues();
    if (!issues.length) {
      box.append(empty('当前没有可关联的问题。'));
      return;
    }
    for (const issue of issues) {
      const input = make('input', { type: 'checkbox', checked: state.selectedTaskIssues.has(issue.issue_id) });
      input.addEventListener('change', () => {
        if (input.checked) state.selectedTaskIssues.add(issue.issue_id);
        else state.selectedTaskIssues.delete(issue.issue_id);
        syncAllControls();
      });
      box.append(make('label', { class: 'cw-check cw-check-card' },
        input,
        make('span', {}, make('code', { text: issue.issue_id }), ` ${issue.stage || ''} · ${issue.summary || ''}`),
      ));
    }
  }

  function renderResultTaskOptions() {
    const select = $('cw-result-task');
    if (!select) return;
    const ready = courseTasks().filter((task) => task.effective_status === 'ready');
    const previous = state.resultTaskId || select.value;
    clear(select);
    if (!ready.length) {
      select.append(make('option', { value: '', text: '当前没有 ready 任务；请先生成阶段任务' }));
      select.value = '';
      state.resultTaskId = null;
    } else {
      for (const task of ready) {
        select.append(make('option', {
          value: task.task_id,
          text: `${task.task_id} · ${task.title || KIND_LABELS[task.kind] || '未命名任务'}`,
        }));
      }
      if (ready.some((task) => task.task_id === previous)) select.value = previous;
      else select.value = ready[0].task_id;
      state.resultTaskId = select.value;
    }
    syncAllControls();
  }

  function renderBatches() {
    const box = $('cw-batches');
    if (!box) return;
    clear(box);
    const course = currentCourse();
    if (!course) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有批次。'));
      return;
    }
    const batches = Array.isArray(course.batches?.batches) ? course.batches.batches : [];
    if (!batches.length) {
      box.append(empty('尚无制作批次。创建批次只登记本批范围，不代表审批或整书通过。'));
      return;
    }
    for (const item of batches) {
      const batch = item.batch && typeof item.batch === 'object' ? item.batch : {};
      const phase = String(item.phase || '—');
      const phaseTone = phase === 'verified' ? 'ok' : phase === 'stale' ? 'danger' : phase === 'reviewing' ? 'warn' : 'info';
      const card = make('article', { class: 'cw-item cw-batch' });
      card.append(make('div', { class: 'cw-item-head' },
        make('div', { class: 'cw-item-title' },
          make('strong', { text: batch.title || batch.batch_id || '未命名批次' }),
          make('code', { text: batch.batch_id || '—' }),
        ),
        make('div', { class: 'cw-chiprow' },
          badge(`phase ${phase}`, phaseTone),
          item.plan_current === false ? badge('计划已变化', 'danger') : null,
          item.scope_verified ? badge('本批范围核验通过', 'ok') : null,
          badge(item.full_book_final ? '全书通过' : '不代表全书通过', item.full_book_final ? 'ok' : 'muted'),
        ),
      ));
      card.append(factGrid([
        ['本批单元', listText(batch.units)],
        ['累计单元', listText(batch.cumulative_units)],
        ['创建时间', batch.created_at ? fmtTime(batch.created_at) : '—'],
        ['创建者', batch.created_by || '—'],
        ['基线批次', batch.baseline_batch_id || '—'],
        ['基线指纹', batch.baseline_content_fingerprint ? shortHash(batch.baseline_content_fingerprint) : '—'],
        ['备注', batch.note || '—'],
      ]));
      if (Array.isArray(item.blockers) && item.blockers.length) {
        card.append(blockersBlock(item.blockers, '本批阻断'));
      }
      card.append(make('p', { class: 'cw-hint', text: '批次状态只派生自 plan、正文与审阅，不代表整书通过或审批；不批准正文。' }));
      box.append(card);
    }
  }

  function renderBatchUnits() {
    const box = $('cw-batch-units');
    if (!box) return;
    clear(box);
    const chapters = planChapters();
    if (!chapters.length) {
      box.append(empty('当前没有 plan 章节；请先生成并回填真实教学计划。'));
      return;
    }
    for (const chapter of chapters) {
      box.append(make('label', { class: 'cw-check cw-check-card' },
        unitCheckbox(chapter),
        make('span', {}, make('code', { text: chapter.id }), ' ', chapter.title || '未命名章节'),
      ));
    }
  }

  function issueStatusTone(status) {
    if (status === 'resolved') return 'ok';
    if (status === 'accepted_not_blocking') return 'info';
    return 'warn';
  }

  function issueStageTone(stage) {
    if (stage === 'P0' || stage === 'P1') return 'danger';
    if (stage === 'P2') return 'warn';
    return 'muted';
  }

  function renderIssues() {
    const box = $('cw-issues');
    const count = $('cw-issue-count');
    if (!box) return;
    clear(box);
    const issues = courseIssues();
    const blockingOpen = currentCourse()?.issues?.blocking_open;
    if (count) {
      count.textContent = issues.length
        ? `共 ${issues.length} 条${Number.isFinite(blockingOpen) ? ` · 开放 P0–P2 ${blockingOpen} 条` : ''}`
        : '';
    }
    if (!currentCourse()) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有问题台账。'));
      return;
    }
    if (!issues.length) {
      box.append(empty('暂无已登记问题。可在反馈区显式转为问题，或展开「手动登记开放问题」。'));
      return;
    }
    for (const issue of issues) {
      const issueId = String(issue.issue_id || issue.id || '');
      const status = String(issue.status || 'open');
      const stale = issue.target_current === false;
      const card = make('article', { class: `cw-item cw-issue${stale ? ' cw-issue-stale' : ''}` });
      card.append(make('div', { class: 'cw-item-head' },
        make('div', { class: 'cw-item-title' },
          make('strong', { text: issue.stage || issue.severity || '未分级' }),
          make('code', { text: issueId }),
        ),
        make('div', { class: 'cw-chiprow' },
          badge(issue.stage || issue.severity || '—', issueStageTone(issue.stage || issue.severity)),
          badge(`${status} · ${ISSUE_STATUS_LABELS[status] || '未知状态'}`, issueStatusTone(status)),
          stale
            ? badge('目标已变化/历史证据', 'danger')
            : (issue.target_current === true ? badge('目标与登记一致', 'ok') : null),
        ),
      ));
      card.append(make('p', { class: 'cw-issue-summary', text: issue.summary || '（未提供摘要）' }));
      card.append(factGrid([
        ['目标', make('span', {}, `${issue.target_kind || 'target'} · `, make('code', { text: issue.target_path || '—' }))],
        ['目标哈希', shortHash(issue.target_sha256)],
        ['历史', `${Array.isArray(issue.history) ? issue.history.length : (issue.event_count || 0)} 条事件`],
        ['来源反馈', issue.feedback_id ? make('code', { text: issue.feedback_id }) : '—'],
        ['登记时间', issue.recorded_at ? fmtTime(issue.recorded_at) : '—'],
        ['处理说明', issue.resolution || '—'],
        ['重开原因', issue.reopen_reason || '—'],
      ]));
      if (stale) {
        card.append(make('div', { class: 'cw-notice cw-notice-danger', dataset: { tone: 'danger' },
          text: '目标已变化：登记时的哈希不再对应当前目标，以下是历史证据；请刷新后核对，不要把它当作当前版本的结论。',
        }));
      }
      card.append(make('div', { class: 'cw-actions' },
        button('生成修订任务', 'revision-task', { dataset: { issueId } }),
      ));
      if (status === 'open') {
        const key = `issue-close:${issueId}`;
        card.append(make('div', { class: 'cw-inline-form' },
          make('label', { class: 'cw-field' },
            make('span', { class: 'cw-label', text: '复验结论 / 处理说明（必填，由实际复验者填写）' }),
            attachDraft(make('textarea', { rows: '2', required: true, placeholder: '写明如何复验、当前结果如何；不要只写“已处理”。' }), key),
          ),
          make('div', { class: 'cw-actions' },
            button('提交复验并关闭', 'close-issue', {
              class: 'cw-btn', dataset: { issueId, cwRequiresDraft: key },
            }),
          ),
        ));
      } else {
        const key = `issue-reopen:${issueId}`;
        card.append(make('div', { class: 'cw-inline-form' },
          make('label', { class: 'cw-field' },
            make('span', { class: 'cw-label', text: '重开原因（必填）' }),
            attachDraft(make('textarea', { rows: '2', required: true, placeholder: '说明为什么已关闭/接受的问题需要重新打开。' }), key),
          ),
          make('div', { class: 'cw-actions' },
            button('重开问题', 'reopen-issue', {
              dataset: { issueId, cwRequiresDraft: key },
            }),
          ),
        ));
      }
      box.append(card);
    }
  }

  function renderFeedbackToIssue() {
    const box = $('cw-feedback-to-issue');
    if (!box) return;
    clear(box);
    const course = currentCourse();
    if (!course) {
      box.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有协作反馈。'));
      return;
    }
    const entries = Array.isArray(course.collaboration) ? course.collaboration : [];
    if (!entries.length) {
      box.append(empty('暂无协作反馈。可在下方原有「协作与反馈记录」中新增，随后再来转为问题。'));
      return;
    }
    for (const entry of entries) {
      const fbId = String(entry.id || '');
      const card = make('article', { class: 'cw-item cw-feedback-item' });
      card.append(make('blockquote', { class: 'cw-quote', text: entry.quote || '（无原话）' }));
      card.append(make('div', { class: 'cw-meta-line' },
        make('code', { text: fbId || '—' }),
        make('span', { text: `类型 ${entry.kind || '—'}` }),
        make('span', {}, `目标 ${entry.target_kind || '—'} · `, make('code', { text: entry.target_id || '—' })),
        make('span', { text: entry.target_path || '—' }),
        make('span', { text: fmtTime(entry.created_at || entry.recorded_at) }),
      ));
      if (!ALLOWED_FEEDBACK_KINDS.has(entry.target_kind)) {
        card.append(make('p', { class: 'cw-hint', text: '该反馈目标类型不能直接转为问题。' }));
        box.append(card);
        continue;
      }
      const stageKey = `feedback-stage:${fbId}`;
      const summaryKey = `feedback-summary:${fbId}`;
      const stageSelect = attachDraft(make('select', { attrs: { 'aria-label': `${fbId} 的问题优先级` } },
        ['P0', 'P1', 'P2', 'P3'].map((stage) => make('option', { value: stage, text: stage })),
      ), stageKey, 'P2');
      const summaryInput = attachDraft(make('input', {
        type: 'text', maxlength: '2000', autocomplete: 'off',
        placeholder: '问题摘要（可留空；点击后使用原话前 120 字）',
        attrs: { 'aria-label': `${fbId} 的问题摘要` },
      }), summaryKey);
      card.append(make('div', { class: 'cw-feedback-controls' },
        make('label', { class: 'cw-field cw-field-compact' },
          make('span', { class: 'cw-label', text: '优先级' }), stageSelect),
        make('label', { class: 'cw-field cw-field-grow' },
          make('span', { class: 'cw-label', text: '问题摘要（不自动提交）' }), summaryInput),
        button('转为问题', 'feedback-to-issue', {
          dataset: { feedbackId: fbId },
          attrs: { 'aria-label': `把反馈 ${fbId} 转为问题` },
        }),
      ));
      box.append(card);
    }
  }

  function targetKey(target) {
    return `${target.kind || ''}::${target.id || ''}`;
  }

  function updateIssueTargetMeta() {
    const select = $('cw-issue-target');
    const meta = $('cw-issue-target-meta');
    if (!select || !meta) return;
    const course = currentCourse();
    const targets = Array.isArray(course?.feedback_targets) ? course.feedback_targets : [];
    const selected = targets.find((target) => targetKey(target) === select.value);
    meta.textContent = selected
      ? `目标：${selected.kind} · ${selected.path || '—'} · SHA-256 ${shortHash(selected.sha256)}`
      : '只允许选择真实 feedback_targets；登记时绑定该目标当前 SHA-256，不接受任意本机路径。';
  }

  function renderIssueTargets() {
    const select = $('cw-issue-target');
    if (!select) return;
    const course = currentCourse();
    const targets = Array.isArray(course?.feedback_targets) ? course.feedback_targets : [];
    const previous = select.value;
    clear(select);
    const placeholder = make('option', { value: '', text: targets.length ? '请选择真实目标' : '当前没有可登记的真实目标' });
    select.append(placeholder);
    for (const target of targets) {
      select.append(make('option', {
        value: targetKey(target),
        text: `${target.kind || '—'} · ${target.label || target.id || ''}（${target.path || '—'}）`,
      }));
    }
    if (targets.some((target) => targetKey(target) === previous)) select.value = previous;
    else if (targets.length) select.value = targetKey(targets[0]);
    else select.value = '';
    updateIssueTargetMeta();
  }

  function renderGenericKindHint() {
    const kind = $('cw-generic-kind')?.value || 'source_research';
    const hint = $('cw-generic-scope-hint');
    if (!hint) return;
    if (NO_SCOPE_KINDS.has(kind)) {
      hint.textContent = '此任务类型不使用作用单元；下方勾选会被忽略（后端会拒绝意外的 scope_units）。';
    } else if (kind === 'chapter_review') {
      hint.textContent = '章审任务必须且只能选择 1 个单元；选多或选空都不会提交。';
    } else if (kind === 'sample_chapters') {
      hint.textContent = '代表样章需要选择 2–4 个单元；超出范围不会提交。';
    } else if (ALL_SCOPE_KINDS.has(kind)) {
      hint.textContent = '整书审阅 / 预览构建覆盖 plan 中的全部单元；会按全部单元提交，不按单个勾选裁剪。';
    } else if (kind === 'revision') {
      hint.textContent = '修订任务使用下方勾选的单元；若留空，则由关联问题里的章节目标推断。';
    } else {
      hint.textContent = '使用下方勾选的单元（至少 1 个）；后端仍会校验真实前置条件。';
    }
  }

  function renderRelease() {
    const overview = $('cw-release-overview');
    const actions = $('cw-build-actions');
    if (!overview) return;
    clear(overview);
    if (actions) clear(actions);
    const course = currentCourse();
    if (!course) {
      overview.append(empty(state.data === null ? '尚未读取到真实课程状态。' : '当前课程没有构建与发布记录。'));
      return;
    }
    const status = course.status && typeof course.status === 'object' ? course.status : {};
    const build = course.latest_build && typeof course.latest_build === 'object' ? course.latest_build : null;
    const verification = course.release_verification && typeof course.release_verification === 'object'
      ? course.release_verification : {};
    overview.append(make('div', { class: 'cw-chiprow' },
      badge(stageLabel(status.stage), Array.isArray(status.blockers) && status.blockers.length ? 'danger' : 'info'),
      badge(verification.verified ? '部署验证记录 verified' : '部署验证尚未记录', verification.verified ? 'ok' : 'warn'),
      course.book_review_current ? badge('全书审阅对应当前书稿', 'ok') : badge('全书审阅未对应当前书稿', 'muted'),
    ));
    const blockerNode = blockersBlock(status.blockers, '发布阶段阻断');
    if (blockerNode) overview.append(blockerNode);
    if (!build) {
      overview.append(empty('尚无 latest_build。需要外部 Agent 按真实工具链构建并回填产物，界面不会伪造预览。'));
      return;
    }
    const targets = build.targets && typeof build.targets === 'object' ? build.targets : {};
    const currentHash = course.book_content_sha256 || '';
    const sameBook = Boolean(build.book_sha256 && currentHash && build.book_sha256 === currentHash);
    overview.append(make('div', { class: 'cw-sub' },
      make('h4', { text: '最新真实构建' }),
      make('div', { class: 'cw-chiprow' },
        build.book_sha256 && currentHash
          ? badge(sameBook ? '构建与当前书稿哈希一致' : '构建与当前书稿哈希不一致', sameBook ? 'ok' : 'danger')
          : badge('无法比对当前书稿哈希', 'warn'),
        verification.verified
          ? badge('部署核验记录存在', 'info')
          : badge('尚未记录有效部署核验', 'warn'),
      ),
      factGrid([
        ['构建书稿哈希', make('code', { text: shortHash(build.book_sha256) })],
        ['构建时间', build.built_at ? fmtTime(build.built_at) : '—'],
        ['HTML 目标', targets.web || '—'],
        ['PDF 目标', targets.pdf || '—'],
        ['源包目标', targets.source || '—'],
        ['部署验证', verification.verified
          ? `verified${verification.verified_head ? ` · head ${shortHash(verification.verified_head)}` : ''}`
          : '尚未记录（不代表已通过 CI 或线上验证）'],
      ]),
    ));
    if (actions) {
      for (const [kind, label] of [['web', 'HTML 预览'], ['pdf', 'PDF 预览'], ['source', '下载源包']]) {
        if (targets[kind]) {
          actions.append(make('a', {
            class: 'cw-btn cw-btn-primary',
            href: artifactUrl(state.courseId, kind),
            target: '_blank',
            rel: 'noopener noreferrer',
            download: kind === 'source' ? '' : undefined,
            text: label,
          }));
        } else {
          actions.append(make('button', {
            type: 'button', class: 'cw-btn', disabled: true, text: `${label}（目标未登记）`,
          }));
        }
      }
      actions.append(make('p', { class: 'cw-hint', text: '预览与下载只通过 /api/course-workshop/artifact 读取真实产物；不会拼接本地文件路径。' }));
    }
  }

  function renderAll() {
    renderLookalike();
    renderCourseList();
    renderOverview();
    renderCandidates();
    renderSources();
    renderPlan();
    renderDecisions();
    renderTaskList();
    renderGenericUnits();
    renderGenericIssues();
    renderResultTaskOptions();
    renderBatches();
    renderBatchUnits();
    renderIssues();
    renderFeedbackToIssue();
    renderIssueTargets();
    renderGenericKindHint();
    renderRelease();
    syncAllControls();
  }

  function syncAllControls() {
    const root = $('cw-app');
    if (!root) return;
    const locked = state.busy || state.loading;
    root.setAttribute('aria-busy', String(locked));
    const course = currentCourse();
    const hasCourse = Boolean(course);
    const setDisabled = (id, value) => { const node = $(id); if (node) node.disabled = Boolean(value); };

    setDisabled('cw-refresh', state.busy);
    for (const btn of root.querySelectorAll('[data-cw-course]')) btn.disabled = state.busy;

    const createTitle = $('cw-create-title');
    const createAck = $('cw-create-ack');
    const createTitleValue = createTitle ? createTitle.value.trim() : '';
    setDisabled('cw-create-submit', locked || !createTitleValue || (Boolean(state.lookalike) && !createAck?.checked));

    for (const btn of root.querySelectorAll('[data-cw-requires-draft]')) {
      const value = draftValue(btn.dataset.cwRequiresDraft, '');
      btn.disabled = locked || !String(value).trim();
    }

    setDisabled('cw-brief-save', locked || !hasCourse);
    setDisabled('cw-source-research-btn', locked || !hasCourse);
    setDisabled('cw-source-intake-btn', locked || !hasCourse || !(course?.candidates?.length));
    setDisabled('cw-plan-confirm', locked || !hasCourse || !planChapters().length || !($('cw-plan-quote')?.value || '').trim());
    setDisabled('cw-plan-sample', locked || !hasCourse);
    setDisabled('cw-generic-submit', locked || !hasCourse);
    setDisabled('cw-batch-submit', locked || !hasCourse);
    setDisabled('cw-issue-submit', locked || !hasCourse);

    const readyTask = Boolean(state.resultTaskId && courseTasks().some((task) => (
      task.task_id === state.resultTaskId && task.effective_status === 'ready'
    )));
    setDisabled('cw-result-task', locked || !readyTask);
    setDisabled('cw-result-template', locked || !readyTask);
    setDisabled('cw-result-file', locked || !readyTask);
    setDisabled('cw-result-submit', locked || !readyTask || !($('cw-result-json')?.value || '').trim());
    setDisabled('cw-release-prepare', locked || !hasCourse);

    const publish = $('cw-publish-btn');
    if (publish) publish.disabled = locked || !hasCourse || $('cw-publish-confirm')?.value !== 'PUBLISH_TO_BLOG';
  }

  function closeViewer() {
    const viewer = $('cw-task-viewer');
    if (viewer) viewer.hidden = true;
    const title = $('cw-viewer-title');
    if (title) title.textContent = '';
    const pre = $('cw-viewer-pre');
    if (pre) { pre.textContent = ''; pre.hidden = false; }
    const textarea = $('cw-viewer-text');
    if (textarea) { textarea.value = ''; textarea.hidden = true; }
  }

  function showViewer(title, text, manual) {
    const viewer = $('cw-task-viewer');
    if (!viewer) return;
    viewer.hidden = false;
    const titleNode = $('cw-viewer-title');
    if (titleNode) titleNode.textContent = title;
    const pre = $('cw-viewer-pre');
    const textarea = $('cw-viewer-text');
    if (manual) {
      if (pre) { pre.textContent = ''; pre.hidden = true; }
      if (textarea) {
        textarea.hidden = false;
        textarea.value = text;
        textarea.focus();
        if (typeof textarea.select === 'function') textarea.select();
      }
    } else {
      if (pre) { pre.hidden = false; pre.textContent = text; }
      if (textarea) { textarea.hidden = true; textarea.value = ''; }
    }
    if (typeof viewer.scrollIntoView === 'function') viewer.scrollIntoView({ block: 'nearest' });
  }

  function downloadText(filename, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* 已释放 */ } }, 1500);
  }

  function resetCourseScopedState() {
    state.drafts = Object.create(null);
    state.openCandidateId = null;
    state.cancelOpenTaskId = null;
    state.selectedUnits = new Set();
    state.selectedTaskIssues = new Set();
    state.resultTaskId = null;
    for (const id of STATIC_CLEAR_FIELDS) {
      const node = $(id);
      if (node) node.value = '';
    }
    const preserve = $('cw-release-preserve');
    if (preserve) preserve.checked = false;
    const stage = $('cw-issue-stage');
    if (stage) stage.value = 'P2';
    const file = $('cw-result-file');
    if (file) file.value = '';
    for (const id of INLINE_IDS) setInline(id, '', '');
    const result = $('cw-release-result');
    if (result) result.replaceChildren();
    closeViewer();
  }

  function populateBriefFields() {
    const brief = currentCourse()?.brief && typeof currentCourse().brief === 'object' ? currentCourse().brief : {};
    const values = {
      'cw-brief-goal': brief.goal,
      'cw-brief-scope': brief.scope,
      'cw-brief-prior': brief.prior_knowledge,
      'cw-brief-level': brief.target_level,
      'cw-brief-orientation': brief.orientation,
      'cw-brief-preferences': brief.preferences,
      'cw-brief-constraints': brief.constraints,
      'cw-brief-questions': Array.isArray(brief.open_questions) ? brief.open_questions.join('\n') : '',
    };
    for (const [id, value] of Object.entries(values)) {
      const node = $(id);
      if (node) node.value = value === null || value === undefined ? '' : String(value);
    }
    const ready = $('cw-brief-ready');
    if (ready) ready.checked = Boolean(brief.ready_for_discovery);
  }

  function pruneSelections() {
    const units = new Set(allPlanUnits());
    for (const unit of Array.from(state.selectedUnits)) {
      if (!units.has(unit)) state.selectedUnits.delete(unit);
    }
    const issues = new Set(courseIssues().map((issue) => issue.issue_id));
    for (const issueId of Array.from(state.selectedTaskIssues)) {
      if (!issues.has(issueId)) state.selectedTaskIssues.delete(issueId);
    }
    const candidates = new Set((currentCourse()?.candidates || []).map((candidate) => candidate.id));
    if (state.openCandidateId && !candidates.has(state.openCandidateId)) state.openCandidateId = null;
    const tasks = courseTasks();
    if (state.cancelOpenTaskId && !tasks.some((task) => task.task_id === state.cancelOpenTaskId && task.effective_status === 'ready')) {
      state.cancelOpenTaskId = null;
    }
    if (state.resultTaskId && !tasks.some((task) => task.task_id === state.resultTaskId && task.effective_status === 'ready')) {
      state.resultTaskId = null;
    }
  }

  async function loadOverview(targetCourseId, options) {
    mount();
    const opts = options || {};
    const seq = ++state.requestId;
    state.loading = true;
    syncAllControls();
    setStatus('正在读取课程工坊真实状态…', '');
    try {
      const all = await apiJson('/api/course-workshop/overview');
      if (seq !== state.requestId) return false;
      const summaries = Array.isArray(all.course_summaries) ? all.course_summaries : [];
      let wanted = targetCourseId;
      if (wanted === undefined || wanted === null || wanted === '') wanted = state.courseId || readSessionCourse();
      const nextId = wanted && summaries.some((summary) => summary.id === wanted)
        ? wanted
        : (summaries[0]?.id || null);
      let detail = null;
      if (nextId) {
        detail = await apiJson(`/api/course-workshop/overview?courseId=${encodeURIComponent(nextId)}`);
        if (seq !== state.requestId) return false;
        if (!detail.course) {
          const error = new Error(`课程概览没有返回 ${nextId} 的详细记录。`);
          error.code = 'CW_COURSE_DETAIL_MISSING';
          throw error;
        }
      }
      const changed = Boolean(nextId && state.populatedCourseId !== nextId);
      if (changed) resetCourseScopedState();
      state.summaries = summaries;
      state.courseId = nextId;
      state.data = nextId ? detail : { ok: true, course_summaries: summaries, course: null };
      state.lastLoadOk = true;
      rememberSessionCourse(nextId);
      pruneSelections();
      if (changed) populateBriefFields();
      state.populatedCourseId = nextId;
      renderAll();
      if (opts.successText) setStatus(`${opts.successText} 已重新读取真实课程状态。`, 'ok');
      else if (nextId) setStatus(`已读取课程 ${nextId} 的真实状态${opts.note ? `：${opts.note}` : ''}。`, 'ok');
      else setStatus('已读取真实课程库，但其中还没有课程；可在左侧「新建课程」。', '');
      return true;
    } catch (err) {
      if (seq !== state.requestId) return false;
      state.loading = false;
      state.data = null;
      state.summaries = [];
      state.lastLoadOk = false;
      renderAll();
      const prefix = opts.successText ? `${opts.successText} 但随后刷新课程状态失败：` : '无法读取课程工坊：';
      setStatus(`${prefix}${formatError(err)}。界面已清除旧课程状态，不会显示旧缓存；未提交的输入草稿仍保留。`, 'error');
      return false;
    } finally {
      if (seq === state.requestId) {
        state.loading = false;
        syncAllControls();
      }
    }
  }

  function mount() {
    const root = $('cw-app');
    const holder = $('cw-mount');
    if (!root || !holder) return;
    if (!root.dataset.cwMounted) {
      holder.replaceChildren(make('div', { class: 'cw-layout' }, buildCoursesAside(), buildMain()));
      root.dataset.cwMounted = '1';
      state.mounted = true;
      bindEvents(root);
    }
    renderAll();
  }

  /* ---------- 操作：每个写操作显式开始/结束 busy，成功后只刷新真实状态 ---------- */

  function tryBeginBusy(requireCourse) {
    const needsCourse = requireCourse !== false;
    if (state.busy) {
      setStatus('正在处理其他操作，请稍候。', 'warn');
      return false;
    }
    if (state.loading) {
      setStatus('正在读取课程真实状态，请稍候再试。', 'warn');
      return false;
    }
    if (needsCourse && !currentCourse()) {
      setStatus('没有可用的真实课程，操作未提交。', 'error');
      return false;
    }
    state.busy = true;
    syncAllControls();
    return true;
  }

  function endBusy() {
    state.busy = false;
    syncAllControls();
  }

  function userGoal() {
    const course = currentCourse();
    return String(course?.brief?.goal || course?.title || '').trim();
  }

  async function showTask(taskId) {
    const resp = await postJson('/api/course-workshop/task/show', { courseId: state.courseId, taskId });
    if (!resp.task || typeof resp.task !== 'object') {
      const error = new Error('任务详情接口没有返回 task。');
      error.code = 'CW_INVALID_RESPONSE';
      throw error;
    }
    return resp.task;
  }

  async function fetchTemplate(taskId) {
    const resp = await postJson('/api/course-workshop/task/template', { courseId: state.courseId, taskId });
    if (resp.template === undefined || resp.template === null) {
      const error = new Error('回填模板接口没有返回 template。');
      error.code = 'CW_INVALID_RESPONSE';
      throw error;
    }
    return resp.template;
  }

  async function createTaskRequest(body, inlineId) {
    try {
      const resp = await postJson('/api/course-workshop/task', Object.assign({ courseId: state.courseId }, body));
      const task = resp.task && typeof resp.task === 'object' ? resp.task : {};
      const label = KIND_LABELS[body.kind] || body.kind || '阶段';
      const message = `已生成${label}任务 ${task.task_id || ''}（只生成提示词，外部 Agent 仍需实际执行；不自动写正文）。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline(inlineId, refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
      return { ok: true, task, refreshed, message };
    } catch (err) {
      const message = `未生成任务：${formatError(err)}`;
      setInline(inlineId, message, 'error');
      setStatus(message, 'error');
      return { ok: false, error: err };
    }
  }

  function invalidateLookalike() {
    if (!state.lookalike) return;
    state.lookalike = null;
    renderLookalike();
    syncAllControls();
  }

  async function createCourse(event) {
    if (event) event.preventDefault();
    if (!tryBeginBusy(false)) return;
    const titleInput = $('cw-create-title');
    const idInput = $('cw-create-id');
    const ack = $('cw-create-ack');
    const title = titleInput ? titleInput.value.trim() : '';
    const courseId = idInput ? idInput.value.trim() : '';
    try {
      if (!title) {
        setInline('cw-create-status', '请输入课程名称；未提交。', 'error');
        return;
      }
      if (state.lookalike && !ack?.checked) {
        setInline('cw-create-status', '已发现同名/相近记录；请先打开核对并勾选确认，系统不会自动绕过。', 'error');
        return;
      }
      const lookalikeConfirmed = Boolean(state.lookalike && $('cw-create-ack')?.checked);
      const allowSimilar = lookalikeConfirmed && state.lookalike.title === title && state.lookalike.courseId === courseId;
      const body = { title, ...(allowSimilar ? { allowSimilar: true } : {}) };
      if (courseId) body.courseId = courseId;
      setInline('cw-create-status', allowSimilar ? '已填写独立创建确认，正在提交…' : '正在创建真实课程…', '');
      let resp;
      try {
        resp = await postJson('/api/course-workshop/create', body);
      } catch (err) {
        if (err.code === 'COURSE_LOOKALIKE_EXISTS') {
          const matches = Array.isArray(err.details?.matches) ? err.details.matches : [];
          state.lookalike = { title, courseId, matches };
          if (ack) ack.checked = false;
          renderLookalike();
          syncAllControls();
          const message = `发现同名或相近课程（${formatError(err)}）；请先打开并核对已有记录。若确需另建独立课程，请勾选确认后再提交。`;
          setInline('cw-create-status', message, 'error');
          setStatus(message, 'error');
          return;
        }
        throw err;
      }
      if (!resp.created || !resp.courseId) {
        const error = new Error('创建接口没有返回 created/courseId。');
        error.code = 'CW_INVALID_RESPONSE';
        throw error;
      }
      const createdId = String(resp.courseId);
      state.lookalike = null;
      if (ack) ack.checked = false;
      renderLookalike();
      if (titleInput) titleInput.value = '';
      if (idInput) idInput.value = '';
      state.courseId = createdId;
      setInline('cw-create-status', `已创建课程 ${createdId}；正在重新读取真实状态…`, '');
      const refreshed = await loadOverview(createdId, { successText: `已创建课程「${title}」（${createdId}）。` });
      setInline('cw-create-status', refreshed
        ? `已创建并选中课程「${title}」（${createdId}）。`
        : `已创建课程 ${createdId}，但刷新真实状态失败；请点「刷新」重试。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `创建失败：${formatError(err)}`;
      setInline('cw-create-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function saveBrief(event) {
    if (event) event.preventDefault();
    if (!tryBeginBusy()) return;
    try {
      const openQuestions = ($('cw-brief-questions')?.value || '')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      const payload = {
        courseId: state.courseId,
        goal: $('cw-brief-goal')?.value || '',
        scope: $('cw-brief-scope')?.value || '',
        priorKnowledge: $('cw-brief-prior')?.value || '',
        targetLevel: $('cw-brief-level')?.value || '',
        orientation: $('cw-brief-orientation')?.value || '',
        preferences: $('cw-brief-preferences')?.value || '',
        constraints: $('cw-brief-constraints')?.value || '',
        openQuestions,
        readyForDiscovery: Boolean($('cw-brief-ready')?.checked),
      };
      setInline('cw-brief-status', '正在保存真实需求…', '');
      await postJson('/api/course-workshop/brief', payload);
      const refreshed = await loadOverview(state.courseId, { successText: '已保存真实课程需求；未就绪或未确认状态不会被显示为已确认来源。' });
      setInline('cw-brief-status', refreshed
        ? '已保存真实需求；表单内容按你填写的内容保留。'
        : '保存接口已成功，但刷新真实状态失败；请手动刷新核对。', refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未保存需求：${formatError(err)}`;
      setInline('cw-brief-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function selectCourse(id) {
    if (!id) return;
    if (state.busy) {
      setStatus('正在处理其他操作，请稍候再切换课程。', 'warn');
      return;
    }
    await loadOverview(id);
  }

  async function confirmCandidate(btn) {
    const candidateId = btn.dataset.candidateId || state.openCandidateId || '';
    const key = `candidate:${candidateId}`;
    if (!tryBeginBusy()) return;
    try {
      const quote = String(draftValue(key, '')).trim();
      if (!quote) {
        setInline('cw-candidates-status', '请先填写你的确认原话；未提交。', 'error');
        return;
      }
      const course = currentCourse();
      if (!course || !(course.candidates || []).some((candidate) => candidate.id === candidateId)) {
        setInline('cw-candidates-status', '该候选不在当前真实候选清单中；请刷新后重试。', 'error');
        return;
      }
      await postJson('/api/course-workshop/decision', {
        courseId: state.courseId, stage: 'course_selection', subject: candidateId,
        target: 'candidates.yaml', decision: 'approved', quote,
      });
      clearDraft(key);
      state.openCandidateId = null;
      const refreshed = await loadOverview(state.courseId, {
        successText: `已记录主来源选择：${candidateId}。该记录仅来自你的确认原话，不代替来源归档与权利清权。`,
      });
      setInline('cw-candidates-status', refreshed
        ? `已记录主来源选择 ${candidateId}；当前 active_selection_id 见上方概览。`
        : '决定已记录，但刷新真实状态失败；请手动刷新核对。', refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未记录选择：${formatError(err)}`;
      setInline('cw-candidates-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function runSourceResearch() {
    if (!tryBeginBusy()) return;
    try {
      const requestText = ($('cw-source-request')?.value || '').trim();
      const result = await createTaskRequest({
        kind: 'source_research', userGoal: userGoal(), requestText,
      }, 'cw-source-status');
      if (result.ok && $('cw-source-request')) $('cw-source-request').value = '';
    } finally {
      endBusy();
    }
  }

  async function runSourceIntake() {
    if (!tryBeginBusy()) return;
    try {
      if (!(currentCourse()?.candidates || []).length) {
        setInline('cw-source-status', '当前没有真实候选记录，未生成来源归档任务。', 'error');
        return;
      }
      await createTaskRequest({ kind: 'source_intake', userGoal: userGoal() }, 'cw-source-status');
    } finally {
      endBusy();
    }
  }

  async function runPlanTask() {
    if (!tryBeginBusy()) return;
    try {
      const requestText = ($('cw-plan-request')?.value || '').trim();
      const result = await createTaskRequest({
        kind: 'plan_draft', userGoal: userGoal(), requestText,
      }, 'cw-plan-request-status');
      if (result.ok && $('cw-plan-request')) $('cw-plan-request').value = '';
    } finally {
      endBusy();
    }
  }

  async function confirmPlan() {
    if (!tryBeginBusy()) return;
    try {
      const quote = ($('cw-plan-quote')?.value || '').trim();
      if (!planChapters().length) {
        setInline('cw-plan-status', '还没有真实 plan，不能确认教学计划；未提交。', 'error');
        return;
      }
      if (!quote) {
        setInline('cw-plan-status', '请先填写你的确认原话；未提交。', 'error');
        return;
      }
      await postJson('/api/course-workshop/decision', {
        courseId: state.courseId, stage: 'teaching_plan', subject: 'plan', target: 'plan.yaml',
        decision: 'approved', quote,
      });
      if ($('cw-plan-quote')) $('cw-plan-quote').value = '';
      const refreshed = await loadOverview(state.courseId, {
        successText: '已记录你对教学计划的确认原话；该记录仅确认计划，不批准正文。',
      });
      setInline('cw-plan-status', refreshed
        ? '计划确认已记录；它不批准正文，后续仍按真实章节审阅与交付门禁。'
        : '计划确认已记录，但刷新真实状态失败；请手动刷新核对。', refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未确认计划：${formatError(err)}`;
      setInline('cw-plan-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function runSampleTask() {
    const units = selectedUnits();
    if (units.length < 2 || units.length > 4) {
      const message = `请选择 2–4 个单元生成代表样章；当前已选 ${units.length} 个。未提交。`;
      setInline('cw-sample-status', message, 'error');
      setStatus(message, 'error');
      return;
    }
    if (!tryBeginBusy()) return;
    try {
      await createTaskRequest({
        kind: 'sample_chapters', userGoal: userGoal(), scopeUnits: units,
      }, 'cw-sample-status');
    } finally {
      endBusy();
    }
  }

  async function runQuickBatchTask(kind) {
    const units = selectedUnits();
    let scope = [];
    if (kind === 'batch_manuscript' || kind === 'batch_review') {
      if (!units.length) {
        const message = '请先在目录或批次区勾选至少 1 个单元；未提交任务。';
        setInline('cw-batch-task-status', message, 'error');
        setStatus(message, 'error');
        return;
      }
      scope = units;
    } else if (kind === 'chapter_review') {
      if (units.length !== 1) {
        const message = `章审任务必须且只能选择 1 个单元；当前已选 ${units.length} 个，未提交。`;
        setInline('cw-batch-task-status', message, 'error');
        setStatus(message, 'error');
        return;
      }
      scope = units;
    } else if (kind === 'full_book_review') {
      scope = allPlanUnits();
    }
    if (!tryBeginBusy()) return;
    try {
      await createTaskRequest({ kind, userGoal: userGoal(), scopeUnits: scope }, 'cw-batch-task-status');
    } finally {
      endBusy();
    }
  }

  async function createGenericTask(event) {
    if (event) event.preventDefault();
    const kind = $('cw-generic-kind')?.value || '';
    if (!ALL_KINDS.includes(kind)) {
      const message = '未知的任务类型，未提交。';
      setInline('cw-generic-status', message, 'error');
      setStatus(message, 'error');
      return;
    }
    const units = selectedUnits();
    const issueIds = Array.from(state.selectedTaskIssues);
    let scope = [];
    if (NO_SCOPE_KINDS.has(kind)) scope = [];
    else if (ALL_SCOPE_KINDS.has(kind)) scope = allPlanUnits();
    else scope = units;

    let invalid = '';
    if (kind === 'sample_chapters' && (units.length < 2 || units.length > 4)) {
      invalid = `代表样章需要选择 2–4 个单元；当前已选 ${units.length} 个，未提交。`;
    } else if (kind === 'chapter_review' && units.length !== 1) {
      invalid = `章审任务必须且只能选择 1 个单元；当前已选 ${units.length} 个，未提交。`;
    } else if ((kind === 'batch_manuscript' || kind === 'batch_review') && !units.length) {
      invalid = '该任务至少需要选择 1 个作用单元；未提交。';
    } else if (kind === 'revision' && !units.length && !issueIds.length) {
      invalid = '修订任务需选择至少 1 个单元，或关联一个能定位章节的问题；未提交。';
    }
    if (invalid) {
      setInline('cw-generic-status', invalid, 'error');
      setStatus(invalid, 'error');
      return;
    }
    if (!tryBeginBusy()) return;
    try {
      const body = { kind, userGoal: userGoal(), requestText: ($('cw-generic-request')?.value || '').trim(), scopeUnits: scope, issueIds };
      const title = ($('cw-generic-title')?.value || '').trim();
      if (title) body.title = title;
      const result = await createTaskRequest(body, 'cw-generic-status');
      if (result.ok) {
        if ($('cw-generic-title')) $('cw-generic-title').value = '';
        if ($('cw-generic-request')) $('cw-generic-request').value = '';
        state.selectedTaskIssues.clear();
        renderGenericIssues();
        syncAllControls();
      }
    } finally {
      endBusy();
    }
  }

  async function loadTemplate() {
    const select = $('cw-result-task');
    const taskId = state.resultTaskId || select?.value || '';
    if (!tryBeginBusy()) return;
    try {
      if (!taskId) {
        setInline('cw-result-status', '当前没有 ready 任务，无法载入模板。', 'error');
        return;
      }
      const template = await fetchTemplate(taskId);
      if ($('cw-result-json')) $('cw-result-json').value = JSON.stringify(template, null, 2);
      setInline('cw-result-status', `已载入任务 ${taskId} 的回填模板（绑定当前基线）。请由实际执行者填写真实结果后再提交。`, 'ok');
      syncAllControls();
    } catch (err) {
      const message = `载入模板失败：${formatError(err)}`;
      setInline('cw-result-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function readResultFile(event) {
    const input = event.target;
    const file = input && input.files && input.files[0];
    if (!file) return;
    if (state.busy) return;
    setInline('cw-result-status', `正在读取 ${file.name}…`, '');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if ($('cw-result-json')) $('cw-result-json').value = text;
      syncAllControls();
      setInline('cw-result-status', `已读入文件 ${file.name}，尚未提交；请核对后点击「校验并回填真实结果」。`, 'ok');
    };
    reader.onerror = () => {
      setInline('cw-result-status', `读取文件失败：${file.name}。未改动回填文本框，也未提交。`, 'error');
    };
    reader.readAsText(file, 'utf-8');
  }

  async function submitResult() {
    const select = $('cw-result-task');
    const taskId = select?.value || state.resultTaskId || '';
    if (!tryBeginBusy()) return;
    try {
      if (!taskId) {
        setInline('cw-result-status', '当前没有 ready 任务；未提交。', 'error');
        return;
      }
      const raw = ($('cw-result-json')?.value || '').trim();
      if (!raw) {
        setInline('cw-result-status', '请先载入模板、读入 .json 文件或粘贴真实回填 JSON；未提交。', 'error');
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        const message = `JSON 解析失败：${err.message}。未提交。`;
        setInline('cw-result-status', message, 'error');
        setStatus(`回填未提交：${message}`, 'error');
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        const message = '回填必须是 JSON 对象（不是数组或基本值）；未提交。';
        setInline('cw-result-status', message, 'error');
        setStatus(`回填未提交：${message}`, 'error');
        return;
      }
      const resp = await postJson('/api/course-workshop/task/result', { courseId: state.courseId, taskId, result: parsed });
      const returned = resp.task && typeof resp.task === 'object' ? resp.task : {};
      const returnedStatus = returned.derived?.effective_status || returned.effective_status || returned.status || '';
      const message = `已回填任务 ${taskId}${returnedStatus ? `（后端返回状态 ${returnedStatus}）` : ''}。结果仅作数据校验，未执行其中内容。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      if (refreshed) {
        if ($('cw-result-json')) $('cw-result-json').value = '';
        if ($('cw-result-file')) $('cw-result-file').value = '';
        syncAllControls();
      }
      setInline('cw-result-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新核对。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `回填失败：${formatError(err)}`;
      setInline('cw-result-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '-9999px';
    document.body.append(area);
    area.focus();
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }

  async function copyPrompt(btn) {
    const taskId = btn.dataset.taskId || '';
    if (!tryBeginBusy()) return;
    try {
      const task = await showTask(taskId);
      const prompt = String(task?.derived?.prompt || '');
      if (!prompt) {
        throw Object.assign(new Error('任务详情没有返回完整提示词。'), { code: 'CW_INVALID_RESPONSE' });
      }
      let copied = false;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(prompt);
          copied = true;
        } catch {
          copied = false;
        }
      }
      if (!copied) copied = legacyCopy(prompt);
      if (copied) {
        const message = `已复制任务 ${taskId} 的完整提示词（${prompt.length} 字符），仅复制文本，未执行任务。`;
        setInline('cw-task-op-status', message, 'ok');
        setStatus(message, 'ok');
      } else {
        showViewer(`任务 ${taskId} · 完整提示词（请手动复制）`, prompt, true);
        const message = '浏览器拒绝自动复制；完整提示词已显示在任务区下方文本框，请手动全选复制。';
        setInline('cw-task-op-status', message, 'error');
        setStatus(message, 'error');
      }
    } catch (err) {
      const message = `复制提示词失败：${formatError(err)}`;
      setInline('cw-task-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function longestBacktickRun(text) {
    const runs = String(text || '').match(/`+/g) || [];
    return runs.reduce((max, run) => Math.max(max, run.length), 0);
  }

  function taskPackageMarkdown(fullTask, template, taskId) {
    const prompt = String(fullTask?.derived?.prompt || '');
    const fence = '`'.repeat(Math.max(3, longestBacktickRun(prompt) + 1));
    const jsonFence = '`'.repeat(Math.max(3, longestBacktickRun(JSON.stringify(template, null, 2)) + 1));
    const lines = [
      `# 课程工坊任务包 · ${fullTask?.title || taskId}`,
      '',
      `- 课程：${state.courseId}`,
      `- 任务 ID：${taskId}`,
      `- 任务类型：${fullTask?.kind || '—'}（${KIND_LABELS[fullTask?.kind] || fullTask?.kind || '—'}）`,
      `- 当前有效状态：${fullTask?.derived?.effective_status || '—'}`,
      `- 创建时间：${fullTask?.created_at || '—'}`,
      `- 基线 base_sha256：${fullTask?.derived?.base_sha256 || '—'}`,
      '',
      '> 这是任务包，不是执行结果。Studio 不调用 AI，也不自动生成正文、构建产物或审阅报告；必须由外部 Agent 实际执行。',
      '',
      '## 完整提示词',
      '',
      `${fence}text`,
      prompt,
      fence,
      '',
      '## 回填模板（JSON，绑定当前任务基线）',
      '',
      `${jsonFence}json`,
      JSON.stringify(template, null, 2),
      jsonFence,
      '',
      '## 回填方式',
      '',
      '执行并形成真实文件、证据与审阅后，把结果填成上述 JSON 对象，由 Studio 回填表单（或 POST /api/course-workshop/task/result）提交。',
      '不要伪造文件内容、哈希、审阅结论或审批；非法、过期或越权结果会被后端拒绝。',
      '',
    ];
    return lines.join('\n');
  }

  async function exportPackage(btn) {
    const taskId = btn.dataset.taskId || '';
    if (!tryBeginBusy()) return;
    try {
      const [fullTask, template] = await Promise.all([showTask(taskId), fetchTemplate(taskId)]);
      const markdown = taskPackageMarkdown(fullTask, template, taskId);
      const safe = String(taskId).replace(/[^a-zA-Z0-9._-]/g, '_');
      downloadText(`course-workshop-${safe}.md`, markdown, 'text/markdown;charset=utf-8');
      const message = `已导出任务包 course-workshop-${safe}.md（含完整提示词、基线与回填模板；不是执行结果）。`;
      setInline('cw-task-op-status', message, 'ok');
      setStatus(message, 'ok');
    } catch (err) {
      const message = `导出任务包失败：${formatError(err)}`;
      setInline('cw-task-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function viewTemplate(btn) {
    const taskId = btn.dataset.taskId || '';
    if (!tryBeginBusy()) return;
    try {
      const template = await fetchTemplate(taskId);
      showViewer(`任务 ${taskId} · 回填模板（绑定当前基线；仅展示，尚未提交）`, JSON.stringify(template, null, 2), false);
      setInline('cw-task-op-status', `已读取任务 ${taskId} 的回填模板；请按真实执行结果填写后再提交。`, 'ok');
    } catch (err) {
      const message = `读取回填模板失败：${formatError(err)}`;
      setInline('cw-task-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function toggleCancel(btn) {
    if (state.busy || state.loading) return;
    const taskId = btn.dataset.taskId || '';
    state.cancelOpenTaskId = state.cancelOpenTaskId === taskId ? null : taskId;
    renderTaskList();
    syncAllControls();
    if (state.cancelOpenTaskId === taskId) {
      const area = Array.from(document.querySelectorAll('#cw-app [data-cw-draft]'))
        .find((node) => node.dataset.cwDraft === `cancel:${taskId}`);
      if (area) area.focus();
    }
  }

  async function confirmCancel(btn) {
    const taskId = btn.dataset.taskId || '';
    const key = `cancel:${taskId}`;
    if (!tryBeginBusy()) return;
    try {
      const reason = String(draftValue(key, '')).trim();
      if (!reason) {
        setInline('cw-task-op-status', '请先填写取消原因；未取消任务。', 'error');
        return;
      }
      await postJson('/api/course-workshop/task/cancel', { courseId: state.courseId, taskId, reason });
      clearDraft(key);
      state.cancelOpenTaskId = null;
      const message = `已取消任务 ${taskId}；历史与原始基线仍保留。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-task-op-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未取消任务：${formatError(err)}`;
      setInline('cw-task-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function viewManuscript(btn) {
    const unit = btn.dataset.unit || '';
    if (!tryBeginBusy()) return;
    try {
      const payload = await fetchManuscript(state.courseId, unit);
      showViewer(`真实正文 · ${unit}（仅通过 /api/course-workshop/manuscript 读取）`, payload.text, false);
      const message = `已读取单元 ${unit} 的真实正文。`;
      setInline('cw-task-op-status', message, 'ok');
      setStatus(message, 'ok');
    } catch (err) {
      const message = `读取正文 ${unit} 失败：${formatError(err)}`;
      setInline('cw-task-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function deriveIssueUnit(issue) {
    const match = /^chapters\/([a-z0-9]+(?:-[a-z0-9]+)*)\/manuscript\.md$/.exec(String(issue?.target_path || ''));
    return match ? match[1] : '';
  }

  async function revisionTask(btn) {
    const issueId = btn.dataset.issueId || '';
    const issue = findIssue(issueId);
    if (!issue) {
      const message = '问题不在当前真实台账中；请刷新后重试。';
      setInline('cw-issue-op-status', message, 'error');
      setStatus(message, 'error');
      return;
    }
    if (!tryBeginBusy()) return;
    try {
      const unit = deriveIssueUnit(issue);
      const scope = unit ? [unit] : [];
      await createTaskRequest({
        kind: 'revision', issueIds: [issueId], scopeUnits: scope,
        requestText: String(issue.summary || ''), userGoal: userGoal(),
      }, 'cw-issue-op-status');
    } finally {
      endBusy();
    }
  }

  async function closeIssue(btn) {
    const issueId = btn.dataset.issueId || '';
    const key = `issue-close:${issueId}`;
    if (!tryBeginBusy()) return;
    try {
      const resolution = String(draftValue(key, '')).trim();
      if (!resolution) {
        setInline('cw-issue-op-status', '请填写真实复验结论/处理说明；未关闭问题。', 'error');
        return;
      }
      if (!findIssue(issueId)) {
        setInline('cw-issue-op-status', '问题不在当前真实台账中；请刷新后重试。', 'error');
        return;
      }
      await postJson('/api/course-workshop/issue/update', {
        courseId: state.courseId, issueId, action: 'close',
        summary: findIssue(issueId)?.summary || '复验完成', resolution,
      });
      clearDraft(key);
      const message = `已提交复验并关闭问题 ${issueId}；历史事件与证据仍保留在台账中。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-issue-op-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未关闭问题：${formatError(err)}`;
      setInline('cw-issue-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function reopenIssue(btn) {
    const issueId = btn.dataset.issueId || '';
    const key = `issue-reopen:${issueId}`;
    if (!tryBeginBusy()) return;
    try {
      const reopenReason = String(draftValue(key, '')).trim();
      if (!reopenReason) {
        setInline('cw-issue-op-status', '请填写重开原因；未重开问题。', 'error');
        return;
      }
      if (!findIssue(issueId)) {
        setInline('cw-issue-op-status', '问题不在当前真实台账中；请刷新后重试。', 'error');
        return;
      }
      await postJson('/api/course-workshop/issue/update', {
        courseId: state.courseId, issueId, action: 'reopen',
        summary: findIssue(issueId)?.summary || '重开问题', reopenReason,
      });
      clearDraft(key);
      const message = `已重开问题 ${issueId}；新的状态与事件已记录。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-issue-op-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未重开问题：${formatError(err)}`;
      setInline('cw-issue-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function feedbackToIssue(btn) {
    const feedbackId = btn.dataset.feedbackId || '';
    if (!tryBeginBusy()) return;
    try {
      const course = currentCourse();
      const entry = (course?.collaboration || []).find((item) => item.id === feedbackId);
      if (!entry) {
        setInline('cw-feedback-op-status', '找不到这条协作反馈；请刷新后重试。', 'error');
        return;
      }
      if (!ALLOWED_FEEDBACK_KINDS.has(entry.target_kind)) {
        setInline('cw-feedback-op-status', '该反馈目标类型不能直接转为问题；未提交。', 'error');
        return;
      }
      const stageKey = `feedback-stage:${feedbackId}`;
      const summaryKey = `feedback-summary:${feedbackId}`;
      let stage = String(draftValue(stageKey, 'P2'));
      if (!['P0', 'P1', 'P2', 'P3'].includes(stage)) stage = 'P2';
      let summary = String(draftValue(summaryKey, '')).trim();
      if (!summary) {
        summary = Array.from(String(entry.quote || '')).slice(0, 120).join('').trim();
      }
      if (!summary) {
        setInline('cw-feedback-op-status', '请填写问题摘要，或确保反馈原话非空；未提交。', 'error');
        return;
      }
      await postJson('/api/course-workshop/issue/from-feedback', {
        courseId: state.courseId, feedbackId, stage, summary,
      });
      clearDraft(stageKey);
      clearDraft(summaryKey);
      const message = `已把反馈 ${feedbackId} 显式转为问题（${stage}）；目标哈希绑定原反馈。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-feedback-op-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未转为问题：${formatError(err)}`;
      setInline('cw-feedback-op-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function registerIssue(event) {
    if (event) event.preventDefault();
    if (!tryBeginBusy()) return;
    try {
      const stage = $('cw-issue-stage')?.value || '';
      const targetSelect = $('cw-issue-target');
      const targets = Array.isArray(currentCourse()?.feedback_targets) ? currentCourse().feedback_targets : [];
      const target = targets.find((item) => targetKey(item) === (targetSelect?.value || ''));
      const summary = ($('cw-issue-summary')?.value || '').trim();
      if (!['P0', 'P1', 'P2', 'P3'].includes(stage)) {
        setInline('cw-issue-status', '请选择 P0–P3 优先级；未提交。', 'error');
        return;
      }
      if (!target) {
        setInline('cw-issue-status', '请选择当前课程真实目标；不接受任意本机路径，未提交。', 'error');
        return;
      }
      if (!summary) {
        setInline('cw-issue-status', '请填写问题摘要；未提交。', 'error');
        return;
      }
      const resp = await postJson('/api/course-workshop/issue', {
        courseId: state.courseId, stage, targetKind: target.kind, targetPath: target.path,
        summary, expectedSha256: target.sha256,
      });
      const issueId = resp.event?.issue_id || resp.event?.id || '';
      if ($('cw-issue-summary')) $('cw-issue-summary').value = '';
      const message = `已登记开放问题${issueId ? ` ${issueId}` : ''}（${stage}），绑定目标当前 SHA-256。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-issue-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未登记问题：${formatError(err)}`;
      setInline('cw-issue-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  function showReleaseResult(title, result) {
    const box = $('cw-release-result');
    if (!box) return;
    clear(box);
    let json = 'null';
    try { json = JSON.stringify(result === undefined ? null : result, null, 2); } catch { json = String(result); }
    box.append(make('div', { class: 'cw-result-box' },
      make('strong', { text: title }),
      make('pre', { class: 'cw-pre', text: json }),
    ));
  }

  async function publishCourse() {
    const publishConfirm = $('cw-publish-confirm');
    if (!publishConfirm) return;
    if (publishConfirm.value !== 'PUBLISH_TO_BLOG') {
      const message = '请先精确输入 PUBLISH_TO_BLOG；发布请求未发送。';
      setInline('cw-publish-status', message, 'error');
      setStatus(message, 'error');
      return;
    }
    if (!tryBeginBusy()) return;
    try {
      const course = currentCourse();
      if (!course) {
        setInline('cw-publish-status', '没有可用的真实课程；未发布。', 'error');
        return;
      }
      const confirmed = window.confirm(
        `确认正式发布课程「${course.title || course.id}」（${course.id}）到 Blog 并推送吗？此操作会请求正式发布，界面不会自动撤销。`
      );
      if (!confirmed) {
        setInline('cw-publish-status', '已取消正式发布：没有发送请求。', '');
        return;
      }
      const categoryId = ($('cw-release-category')?.value || '').trim();
      const body = { courseId: state.courseId, action: 'publish', confirm: 'PUBLISH_TO_BLOG' };
      if (categoryId) body.categoryId = categoryId;
      setInline('cw-publish-status', '已通过二次确认，正在发送正式发布请求…', '');
      const resp = await postJson('/api/course-workshop/release', body);
      showReleaseResult('正式发布接口返回结果（仍需核对部署与线上状态）', resp.result);
      if (publishConfirm) publishConfirm.value = '';
      setInline('cw-publish-status', '发布接口已返回；仍需核对部署与线上状态，界面不宣称 CI 或线上已验证。', '');
      const refreshed = await loadOverview(state.courseId, {
        successText: '正式发布请求已返回；这不等于 CI 或线上已验证，请核对部署与发布结果。',
      });
      if (!refreshed) {
        setInline('cw-publish-status', '发布接口已返回，但刷新课程状态失败；请手动刷新并核对部署。', 'error');
      }
    } catch (err) {
      const message = `发布失败：${formatError(err)}`;
      setInline('cw-publish-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function prepareRelease(event) {
    if (event) event.preventDefault();
    if (!tryBeginBusy()) return;
    try {
      const resultBox = $('cw-release-result');
      if (resultBox) resultBox.replaceChildren();
      const body = { courseId: state.courseId, action: 'prepare' };
      const categoryId = ($('cw-release-category')?.value || '').trim();
      const qualityEvidence = ($('cw-release-quality')?.value || '').trim();
      if (categoryId) body.categoryId = categoryId;
      if (qualityEvidence) body.qualityEvidence = qualityEvidence;
      if ($('cw-release-preserve')?.checked) body.preserveExistingBodies = true;
      setInline('cw-release-status', '正在执行隔离发布预检，不会自动发布…', '');
      const resp = await postJson('/api/course-workshop/release', body);
      showReleaseResult('隔离发布预检返回结果（action=prepare；尚未发布）', resp.result);
      setInline('cw-release-status', '隔离发布预检已返回；尚未执行正式发布。请核对下方真实结果与阶段阻断。', '');
      await loadOverview(state.courseId, {
        successText: '隔离发布预检接口已返回（尚未执行正式发布）；请核对预检结果与阻断。',
      });
    } catch (err) {
      const message = `发布预检失败：${formatError(err)}`;
      setInline('cw-release-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function previewBuildTask() {
    if (!tryBeginBusy()) return;
    try {
      await createTaskRequest({
        kind: 'preview_build', userGoal: userGoal(), scopeUnits: allPlanUnits(),
      }, 'cw-build-task-status');
    } finally {
      endBusy();
    }
  }

  async function publishVerifyTask() {
    if (!tryBeginBusy()) return;
    try {
      await createTaskRequest({ kind: 'publish_verify', userGoal: userGoal() }, 'cw-build-task-status');
    } finally {
      endBusy();
    }
  }

  async function createBatch(event) {
    if (event) event.preventDefault();
    if (!tryBeginBusy()) return;
    try {
      const title = ($('cw-batch-title')?.value || '').trim();
      const units = selectedUnits();
      const note = ($('cw-batch-note')?.value || '').trim();
      if (!title) {
        const message = '请填写批次标题；未创建批次。';
        setInline('cw-batch-status', message, 'error');
        setStatus(message, 'error');
        return;
      }
      if (!units.length) {
        const message = '请至少勾选 1 个本批单元；未创建批次。';
        setInline('cw-batch-status', message, 'error');
        setStatus(message, 'error');
        return;
      }
      const body = { courseId: state.courseId, title, units };
      if (note) body.note = note;
      const resp = await postJson('/api/course-workshop/batch', body);
      const batch = resp.batch && typeof resp.batch === 'object' ? resp.batch : {};
      if ($('cw-batch-title')) $('cw-batch-title').value = '';
      if ($('cw-batch-note')) $('cw-batch-note').value = '';
      const message = `已创建制作批次${batch.batch_id ? ` ${batch.batch_id}` : ''}；刷新后显示按 plan/正文/审阅派生的 phase。批次登记不是审批，也不代表全书通过。`;
      const refreshed = await loadOverview(state.courseId, { successText: message });
      setInline('cw-batch-status', refreshed ? message : `${message} 但刷新真实状态失败，请手动刷新。`, refreshed ? 'ok' : 'error');
    } catch (err) {
      const message = `未创建批次：${formatError(err)}`;
      setInline('cw-batch-status', message, 'error');
      setStatus(message, 'error');
    } finally {
      endBusy();
    }
  }

  async function handleRootClick(event) {
    const btn = event.target.closest('[data-cw-action]');
    const root = $('cw-app');
    if (!btn || !root || !root.contains(btn) || btn.disabled) return;
    const action = btn.dataset.cwAction;
    try {
      switch (action) {
        case 'select-course':
          if (btn.dataset.cwLookalikeMatch === '1') {
            const ack = $('cw-create-ack');
            if (ack) ack.checked = false;
            setInline('cw-create-status', '已打开既有记录；请先核对，若确需另建独立课程，请重新勾选确认后再提交。', '');
            syncAllControls();
          }
          await selectCourse(btn.dataset.cwCourse || '');
          break;
        case 'open-candidate': {
          if (state.busy || state.loading) break;
          state.openCandidateId = btn.dataset.candidateId || null;
          renderCandidates();
          syncAllControls();
          const fieldNode = state.openCandidateId ? $(`cw-candidate-quote-${state.openCandidateId}`) : null;
          if (fieldNode) fieldNode.focus();
          break;
        }
        case 'confirm-candidate':
          await confirmCandidate(btn);
          break;
        case 'source-research':
          await runSourceResearch();
          break;
        case 'source-intake':
          await runSourceIntake();
          break;
        case 'plan-task':
          await runPlanTask();
          break;
        case 'confirm-plan':
          await confirmPlan();
          break;
        case 'sample-task':
          await runSampleTask();
          break;
        case 'copy-prompt':
          await copyPrompt(btn);
          break;
        case 'export-package':
          await exportPackage(btn);
          break;
        case 'view-template':
          await viewTemplate(btn);
          break;
        case 'toggle-cancel':
          toggleCancel(btn);
          break;
        case 'confirm-cancel':
          await confirmCancel(btn);
          break;
        case 'view-manuscript':
          await viewManuscript(btn);
          break;
        case 'close-viewer':
          closeViewer();
          break;
        case 'load-template':
          await loadTemplate();
          break;
        case 'submit-result':
          await submitResult();
          break;
        case 'batch-manuscript-task':
          await runQuickBatchTask('batch_manuscript');
          break;
        case 'chapter-review-task':
          await runQuickBatchTask('chapter_review');
          break;
        case 'batch-review-task':
          await runQuickBatchTask('batch_review');
          break;
        case 'full-review-task':
          await runQuickBatchTask('full_book_review');
          break;
        case 'revision-task':
          await revisionTask(btn);
          break;
        case 'close-issue':
          await closeIssue(btn);
          break;
        case 'reopen-issue':
          await reopenIssue(btn);
          break;
        case 'feedback-to-issue':
          await feedbackToIssue(btn);
          break;
        case 'preview-build-task':
          await previewBuildTask();
          break;
        case 'publish-verify-task':
          await publishVerifyTask();
          break;
        case 'publish':
          await publishCourse();
          break;
        default:
          setStatus(`未知的工坊操作：${action}`, 'error');
          break;
      }
    } catch (err) {
      const message = `操作失败：${formatError(err)}`;
      setStatus(message, 'error');
      if (state.busy) {
        state.busy = false;
        syncAllControls();
      }
    }
  }

  function bindEvents(root) {
    if (root.dataset.cwBound === '1') return;
    root.dataset.cwBound = '1';

    root.addEventListener('click', (event) => { void handleRootClick(event); });
    root.addEventListener('input', () => { syncAllControls(); });
    root.addEventListener('change', (event) => {
      const target = event.target;
      if (target && target.id === 'cw-issue-target') updateIssueTargetMeta();
      if (target && target.id === 'cw-generic-kind') renderGenericKindHint();
      syncAllControls();
    });

    const submit = (id, handler) => {
      const form = $(id);
      if (form) form.addEventListener('submit', (event) => { void handler(event); });
    };
    submit('cw-create-form', createCourse);
    submit('cw-brief-form', saveBrief);
    submit('cw-generic-task-form', createGenericTask);
    submit('cw-batch-form', createBatch);
    submit('cw-issue-form', registerIssue);
    submit('cw-release-form', prepareRelease);

    for (const id of ['cw-create-title', 'cw-create-id']) {
      const input = $(id);
      if (input) input.addEventListener('input', invalidateLookalike);
    }
    const resultSelect = $('cw-result-task');
    if (resultSelect) {
      resultSelect.addEventListener('change', () => {
        state.resultTaskId = resultSelect.value || null;
        syncAllControls();
      });
    }
    const resultFile = $('cw-result-file');
    if (resultFile) resultFile.addEventListener('change', readResultFile);

    const refreshButton = $('cw-refresh');
    if (refreshButton) {
      refreshButton.addEventListener('click', () => {
        if (state.busy) {
          setStatus('正在处理操作，请稍候再刷新。', 'warn');
          return;
        }
        void loadOverview(state.courseId || undefined);
      });
    }
  }

  function activate() {
    mount();
    if (state.busy) return undefined;
    return loadOverview(state.courseId || undefined);
  }

  function refresh() {
    mount();
    return loadOverview(state.courseId || undefined);
  }

  window.CourseWorkshop = {
    activate,
    refresh,
    _state: state,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { mount(); }, { once: true });
  } else {
    mount();
  }
})();
