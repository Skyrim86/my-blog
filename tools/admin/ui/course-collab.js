/* ITERLIGHT Studio 3.0 · 课程协作与反馈工位
   只通过真实管理接口 /api/course-collab/overview 与 /api/course-collab/feedback 读写；
   不缓存假状态、不直接改 CourseForge 文件、不把反馈当批准。原生 DOM，无外部依赖。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const KIND_LABELS = {
    source: '来源选择 / 许可',
    outline: '大纲 / 范围',
    sample: '样章深度 / 表达',
    learning: '学习疑问',
    correction: '勘误线索',
    other: '其他协作',
  };
  const TARGET_LABELS = {
    course: '课程',
    candidate: '主来源候选',
    plan: '教学方案',
    chapter: '章节 / 样章',
    build: '当前构建',
  };
  const COMPAT = {
    source: ['candidate', 'course'],
    outline: ['plan', 'course'],
    sample: ['chapter', 'plan'],
    learning: ['chapter', 'plan', 'course', 'build'],
    correction: ['chapter', 'plan', 'build', 'course'],
    other: ['course', 'candidate', 'plan', 'chapter', 'build'],
  };
  const STAGE_LABELS = {
    research: '来源研究',
    interview: '需求访谈',
    planning: '教学规划',
    plan_review: '教学方案确认',
    chapter_drafting: '章节制作',
    chapter_review: '章节审阅',
    chapter_approval: '章节交付确认',
    chapter_delivery: '章节交付',
    build: '构建',
    release_approval: '发布确认',
    published: '已发布',
    verified: '已验证',
  };
  const ERROR_HINTS = {
    COLLAB_TARGET_STALE: '目标内容已变化；请刷新后重新核对，旧页面不会覆盖新内容。',
    COLLAB_TARGET_MISMATCH: '反馈类型与目标不匹配；请重新选择允许的绑定目标。',
    COLLAB_TARGET_NOT_FOUND: '当前课程库中没有这个目标；请刷新真实状态。',
  };

  const state = {
    data: null,
    courseId: null,
    loading: false,
    busy: false,
    targetSelection: null,
    targetNeedsReselect: false,
    missingCourseId: null,
  };

  function E(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clear(node) {
    if (node) node.replaceChildren();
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

  function badge(text, tone) {
    const node = E('span', 'cc-badge', text);
    if (tone) node.dataset.tone = tone;
    return node;
  }

  function empty(text) {
    return E('p', 'cc-empty', text);
  }

  function setStatus(text, tone) {
    const box = $('cc-status');
    if (!box) return;
    box.textContent = text;
    box.dataset.tone = tone || '';
  }

  function setFormStatus(text, tone) {
    const box = $('cc-form-status');
    if (!box) return;
    box.textContent = text || '';
    box.dataset.tone = tone || '';
  }

  async function apiJson(url, options) {
    const response = await fetch(url, { cache: 'no-store', ...(options || {}) });
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const error = new Error(payload?.error || `HTTP ${response.status}`);
      error.code = payload?.code || '';
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function currentCourse() {
    if (!state.data || !Array.isArray(state.data.courses)) return null;
    return state.data.courses.find((course) => course.id === state.courseId) || null;
  }

  function targetKey(target) {
    return `${target.kind}:${target.id}`;
  }

  function hasDraftQuote() {
    return Boolean(($('cc-quote')?.value || '').trim());
  }

  function getSelectedTarget(course) {
    if (!course || state.targetNeedsReselect) return null;
    const key = $('cc-target')?.value || '';
    if (!key) return null;
    const target = (course.feedback_targets || []).find((item) => targetKey(item) === key);
    if (!target) return null;
    if (!state.targetSelection
      || state.targetSelection.key !== key
      || state.targetSelection.sha256 !== target.sha256) return null;
    return target;
  }

  function applyControlLocks() {
    const locked = state.loading || state.busy;
    const course = currentCourse();
    const refresh = $('cc-refresh');
    const kind = $('cc-kind');
    const target = $('cc-target');
    const submit = $('cc-submit');
    const quote = $('cc-quote');
    if (refresh) refresh.disabled = locked;
    if (kind) kind.disabled = locked || !course;
    if (target) target.disabled = locked || !course || target.options.length === 0;
    if (quote) quote.readOnly = state.busy;
    if (submit) submit.disabled = locked || !getSelectedTarget(course);
    for (const button of document.querySelectorAll('.cc-course-button')) button.disabled = locked;
  }

  function updateTargetMeta() {
    const course = currentCourse();
    const meta = $('cc-target-meta');
    if (!meta) return;
    if (state.targetNeedsReselect) {
      meta.textContent = '原绑定目标的内容已变化或已不存在；请在上方重新选择目标后再提交，未提交原文仍保留。';
      return;
    }
    const target = getSelectedTarget(course);
    meta.textContent = target
      ? `将绑定：${target.path} · SHA-256 ${shortHash(target.sha256)}（提交时重新核对，过期会拒绝）`
      : '当前反馈类型没有可绑定的真实目标。';
  }

  function rebuildTargets() {
    const course = currentCourse();
    const kindSelect = $('cc-kind');
    const targetSelect = $('cc-target');
    if (!course || !kindSelect || !targetSelect) {
      updateTargetMeta();
      applyControlLocks();
      return;
    }
    const kind = kindSelect.value;
    const allowedKinds = COMPAT[kind] || [];
    const allTargets = course.feedback_targets || [];
    const selectable = [];
    targetSelect.replaceChildren();
    for (const kindKey of allowedKinds) {
      if (!TARGET_LABELS[kindKey]) continue;
      const targets = allTargets.filter((target) => target.kind === kindKey);
      if (!targets.length) continue;
      const group = E('optgroup');
      group.label = TARGET_LABELS[kindKey];
      for (const target of targets) {
        const option = E('option', '', `${target.label}${target.kind === 'candidate' ? ` · ${target.id}` : ''}`);
        option.value = targetKey(target);
        group.append(option);
        selectable.push(target);
      }
      targetSelect.append(group);
    }
    if (!state.targetNeedsReselect && state.targetSelection) {
      const prior = state.targetSelection;
      const current = allTargets.find((target) => targetKey(target) === prior.key);
      const stillAllowed = current && allowedKinds.includes(current.kind);
      if (stillAllowed && current.sha256 === prior.sha256) {
        state.targetSelection = { key: prior.key, sha256: prior.sha256 };
        targetSelect.value = prior.key;
      } else {
        // The target changed or vanished since the draft was written. Never fall back
        // to the first option; require an explicit new selection.
        state.targetNeedsReselect = true;
      }
    }
    if (!state.targetNeedsReselect && !state.targetSelection) {
      const first = selectable[0] || null;
      state.targetSelection = first ? { key: targetKey(first), sha256: first.sha256 } : null;
      if (first) targetSelect.value = state.targetSelection.key;
    }
    if (state.targetNeedsReselect) {
      const placeholder = E('option', '', '请重新选择目标（原目标内容已变化或已不存在）');
      placeholder.value = '';
      placeholder.disabled = true;
      placeholder.selected = true;
      targetSelect.prepend(placeholder);
      targetSelect.value = '';
    }
    updateTargetMeta();
    applyControlLocks();
  }

  function renderCourseList() {
    const list = $('cc-course-list');
    clear(list);
    list.append(E('p', 'cc-course-list-title', 'COURSEFORGE LIBRARY'));
    if (!state.data) {
      list.append(empty('课程库暂不可用，未显示旧数据。'));
      return;
    }
    const courses = state.data?.courses || [];
    if (!courses.length) {
      list.append(empty('课程库中没有课程。'));
      return;
    }
    for (const course of courses) {
      const blockers = course.status?.blockers || [];
      const button = E('button', 'cc-course-button');
      button.type = 'button';
      button.dataset.courseId = course.id;
      button.setAttribute('aria-pressed', String(course.id === state.courseId));
      button.append(E('span', 'cc-course-id', course.id));
      button.append(E('span', 'cc-course-title', course.title));
      const meta = E('span', 'cc-course-meta');
      meta.append(E('span', '', stageLabel(course.status?.stage)));
      meta.append(E('span', '', blockers.length ? `${blockers.length} 项阻断` : '无阻断'));
      if (course.collaboration?.length) meta.append(E('span', '', `${course.collaboration.length} 条协作`));
      button.append(meta);
      button.addEventListener('click', () => {
        if (state.busy || state.loading || state.courseId === course.id) return;
        if (hasDraftQuote()) {
          setFormStatus('还有未提交的反馈原文；请先提交，或清空原文后再切换课程（避免把原文绑到别的课程）。', 'error');
          const currentButton = [...list.querySelectorAll('.cc-course-button')]
            .find((item) => item.dataset.courseId === state.courseId);
          currentButton?.focus();
          return;
        }
        state.courseId = course.id;
        state.targetSelection = null;
        state.targetNeedsReselect = false;
        state.missingCourseId = null;
        setFormStatus('');
        render();
        const selectedButton = [...list.querySelectorAll('.cc-course-button')]
          .find((item) => item.dataset.courseId === course.id);
        selectedButton?.focus();
      });
      list.append(button);
    }
  }

  function factList(rows) {
    const dl = E('dl', 'cc-facts');
    for (const [label, value, raw] of rows) {
      dl.append(E('dt', '', label));
      const dd = E('dd', '', value ?? '—');
      if (raw) dd.title = raw;
      dl.append(dd);
    }
    return dl;
  }

  function reviewBadge(chapter) {
    const reviews = chapter?.reviews;
    const keys = ['fidelity', 'specialist', 'language'];
    const values = keys.map((key) => reviews?.[key]?.status);
    const passed = values.filter((value) => value === 'passed').length;
    if (!values.some(Boolean)) return badge('未记录审阅');
    if (chapter?.reviews_current !== true) return badge('审阅已过期 · 需重新审阅', 'danger');
    if (values.some((value) => value === 'failed')) return badge(`${passed}/3 通过 · 有未通过`, 'danger');
    if (passed === 3) return badge('三向审阅通过', 'ok');
    return badge(`${passed}/3 已通过`, 'warn');
  }

  function renderCourse(course) {
    const head = $('cc-course-head');
    if (!head) return;
    clear(head);
    if (!course) {
      head.hidden = true;
      return;
    }
    head.hidden = false;
    const blockers = course.status?.blockers || [];
    const banner = E('div', 'cc-course-banner');
    const titleWrap = E('div');
    titleWrap.append(E('h3', '', course.title));
    titleWrap.append(E('div', 'cc-course-id', course.id));
    banner.append(titleWrap);
    const badges = E('div', 'cc-candidate-badges');
    badges.append(badge(stageLabel(course.status?.stage), blockers.length ? 'warn' : 'accent'));
    if (blockers.length) badges.append(badge(`${blockers.length} 项阻断`, 'danger'));
    banner.append(badges);
    head.append(banner);
  }

  function renderStage(course) {
    const box = $('cc-stage');
    clear(box);
    const stage = course.status?.stage;
    const blockers = course.status?.blockers || [];
    box.append(factList([
      ['课程 ID', course.id],
      ['派生阶段', stageLabel(stage)],
      ['下一步', course.status?.next_action || '—'],
      ['库内当前绑定', course.active_selection_id || '未形成有效绑定'],
      ['候选 / 登记来源', `${(course.candidates || []).length} / ${(course.sources || []).length}`],
    ]));
    const list = E('ul', 'cc-blockers');
    for (const blocker of blockers) {
      const item = E('li');
      item.append(E('span', 'cc-blocker-code', blocker.code || 'BLOCKER'));
      item.append(document.createTextNode(blocker.message || ''));
      list.append(item);
    }
    if (blockers.length) {
      box.append(list);
    } else {
      box.append(empty('当前没有阻断。阶段与下一步都由 CourseForge 实时派生，本页不写状态。'));
    }
  }

  function renderArtifacts(course) {
    const box = $('cc-artifacts');
    clear(box);
    const build = course.latest_build;
    const review = course.book_review;
    const releases = course.releases || {};
    if (!build) {
      box.append(empty('尚无已登记的构建（builds/latest.json 不存在）。未构建不显示通过。'));
    } else {
      const ids = build.build_ids || {};
      box.append(factList([
        ['构建时间', fmtTime(build.built_at), build.built_at || ''],
        ['书稿 SHA-256', shortHash(build.book_sha256), build.book_sha256 || ''],
        ['PDF 构建', ids.pdf || '—'],
        ['网页构建', ids.web || '—'],
        ['源包构建', ids.source || '—'],
        ['latest 文件哈希', shortHash(build.sha256), build.sha256 || ''],
      ]));
    }
    if (review) {
      const row = E('p', 'cc-candidate-meta');
      row.style.marginTop = '12px';
      row.append('全书审阅：');
      if (course.book_review_current === true) {
        row.append(badge(review.status || 'unknown', review.status === 'passed' ? 'ok' : 'warn'));
      } else {
        row.append(badge('已过期 · 需重新审阅', 'danger'));
        row.append(` 原记录 ${review.status || 'unknown'} 不再对应当前全书内容`);
      }
      row.append(` ${review.reviewer || '—'} · ${fmtTime(review.reviewed_at)}`);
      box.append(row);
    } else if (build) {
      box.append(E('p', 'cc-candidate-meta', '未记录全书审阅（book-review.yaml）。构建存在不等于全书审阅通过。'));
    }
    const result = releases['latest.result.json'];
    const verification = releases['latest.verification.json'];
    if (result) {
      const row = E('p', 'cc-candidate-meta');
      row.style.marginTop = '8px';
      row.append(`发布结果：${result.release_id || '—'} · commit ${shortHash(result.commit)} · `);
      row.append(badge(result.remote_verified ? '远端提交已核对' : '远端提交未确认', result.remote_verified ? 'ok' : 'warn'));
      box.append(row);
    }
    if (verification) {
      const row = E('p', 'cc-candidate-meta');
      row.style.marginTop = '6px';
      row.append(`部署验证：commit ${shortHash(verification.commit)} · `);
      const releaseVerification = course.release_verification || {};
      const verified = releaseVerification.verified === true;
      row.append(badge(verified ? '部署验证有效（CourseForge 派生）' : '部署验证未生效', verified ? 'ok' : 'warn'));
      if (releaseVerification.follow_up_commit_count > 0) {
        row.append(` · 发布后站点后继提交 ${releaseVerification.follow_up_commit_count} 个`);
      }
      box.append(row);
    }
    if (!result && !verification) {
      box.append(E('p', 'cc-candidate-meta', '尚无发布结果 / 线上部署验证记录。'));
    }
  }

  function detailParagraph(parts) {
    const paragraph = E('p');
    const text = parts.filter(([, value]) => value && String(value).trim()).map(([label, value]) => `${label}：${String(value).trim()}`).join('\n');
    paragraph.textContent = text;
    return paragraph;
  }

  function renderCandidates(course) {
    const box = $('cc-candidates');
    clear(box);
    const candidates = course.candidates || [];
    const decisions = [...(course.decisions || [])].sort((a, b) => String(b.recorded_at || '').localeCompare(String(a.recorded_at || '')));
    const latestSelection = decisions.find((item) => item.stage === 'course_selection' && item.decision === 'approved');
    if (!candidates.length) {
      box.append(empty('candidates.yaml 尚未登记候选来源。'));
    } else {
      for (const candidate of candidates) {
        const row = E('article', 'cc-candidate');
        const candidateHead = E('div', 'cc-candidate-head');
        const title = E('h4', 'cc-candidate-title', candidate.title || candidate.id);
        candidateHead.append(title);
        const badges = E('div', 'cc-candidate-badges');
        if (candidate.id === course.active_selection_id) badges.append(badge('库内当前绑定', 'accent'));
        else if (latestSelection?.subject === candidate.id) badges.append(badge('曾有选择记录 · 绑定已变', 'warn'));
        badges.append(badge(candidate.id));
        candidateHead.append(badges);
        row.append(candidateHead);
        const meta = E('p', 'cc-candidate-meta');
        meta.textContent = [candidate.institution, candidate.course_number, candidate.edition].filter(Boolean).join(' · ') || '未填写机构 / 版本';
        row.append(meta);
        const rights = E('p', 'cc-candidate-meta');
        rights.textContent = `许可与权利：${candidate.rights || '未记录许可结论（不可视为已允许）'}`;
        row.append(rights);
        const details = E('details');
        details.append(E('summary', '', '覆盖、质量证据与评价'));
        details.append(detailParagraph([
          ['覆盖', candidate.coverage],
          ['质量证据', candidate.quality_evidence],
          ['评价', candidate.assessment],
          ['材料', (candidate.materials || []).join('；')],
        ]));
        row.append(details);
        box.append(row);
      }
    }

    const sources = course.sources || [];
    const sourceBox = E('div', 'cc-source-list');
    sourceBox.append(E('h4', '', `已登记来源与逐项权利（${sources.length}）`));
    if (!sources.length) {
      sourceBox.append(empty('sources.yaml 尚无登记来源。'));
    } else {
      for (const source of sources) {
        const row = E('div', 'cc-source-row');
        const strong = E('strong', '', `${source.id || '—'} · ${source.title || '未命名来源'}`);
        row.append(strong);
        const rights = source.rights || {};
        const line = E('div', 'cc-candidate-meta');
        line.textContent = `角色 ${source.role || '—'} · 许可 ${rights.license || '未记录'} · 原件 ${source.original_file || '未登记'} · ${source.bytes ?? '—'} B · ${shortHash(source.sha256)}`;
        row.append(line);
        const statusRow = E('div', 'cc-candidate-meta');
        statusRow.textContent = `private_use=${rights.private_use || 'UNKNOWN'} · translation=${rights.translation || 'UNKNOWN'} · adaptation=${rights.adaptation || 'UNKNOWN'} · public_distribution=${rights.public_distribution || 'UNKNOWN'}`;
        row.append(statusRow);
        sourceBox.append(row);
      }
    }
    box.append(sourceBox);

    const decisionBox = $('cc-decisions');
    clear(decisionBox);
    if (!decisions.length) {
      decisionBox.append(empty('尚无已记录的所有者决定。未决定时不代选，也不开始正文。'));
    } else {
      const list = E('div', 'cc-list');
      for (const decision of decisions) {
        const item = E('div', 'cc-decision');
        item.append(E('div', 'cc-decision-meta', `${decision.stage || '—'} · ${decision.subject || '—'} · ${decision.decision || '—'} · ${fmtTime(decision.recorded_at)}`));
        item.append(E('blockquote', '', `“${decision.quote || ''}”`));
        item.append(E('div', 'cc-decision-meta', `绑定 ${decision.target || '—'} · ${shortHash(decision.target_sha256)}`));
        list.append(item);
      }
      decisionBox.append(list);
    }
  }

  function renderPlan(course) {
    const box = $('cc-plan');
    clear(box);
    const plan = course.plan;
    if (!plan) {
      box.append(empty('尚未形成教学方案（plan.yaml）。在所有者共同确认主来源、目录/范围与代表样章标准前，这里不生成或展示虚构大纲。'));
      return;
    }
    box.append(E('p', 'cc-plan-summary', `${plan.book_title || '未命名方案'} · ${plan.chapter_count || 0} 个登记单元 · 更新 ${fmtTime(plan.updated_at)}`));
    if (plan.scope) box.append(E('p', 'cc-plan-summary', `范围：${plan.scope}`));
    const chapters = plan.chapters || [];
    if (!chapters.length) {
      box.append(empty('方案中还未登记章节。'));
      return;
    }
    const list = E('ol', 'cc-chapters');
    chapters.forEach((chapter, index) => {
      const item = E('li');
      item.append(E('span', 'cc-chapter-no', String(index + 1).padStart(2, '0')));
      const wrap = E('div');
      wrap.append(E('span', 'cc-chapter-title', chapter.title || chapter.id));
      wrap.append(E('span', 'cc-chapter-id', `${chapter.id} · 正文 ${shortHash(chapter.manuscript_sha256)} · ${chapter.manuscript_bytes ?? '—'} B`));
      item.append(wrap);
      item.append(reviewBadge(chapter));
      list.append(item);
    });
    box.append(list);
  }

  function renderHistory(course) {
    const box = $('cc-history');
    clear(box);
    const entries = [...(course.collaboration || [])].reverse();
    if (!entries.length) {
      box.append(empty('还没有协作记录。上面的表单只追加真实反馈，不改课程状态。'));
      return;
    }
    const list = E('div', 'cc-feedback-list');
    for (const entry of entries) {
      const item = E('article', 'cc-feedback-item');
      const head = E('div', 'cc-feedback-head');
      head.append(badge(KIND_LABELS[entry.kind] || entry.kind, 'accent'));
      head.append(badge(`${TARGET_LABELS[entry.target_kind] || entry.target_kind} · ${entry.target_id}`));
      head.append(E('span', 'cc-feedback-time', fmtTime(entry.created_at)));
      item.append(head);
      item.append(E('p', 'cc-feedback-quote', entry.quote || ''));
      item.append(E('div', 'cc-feedback-bound', `${entry.id} · 绑定 ${entry.target_path} @ ${shortHash(entry.target_sha256)}`));
      list.append(item);
    }
    box.append(list);
  }

  function render() {
    renderCourseList();
    const course = currentCourse();
    renderCourse(course);
    if (!course) {
      for (const id of ['cc-stage', 'cc-artifacts', 'cc-candidates', 'cc-decisions', 'cc-plan', 'cc-history']) clear($(id));
      $('cc-target').replaceChildren();
      $('cc-target-meta').textContent = state.missingCourseId
        ? `原选择课程 ${state.missingCourseId} 已不在课程库；未提交原文仍保留，请先清空原文再手动选择另一门课程。`
        : '没有可用的课程。';
      applyControlLocks();
      return;
    }
    renderStage(course);
    renderArtifacts(course);
    renderCandidates(course);
    renderPlan(course);
    renderHistory(course);
    rebuildTargets();
  }

  async function loadOverview(options) {
    if (state.loading) return;
    state.loading = true;
    applyControlLocks();
    setStatus('正在读取真实 CourseForge 课程库与产物…', '');
    try {
      const payload = await apiJson('/api/course-collab/overview');
      state.data = payload;
      const courses = Array.isArray(payload.courses) ? payload.courses : [];
      const priorCourseId = state.courseId;
      const priorStillExists = Boolean(priorCourseId && courses.some((course) => course.id === priorCourseId));
      if (!priorCourseId) {
        state.courseId = courses[0]?.id || null;
        state.targetSelection = null;
        state.targetNeedsReselect = false;
        state.missingCourseId = null;
      } else if (!priorStillExists) {
        if (hasDraftQuote()) {
          // Preserve the draft and never fall back to another course while it is unsent.
          state.missingCourseId = priorCourseId;
          state.targetSelection = null;
          state.targetNeedsReselect = false;
        } else {
          state.courseId = courses[0]?.id || null;
          state.targetSelection = null;
          state.targetNeedsReselect = false;
          state.missingCourseId = null;
        }
      } else {
        state.missingCourseId = null;
      }
      render();
      const selected = currentCourse();
      if (state.missingCourseId) {
        setStatus(
          `原选择课程 ${state.missingCourseId} 已不在课程库；未提交原文仍保留。请先清空原文，再手动选择另一门课程。`,
          'error'
        );
      } else if (selected) {
        setStatus(`已读取真实课程库 ${payload.library || ''}：${courses.length} 门课程 · 当前 ${selected.id}`, 'ok');
      } else {
        setStatus(`已读取真实课程库 ${payload.library || ''}，但其中没有课程。`, '');
      }
    } catch (err) {
      state.data = null;
      // Keep state.courseId, targetSelection and draft so a retry cannot silently
      // rebind an unsent quote to another course or target.
      render();
      const draftNote = hasDraftQuote()
        ? ' 未提交原文仍保留；重试读取成功后仍停留原课程，不会自动改绑。'
        : '';
      setStatus(
        `无法读取 CourseForge：${err.message}${err.code ? `（${err.code}）` : ''}。请检查 COURSEFORGE_HOME / COURSEFORGE_LIBRARY 与 .venv；界面不会显示旧缓存或假状态。${draftNote}`,
        'error'
      );
    } finally {
      state.loading = false;
      applyControlLocks();
    }
  }

  async function submitFeedback(event) {
    event.preventDefault();
    if (state.busy || state.loading) return;
    const course = currentCourse();
    const quote = $('cc-quote').value.trim();
    if (!course) {
      setFormStatus('课程库当前不可用或没有选中的课程，未提交。', 'error');
      return;
    }
    if (!quote) {
      setFormStatus('请先写下你的实际反馈原文。', 'error');
      $('cc-quote').focus();
      return;
    }
    const target = getSelectedTarget(course);
    if (!target) {
      setFormStatus(
        state.targetNeedsReselect
          ? '原绑定目标的内容已变化或已不存在；请在上方重新选择目标后再提交，未提交原文仍保留。'
          : '没有可绑定的真实目标，未提交。',
        'error'
      );
      if (state.targetNeedsReselect) $('cc-target').focus();
      return;
    }
    state.busy = true;
    applyControlLocks();
    setFormStatus('正在写入课程 collaboration.yaml 并核对目标哈希…', '');
    try {
      const entry = await apiJson('/api/course-collab/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
        body: JSON.stringify({
          courseId: course.id,
          kind: $('cc-kind').value,
          targetKind: target.kind,
          targetId: target.id,
          quote,
          expectedSha256: target.sha256,
        }),
      });
      $('cc-quote').value = '';
      state.busy = false;
      applyControlLocks();
      await loadOverview();
      if (state.data) {
        setStatus(`已把协作反馈 ${entry.id} 追加到 ${course.id} · ${entry.target_path}；课程阶段与发布状态未改变。`, 'ok');
        setFormStatus(`已记录 ${entry.id}，并重新读取真实状态。`, 'ok');
      } else {
        setFormStatus(`已记录 ${entry.id}，但随后重新读取课程库失败；请修复连接后点「刷新真实状态」核对。`, 'error');
      }
      $('cc-quote').focus();
    } catch (err) {
      state.busy = false;
      if (err.code === 'COLLAB_TARGET_STALE' || err.code === 'COLLAB_TARGET_MISMATCH') {
        state.targetNeedsReselect = true;
      }
      rebuildTargets();
      const hint = ERROR_HINTS[err.code] ? ` ${ERROR_HINTS[err.code]}` : (err.status === 409 ? ' 请刷新后核对目标内容再提交。' : '');
      setFormStatus(
        `未写入：${err.message}${err.code ? `（${err.code}）` : ''}${hint}`,
        'error'
      );
    } finally {
      state.busy = false;
      applyControlLocks();
    }
  }

  function bind() {
    if (!$('panel-collab')) return;
    $('cc-refresh')?.addEventListener('click', () => {
      if (state.loading || state.busy) return;
      setFormStatus('');
      void loadOverview();
    });
    $('cc-kind')?.addEventListener('change', () => {
      if (state.loading || state.busy) return;
      setFormStatus('');
      // Changing the kind is an explicit new choice; pick the first compatible target
      // instead of carrying a selection that may no longer be allowed.
      state.targetSelection = null;
      state.targetNeedsReselect = false;
      rebuildTargets();
    });
    $('cc-target')?.addEventListener('change', () => {
      if (state.loading || state.busy) return;
      const course = currentCourse();
      const key = $('cc-target').value;
      const target = (course?.feedback_targets || []).find((item) => targetKey(item) === key);
      if (!target) return;
      state.targetSelection = { key, sha256: target.sha256 };
      state.targetNeedsReselect = false;
      updateTargetMeta();
      applyControlLocks();
    });
    $('cc-feedback-form')?.addEventListener('submit', submitFeedback);
  }

  window.CourseCollab = {
    activate() {
      window.CourseWorkshop?.activate?.();
      if (!state.data && !state.loading) void loadOverview();
    },
    refresh() {
      return loadOverview();
    },
    _state: state,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
})();
