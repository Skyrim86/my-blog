/* ITERLIGHT Studio 2.5 — 「新站外观」工位。
   一个控制区：配色 / 对比 / 五个主视觉槽位 / 本地候选；右侧是同一份草稿的真实 Hugo 页面预览。
   - 预览来自状态目录里的独立构建（不写仓库），可在首页 / 关于 / 课程 / 搜索之间切换，
     并切换日间 / 夜间、桌面 / 窄屏；切视图只动 iframe，不碰草稿。
   - 草稿变化后标记「预览已过期」；只有用户点预览才构建。保存仍走 2.4 的版本保护、备份、构建校验与回滚。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const HEADERS = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' };
  const SLOT_KEYS = ['ilHomeDay', 'ilHomeNight', 'ilAboutDay', 'ilAboutNight', 'ilAboutStudy'];
  const PALETTE_SWATCHES = {
    spectrum: ['#F4F0E7', '#1F3BFF', '#DFFF3F', '#FF3F83'],
    vermilion: ['#F5EDE0', '#C44023', '#D89342', '#231B16'],
    jade: ['#E7EEEA', '#0B7A65', '#C9AA58', '#0C2C28'],
  };
  const PREVIEW_PAGES = [
    { id: 'home', label: '首页', path: '' },
    { id: 'about', label: '关于', path: 'about/' },
    { id: 'courses', label: '课程', path: 'courses/' },
    { id: 'search', label: '搜索', path: 'search/' },
  ];

  const state = {
    workbench: null,
    draft: null,
    dirty: false,
    busy: false,
    loading: false,
    initialized: false,
    loadedOnce: false,
    errors: [],
    feedback: { tone: 'idle', text: '正在读取新站外观…' },
    buildLog: null,
    preview: null,
    previewTried: false,
    previewBuilding: false,
    previewLoading: false,
    previewError: null,
    previewPage: 'home',
    previewTone: 'light',
    previewDevice: 'desktop',
    shownSrc: null,
    previewSeq: 0,
    importStatus: '',
    armRestore: null,
    armTimer: null,
    persistTimer: null,
  };

  function fmtBytes(n) {
    if (!Number.isFinite(n)) return '—';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }
  function fmtTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso ?? '');
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function sameConfig(a, b) {
    return Boolean(a && b) && JSON.stringify(a) === JSON.stringify(b);
  }
  function pagesFor(preview) {
    return Array.isArray(preview?.pages) && preview.pages.length ? preview.pages : PREVIEW_PAGES;
  }
  function frameURL(preview, page = state.previewPage, tone = state.previewTone) {
    if (!preview?.url) return '';
    const pages = pagesFor(preview);
    const pg = pages.find((p) => p.id === page) || pages[0] || { path: '' };
    try {
      const url = new URL(pg.path, preview.url.endsWith('/') ? preview.url : `${preview.url}/`);
      url.searchParams.set('tone', tone === 'dark' ? 'dark' : 'light');
      return url.href;
    } catch {
      return preview.url;
    }
  }
  function pageLabel(id) {
    return (PREVIEW_PAGES.find((p) => p.id === id)?.label || '页面');
  }

  // ---------------- state / feedback ----------------

  function setFeedback(tone, text) {
    state.feedback = { tone, text };
    renderFeedback();
  }
  function renderFeedback() {
    const el = $('ia-feedback');
    if (!el) return;
    el.dataset.tone = state.feedback.tone;
    el.textContent = state.feedback.text;
    const wrap = $('ia-build-log-wrap');
    const pre = $('ia-build-log');
    if (wrap && pre) {
      if (state.buildLog) { wrap.hidden = false; pre.textContent = state.buildLog; }
      else wrap.hidden = true;
    }
  }
  function renderErrors() {
    const box = $('ia-errors');
    if (!box) return;
    box.hidden = state.errors.length === 0;
    box.innerHTML = state.errors.length
      ? `<strong>草稿有 ${state.errors.length} 项问题</strong><ul>${state.errors.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`
      : '';
  }
  function recomputeDirty() {
    state.dirty = Boolean(state.workbench && state.draft) && !sameConfig(state.workbench.saved, state.draft);
  }
  function validateLocal() {
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) return { ok: false, errors: ['尚未读取外观'] };
    const errors = [];
    if (!wb.palettes.some((p) => p.id === d.ilPalette)) errors.push('配色预设不在允许范围（spectrum / vermilion / jade）');
    if (!wb.contrasts.some((c) => c.id === d.ilContrast)) errors.push('对比选项不在允许范围（standard / high）');
    for (const slot of wb.slots) {
      const value = d[slot.key];
      if (typeof value === 'string' && value.startsWith('cand:')) {
        const id = value.slice(5);
        if (!wb.candidates.some((c) => c.id === id)) errors.push(`${slot.label}：本地候选已不在 inbox`);
      } else if (!wb.families.some((f) => f.family === value)) {
        errors.push(`${slot.label}：所选项不是 560/840/1536 齐全的已发布图族`);
      }
    }
    return { ok: errors.length === 0, errors };
  }
  function ready() {
    return Boolean(state.workbench) && !state.busy && !state.loading && state.errors.length === 0;
  }
  function renderState() {
    const pill = $('ia-state');
    if (pill) {
      let label = '尚未读取';
      let tone = 'idle';
      if (state.loading) { label = '正在读取外观…'; tone = 'busy'; }
      else if (state.busy) { label = state.previewBuilding ? '正在构建预览…' : '正在保存…'; tone = 'busy'; }
      else if (!state.workbench) { label = '读取失败'; tone = 'error'; }
      else if (state.errors.length) { label = `草稿有 ${state.errors.length} 项问题`; tone = 'error'; }
      else if (state.dirty) { label = '有未保存改动'; tone = 'warn'; }
      else { label = '与磁盘一致'; tone = 'ok'; }
      pill.textContent = label;
      pill.dataset.tone = tone;
    }
    const ok = ready();
    const preview = $('ia-preview');
    const save = $('ia-save');
    const reset = $('ia-reset');
    const reload = $('ia-reload');
    if (preview) preview.disabled = !ok;
    if (save) { save.disabled = !ok || !state.dirty; save.classList.toggle('is-dirty', ok && state.dirty); }
    if (reset) reset.disabled = !state.workbench || state.busy || !state.dirty;
    if (reload) reload.disabled = state.busy || state.loading;
    for (const btn of document.querySelectorAll('[data-ia-refresh]')) btn.disabled = !ok;
    for (const btn of document.querySelectorAll('[data-ia-page], [data-ia-tone], [data-ia-device]')) btn.disabled = !state.workbench;
    const file = $('art-import-file');
    if (file) file.disabled = state.busy;
  }

  // ---------------- control fields ----------------

  function thumbFor(value) {
    const wb = state.workbench;
    if (!wb) return '';
    if (typeof value === 'string' && value.startsWith('cand:')) {
      const c = wb.candidates.find((item) => item.id === value.slice(5));
      return c ? (c.stagedPreviewUrl || c.previewUrl) : '';
    }
    return wb.families.find((f) => f.family === value)?.previewUrl || '';
  }
  function optionsFor(slot, draftValue) {
    const wb = state.workbench;
    const fams = wb.families.map((f) => `<option value="${esc(f.family)}" ${f.family === draftValue ? 'selected' : ''}>${esc(f.label || f.family)}</option>`).join('');
    const cands = wb.candidates.map((c) => `<option value="cand:${esc(c.id)}" ${`cand:${c.id}` === draftValue ? 'selected' : ''}>候选 · ${esc(c.name)}${c.staged ? '' : '（待生成衍生）'}</option>`).join('');
    return fams + cands;
  }
  function shortSlotLabel(slot) {
    return String(slot.label || '').replace(/^(首页|关于页)\s*·\s*/, '');
  }

  function renderFields() {
    const box = $('ia-fields');
    if (!box) return;
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) { box.innerHTML = '<p class="hint">读取外观后显示配色、对比与主视觉槽位。</p>'; return; }
    const paletteHtml = wb.palettes.map((p) => {
      const sw = PALETTE_SWATCHES[p.id] || ['#f4f0e7', '#1f3bff', '#dfff3f', '#ff3f83'];
      const on = d.ilPalette === p.id;
      return `<label class="ia-palette-card${on ? ' is-on' : ''}">
        <input type="radio" name="ia-palette" value="${esc(p.id)}" ${on ? 'checked' : ''} data-ia-palette>
        <span class="ia-palette-swatches" aria-hidden="true">${sw.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>
        <span class="ia-palette-copy"><strong>${esc(p.label)}</strong><small>${esc(p.note)}</small></span>
        <span class="ia-on-mark" aria-hidden="true">✓</span>
      </label>`;
    }).join('');
    const contrastHtml = wb.contrasts.map((c) => `<label class="ia-option${d.ilContrast === c.id ? ' is-on' : ''}">
        <input type="radio" name="ia-contrast" value="${esc(c.id)}" ${d.ilContrast === c.id ? 'checked' : ''} data-ia-contrast>
        <span><strong>${esc(c.label)}</strong><small>${esc(c.note)}</small></span></label>`).join('');
    const slotsHtml = wb.slots.map((slot) => {
      const value = d[slot.key];
      const changed = wb.saved[slot.key] !== value;
      const short = shortSlotLabel(slot);
      return `<article class="ia-slot${slot.group === '关于页' && slot.key === 'ilAboutStudy' ? ' is-wide' : ''}" data-slot-card="${esc(slot.key)}">
        <span class="ia-slot-media">
          <img id="ia-thumb-${esc(slot.key)}" src="${esc(thumbFor(value))}" alt="" loading="lazy" decoding="async">
          <span class="ia-slot-role">${esc(slot.group)} · ${esc(short)}</span>
        </span>
        <span class="ia-slot-body">
          <span class="ia-slot-head"><strong>${esc(short)}</strong><span class="ia-slot-saved${changed ? ' is-changed' : ''}">${changed ? '草稿已改' : '已保存'}</span></span>
          <span class="ia-slot-row">
            <select data-ia-slot="${esc(slot.key)}" aria-label="${esc(slot.label)}">${optionsFor(slot, value)}</select>
          </span>
          <p class="ia-slot-hint">${esc(slot.hint)}</p>
          <span class="ia-slot-key" hidden>${esc(slot.key)}</span>
        </span>
      </article>`;
    }).join('');
    box.innerHTML = `
      <fieldset class="ia-group"><legend>配色 <code>ilPalette</code><span class="ia-group-note">先选主调</span></legend><div class="ia-palette-grid" role="radiogroup" aria-label="配色预设">${paletteHtml}</div></fieldset>
      <fieldset class="ia-group"><legend>文字对比 <code>ilContrast</code></legend><div class="ia-options">${contrastHtml}</div></fieldset>
      <fieldset class="ia-group"><legend>主视觉槽位 <code>il*</code><span class="ia-group-note">来自已发布图族或本地候选</span></legend><div class="ia-slots">${slotsHtml}</div></fieldset>`;
  }

  function syncFields() {
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) return;
    for (const radio of document.querySelectorAll('[data-ia-palette]')) {
      const on = radio.value === d.ilPalette;
      radio.checked = on;
      radio.closest('.ia-palette-card')?.classList.toggle('is-on', on);
    }
    for (const radio of document.querySelectorAll('[data-ia-contrast]')) {
      const on = radio.value === d.ilContrast;
      radio.checked = on;
      radio.closest('.ia-option')?.classList.toggle('is-on', on);
    }
    for (const slot of wb.slots) {
      const value = d[slot.key];
      const select = document.querySelector(`[data-ia-slot="${slot.key}"]`);
      if (select && select.value !== value) select.value = value;
      const img = document.getElementById(`ia-thumb-${slot.key}`);
      if (img) img.src = thumbFor(value);
      const savedSpan = select?.closest('.ia-slot')?.querySelector('.ia-slot-saved');
      if (savedSpan) {
        const changed = wb.saved[slot.key] !== value;
        savedSpan.textContent = changed ? '草稿已改' : '已保存';
        savedSpan.classList.toggle('is-changed', changed);
      }
    }
    // 候选卡里「草稿用于 N 个槽位」随之更新（不重建 DOM，避免打断刚操作的下拉框）
    renderInbox();
  }

  // ---------------- real Hugo preview ----------------

  function markPressed(attr, value) {
    for (const btn of document.querySelectorAll(`[${attr}]`)) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute(attr) === value));
    }
  }

  function previewStatus() {
    if (state.previewBuilding) return { badge: '正在构建…', tone: 'busy', text: '正在用草稿构建真实 Hugo 预览（约 3–10 秒，不写入仓库）…' };
    if (!state.preview?.url) {
      if (state.previewError) return { badge: '预览不可用', tone: 'error', text: state.previewError };
      return { badge: '未生成', tone: 'idle', text: '还没有生成真实页面预览。选好外观后点「生成草稿预览」。' };
    }
    const stale = !sameConfig(state.preview.draft, state.draft);
    if (state.previewError) return { badge: '刷新失败', tone: 'error', text: `刷新预览失败：${state.previewError}（上次预览仍在，可修正后重试）` };
    if (state.previewLoading) return { badge: '正在载入…', tone: 'busy', text: `正在载入真实页面：${pageLabel(state.previewPage)} · ${state.previewTone === 'dark' ? '夜间' : '日间'}` };
    if (stale) return { badge: '预览已过期', tone: 'warn', text: '当前草稿已改动，右侧仍是上次预览。点「刷新预览」查看最新草稿。' };
    if (state.preview.saved || sameConfig(state.preview.draft, state.workbench?.saved)) {
      return { badge: '已保存版本', tone: 'ok', text: `已保存版本的真实 Hugo 渲染 · ${pageLabel(state.previewPage)} · ${state.previewTone === 'dark' ? '夜间' : '日间'}` };
    }
    return { badge: '未保存草稿', tone: 'warn', text: `未保存草稿的真实 Hugo 预览 · 独立构建，未写入仓库 · ${pageLabel(state.previewPage)} · ${state.previewTone === 'dark' ? '夜间' : '日间'}` };
  }

  function renderPreview() {
    if (!$('ia-preview-badge')) return;
    const info = previewStatus();
    const wrap = $('ia-preview-wrap');
    const placeholder = $('ia-preview-placeholder');
    const badge = $('ia-preview-badge');
    const status = $('ia-preview-status');
    const title = $('ia-preview-title');
    const open = $('ia-open-preview');
    const loading = $('ia-preview-loading');
    const stage = $('ia-preview-stage');
    const meta = $('ia-preview-meta');
    const frame = $('ia-preview-frame');
    const refresh = $('ia-preview-refresh');
    const has = Boolean(state.preview?.url);
    badge.textContent = info.badge;
    badge.dataset.tone = info.tone;
    status.dataset.tone = info.tone === 'idle' ? '' : info.tone;
    status.textContent = info.text;
    markPressed('data-ia-page', state.previewPage);
    markPressed('data-ia-tone', state.previewTone);
    markPressed('data-ia-device', state.previewDevice);
    if (stage) stage.dataset.device = state.previewDevice;
    if (open) {
      open.hidden = !has;
      if (has) open.href = frameURL(state.preview);
    }
    if (refresh) refresh.textContent = has ? (sameConfig(state.preview.draft, state.draft) ? '刷新预览' : '刷新预览 · 有改动') : '刷新预览';
    if (wrap) wrap.hidden = !has;
    if (placeholder) placeholder.hidden = has;
    if (loading) loading.hidden = !state.previewLoading;
    if (has) {
      const isSaved = state.preview.saved || sameConfig(state.preview.draft, state.workbench?.saved);
      const stale = !sameConfig(state.preview.draft, state.draft);
      title.textContent = isSaved && !stale ? '已保存版本 · 真实页面预览' : (stale ? '预览已过期 · 真实页面预览' : '未保存草稿 · 真实页面预览');
      if (frame) frame.title = `${title.textContent}：${pageLabel(state.previewPage)} ${state.previewTone === 'dark' ? '夜间' : '日间'}`;
      const checks = state.preview.checks || [];
      const passed = checks.filter((c) => c.ok).length;
      if (meta) meta.textContent = `${state.preview.durationMs ? `构建 ${(state.preview.durationMs / 1000).toFixed(1)}s · ` : ''}${checks.length ? `${passed}/${checks.length} 项检查` : '真实 Hugo 构建'}`;
    } else {
      title.textContent = '真实页面预览';
      if (frame) frame.removeAttribute('title-extra');
      if (meta) meta.textContent = '本地预览 · 127.0.0.1';
    }
  }

  async function loadPreviewView() {
    if (!state.preview?.url) { renderPreview(); return; }
    const frame = $('ia-preview-frame');
    const url = frameURL(state.preview);
    const seq = ++state.previewSeq;
    state.previewError = null;
    state.previewLoading = true;
    renderPreview();
    renderState();
    // 先在服务端确认这份草稿构建的页面还在（短期构建会被清理）且确实是 HTML，
    // 再把 iframe 指过去；失效时直接给出「刷新预览」恢复入口，不把 404 页载入预览框。
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const type = res.headers.get('content-type') || '';
      const body = res.ok ? await res.text() : '';
      if (seq !== state.previewSeq) return;
      if (!res.ok || !/text\/html/i.test(type) || !/<meta[^>]+name=["']?viewport/i.test(body)) {
        state.previewLoading = false;
        state.preview = null;
        state.shownSrc = null;
        state.previewError = '预览页面已失效（旧构建可能已被清理）。请点「刷新预览」重新生成草稿预览。';
        setFeedback('warn', `⚠ ${state.previewError}`);
        renderPreview();
        renderState();
        return;
      }
    } catch (err) {
      if (seq !== state.previewSeq) return;
      state.previewLoading = false;
      state.previewError = `预览页面无法读取：${err.message}`;
      setFeedback('warn', `⚠ ${state.previewError}`);
      renderPreview();
      renderState();
      return;
    }
    if (seq !== state.previewSeq || !state.preview?.url) return;
    state.shownSrc = url;
    if (frame) frame.src = url;
    renderPreview();
    renderState();
  }

  function onFrameLoad() {
    const frame = $('ia-preview-frame');
    const src = frame?.getAttribute('src') || '';
    if (!state.preview?.url || !src || src === 'about:blank') return;
    let doc = null;
    try { doc = frame.contentDocument; } catch { /* 同源预览，正常可读 */ }
    const invalid = !doc || !doc.querySelector('meta[name="viewport"]') || /^404\b/.test((doc.title || '').trim());
    if (invalid) {
      state.previewLoading = false;
      state.preview = null;
      state.shownSrc = null;
      state.previewError = '预览页面已失效（旧构建可能已被清理）。请点「刷新预览」重新生成草稿预览。';
      setFeedback('warn', `⚠ ${state.previewError}`);
      renderPreview();
      renderState();
      return;
    }
    state.previewLoading = false;
    state.previewError = null;
    // 页面内部点击链接或切换昼夜后，让外部工具条与当前页面保持一致（不重载 iframe）。
    try {
      const actual = new URL(frame.contentWindow.location.href);
      const base = new URL(state.preview.url);
      const rel = actual.pathname.startsWith(base.pathname) ? actual.pathname.slice(base.pathname.length) : '';
      const pages = pagesFor(state.preview);
      const hit = pages.find((p) => p.path.replace(/\/+$/, '') === rel.replace(/\/+$/, ''));
      if (hit) state.previewPage = hit.id;
      state.previewTone = doc.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    } catch { /* 只更新能读到的状态 */ }
    renderPreview();
    renderState();
  }

  async function restoreLastPreview() {
    if (state.previewTried || state.preview) return;
    state.previewTried = true;
    const last = state.workbench?.preview;
    if (!last?.ok || !last.url) return;
    try {
      const res = await fetch(last.url, { cache: 'no-store' });
      if (!res.ok) return;
    } catch { return; }
    if (state.preview) return;
    state.preview = {
      url: last.url, buildId: last.buildId, at: last.at, checks: last.checks || [],
      draft: clone(last.draft), saved: sameConfig(last.draft, state.workbench.saved), durationMs: last.durationMs,
      pages: last.pages || PREVIEW_PAGES,
    };
    renderPreview();
    await loadPreviewView();
  }

  async function requestPreview() {
    if (state.busy || state.loading || !state.workbench) return;
    const check = validateLocal();
    state.errors = check.errors;
    renderErrors();
    if (!check.ok) { renderState(); return; }
    if (state.persistTimer) { clearTimeout(state.persistTimer); state.persistTimer = null; await persistDraft(); }
    state.busy = true;
    state.previewBuilding = true;
    state.previewError = null;
    state.buildLog = null;
    setFeedback('busy', '正在用草稿构建真实 Hugo 预览（约 3–10 秒，不写入仓库）…');
    renderState();
    renderPreview();
    try {
      const res = await fetch('/api/art/preview', { method: 'POST', headers: HEADERS, body: JSON.stringify({ draft: state.draft }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        if (Array.isArray(data.details)) state.errors = data.details;
        state.buildLog = data.build?.log || null;
        state.previewError = data.error || `预览失败（HTTP ${res.status}）`;
        setFeedback('error', `✗ ${state.previewError}${data.build ? ' · 仓库未被改动' : ''}`);
        renderErrors();
        renderState();
        renderPreview();
        return;
      }
      const checks = Array.isArray(data.checks) ? data.checks : [];
      const passed = checks.filter((c) => c.ok).length;
      state.preview = {
        url: data.url, buildId: data.buildId, at: Date.now(), checks, draft: clone(state.draft),
        saved: sameConfig(state.draft, state.workbench.saved), durationMs: data.durationMs,
        pages: Array.isArray(data.pages) && data.pages.length ? data.pages : PREVIEW_PAGES,
      };
      state.previewBuilding = false;
      state.previewError = null;
      await loadPreviewView();
      const warn = (data.warnings ?? []).length ? ` · ⚠ ${data.warnings.join('；')}` : '';
      const failed = checks.filter((c) => !c.ok);
      setFeedback(failed.length ? 'warn' : 'ok', `✓ 草稿预览已生成（未写入仓库）· ${(data.durationMs / 1000).toFixed(1)}s · ${passed}/${checks.length} 项检查通过${failed.length ? `（未过：${failed.map((c) => c.id).join('、')}）` : ''}${warn} · 右侧可切换页面、昼夜与尺寸`);
    } catch (err) {
      state.previewError = `预览请求失败：${err.message}`;
      setFeedback('error', `✗ ${state.previewError}`);
      renderPreview();
    } finally {
      state.busy = false;
      state.previewBuilding = false;
      renderState();
      renderPreview();
    }
  }

  // ---------------- persist draft / load ----------------

  async function persistDraft() {
    if (!state.workbench || !state.draft) return;
    const check = validateLocal();
    if (!check.ok) return;
    try {
      const res = await fetch('/api/art/draft', { method: 'POST', headers: HEADERS, body: JSON.stringify({ draft: state.draft }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
    } catch (err) {
      setFeedback('warn', `⚠ 草稿未能写入本机草稿存储（仅在此页面有效）：${err.message}`);
    }
  }
  function schedulePersistDraft() {
    if (state.persistTimer) clearTimeout(state.persistTimer);
    state.persistTimer = setTimeout(() => { state.persistTimer = null; void persistDraft(); }, 250);
  }

  function applyWorkbench(data, { initial = false } = {}) {
    state.workbench = data;
    state.draft = clone(data.draft);
    state.loadedOnce = true;
    recomputeDirty();
    state.errors = validateLocal().errors;
    if (initial && state.feedback.tone === 'idle') {
      state.feedback = {
        tone: 'ok',
        text: state.dirty
          ? '已恢复上次未保存的外观草稿；每张卡片的「草稿已改」标出了与磁盘不同的位置。'
          : '外观已读取，与磁盘一致。调整后可先生成真实预览（不写仓库），满意再保存。',
      };
    }
    renderFields();
    renderErrors();
    renderState();
    renderFeedback();
    renderBackups();
    renderInbox();
    renderPreview();
  }

  async function loadWorkbench({ silent = false } = {}) {
    if (state.loading) return;
    state.loading = true;
    if (!silent) renderState();
    try {
      const res = await fetch('/api/art/workbench', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      applyWorkbench(data, { initial: true });
      void restoreLastPreview();
    } catch (err) {
      state.feedback = { tone: 'error', text: `✗ 读取新站外观失败：${err.message}` };
      renderFeedback();
    } finally {
      state.loading = false;
      renderState();
    }
  }

  function onDraftChanged() {
    recomputeDirty();
    state.errors = validateLocal().errors;
    state.previewError = null;
    renderErrors();
    renderState();
    syncFields();
    renderPreview();
    schedulePersistDraft();
  }

  // ---------------- save / restore ----------------

  async function save() {
    if (state.busy || state.loading || !state.workbench) return;
    const check = validateLocal();
    state.errors = check.errors;
    renderErrors();
    if (!check.ok || !state.dirty) { renderState(); return; }
    if (state.persistTimer) { clearTimeout(state.persistTimer); state.persistTimer = null; }
    await persistDraft();
    state.busy = true;
    state.previewBuilding = false;
    state.buildLog = null;
    setFeedback('busy', '正在保存到仓库：写前备份 → 写 hugo.toml / 清单 / 衍生 → 真实 Hugo 构建校验…');
    renderState();
    try {
      const res = await fetch('/api/art/apply', {
        method: 'POST', headers: HEADERS,
        body: JSON.stringify({ version: state.workbench.version, draft: state.draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        if (res.status === 409) {
          setFeedback('error', `✗ 版本冲突：${data.error || '保存版本已过期'}（磁盘当前版本 ${String(data.version || '').slice(0, 12)}…）。草稿保留；请点「重载」后再修改。`);
        } else if (data.build) {
          state.buildLog = `构建失败${data.rolledBack ? '并已自动回滚' : ''}：\n${data.build.log || data.error || ''}`;
          setFeedback('error', `✗ ${data.error || 'Hugo 构建校验失败'}${data.rolledBack ? ' · 已自动回滚全部外观文件' : ''}`);
          await loadWorkbench({ silent: true });
        } else {
          if (Array.isArray(data.details)) state.errors = data.details;
          setFeedback('error', `✗ ${data.error || `保存失败（HTTP ${res.status}）`}`);
          renderErrors();
        }
        return;
      }
      state.buildLog = data.build ? `✓ 构建通过（${data.build.durationMs} ms）\n${data.build.command || ''}` : null;
      const refresh = data.previewRefresh;
      const refreshNote = !refresh ? '' : refresh.skipped ? ` · 公开站预览：${refresh.reason}` : refresh.ok ? ' · 公开站预览已重启' : ` · 公开站预览重启失败：${refresh.error || '未知'}`;
      const savedMsg = `✓ ${data.message || '已保存'} · 备份 ${data.backup?.id ?? '—'}${refreshNote}`;
      if (state.preview) state.preview.saved = true;
      await loadWorkbench({ silent: true });
      state.feedback = { tone: 'ok', text: savedMsg };
      renderFeedback();
      renderPreview();
      document.getElementById('art-refresh')?.click();
      window.ThemePanel?.reloadAfterExternalChange?.();
    } catch (err) {
      setFeedback('error', `✗ 保存请求失败：${err.message}（请点「重载」确认磁盘状态）`);
    } finally {
      state.busy = false;
      renderState();
      renderPreview();
      renderBackups();
    }
  }

  async function restore(id) {
    if (state.busy || state.loading || !state.workbench) return;
    state.busy = true;
    state.previewBuilding = false;
    state.buildLog = null;
    setFeedback('busy', `正在回滚到备份 ${id}：恢复 hugo.toml / 清单 / 衍生文件并运行 Hugo 校验…`);
    renderState();
    renderBackups();
    try {
      const res = await fetch('/api/art/restore', {
        method: 'POST', headers: HEADERS,
        body: JSON.stringify({ version: state.workbench.version, id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        if (data.build) state.buildLog = `回滚后构建校验失败：\n${data.build.log || data.error || ''}`;
        setFeedback('error', `✗ ${data.error || `回滚失败（HTTP ${res.status}）`}${data.rolledBack ? ' · 已恢复到回滚前状态' : ''}`);
        return;
      }
      state.buildLog = data.build ? `✓ 回滚后构建通过（${data.build.durationMs} ms）` : null;
      const okMsg = `✓ ${data.message || '已回滚'} · ${id}`;
      state.preview = null;
      state.previewError = null;
      state.previewTried = true;
      state.previewLoading = false;
      state.shownSrc = null;
      await loadWorkbench({ silent: true });
      state.feedback = { tone: 'ok', text: okMsg };
      renderFeedback();
      renderPreview();
      document.getElementById('art-refresh')?.click();
      window.ThemePanel?.reloadAfterExternalChange?.();
    } catch (err) {
      setFeedback('error', `✗ 回滚请求失败：${err.message}`);
    } finally {
      state.busy = false;
      state.armRestore = null;
      renderState();
      renderBackups();
      renderPreview();
    }
  }

  async function resetDraft() {
    if (state.busy || !state.workbench || !state.dirty) return;
    if (state.persistTimer) { clearTimeout(state.persistTimer); state.persistTimer = null; }
    try {
      const res = await fetch('/api/art/draft/reset', { method: 'POST', headers: HEADERS, body: '{}' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      state.draft = clone(data.draft);
      recomputeDirty();
      state.errors = validateLocal().errors;
      state.previewError = null;
      state.buildLog = null;
      renderFields(); renderErrors(); renderState(); renderInbox(); renderPreview();
      setFeedback('ok', '已放弃未保存改动：草稿恢复为磁盘上已保存的外观。');
    } catch (err) {
      setFeedback('error', `✗ 放弃草稿失败：${err.message}`);
    }
  }

  async function reloadFromDisk() {
    if (state.busy || state.loading) return;
    if (state.dirty && !window.confirm('放弃未保存的外观草稿并重新读取磁盘上的外观？')) return;
    state.buildLog = null;
    state.feedback = { tone: 'idle', text: '正在重新读取外观…' };
    renderFeedback();
    try {
      await fetch('/api/art/draft/reset', { method: 'POST', headers: HEADERS, body: '{}' }).catch(() => {});
      state.preview = null;
      state.previewTried = false;
      state.previewError = null;
      state.previewLoading = false;
      state.shownSrc = null;
      await loadWorkbench();
    } catch { /* loadWorkbench handles feedback */ }
  }

  function renderBackups() {
    const box = $('ia-backups');
    if (!box) return;
    const wb = state.workbench;
    if (!wb) { box.innerHTML = ''; return; }
    const list = wb.backups ?? [];
    if (!list.length) { box.innerHTML = '<p class="hint">还没有外观保存备份。保存一次后会出现在这里。</p>'; return; }
    box.innerHTML = list.map((b) => {
      const armed = state.armRestore === b.id;
      const files = [...(b.addedFiles ?? []), ...(b.overwrittenFiles ?? [])];
      return `<div class="ia-backup" data-status="${esc(b.status)}">
        <div class="ia-backup-main">
          <strong>${esc(fmtTime(b.createdAt))} · ${esc(b.status === 'ok' ? '可回滚' : b.status === 'restored' ? '已回滚' : b.status)}</strong>
          <span class="hint">版本 ${esc(String(b.versionBefore || '').slice(0, 10))}… → ${esc(String(b.versionAfter || '—').slice(0, 10))}… · 衍生文件变动 ${files.length} 个${b.candidateNames?.length ? `（${esc(b.candidateNames.join('、'))}）` : ''}</span>
        </div>
        <button type="button" class="art-btn${armed ? ' primary' : ''}" data-ia-restore="${esc(b.id)}">${armed ? '再点一次确认回滚' : '回滚到此前'}</button>
      </div>`;
    }).join('') + '<p class="hint">回滚会恢复当时的 hugo.toml、艺术清单与衍生文件；版本不一致时拒绝（409）。备份在仓库外的管理状态目录。</p>';
  }

  // ---------------- local candidates (inbox) ----------------

  function renderInbox() {
    const box = $('art-inbox-list');
    if (!box) return;
    const wb = state.workbench;
    if (!wb) { box.innerHTML = ''; return; }
    const list = wb.candidates ?? [];
    if (!list.length) {
      box.innerHTML = '<div class="art-candidate-empty">还没有本地候选。导入一张 PNG / JPEG / WebP（宽 ≥560px）；原图只保存在本机 art-inbox，选用后也只进入草稿。</div>';
      return;
    }
    const slotOptions = wb.slots.map((slot) => `<option value="${esc(slot.key)}">${esc(shortSlotLabel(slot))}（${esc(slot.group)}）</option>`).join('');
    box.innerHTML = list.map((c) => {
      const sizes = c.staged
        ? `<span class="ia-inbox-links">${[560, 840, 1536].map((s) => `<a href="/api/art/candidate/${esc(c.id)}?size=${s}" target="_blank" rel="noopener">${s} 衍生 ↗</a>`).join('')}<a href="${esc(c.previewUrl)}" target="_blank" rel="noopener">原图 ↗</a></span>`
        : '<span class="hint">还没有生成 560/840/1536 衍生；选用后预览 / 保存时会自动生成。</span>';
      const used = SLOT_KEYS.filter((key) => state.draft && state.draft[key] === `cand:${c.id}`).length;
      return `<article class="ia-inbox-item" data-candidate="${esc(c.id)}">
        <a class="ia-inbox-thumb" href="${esc(c.previewUrl)}" target="_blank" rel="noopener" title="新标签打开原图">
          <img src="${esc(c.stagedPreviewUrl || c.previewUrl)}" alt="${esc(c.name)} 候选预览" loading="lazy" decoding="async">
        </a>
        <div class="ia-inbox-body">
          <h4 title="${esc(c.name)}">${esc(c.name)} <span class="art-tag is-candidate">本地候选 · 未公开</span>${used ? ` <span class="art-tag is-ref">草稿用于 ${used} 个槽位</span>` : ''}</h4>
          <p class="hint">${c.width ?? '?'}×${c.height ?? '?'} · ${esc(c.format)} · ${fmtBytes(c.bytes)} · ${fmtTime(c.importedAt)}</p>
          ${sizes}
          ${(c.warnings ?? []).length ? `<p class="hint">⚠ ${esc(c.warnings.join('；'))}</p>` : ''}
          <div class="ia-inbox-actions">
            <label class="ia-inbox-use"><span>用于…</span>
              <select data-cand-slot="${esc(c.id)}" aria-label="把候选 ${esc(c.name)} 选用到外观槽位"><option value="">选择槽位…</option>${slotOptions}</select>
            </label>
            ${c.staged ? '' : `<button type="button" class="art-btn" data-cand-stage="${esc(c.id)}">生成衍生</button>`}
            <button type="button" class="art-btn" data-cand-remove="${esc(c.id)}">移出</button>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('无法读取本地文件'));
      reader.readAsDataURL(file);
    });
  }

  async function importFiles(files) {
    if (state.busy) return;
    const list = Array.from(files || []);
    if (!list.length) return;
    state.busy = true;
    const statusEl = $('art-import-status');
    if (statusEl) statusEl.textContent = `正在导入 ${list.length} 张候选并生成衍生…`;
    renderState();
    const results = [];
    for (const file of list) {
      try {
        if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) throw new Error('只支持 PNG / JPEG / WebP 位图');
        if (file.size > 20 * 1024 * 1024) throw new Error('文件超过 20 MB');
        const dataUrl = await readFileAsDataURL(file);
        const res = await fetch('/api/art/import', {
          method: 'POST', headers: HEADERS,
          body: JSON.stringify({ name: file.name.replace(/\.[A-Za-z0-9]{1,5}$/, ''), dataBase64: dataUrl }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
        const cand = data.candidate;
        const stage = await fetch('/api/art/stage', { method: 'POST', headers: HEADERS, body: JSON.stringify({ id: cand.id }) });
        const sdata = await stage.json().catch(() => ({}));
        results.push({ ok: true, name: cand.name, id: cand.id, staged: stage.ok && sdata.ok !== false, warn: sdata.error || '' });
      } catch (err) {
        results.push({ ok: false, name: file.name, error: err.message });
      }
    }
    state.busy = false;
    const good = results.filter((r) => r.ok);
    const bad = results.filter((r) => !r.ok);
    if (statusEl) {
      statusEl.textContent = good.length
        ? `已导入 ${good.length} 张本地候选${good.some((g) => !g.staged) ? '（部分衍生未生成）' : '并生成 560/840/1536 衍生'}（仅本机）${bad.length ? `；${bad.length} 张失败` : ''}`
        : `导入失败：${bad.map((b) => b.error).join('；')}`;
    }
    await loadWorkbench({ silent: true });
    if (good.length) {
      state.feedback = {
        tone: bad.length ? 'warn' : 'ok',
        text: `${good.length ? `✓ 已导入 ${good.length} 张本地候选（原图仅在本机 art-inbox；衍生已生成）` : ''}${bad.length ? ` · ${bad.length} 张失败：${bad.map((b) => `${b.name}（${b.error}）`).join('；')}` : ''} · 在下方候选卡片里选用到槽位。`,
      };
      renderFeedback();
    }
    const input = $('art-import-file');
    if (input) input.value = '';
    renderState();
  }

  async function candidateAction(ev) {
    const stageBtn = ev.target.closest('[data-cand-stage]');
    if (stageBtn && state.workbench) {
      if (state.busy) return;
      state.busy = true;
      renderState();
      try {
        const res = await fetch('/api/art/stage', { method: 'POST', headers: HEADERS, body: JSON.stringify({ id: stageBtn.dataset.candStage }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
        setFeedback('ok', `✓ 已生成 560 / 840 / 1536 WebP 衍生（保存在本机管理状态目录，未进入 public）${(data.warnings ?? []).length ? ` · ⚠ ${data.warnings.join('；')}` : ''}`);
        await loadWorkbench({ silent: true });
      } catch (err) {
        setFeedback('error', `✗ 生成衍生失败：${err.message}`);
      } finally { state.busy = false; renderState(); }
      return;
    }
    const removeBtn = ev.target.closest('[data-cand-remove]');
    if (removeBtn && state.workbench) {
      const id = removeBtn.dataset.candRemove;
      const c = state.workbench.candidates.find((item) => item.id === id);
      if (!window.confirm(`把候选「${c?.name || id}」从本机 inbox 移除？（原图与已生成衍生会删除；已保存到仓库的衍生不受影响）`)) return;
      state.busy = true; renderState();
      try {
        const res = await fetch('/api/art/candidate/remove', { method: 'POST', headers: HEADERS, body: JSON.stringify({ id }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
        setFeedback('ok', '已移除本地候选（仅本机 inbox / 暂存衍生）');
        await loadWorkbench({ silent: true });
      } catch (err) { setFeedback('error', `✗ 移除候选失败：${err.message}`); }
      finally { state.busy = false; renderState(); }
    }
  }

  // ---------------- events ----------------

  function bind() {
    if (state.initialized) return;
    state.initialized = true;

    $('ia-fields')?.addEventListener('change', (ev) => {
      if (!state.draft) return;
      const palette = ev.target.closest('[data-ia-palette]');
      if (palette) { state.draft.ilPalette = palette.value; onDraftChanged(); return; }
      const contrast = ev.target.closest('[data-ia-contrast]');
      if (contrast) { state.draft.ilContrast = contrast.value; onDraftChanged(); return; }
      const select = ev.target.closest('[data-ia-slot]');
      if (select) { state.draft[select.dataset.iaSlot] = select.value; onDraftChanged(); }
    });

    $('ia-preview')?.addEventListener('click', () => { void requestPreview(); });
    for (const btn of document.querySelectorAll('[data-ia-refresh]')) btn.addEventListener('click', () => { void requestPreview(); });
    $('ia-save')?.addEventListener('click', () => { void save(); });
    $('ia-reset')?.addEventListener('click', () => { void resetDraft(); });
    $('ia-reload')?.addEventListener('click', () => { void reloadFromDisk(); });

    for (const btn of document.querySelectorAll('[data-ia-page]')) {
      btn.addEventListener('click', () => {
        if (!state.preview?.url || state.previewPage === btn.dataset.iaPage) return;
        state.previewPage = btn.dataset.iaPage;
        void loadPreviewView();
      });
    }
    for (const btn of document.querySelectorAll('[data-ia-tone]')) {
      btn.addEventListener('click', () => {
        if (!state.preview?.url || state.previewTone === btn.dataset.iaTone) return;
        state.previewTone = btn.dataset.iaTone;
        void loadPreviewView();
      });
    }
    for (const btn of document.querySelectorAll('[data-ia-device]')) {
      btn.addEventListener('click', () => {
        state.previewDevice = btn.dataset.iaDevice;
        renderPreview();
      });
    }
    $('ia-preview-frame')?.addEventListener('load', onFrameLoad);

    $('ia-backups')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-ia-restore]');
      if (!btn || state.busy || state.loading || !state.workbench) return;
      const id = btn.dataset.iaRestore;
      if (state.armRestore !== id) {
        state.armRestore = id;
        if (state.armTimer) clearTimeout(state.armTimer);
        state.armTimer = setTimeout(() => { state.armRestore = null; renderBackups(); }, 4500);
        renderBackups();
        document.querySelector(`[data-ia-restore="${CSS.escape(id)}"]`)?.focus();
        return;
      }
      if (state.armTimer) clearTimeout(state.armTimer);
      void restore(id);
    });

    $('art-import-file')?.addEventListener('change', (ev) => {
      const files = ev.target.files;
      const nameEl = $('art-import-name');
      if (nameEl && files?.length) nameEl.textContent = `已选：${Array.from(files).map((f) => f.name).join('、')}`;
      void importFiles(files);
    });
    $('art-inbox-list')?.addEventListener('click', (ev) => { void candidateAction(ev); });
    $('art-inbox-list')?.addEventListener('change', (ev) => {
      const sel = ev.target.closest('[data-cand-slot]');
      if (!sel || !state.draft || !state.workbench) return;
      const slotKey = sel.value;
      if (!slotKey) return;
      const id = sel.dataset.candSlot;
      const cand = state.workbench.candidates.find((c) => c.id === id);
      const slot = state.workbench.slots.find((s) => s.key === slotKey);
      if (!slot) return;
      state.draft[slotKey] = `cand:${id}`;
      onDraftChanged();
      void persistDraft();
      setFeedback('ok', `已把候选「${cand?.name || id}」放入「${shortSlotLabel(slot)} · ${slot.group}」的草稿（尚未保存）；刷新预览看效果，满意再保存到仓库。`);
      sel.value = '';
      syncFields();
    });

    $('art-refresh')?.addEventListener('click', () => { if (!state.dirty) void loadWorkbench({ silent: true }); });
  }

  window.ArtWorkbench = {
    init() { bind(); },
    activate() {
      bind();
      if (!state.workbench) void loadWorkbench();
      else if (!state.dirty && !state.busy) void loadWorkbench({ silent: true });
    },
    _state: state,
    _load: loadWorkbench,
  };
})();
