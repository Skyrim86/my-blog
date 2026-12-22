/* ITERLIGHT Studio — 主题面板。
   只编辑 hugo.toml [params.appearance] 内已存在的高频参数（defaultPreset、presets 的
   name/light/dark/position/maskLight/maskDark）。CSS 令牌、站点默认明暗与模板角色选择只读。
   保存/回滚走 /api/theme/save 与 /api/theme/restore：服务端负责版本冲突、白名单、备份、
   原子写入、真实 Hugo 构建校验与失败自动回滚。前端只做即时草稿校验与反馈。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const POSITION_PART = /^(left|center|right|top|bottom|\d{1,3}%)$/;
  const NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._·:：\-—&()（）]*$/u;

  const state = {
    overview: null,
    baseline: null,
    draft: null,
    dirty: false,
    errors: [],
    feedback: { tone: 'idle', text: '正在读取当前配置…' },
    loading: false,
    saving: false,
    initialized: false,
    viewMode: 'light',
    buildLog: null,
    armRestore: null,
    armTimer: null,
    previewFrameKey: null,
  };

  function fmtTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso ?? '');
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function shortHash(value) {
    return typeof value === 'string' ? `${value.slice(0, 12)}…` : '—';
  }

  function canonicalPreset(preset) {
    return {
      id: preset.id,
      name: typeof preset.name === 'string' ? preset.name.trim() : preset.name,
      light: preset.light,
      dark: preset.dark,
      position: typeof preset.position === 'string' ? preset.position.trim().replace(/\s+/g, ' ') : preset.position,
      maskLight: Array.isArray(preset.maskLight) ? preset.maskLight.map((n) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(3)) : n)) : preset.maskLight,
      maskDark: Array.isArray(preset.maskDark) ? preset.maskDark.map((n) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(3)) : n)) : preset.maskDark,
    };
  }

  function canonical(settings) {
    return {
      defaultPreset: settings.defaultPreset,
      presets: (settings.presets ?? []).map(canonicalPreset),
    };
  }

  function allowedAssetValues() {
    return (state.overview?.assetChoices ?? []).filter((choice) => choice.exists).map((choice) => choice.value);
  }

  function validateMask(mask, label, errors) {
    if (!Array.isArray(mask) || mask.length !== 3) {
      errors.push(`${label} 必须是 3 个数值（顶、中、底三档不透明度）`);
      return;
    }
    mask.forEach((n, index) => {
      if (typeof n !== 'number' || !Number.isFinite(n)) errors.push(`${label}[${index}] 必须是数值`);
      else if (n < 0 || n > 1) errors.push(`${label}[${index}] 超出 0–1 范围（当前 ${n}）`);
      else if (Math.abs(n * 1000 - Math.round(n * 1000)) > 1e-9) errors.push(`${label}[${index}] 最多 3 位小数（当前 ${n}）`);
    });
  }

  function validateDraft() {
    const errors = [];
    const draft = state.draft;
    const overview = state.overview;
    if (!draft || !overview) return { ok: false, errors: ['尚未读取配置'], settings: null };
    const ids = overview.settings.presets.map((preset) => preset.id);
    if (!ids.includes(draft.defaultPreset)) errors.push(`defaultPreset 必须是已存在的预设：${ids.join(' / ')}`);
    const assets = allowedAssetValues();
    draft.presets.forEach((preset, index) => {
      const prefix = `presets[${preset.id || index}]`;
      const name = typeof preset.name === 'string' ? preset.name.trim() : '';
      if (name.length < 1 || name.length > 40) errors.push(`${prefix}.name 长度必须在 1–40 之间`);
      else if (!NAME_RE.test(name)) errors.push(`${prefix}.name 含有不允许的字符（只允许文字、数字、空格与常见标点）`);
      for (const key of ['light', 'dark']) {
        if (!assets.includes(preset[key])) errors.push(`${prefix}.${key} 必须是已存在且被预设使用的壁纸资产`);
      }
      const tokens = typeof preset.position === 'string' ? preset.position.trim().split(/\s+/).filter(Boolean) : [];
      let posOk = tokens.length === 2;
      if (posOk) {
        tokens.forEach((token, i) => {
          if (!POSITION_PART.test(token)) posOk = false;
          else if ((i === 0 && (token === 'top' || token === 'bottom')) || (i === 1 && (token === 'left' || token === 'right'))) posOk = false;
          else {
            const pct = /^(\d{1,3})%$/.exec(token);
            if (pct && Number(pct[1]) > 100) posOk = false;
          }
        });
      }
      if (!posOk) errors.push(`${prefix}.position 必须是两个分量（水平 垂直），如 72% center；百分比 0–100`);
      validateMask(preset.maskLight, `${prefix}.maskLight`, errors);
      validateMask(preset.maskDark, `${prefix}.maskDark`, errors);
    });
    return { ok: errors.length === 0, errors: [...new Set(errors)], settings: errors.length === 0 ? canonical(draft) : null };
  }

  function recomputeDirty() {
    if (!state.overview || !state.baseline || !state.draft) { state.dirty = false; return; }
    state.dirty = JSON.stringify(canonical(state.draft)) !== JSON.stringify(canonical(state.baseline));
  }

  function setFeedback(tone, text) {
    state.feedback = { tone, text };
    renderFeedback();
  }

  // ---------------- 渲染：状态 / 错误 / 反馈 ----------------

  function renderFeedback() {
    const el = $('theme-save-feedback');
    if (!el) return;
    el.dataset.tone = state.feedback.tone;
    el.textContent = state.feedback.text;
    const logWrap = $('theme-build-log-wrap');
    const log = $('theme-build-log');
    if (state.buildLog) {
      logWrap.hidden = false;
      log.textContent = state.buildLog;
    } else if (logWrap) {
      logWrap.hidden = true;
    }
  }

  function renderErrors() {
    const box = $('theme-errors');
    if (!box) return;
    const list = state.errors;
    box.hidden = list.length === 0;
    if (!list.length) { box.replaceChildren(); return; }
    box.innerHTML = `<strong>校验未通过（${list.length} 项）</strong><ul>${list.map((msg) => `<li>${esc(msg)}</li>`).join('')}</ul>`;
  }

  function renderSaveState() {
    const pill = $('theme-save-state');
    const version = $('theme-version');
    const saveBtn = $('theme-save');
    const resetBtn = $('theme-reset');
    const overview = state.overview;
    if (version) {
      version.textContent = overview ? `hugo.toml · ${shortHash(overview.version)}` : '';
      version.title = overview ? `整文件 SHA-256：${overview.version}` : '';
    }
    let label = '尚未读取';
    let tone = 'idle';
    if (state.loading) { label = '正在读取配置…'; tone = 'busy'; }
    else if (state.saving) { label = '正在保存并运行 Hugo 校验…'; tone = 'busy'; }
    else if (!overview) { label = '读取失败'; tone = 'error'; }
    else if (state.errors.length) { label = `有 ${state.errors.length} 项校验错误`; tone = 'error'; }
    else if (state.dirty) { label = '有未保存改动'; tone = 'warn'; }
    else { label = '与磁盘一致'; tone = 'ok'; }
    if (pill) { pill.textContent = label; pill.dataset.tone = tone; }
    if (saveBtn) {
      saveBtn.disabled = !overview || state.loading || state.saving || !state.dirty || state.errors.length > 0;
      saveBtn.textContent = state.saving ? '正在保存并校验构建…' : '保存主题并校验构建';
    }
    if (resetBtn) resetBtn.disabled = !overview || state.loading || state.saving || !state.dirty;
  }

  // ---------------- 渲染：预设 / 表单 ----------------

  function choiceLabel(value) {
    const found = (state.overview?.assetChoices ?? []).find((choice) => choice.value === value);
    return found ? `${found.label} · ${found.value}` : value;
  }

  function choicePreviewUrl(value) {
    const found = (state.overview?.assetChoices ?? []).find((choice) => choice.value === value);
    return found?.previewUrl ?? '';
  }

  function renderPresets() {
    const box = $('theme-presets');
    if (!box) return;
    const draft = state.draft;
    if (!draft) { box.innerHTML = '<p class="hint">读取配置后显示预设。</p>'; return; }
    box.innerHTML = draft.presets.map((preset) => {
      const checked = draft.defaultPreset === preset.id;
      const lightUrl = choicePreviewUrl(preset.light);
      const darkUrl = choicePreviewUrl(preset.dark);
      return `<label class="theme-preset-option${checked ? ' is-selected' : ''}">
        <input type="radio" name="theme-default-preset" value="${esc(preset.id)}" ${checked ? 'checked' : ''} data-theme-default-preset>
        <span class="theme-preset-option-body">
          <span class="theme-preset-option-name">${esc(preset.name || preset.id)} <small>${esc(preset.id)}</small></span>
          <span class="theme-preset-thumbs">
            <span class="theme-preset-thumb theme-preset-thumb--day" style="background-image:url('${esc(lightUrl)}')"><i>日</i></span>
            <span class="theme-preset-thumb theme-preset-thumb--night" style="background-image:url('${esc(darkUrl)}')"><i>夜</i></span>
          </span>
          <span class="theme-preset-option-note">${checked ? '当前默认预设（defaultPreset）' : '点击设为默认预设'}</span>
        </span>
      </label>`;
    }).join('');
  }

  function maskInputs(presetIndex, key, values, legendLabel) {
    const cells = [0, 1, 2].map((i) => {
      const value = Array.isArray(values) && values[i] != null ? values[i] : '';
      return `<label class="theme-mask-cell"><span>${['顶', '中', '底'][i]}</span><input type="number" inputmode="decimal" step="0.01" min="0" max="1" value="${esc(value)}" data-theme-field="presets.${presetIndex}.${key}.${i}" aria-label="${esc(legendLabel)} ${['顶', '中', '底'][i]}档（0–1）"></label>`;
    }).join('');
    return `<div class="theme-mask-row"><span class="theme-field-label">${esc(legendLabel)}</span><div class="theme-mask-cells">${cells}</div></div>`;
  }

  function renderFields() {
    const box = $('theme-preset-fields');
    if (!box) return;
    const overview = state.overview;
    const draft = state.draft;
    if (!overview || !draft) { box.innerHTML = ''; return; }
    const choices = overview.assetChoices;
    box.innerHTML = draft.presets.map((preset, index) => {
      const assetOptions = (current) => choices.map((choice) => `<option value="${esc(choice.value)}" ${choice.value === current ? 'selected' : ''} ${choice.exists ? '' : 'disabled'}>${esc(choice.label)} · ${esc(choice.value)}${choice.exists ? '' : '（文件不存在）'}</option>`).join('');
      return `<fieldset class="theme-preset-fieldset">
        <legend>预设 <code>${esc(preset.id)}</code> · id 不可改</legend>
        <div class="theme-field-grid">
          <label class="theme-field"><span>显示名称 <small>name</small></span><input type="text" maxlength="40" value="${esc(preset.name ?? '')}" data-theme-field="presets.${index}.name" autocomplete="off"></label>
          <label class="theme-field"><span>取景位置 <small>position</small></span><input type="text" value="${esc(preset.position ?? '')}" data-theme-field="presets.${index}.position" placeholder="72% center" autocomplete="off" spellcheck="false"></label>
          <label class="theme-field"><span>日间壁纸 <small>light</small></span><select data-theme-field="presets.${index}.light">${assetOptions(preset.light)}</select></label>
          <label class="theme-field"><span>夜间壁纸 <small>dark</small></span><select data-theme-field="presets.${index}.dark">${assetOptions(preset.dark)}</select></label>
        </div>
        <div class="theme-mask-block">
          ${maskInputs(index, 'maskLight', preset.maskLight, '日间蒙版 maskLight')}
          ${maskInputs(index, 'maskDark', preset.maskDark, '夜间蒙版 maskDark')}
        </div>
      </fieldset>`;
    }).join('');
  }

  function syncPresetSelection() {
    const draft = state.draft;
    if (!draft) return;
    for (const label of document.querySelectorAll('#theme-presets .theme-preset-option')) {
      const radio = label.querySelector('input[type="radio"]');
      const on = Boolean(radio && radio.checked);
      label.classList.toggle('is-selected', on);
      const note = label.querySelector('.theme-preset-option-note');
      if (note) note.textContent = on ? '当前默认预设（defaultPreset）' : '点击设为默认预设';
    }
  }

  // ---------------- 渲染：实时预览示意 ----------------

  function cssRgb(hex, alpha) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  function tokenValue(name, fallback) {
    const items = state.overview?.tokens?.groups?.flatMap((group) => group.items) ?? [];
    const found = items.find((item) => item.name === name);
    return found ?? { light: fallback, dark: fallback };
  }

  function clamp01(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
  }

  function renderSample() {
    const box = $('theme-sample');
    if (!box) return;
    const draft = state.draft;
    if (!draft) { box.innerHTML = '<div class="theme-sample-empty">读取主题配置后显示实时预览。</div>'; return; }
    const preset = draft.presets.find((item) => item.id === draft.defaultPreset) ?? draft.presets[0];
    if (!preset) { box.innerHTML = '<div class="theme-sample-empty">没有可用预设。</div>'; return; }
    const isDark = state.viewMode === 'dark';
    const baseHex = isDark ? '#0B0822' : '#F4F0E7';
    const paper = tokenValue('--il-paper', baseHex);
    const ink = tokenValue('--il-ink', isDark ? '#F8F2E9' : '#101118');
    const muted = tokenValue('--il-muted', isDark ? '#BBB3D4' : '#5C566B');
    const accent = tokenValue('--il-blue', '#1F3BFF');
    const seal = tokenValue('--il-pink', '#FF3F83');
    const bg = isDark ? paper.dark : paper.light;
    const fg = isDark ? ink.dark : ink.light;
    const sub = isDark ? muted.dark : muted.light;
    const acc = isDark ? accent.dark : accent.light;
    const pink = isDark ? seal.dark : seal.light;
    const wallpaperValue = isDark ? preset.dark : preset.light;
    const wallpaperUrl = choicePreviewUrl(wallpaperValue);
    const masks = isDark ? preset.maskDark : preset.maskLight;
    const m1 = clamp01(masks?.[0], isDark ? 0.54 : 0.46);
    const m2 = clamp01(masks?.[1], isDark ? 0.70 : 0.60);
    const m3 = clamp01(masks?.[2], isDark ? 0.84 : 0.76);
    const veil = `linear-gradient(180deg, ${cssRgb(baseHex, m1)} 0%, ${cssRgb(baseHex, m2)} 52%, ${cssRgb(baseHex, m3)} 100%)`;
    const position = typeof preset.position === 'string' && preset.position.trim() ? preset.position.trim() : 'center 30%';
    const bgStyle = wallpaperUrl ? `background-image:${veil},url('${wallpaperUrl}')` : `background-image:${veil}`;
    box.innerHTML = `<div class="theme-sample-stage${isDark ? ' is-dark' : ''}" style="${bgStyle};background-position:${esc(position)};color:${esc(fg)}">
      <div class="theme-sample-top">
        <span class="theme-sample-brand"><i style="background:${esc(acc)}"></i><i style="background:${esc(pink)}"></i> ITERLIGHT</span>
        <span class="theme-sample-chip">${isDark ? '夜间' : '日间'} · ${esc(preset.name || preset.id)}</span>
      </div>
      <div class="theme-sample-hero">
        <p class="theme-sample-kicker" style="color:${esc(acc)}">行间学社 · 思辨与工坊</p>
        <h4>把复杂的东西，<br>讲得清楚一点。</h4>
        <p style="color:${esc(sub)}">回归分析读本、学习手记与数学建模工坊。当前为按表单草稿即时渲染的示意图。</p>
        <span class="theme-sample-cta" style="background:${esc(acc)}">开始阅读 →</span>
      </div>
      <div class="theme-sample-foot"><span>壁纸 ${esc(wallpaperValue)}</span><span>position ${esc(position)}</span><span>蒙版 ${[m1, m2, m3].map((n) => n.toFixed(2)).join(' / ')}</span></div>
    </div>`;
    const note = $('theme-sample-note');
    if (note) {
      const exists = (state.overview?.assetChoices ?? []).some((choice) => choice.value === wallpaperValue && choice.exists);
      note.textContent = `按当前表单值渲染的壁纸/取景/蒙版示意（${isDark ? '夜间' : '日间'}档${exists ? '' : '；壁纸文件缺失'}）。只示意首屏观感，真实整站效果见「公开站预览」。`;
    }
  }

  // ---------------- 渲染：令牌 / 角色作品 ----------------

  function renderTokens() {
    const box = $('theme-tokens');
    if (!box) return;
    const tokens = state.overview?.tokens;
    if (!tokens) { box.innerHTML = ''; return; }
    if (!tokens.groups?.length) {
      box.innerHTML = `<p class="hint">${esc((tokens.warnings ?? ['没有可展示的令牌']).join('；'))}</p>`;
      return;
    }
    box.innerHTML = tokens.groups.map((group) => `<div class="theme-token-group">
      <h4>${esc(group.label)}</h4>
      <div class="theme-token-grid">${group.items.map((item) => `<div class="theme-token">
        <span class="theme-token-swatch" title="左：日间；右：夜间"><i style="background:${esc(item.light)}"></i><i style="background:${esc(item.dark)}"></i></span>
        <span class="theme-token-name"><code>${esc(item.name)}</code><small>${esc(item.light)} · ${esc(item.dark)}${item.valid ? '' : ' · 非 hex'}</small></span>
      </div>`).join('')}</div>
    </div>`).join('') + `<p class="hint">${esc(tokens.notes ?? '')}</p>`;
  }

  function renderRoleSlot(label, slots) {
    const list = Array.isArray(slots) ? slots.slice().sort((a, b) => (b.title.match(/(\d{3,4})/)?.[1] ?? 0) - (a.title.match(/(\d{3,4})/)?.[1] ?? 0)) : [];
    if (!list.length) return `<div class="theme-role-slot"><span class="theme-role-slot-label">${esc(label)}</span><span class="hint">未扫描到引用</span></div>`;
    const main = list[0];
    const first = list.find((item) => /1122|1536/.test(item.title) || /1122|1536/.test(item.file)) ?? main;
    const title = main.work || main.title;
    return `<div class="theme-role-slot">
      <a class="theme-role-thumb" href="${esc(first.previewUrl)}" target="_blank" rel="noopener" title="新标签打开原图预览">
        <img src="${esc(first.previewUrl)}" alt="${esc(first.title)}" loading="lazy" decoding="async">
      </a>
      <div class="theme-role-copy">
        <span class="theme-role-slot-label">${esc(label)}</span>
        <strong>${esc(title)}</strong>
        <span class="hint">${esc(main.character || '—')} · ${list.length} 个尺寸档</span>
        <span class="theme-role-files">${list.map((item) => `<span>${esc(item.title)}</span>`).join('')}</span>
      </div>
    </div>`;
  }

  function renderRoles() {
    const box = $('theme-roles');
    if (!box) return;
    const roles = state.overview?.roles;
    if (!roles) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="theme-role-group"><h4>主页 hero</h4>
        ${renderRoleSlot('日间', roles.home?.day)}${renderRoleSlot('夜间', roles.home?.night)}
      </div>
      <div class="theme-role-group"><h4>关于页双联</h4>
        ${renderRoleSlot('日间', roles.about?.day)}${renderRoleSlot('夜间', roles.about?.night)}
      </div>
      <p class="hint">${esc(roles.note ?? '')} <span>来源：${esc((roles.sources ?? []).join('、'))}</span></p>`;
  }

  // ---------------- 渲染：公开站预览 / 备份 ----------------

  function previewState() {
    const o = state.overview;
    if (!o) return { label: '预览状态未知', tone: 'idle', href: null, reason: '尚未读取配置' };
    const p = o.preview ?? {};
    if (!p.enabled) return { label: '预览未启用', tone: 'idle', href: null, reason: '本次启动未启用 Hugo 预览（--no-preview）；保存仍会做真实 Hugo 构建校验。' };
    if (p.ready && p.href) return { label: `预览就绪 :${p.port}`, tone: 'ok', href: p.href, reason: '' };
    if (p.running) return { label: '预览启动中…', tone: 'busy', href: null, reason: 'Hugo 预览正在启动；稍后点「刷新预览」。' };
    return { label: '预览未运行', tone: 'warn', href: null, reason: `Hugo 预览当前未运行${p.error ? `：${p.error}` : ''}；可在管理页顶部点「重启预览」，保存仍会做独立构建校验。` };
  }

  function setPreviewFrame(href, forceReload = false) {
    const box = $('theme-site-preview');
    if (!box) return;
    if (!href) {
      const ps = previewState();
      state.previewFrameKey = null;
      box.innerHTML = `<div class="theme-preview-fallback"><strong>${esc(ps.label)}</strong><span>${esc(ps.reason)}</span></div>`;
      return;
    }
    const key = forceReload ? `${href}|${Date.now()}` : href;
    let frame = box.querySelector('iframe');
    if (!frame) {
      box.innerHTML = `<iframe title="公开站实时预览" loading="lazy"></iframe><div class="theme-preview-foot"><span>真实预览</span><code>${esc(href)}</code></div>`;
      frame = box.querySelector('iframe');
      state.previewFrameKey = null;
    }
    if (state.previewFrameKey !== key) {
      frame.src = forceReload ? `${href}${href.includes('?') ? '&' : '?'}_theme=${Date.now()}` : href;
      state.previewFrameKey = key;
      const code = box.querySelector('.theme-preview-foot code');
      if (code) code.textContent = href;
    }
  }

  // 保存/回滚期间服务端会重启 Hugo 预览：先把旧 iframe 摘下，避免它对着正在重启的端口刷连接错误。
  function parkPreviewFrame(text = '公开站预览刷新中…') {
    const box = $('theme-site-preview');
    if (!box) return;
    state.previewFrameKey = null;
    box.innerHTML = `<div class="theme-preview-parking"><strong>${esc(text)}</strong><span>保存/回滚期间会短暂重启 Hugo 预览，完成后自动重载真实整站。</span></div>`;
  }

  function renderPreview({ forceReload = false } = {}) {
    const ps = previewState();
    const pill = $('theme-preview-state');
    if (pill) { pill.textContent = ps.label; pill.dataset.tone = ps.tone; }
    const open = $('theme-open-site');
    if (open) {
      if (ps.href) {
        open.hidden = false;
        open.href = ps.href;
        open.removeAttribute('aria-disabled');
        open.classList.remove('is-disabled');
        open.title = `新标签打开公开站预览：${ps.href}`;
      } else {
        open.hidden = false;
        open.removeAttribute('href');
        open.setAttribute('aria-disabled', 'true');
        open.classList.add('is-disabled');
        open.title = ps.reason;
      }
    }
    setPreviewFrame(ps.href, forceReload);
  }

  function backupStatus(meta) {
    if (meta.status === 'rolled-back') return { label: '构建失败 · 已自动回滚', tone: 'warn' };
    if (meta.status === 'ok') return { label: '已保存且构建通过', tone: 'ok' };
    if (meta.status === 'error') return { label: '保存异常', tone: 'error' };
    return { label: '未完成', tone: 'warn' };
  }

  function renderBackups() {
    const box = $('theme-backups');
    if (!box) return;
    const list = state.overview?.backups ?? [];
    if (!list.length) {
      box.innerHTML = '<div class="theme-backup-empty"><strong>还没有主题备份</strong><span>首次保存或回滚前会在本机管理状态目录（仓库外）写入 hugo.toml 备份。</span></div>';
      return;
    }
    box.innerHTML = list.map((meta) => {
      const st = backupStatus(meta);
      const kind = meta.kind === 'restore' ? '回滚前备份' : '保存前备份';
      const armed = state.armRestore === meta.id;
      return `<div class="theme-backup-row">
        <div class="theme-backup-main">
          <span class="theme-backup-time">${esc(fmtTime(meta.createdAt))}</span>
          <span class="theme-tag ${st.tone}">${esc(st.label)}</span>
          <span class="theme-backup-meta">${kind} · ${esc(shortHash(meta.versionBefore))} → ${esc(shortHash(meta.versionAfter))}${meta.bytes ? ` · ${meta.bytes} B` : ''}</span>
        </div>
        <button type="button" class="ghost tiny${armed ? ' danger armed' : ''}" data-theme-restore="${esc(meta.id)}" ${state.saving || state.loading ? 'disabled' : ''}>${armed ? '再点一次确认回滚' : '回滚到此备份'}</button>
      </div>`;
    }).join('') + '<p class="hint">回滚会按所选备份的完整 hugo.toml 内容重新走「版本检查 → 白名单校验 → 写前备份 → 真实 Hugo 构建校验」，失败自动恢复当前文件。</p>';
  }

  // ---------------- 总渲染 ----------------

  function renderAll(options = {}) {
    renderPresets();
    renderFields();
    renderSample();
    renderTokens();
    renderRoles();
    renderPreview(options);
    renderBackups();
    renderErrors();
    renderSaveState();
    renderFeedback();
  }

  // ---------------- 数据加载 ----------------

  function applyOverview(data, { feedback = null } = {}) {
    state.overview = data;
    state.baseline = clone(data.settings);
    state.draft = clone(data.settings);
    state.dirty = false;
    state.errors = [];
    state.buildLog = null;
    state.previewFrameKey = null;
    state.armRestore = null;
    if (feedback) state.feedback = feedback;
    else {
      const notes = [];
      if (data.warnings?.length) notes.push(`注意：${data.warnings[0]}`);
      state.feedback = {
        tone: 'idle',
        text: `已读取当前配置（hugo.toml ${shortHash(data.version)}）。修改后点「保存主题并校验构建」：服务端会写前备份、校验版本与白名单，并用真实 Hugo 构建验证；失败自动回滚。${notes.length ? ` ${notes.join('；')}` : ''}`,
      };
    }
    state.loading = false;
    renderAll();
  }

  async function loadOverview() {
    if (state.loading || state.saving) return;
    state.loading = true;
    state.errors = [];
    renderSaveState();
    try {
      const res = await fetch('/api/theme/overview', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      applyOverview(data);
    } catch (err) {
      state.loading = false;
      state.overview = null;
      state.draft = null;
      state.baseline = null;
      state.feedback = { tone: 'error', text: `读取主题配置失败：${err.message}` };
      state.errors = [];
      renderAll();
    }
  }

  // 失败/回滚后只刷新侧栏状态（备份、预览、版本），保留用户草稿。
  async function refreshSideState() {
    try {
      const res = await fetch('/api/theme/overview', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) return;
      if (!state.overview) return;
      const versionChanged = data.version !== state.overview.version;
      state.overview.backups = data.backups;
      state.overview.preview = data.preview;
      state.overview.warnings = data.warnings;
      if (versionChanged) {
        state.overview.version = data.version;
        state.overview.tokens = data.tokens;
        state.overview.roles = data.roles;
        if (!state.dirty) {
          state.overview.settings = data.settings;
          state.overview.assetChoices = data.assetChoices;
          state.baseline = clone(data.settings);
          state.draft = clone(data.settings);
          renderFields();
        }
      }
      renderBackups();
      renderPreview();
      renderSaveState();
    } catch { /* 侧栏刷新失败不影响当前反馈 */ }
  }

  // ---------------- 草稿输入 ----------------

  function setFieldFromPath(path, rawValue, isNumber, input) {
    const parts = String(path).split('.');
    if (parts[0] !== 'presets' || parts.length < 3) return;
    const index = Number(parts[1]);
    const preset = state.draft?.presets?.[index];
    if (!preset) return;
    const key = parts[2];
    let value = rawValue;
    if (isNumber) {
      value = rawValue === '' ? NaN : Number(rawValue);
      if (Number.isNaN(value)) {
        // NaN 不能进 JSON：保留在 DOM 里的非法输入，由 errors 阻止保存；草稿里记为 null。
        value = null;
      }
    }
    if (key === 'maskLight' || key === 'maskDark') {
      const slot = Number(parts[3]);
      if (!Array.isArray(preset[key])) preset[key] = [null, null, null];
      preset[key][slot] = value;
    } else {
      preset[key] = value;
    }
    if (input) {
      const valid = !state.errors.some((msg) => msg.includes(`presets[${preset.id}]`) || msg.includes(`presets[${index}]`));
      input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    }
  }

  function onDraftMutated() {
    recomputeDirty();
    const result = validateDraft();
    state.errors = result.errors;
    renderErrors();
    renderSaveState();
    renderSample();
  }

  // ---------------- 保存 / 回滚 ----------------

  function describePreviewRefresh(result) {
    const refresh = result.previewRefresh;
    if (!refresh) return '';
    if (refresh.skipped) return ` · 预览：${refresh.reason}`;
    if (refresh.ok) return ` · 预览已重启${refresh.url ? `（${refresh.url}）` : ''}`;
    return ` · 预览重启失败：${refresh.error || '未知原因'}（保存本身已通过构建校验）`;
  }

  function adoptSaveSuccess(data) {
    const old = state.overview;
    const next = clone(old);
    next.version = data.version;
    next.settings = clone(data.settings);
    next.backups = data.backups ?? old.backups;
    next.preview = data.preview ?? old.preview;
    if (data.previewRefresh?.ok && data.previewRefresh.url) {
      next.preview = { ...(data.preview ?? old.preview), enabled: true, running: true, ready: true, port: data.previewRefresh.port ?? data.preview?.port ?? old.preview?.port, href: data.previewRefresh.url };
    } else if (data.previewRefresh?.attempted && !data.previewRefresh.ok) {
      next.preview = { ...(data.preview ?? old.preview), ...(data.previewRefresh.preview ?? {}) , href: data.previewRefresh.url ?? null };
    }
    state.overview = next;
    state.baseline = clone(next.settings);
    state.draft = clone(next.settings);
    state.dirty = false;
    state.errors = [];
    state.buildLog = data.build ? `✓ 构建通过（${data.build.durationMs} ms）\n${data.build.command}` : null;
    state.feedback = {
      tone: 'ok',
      text: `✓ ${data.message} · 构建 ${((data.build?.durationMs ?? 0) / 1000).toFixed(1)}s · 备份 ${data.backup?.id ?? '—'}${describePreviewRefresh(data)}`,
    };
    const forcePreview = Boolean(data.previewRefresh?.attempted && data.previewRefresh?.ok);
    state.loading = false;
    state.saving = false;
    renderAll({ forceReload: forcePreview });
    const saveBtn = $('theme-save');
    saveBtn?.focus();
  }

  async function handleSaveError(data, status) {
    const detail = Array.isArray(data.details) && data.details.length ? `（${data.details.slice(0, 3).join('；')}）` : '';
    if (status === 409) {
      setFeedback('error', `✗ ${data.error || '版本冲突'}${data.version ? `（磁盘当前版本 ${shortHash(data.version)}）` : ''}。你的草稿没有写入；请先点「重载配置」，再重新修改保存。`);
      state.buildLog = null;
      renderFeedback();
    } else if (status === 422 || data.build) {
      const build = data.build;
      state.buildLog = build ? `构建失败${data.rolledBack ? '并已自动回滚' : ''}：\n${build.log || data.error || ''}` : null;
      state.feedback = {
        tone: 'error',
        text: `✗ ${data.error || 'Hugo 构建校验失败'}${data.rolledBack ? ' · 已自动回滚 hugo.toml，未留下半写配置' : ''}${detail}`,
      };
      renderFeedback();
      await refreshSideState();
    } else {
      if (data.code === 'THEME_VALIDATION' && Array.isArray(data.details)) state.errors = data.details;
      state.buildLog = null;
      setFeedback('error', `✗ ${data.error || `保存失败（HTTP ${status}）`}${detail}`);
      renderErrors();
      renderPreview({ forceReload: true });
    }
    renderSaveState();
    renderBackups();
  }

  async function save() {
    if (state.saving || state.loading || !state.overview) return;
    const result = validateDraft();
    state.errors = result.errors;
    renderErrors();
    if (!result.ok || !state.dirty) { renderSaveState(); return; }
    state.saving = true;
    state.armRestore = null;
    parkPreviewFrame('正在保存并校验构建…');
    state.feedback = { tone: 'busy', text: '正在备份、写入 hugo.toml 并运行真实 Hugo 构建校验…（约 2–10 秒）' };
    state.buildLog = null;
    renderSaveState();
    renderBackups();
    renderFeedback();
    try {
      const res = await fetch('/api/theme/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
        body: JSON.stringify({ version: state.overview.version, settings: result.settings }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        state.saving = false;
        await handleSaveError(data, res.status);
        return;
      }
      adoptSaveSuccess(data);
      window.toast?.(`主题已保存并校验通过${data.backup?.id ? `（备份 ${data.backup.id}）` : ''}`, 'ok');
    } catch (err) {
      state.saving = false;
      state.feedback = { tone: 'error', text: `✗ 保存请求失败：${err.message}（若网络中断，请先点「重载配置」确认磁盘状态）` };
      state.buildLog = null;
      renderPreview({ forceReload: true });
    } finally {
      state.saving = false;
      renderSaveState();
      renderBackups();
      renderFeedback();
    }
  }

  async function restore(id) {
    if (state.saving || state.loading || !state.overview) return;
    state.saving = true;
    state.armRestore = null;
    parkPreviewFrame('正在回滚并校验构建…');
    if (state.armTimer) clearTimeout(state.armTimer);
    state.feedback = { tone: 'busy', text: `正在校验备份 ${id}、写入并运行真实 Hugo 构建校验…` };
    state.buildLog = null;
    renderSaveState();
    renderBackups();
    renderFeedback();
    try {
      const res = await fetch('/api/theme/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
        body: JSON.stringify({ id, version: state.overview.version }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        state.saving = false;
        await handleSaveError(data, res.status);
        return;
      }
      adoptSaveSuccess(data);
      window.toast?.(`已回滚到备份 ${id} 并通过构建校验`, 'ok');
    } catch (err) {
      state.saving = false;
      state.feedback = { tone: 'error', text: `✗ 回滚请求失败：${err.message}（请先点「重载配置」确认磁盘状态）` };
      renderPreview({ forceReload: true });
    } finally {
      state.saving = false;
      renderSaveState();
      renderBackups();
      renderFeedback();
    }
  }

  function resetDraft() {
    if (!state.overview || state.saving) return;
    state.draft = clone(state.baseline);
    state.dirty = false;
    state.errors = [];
    state.buildLog = null;
    state.feedback = { tone: 'idle', text: '已放弃未保存改动，表单恢复到磁盘上的当前配置。' };
    renderAll({ forceReload: false });
  }

  function reloadConfig() {
    if (state.loading || state.saving) return;
    if (state.dirty && !window.confirm('放弃未保存的主题改动并重新读取 hugo.toml？')) return;
    void loadOverview();
  }

  // ---------------- 事件绑定 ----------------

  function bind() {
    if (state.initialized) return;
    state.initialized = true;
    state.viewMode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

    $('theme-reload')?.addEventListener('click', reloadConfig);
    $('theme-save')?.addEventListener('click', () => { void save(); });
    $('theme-reset')?.addEventListener('click', resetDraft);
    $('theme-backups-refresh')?.addEventListener('click', () => { void refreshSideState(); });

    $('theme-presets')?.addEventListener('change', (ev) => {
      const radio = ev.target.closest('input[data-theme-default-preset]');
      if (!radio || !state.draft) return;
      state.draft.defaultPreset = radio.value;
      syncPresetSelection();
      onDraftMutated();
    });

    const onFieldEvent = (ev) => {
      const target = ev.target.closest('[data-theme-field]');
      if (!target || !state.draft) return;
      const isNumber = target.type === 'number';
      setFieldFromPath(target.dataset.themeField, target.value, isNumber, target);
      onDraftMutated();
    };
    $('theme-preset-fields')?.addEventListener('input', onFieldEvent);
    $('theme-preset-fields')?.addEventListener('change', onFieldEvent);

    $('theme-go-art')?.addEventListener('click', () => {
      if (typeof window.activateTab === 'function') window.activateTab('art');
      else location.hash = '#art';
    });

    $('theme-sample')?.parentElement?.querySelectorAll('[data-theme-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewMode = btn.dataset.themeView === 'dark' ? 'dark' : 'light';
        for (const other of document.querySelectorAll('[data-theme-view]')) {
          const on = other === btn;
          other.classList.toggle('active', on);
          other.setAttribute('aria-pressed', String(on));
        }
        renderSample();
      });
    });

    $('theme-reload-preview')?.addEventListener('click', () => {
      const ps = previewState();
      if (!ps.href) {
        setFeedback('idle', ps.reason);
        return;
      }
      setPreviewFrame(ps.href, true);
      setFeedback(state.feedback.tone === 'error' ? state.feedback.tone : 'idle', `${state.feedback.text}\n预览 iframe 已重新载入。`);
    });

    $('theme-backups')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-theme-restore]');
      if (!btn || state.saving || state.loading) return;
      const id = btn.dataset.themeRestore;
      if (state.armRestore !== id) {
        state.armRestore = id;
        if (state.armTimer) clearTimeout(state.armTimer);
        state.armTimer = setTimeout(() => {
          state.armRestore = null;
          renderBackups();
        }, 4500);
        renderBackups();
        const fresh = document.querySelector(`[data-theme-restore="${CSS.escape(id)}"]`);
        fresh?.focus();
        return;
      }
      if (state.armTimer) clearTimeout(state.armTimer);
      void restore(id);
    });
  }

  window.ThemePanel = {
    init() { bind(); },
    activate() {
      bind();
      if (!state.overview) void loadOverview();
      else if (!state.dirty) void loadOverview();
      else void refreshSideState();
    },
    // 艺术资源面板保存 / 回滚会改 hugo.toml：主题面板未打开过则等 activate；未脏则整页重读，
    // 已脏则只刷新侧栏状态（绝不覆盖用户未保存的主题表单）。
    reloadAfterExternalChange() {
      if (!state.overview || state.saving || state.loading) return;
      if (!state.dirty) void loadOverview();
      else void refreshSideState();
    },
    _state: state,
  };
})();
