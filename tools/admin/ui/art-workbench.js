/* ITERLIGHT Studio 2.6 — 「新站外观」工位。
   一个控制区：配色 / 对比 / 五个主视觉槽位 / 本地候选；右侧是同一份草稿的真实 Hugo 页面预览。
   - 预览来自状态目录里的独立构建（不写仓库），可在首页 / 关于 / 课程 / 搜索之间切换，
     并切换日间 / 夜间与真实设备视口（桌面 1440×900 / 平板 820×1180 / 移动 390×844）。
   - 设备视口用「固定 CSS 宽高的 iframe + transform:scale() 适配容器」实现：iframe 自己的
     布局视口始终是标签标称的宽度，不把 iframe 挤窄后仍叫桌面。可切「适配 / 1:1」，
     并可进入不依赖浏览器 Fullscreen API 的工作区放大预览（保留同一构建与全部选择）。
   - 切页面 / 昼夜 / 设备 / 缩放 / 放大只动 iframe 或缩放容器，不碰草稿、不触发 Hugo 构建。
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
  // 真实目标 CSS 视口（不是浏览器窗口宽度，也不是被容器挤压后的显示宽度）。
  // 断点取自公开站：≤560 手机、561–860/900 平板/窄屏、≥901 桌面导航。
  const DEVICE_PRESETS = [
    { id: 'desktop', label: '桌面', width: 1440, height: 900, note: '桌面版式（≥901px 导航）' },
    { id: 'tablet', label: '平板', width: 820, height: 1180, note: '平板 / 窄屏版式（≤860px 菜单）' },
    { id: 'mobile', label: '移动', width: 390, height: 844, note: '手机版式（≤560px）' },
  ];
  const LEGACY_DEVICE_ALIASES = { narrow: 'mobile' };
  function deviceFor(id) {
    return DEVICE_PRESETS.find((d) => d.id === id) || DEVICE_PRESETS[0];
  }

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
    previewZoom: 'fit',
    previewFocused: false,
    measuredViewport: null,
    viewportScale: null,
    viewportRaf: 0,
    stageObserver: null,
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
    const focusEl = $('ia-focus-feedback');
    if (focusEl) {
      focusEl.dataset.tone = state.feedback.tone;
      focusEl.textContent = state.feedback.text;
    }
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
    // 放大预览里的保存 / 放弃是同一对操作，只做镜像按钮，状态严格跟随主按钮。
    const focusSave = $('ia-focus-save');
    const focusReset = $('ia-focus-reset');
    const focusBack = $('ia-focus-back');
    if (focusSave) { focusSave.disabled = !ok || !state.dirty; focusSave.classList.toggle('is-dirty', ok && state.dirty); }
    if (focusReset) focusReset.disabled = !state.workbench || state.busy || !state.dirty;
    if (focusBack) focusBack.disabled = state.busy;
    for (const btn of document.querySelectorAll('[data-ia-refresh]')) btn.disabled = !ok;
    for (const btn of document.querySelectorAll('[data-ia-page], [data-ia-tone], [data-ia-device]')) btn.disabled = !state.workbench;
    for (const btn of document.querySelectorAll('[data-ia-zoom]')) btn.disabled = !state.preview?.url;
    const focusToggle = $('ia-focus-toggle');
    if (focusToggle) focusToggle.disabled = !state.preview?.url;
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

  // ---------------- real device viewport + enlarged preview ----------------
  // 说明：index.html 与 studio-25.css 由 Studio 视觉工作流维护；这里从 JS 注入视口所需的
  // 新控件与缩放容器（保持既有 id 不变），让工位在旧 DOM 上也可独立工作。样式见 art-theme.css。

  function ensurePreviewChrome() {
    const pane = $('ia-preview-pane');
    if (!pane) return;
    const stage = $('ia-preview-stage');
    const frame = $('ia-preview-frame');
    if (stage && frame && !$('ia-stage-scroll')) {
      const scroll = document.createElement('div');
      scroll.id = 'ia-stage-scroll';
      scroll.className = 'ia-stage-scroll';
      const frameBox = document.createElement('div');
      frameBox.id = 'ia-stage-frame';
      frameBox.className = 'ia-stage-frame';
      const canvas = document.createElement('div');
      canvas.id = 'ia-stage-canvas';
      canvas.className = 'ia-stage-canvas';
      stage.insertBefore(scroll, frame);
      scroll.appendChild(frameBox);
      frameBox.appendChild(canvas);
      canvas.appendChild(frame);
      frame.setAttribute('loading', 'eager');
    }
    const deviceSwitch = $('ia-device-switch');
    if (deviceSwitch) {
      const current = [...deviceSwitch.querySelectorAll('[data-ia-device]')].map((b) => b.dataset.iaDevice).join(',');
      if (current !== DEVICE_PRESETS.map((d) => d.id).join(',')) {
        deviceSwitch.innerHTML = DEVICE_PRESETS.map((d) => `<button type="button" data-ia-device="${d.id}" aria-pressed="${d.id === state.previewDevice}" aria-label="${esc(d.label)}，真实 CSS 视口 ${d.width} × ${d.height} 像素"><span>${esc(d.label)}</span><small>${d.width}</small></button>`).join('');
      }
      deviceSwitch.setAttribute('aria-label', '预览设备（真实 CSS 视口）');
    }
    const tools = pane.querySelector('.ia-preview-tools');
    if (tools && !$('ia-zoom-switch')) {
      const zoom = document.createElement('div');
      zoom.id = 'ia-zoom-switch';
      zoom.className = 'ia-seg ia-zoom-seg';
      zoom.setAttribute('role', 'group');
      zoom.setAttribute('aria-label', '预览缩放方式');
      zoom.innerHTML = '<button type="button" data-ia-zoom="fit" aria-pressed="true" title="等比缩放展示整个设备视口；iframe 的 CSS 布局宽度保持标称值">适配</button><button type="button" data-ia-zoom="actual" aria-pressed="false" title="100% 实际 CSS 像素；容器可滚动查看">1:1</button>';
      const spacer = tools.querySelector('.ia-tools-spacer');
      if (spacer) tools.insertBefore(zoom, spacer); else tools.appendChild(zoom);
    }
    if (tools && !$('ia-focus-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.id = 'ia-focus-toggle';
      toggle.className = 'ia-tool-btn ia-focus-toggle';
      toggle.setAttribute('aria-pressed', 'false');
      toggle.setAttribute('aria-controls', 'ia-preview-pane');
      toggle.textContent = '放大预览 ⤢';
      toggle.title = '在整幅工作区放大查看当前预览；不依赖浏览器全屏，Esc 可返回';
      const open = $('ia-open-preview');
      if (open) tools.insertBefore(toggle, open); else tools.appendChild(toggle);
    }
    if (tools && !$('ia-focus-actions')) {
      const acts = document.createElement('span');
      acts.id = 'ia-focus-actions';
      acts.className = 'ia-focus-actions';
      acts.innerHTML = '<button type="button" id="ia-focus-save" class="art-btn primary" disabled>保存到仓库</button><button type="button" id="ia-focus-reset" class="art-btn" disabled>放弃改动</button><button type="button" id="ia-focus-back" class="art-btn">返回控制台</button>';
      tools.appendChild(acts);
    }
    const head = pane.querySelector('.ia-preview-head');
    if (head && !$('ia-focus-feedback')) {
      const fb = document.createElement('p');
      fb.id = 'ia-focus-feedback';
      fb.className = 'ia-focus-feedback';
      fb.dataset.tone = 'idle';
      fb.setAttribute('role', 'status');
      fb.setAttribute('aria-live', 'polite');
      head.appendChild(fb);
    }
    if (!$('ia-viewport-bar')) {
      const bar = document.createElement('div');
      bar.id = 'ia-viewport-bar';
      bar.className = 'ia-viewport-bar';
      bar.hidden = true;
      bar.innerHTML = '<span class="ia-viewport-device" id="ia-viewport-device"></span><span class="ia-viewport-target" id="ia-viewport-target"></span><span class="ia-viewport-measured" id="ia-viewport-measured" data-tone="idle">等待页面载入后实测 innerWidth…</span><span class="ia-viewport-scale" id="ia-viewport-scale"></span>';
      const status = $('ia-preview-status');
      if (status && status.parentNode) status.parentNode.insertBefore(bar, status.nextSibling);
      else pane.appendChild(bar);
    }
  }

  function applyFocusState() {
    const on = Boolean(state.previewFocused && state.preview?.url);
    const wb = $('art-appearance');
    if (wb) wb.dataset.iaFocus = on ? 'on' : 'off';
    document.body.classList.toggle('ia-focus-active', on);
    for (const el of document.querySelectorAll('#panel-art .ia-head, #panel-art .ia-controls')) el.inert = on;
    const adv = $('art-advanced');
    if (adv) adv.inert = on;
    // 放大是整幅工作区的模态式预览：把侧栏与顶栏一并移出 Tab 顺序（不是浏览器全屏，退出即恢复）。
    for (const el of document.querySelectorAll('.sidebar, .topbar')) el.inert = on;
  }

  function enterFocus() {
    if (!state.preview?.url || state.previewFocused) return;
    state.previewFocused = true;
    applyFocusState();
    renderPreview();
    requestAnimationFrame(() => {
      layoutPreviewStage();
      $('ia-focus-toggle')?.focus();
    });
  }

  function exitFocus({ restoreFocus = true } = {}) {
    if (!state.previewFocused) return;
    state.previewFocused = false;
    applyFocusState();
    renderPreview();
    requestAnimationFrame(() => {
      layoutPreviewStage();
      if (restoreFocus) $('ia-focus-toggle')?.focus();
    });
  }

  function readFrameViewport() {
    const frame = $('ia-preview-frame');
    if (!frame) return null;
    try {
      const win = frame.contentWindow;
      const doc = frame.contentDocument;
      if (!win || !doc || !doc.documentElement) return null;
      // 初始 about:blank 还没有真实站点的 viewport meta：不把它当成「已实测」。
      if (!doc.querySelector('meta[name="viewport"]')) return null;
      const nav = doc.querySelector('.il-nav');
      const menu = doc.querySelector('.il-menu-btn');
      const navVisible = Boolean(nav && win.getComputedStyle(nav).display !== 'none');
      const menuVisible = Boolean(menu && win.getComputedStyle(menu).display !== 'none');
      return {
        innerWidth: win.innerWidth,
        innerHeight: win.innerHeight,
        clientWidth: doc.documentElement.clientWidth,
        max560: win.matchMedia('(max-width: 560px)').matches,
        max860: win.matchMedia('(max-width: 860px)').matches,
        max900: win.matchMedia('(max-width: 900px)').matches,
        min901: win.matchMedia('(min-width: 901px)').matches,
        navVisible,
        menuVisible,
        layout: navVisible ? '桌面导航' : (menuVisible ? '菜单导航' : (win.innerWidth > 860 ? '桌面版式' : '窄屏版式')),
        href: win.location.href,
        theme: doc.documentElement.dataset.theme || '',
        palette: doc.documentElement.getAttribute('data-il-palette') || '',
      };
    } catch {
      return null; // 同源预览本应可读；读不到时只显示目标值，不假装已实测
    }
  }

  function updateViewportBar() {
    const bar = $('ia-viewport-bar');
    if (!bar) return;
    const has = Boolean(state.preview?.url);
    bar.hidden = !has;
    if (!has) return;
    const d = deviceFor(state.previewDevice);
    const dev = $('ia-viewport-device');
    const target = $('ia-viewport-target');
    const measured = $('ia-viewport-measured');
    const scaleEl = $('ia-viewport-scale');
    if (dev) dev.textContent = `${d.label} ${d.width}×${d.height}`;
    if (target) target.textContent = `目标 CSS 视口 ${d.width} × ${d.height} px`;
    if (measured) {
      const m = state.measuredViewport;
      if (!m) {
        measured.dataset.tone = 'idle';
        measured.textContent = '等待页面载入后实测 innerWidth…';
        measured.removeAttribute('title');
      } else {
        const match = m.innerWidth === d.width;
        measured.dataset.tone = match ? 'ok' : 'warn';
        const mq = `≤560 ${m.max560 ? '✓' : '✗'} · ≤860 ${m.max860 ? '✓' : '✗'} · ≤900 ${m.max900 ? '✓' : '✗'} · ≥901 ${m.min901 ? '✓' : '✗'}`;
        measured.textContent = `${match ? '✓' : '⚠'} 实测 innerWidth ${m.innerWidth} × innerHeight ${m.innerHeight} px · ${m.layout} · ${mq}`;
        measured.title = `document.documentElement.clientWidth=${m.clientWidth}px（innerWidth 含滚动条）；页面导航${m.navVisible ? '显示' : '隐藏'}、菜单按钮${m.menuVisible ? '显示' : '隐藏'}。`;
      }
    }
    if (scaleEl) {
      const pct = state.viewportScale == null ? '—' : `${Math.round(state.viewportScale * 100)}%`;
      scaleEl.textContent = state.previewZoom === 'actual'
        ? '1:1 实际 CSS 像素 · 可滚动'
        : `适配缩放 ${pct} · iframe CSS 视口不变`;
    }
  }

  // 关键：iframe 的布局宽度/高度永远是目标设备 CSS 像素；只对独立的缩放画布做 transform:scale()。
  // 缩放系数由预览区可用宽高实时计算（适配模式完整展示整个设备视口；1:1 模式由外层滚动）。
  function layoutPreviewStage() {
    const stage = $('ia-preview-stage');
    const scroll = $('ia-stage-scroll');
    const frameBox = $('ia-stage-frame');
    const canvas = $('ia-stage-canvas');
    const frame = $('ia-preview-frame');
    if (!stage || !scroll || !frameBox || !canvas || !frame) return;
    const d = deviceFor(state.previewDevice);
    frame.style.width = `${d.width}px`;
    frame.style.height = `${d.height}px`;
    frame.style.maxWidth = 'none';
    frame.style.maxHeight = 'none';
    canvas.style.width = `${d.width}px`;
    canvas.style.height = `${d.height}px`;
    stage.dataset.device = d.id;
    stage.dataset.zoom = state.previewZoom;
    frameBox.dataset.device = d.id;
    if (!state.preview?.url) { state.viewportScale = null; updateViewportBar(); return; }
    // 预览区不可见（或聚焦模式布局切换的瞬间）时保持上次比例，等 ResizeObserver 再算。
    if (scroll.clientWidth < 40 || scroll.clientHeight < 40) return;
    const cs = getComputedStyle(scroll);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const availW = Math.max(80, scroll.clientWidth - padX);
    const availH = Math.max(80, scroll.clientHeight - padY);
    let scale = 1;
    if (state.previewZoom !== 'actual') scale = Math.min(1, availW / d.width, availH / d.height);
    scale = Math.max(0.15, Math.floor(scale * 1000) / 1000);
    const shownW = Math.max(1, Math.floor(d.width * scale));
    const shownH = Math.max(1, Math.floor(d.height * scale));
    canvas.style.transform = `scale(${scale})`;
    frameBox.style.width = `${shownW}px`;
    frameBox.style.height = `${shownH}px`;
    state.viewportScale = scale;
    stage.dataset.scale = String(scale);
    if (state.shownSrc && frame.getAttribute('src') === state.shownSrc) {
      const m = readFrameViewport();
      if (m) state.measuredViewport = m;
    }
    updateViewportBar();
    // 改 iframe 的 CSS 宽高后，媒体查询 / innerWidth 在下一帧才保证刷新；再读一次并把结果写回状态栏。
    if (state.viewportRaf) cancelAnimationFrame(state.viewportRaf);
    state.viewportRaf = requestAnimationFrame(() => {
      state.viewportRaf = 0;
      if (!state.preview?.url || !state.shownSrc) return;
      if (frame.getAttribute('src') !== state.shownSrc) return;
      const m = readFrameViewport();
      if (m) { state.measuredViewport = m; updateViewportBar(); }
    });
  }

  function setPreviewDevice(raw) {
    const id = LEGACY_DEVICE_ALIASES[raw] || raw;
    if (!DEVICE_PRESETS.some((d) => d.id === id) || state.previewDevice === id) return;
    state.previewDevice = id;
    state.measuredViewport = null;
    renderPreview();
  }

  function setPreviewZoom(zoom) {
    if (!['fit', 'actual'].includes(zoom) || state.previewZoom === zoom) return;
    state.previewZoom = zoom;
    renderPreview();
  }

  function viewLabel() {
    const d = deviceFor(state.previewDevice);
    return `${pageLabel(state.previewPage)} · ${state.previewTone === 'dark' ? '夜间' : '日间'} · ${d.label} ${d.width}`;
  }

  function previewStatus() {
    if (state.previewBuilding) return { badge: '正在构建…', tone: 'busy', text: '正在用草稿构建真实 Hugo 预览（约 3–10 秒，不写入仓库）…' };
    if (!state.preview?.url) {
      if (state.previewError) return { badge: '预览不可用', tone: 'error', text: state.previewError };
      return { badge: '未生成', tone: 'idle', text: '还没有生成真实页面预览。选好外观后点「生成草稿预览」。' };
    }
    const stale = !sameConfig(state.preview.draft, state.draft);
    if (state.previewError) return { badge: '刷新失败', tone: 'error', text: `刷新预览失败：${state.previewError}（上次预览仍在，可修正后重试）` };
    if (state.previewLoading) return { badge: '正在载入…', tone: 'busy', text: `正在载入真实页面：${viewLabel()}` };
    if (stale) return { badge: '预览已过期', tone: 'warn', text: '当前草稿已改动，预览仍是上次构建。点「刷新预览」查看最新草稿。' };
    if (state.preview.saved || sameConfig(state.preview.draft, state.workbench?.saved)) {
      return { badge: '已保存版本', tone: 'ok', text: `已保存版本的真实 Hugo 渲染 · ${viewLabel()}` };
    }
    return { badge: '未保存草稿', tone: 'warn', text: `未保存草稿的真实 Hugo 预览 · 独立构建，未写入仓库 · ${viewLabel()}` };
  }

  function renderPreview() {
    if (!$('ia-preview-badge')) return;
    ensurePreviewChrome();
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
    if (!has && state.previewFocused) state.previewFocused = false;
    applyFocusState();
    badge.textContent = info.badge;
    badge.dataset.tone = info.tone;
    status.dataset.tone = info.tone === 'idle' ? '' : info.tone;
    status.textContent = info.text;
    markPressed('data-ia-page', state.previewPage);
    markPressed('data-ia-tone', state.previewTone);
    markPressed('data-ia-device', state.previewDevice);
    markPressed('data-ia-zoom', state.previewZoom);
    const device = deviceFor(state.previewDevice);
    if (stage) {
      stage.dataset.device = device.id;
      stage.dataset.zoom = state.previewZoom;
    }
    const focusToggle = $('ia-focus-toggle');
    if (focusToggle) {
      focusToggle.hidden = !has;
      focusToggle.disabled = !has;
      focusToggle.setAttribute('aria-pressed', String(state.previewFocused));
      focusToggle.textContent = state.previewFocused ? '退出放大 ⤡' : '放大预览 ⤢';
    }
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
      if (frame) frame.title = `${title.textContent}：${pageLabel(state.previewPage)} ${state.previewTone === 'dark' ? '夜间' : '日间'} · ${device.label}真实 CSS 视口 ${device.width}×${device.height}`;
      const checks = state.preview.checks || [];
      const passed = checks.filter((c) => c.ok).length;
      if (meta) meta.textContent = `${state.preview.durationMs ? `构建 ${(state.preview.durationMs / 1000).toFixed(1)}s · ` : ''}${checks.length ? `${passed}/${checks.length} 项检查` : '真实 Hugo 构建'}`;
    } else {
      title.textContent = '真实页面预览';
      if (frame) frame.removeAttribute('title-extra');
      if (meta) meta.textContent = '本地预览 · 127.0.0.1';
    }
    // 预览区从隐藏变为可见 / 切换设备 / 进入或退出放大之后，重新按实际可用空间计算缩放。
    layoutPreviewStage();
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
        state.measuredViewport = null;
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
      state.measuredViewport = null;
      state.previewError = '预览页面已失效（旧构建可能已被清理）。请点「刷新预览」重新生成草稿预览。';
      setFeedback('warn', `⚠ ${state.previewError}`);
      renderPreview();
      renderState();
      return;
    }
    state.previewLoading = false;
    state.previewError = null;
    // 在放大预览里点过 iframe 内部后，Esc 也应返回工位（键盘事件留在 iframe 文档内，不会冒泡到外层）。
    try {
      doc.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && state.previewFocused) { ev.preventDefault(); exitFocus(); }
      });
    } catch { /* 只影响放大模式的额外返回方式，读不到文档时仍可用按钮返回 */ }
    // 页面确实载入后，记录 iframe 自己的 CSS 视口与媒体查询结果（不是容器宽度）。
    const measured = readFrameViewport();
    if (measured) state.measuredViewport = measured;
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
      state.measuredViewport = null;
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
    ensurePreviewChrome();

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

    // 预览区用事件委托：设备按钮 / 缩放按钮由本脚本注入，页面与昼夜按钮也可能被视觉层重新排布。
    $('ia-preview-pane')?.addEventListener('click', (ev) => {
      const target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      const deviceBtn = target.closest('[data-ia-device]');
      if (deviceBtn) { setPreviewDevice(deviceBtn.dataset.iaDevice); return; }
      const zoomBtn = target.closest('[data-ia-zoom]');
      if (zoomBtn) { setPreviewZoom(zoomBtn.dataset.iaZoom); return; }
      if (target.closest('#ia-focus-toggle') || target.closest('#ia-focus-back')) {
        if (state.previewFocused) exitFocus(); else enterFocus();
        return;
      }
      if (target.closest('#ia-focus-save')) { void save(); return; }
      if (target.closest('#ia-focus-reset')) { void resetDraft(); return; }
      const pageBtn = target.closest('[data-ia-page]');
      if (pageBtn) {
        if (!state.preview?.url || state.previewPage === pageBtn.dataset.iaPage) return;
        state.previewPage = pageBtn.dataset.iaPage;
        void loadPreviewView();
        return;
      }
      const toneBtn = target.closest('[data-ia-tone]');
      if (toneBtn) {
        if (!state.preview?.url || state.previewTone === toneBtn.dataset.iaTone) return;
        state.previewTone = toneBtn.dataset.iaTone;
        void loadPreviewView();
      }
    });
    $('ia-preview-frame')?.addEventListener('load', onFrameLoad);
    window.addEventListener('resize', () => { layoutPreviewStage(); });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && state.previewFocused) { ev.preventDefault(); exitFocus(); }
    });
    window.addEventListener('hashchange', () => {
      if (state.previewFocused) exitFocus({ restoreFocus: false });
    });
    if (typeof ResizeObserver !== 'undefined' && !state.stageObserver) {
      state.stageObserver = new ResizeObserver(() => { layoutPreviewStage(); });
      const scroll = $('ia-stage-scroll');
      if (scroll) state.stageObserver.observe(scroll);
    }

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
    _layout: layoutPreviewStage,
  };
})();
