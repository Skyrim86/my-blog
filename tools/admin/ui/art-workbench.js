/* ITERLIGHT Studio 2.4 — 「ITERLIGHT 新站外观」工位 + 本地候选 inbox。
   与 art.js（只读清单）互补：
   - 草稿 = 配色 / 对比 / 五个主视觉槽位；可先真实 Hugo 预览（不写仓库），再保存（版本冲突 → 备份 →
     写 hugo.toml / 清单 / 本地衍生 → 真实构建校验 → 失败回滚）；
   - 本地候选原图只在本机管理状态目录（art-inbox）；导入、生成 560/840/1536 WebP 衍生、本机预览；
   - 保存成功后由服务端清掉草稿；备份可回滚（同时移除本次新增的衍生文件）。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const HEADERS = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' };
  const SLOT_KEYS = ['ilHomeDay', 'ilHomeNight', 'ilAboutDay', 'ilAboutNight', 'ilAboutStudy'];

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
    state.dirty = Boolean(state.workbench && state.draft) && JSON.stringify(state.workbench.saved) !== JSON.stringify(state.draft);
  }
  function validateLocal() {
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) return { ok: false, errors: ['尚未读取外观'] };
    const errors = [];
    if (!wb.palettes.some((p) => p.id === d.ilPalette)) errors.push('ilPalette 不在允许范围（spectrum / vermilion / jade）');
    if (!wb.contrasts.some((c) => c.id === d.ilContrast)) errors.push('ilContrast 不在允许范围（standard / high）');
    for (const slot of wb.slots) {
      const value = d[slot.key];
      if (typeof value === 'string' && value.startsWith('cand:')) {
        const id = value.slice(5);
        if (!wb.candidates.some((c) => c.id === id)) errors.push(`${slot.label}：候选 ${id} 不在本地 inbox`);
      } else if (!wb.families.some((f) => f.family === value)) {
        errors.push(`${slot.label}：${value || '（空）'} 不是 560/840/1536 齐全的已发布图族`);
      }
    }
    return { ok: errors.length === 0, errors };
  }
  function renderState() {
    const pill = $('ia-state');
    if (pill) {
      let label = '尚未读取';
      let tone = 'idle';
      if (state.loading) { label = '正在读取外观…'; tone = 'busy'; }
      else if (state.busy) { label = '正在预览 / 保存…'; tone = 'busy'; }
      else if (!state.workbench) { label = '读取失败'; tone = 'error'; }
      else if (state.errors.length) { label = `草稿有 ${state.errors.length} 项问题`; tone = 'error'; }
      else if (state.dirty) { label = '有未保存改动'; tone = 'warn'; }
      else { label = '与磁盘一致'; tone = 'ok'; }
      pill.textContent = label;
      pill.dataset.tone = tone;
    }
    const ready = Boolean(state.workbench) && !state.busy && !state.loading && state.errors.length === 0;
    const preview = $('ia-preview');
    const save = $('ia-save');
    const reset = $('ia-reset');
    const reload = $('ia-reload');
    if (preview) preview.disabled = !ready;
    if (save) save.disabled = !ready || !state.dirty;
    if (reset) reset.disabled = !state.workbench || state.busy || !state.dirty;
    if (reload) reload.disabled = state.busy || state.loading;
  }

  // ---------------- fields rendering ----------------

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
    const fams = wb.families.map((f) => `<option value="${esc(f.family)}" ${f.family === draftValue ? 'selected' : ''}>${esc(f.label || f.family)} · ${esc(f.family)}</option>`).join('');
    const cands = wb.candidates.map((c) => `<option value="cand:${esc(c.id)}" ${`cand:${c.id}` === draftValue ? 'selected' : ''}>候选 · ${esc(c.name)}${c.staged ? '' : '（未生成衍生）'}</option>`).join('');
    return fams + cands;
  }

  function renderFields() {
    const box = $('ia-fields');
    if (!box) return;
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) { box.innerHTML = '<p class="hint">读取外观后显示配色、对比与主视觉槽位。</p>'; return; }
    const paletteHtml = wb.palettes.map((p) => `<label class="ia-option${d.ilPalette === p.id ? ' is-on' : ''}">
        <input type="radio" name="ia-palette" value="${esc(p.id)}" ${d.ilPalette === p.id ? 'checked' : ''} data-ia-palette>
        <span><strong>${esc(p.label)}</strong><small>${esc(p.note)}</small></span></label>`).join('');
    const contrastHtml = wb.contrasts.map((c) => `<label class="ia-option${d.ilContrast === c.id ? ' is-on' : ''}">
        <input type="radio" name="ia-contrast" value="${esc(c.id)}" ${d.ilContrast === c.id ? 'checked' : ''} data-ia-contrast>
        <span><strong>${esc(c.label)}</strong><small>${esc(c.note)}</small></span></label>`).join('');
    const slotsHtml = wb.slots.map((slot) => {
      const value = d[slot.key];
      const saved = wb.saved[slot.key];
      const changed = saved !== value;
      return `<label class="ia-slot">
        <span class="ia-slot-head"><strong>${esc(slot.label)}</strong><code>${esc(slot.key)}</code>
          <span class="ia-slot-saved${changed ? ' is-changed' : ''}">${changed ? '草稿已改 · 已保存 ' : '已保存 '}${esc(saved)}</span></span>
        <span class="ia-slot-row">
          <img class="ia-slot-thumb" id="ia-thumb-${esc(slot.key)}" src="${esc(thumbFor(value))}" alt="" loading="lazy" decoding="async">
          <select data-ia-slot="${esc(slot.key)}" aria-label="${esc(slot.label)}">${optionsFor(slot, value)}</select>
        </span>
        <span class="hint">${esc(slot.hint)} · 模板默认回退 ${esc(slot.fallback)}</span>
      </label>`;
    }).join('');
    box.innerHTML = `
      <fieldset class="ia-group"><legend>配色预设 <code>ilPalette</code></legend><div class="ia-options">${paletteHtml}</div></fieldset>
      <fieldset class="ia-group"><legend>对比 <code>ilContrast</code></legend><div class="ia-options">${contrastHtml}</div></fieldset>
      <fieldset class="ia-group"><legend>主视觉槽位 <code>il*</code>（图族须有 560 / 840 / 1536 三档 WebP）</legend><div class="ia-slots">${slotsHtml}</div></fieldset>`;
  }

  function syncFields() {
    const wb = state.workbench;
    const d = state.draft;
    if (!wb || !d) return;
    for (const radio of document.querySelectorAll('[data-ia-palette]')) {
      const on = radio.value === d.ilPalette;
      radio.checked = on;
      radio.closest('.ia-option')?.classList.toggle('is-on', on);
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
        savedSpan.textContent = `${changed ? '草稿已改 · 已保存 ' : '已保存 '}${wb.saved[slot.key]}`;
        savedSpan.classList.toggle('is-changed', changed);
      }
    }
  }

  // ---------------- preview ----------------

  function showPreview(preview) {
    const wrap = $('ia-preview-wrap');
    const frame = $('ia-preview-frame');
    const link = $('ia-open-preview');
    if (!preview?.url) { if (wrap) wrap.hidden = true; if (link) link.hidden = true; return; }
    if (link) { link.href = preview.url; link.hidden = false; }
    if (wrap) wrap.hidden = false;
    if (frame && frame.getAttribute('src') !== preview.url) frame.setAttribute('src', preview.url);
  }

  async function requestPreview() {
    if (state.busy || !state.workbench) return;
    const check = validateLocal();
    state.errors = check.errors;
    renderErrors();
    if (!check.ok) { renderState(); return; }
    if (state.persistTimer) { clearTimeout(state.persistTimer); state.persistTimer = null; await persistDraft(); }
    state.busy = true;
    state.buildLog = null;
    setFeedback('busy', '正在用草稿构建真实 Hugo 预览（约 3–10 秒，不写入仓库）…');
    renderState();
    try {
      const res = await fetch('/api/art/preview', { method: 'POST', headers: HEADERS, body: JSON.stringify({ draft: state.draft }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        if (Array.isArray(data.details)) state.errors = data.details;
        state.buildLog = data.build?.log || null;
        setFeedback('error', `✗ ${data.error || `预览失败（HTTP ${res.status}）`}${data.build ? ' · 仓库未被改动' : ''}`);
        renderErrors();
        return;
      }
      const checks = Array.isArray(data.checks) ? data.checks : [];
      const passed = checks.filter((c) => c.ok).length;
      state.preview = { url: data.url, buildId: data.buildId, at: Date.now(), checks, draft: clone(state.draft) };
      showPreview(state.preview);
      const warn = (data.warnings ?? []).length ? ` · ⚠ ${data.warnings.join('；')}` : '';
      const failed = checks.filter((c) => !c.ok);
      setFeedback(failed.length ? 'warn' : 'ok', `✓ 草稿预览已生成（未写入仓库）· ${(data.durationMs / 1000).toFixed(1)}s · ${passed}/${checks.length} 项检查通过${failed.length ? `（未过：${failed.map((c) => c.id).join('、')}）` : ''}${warn} · 下方 iframe / 新标签查看真实页面`);
    } catch (err) {
      setFeedback('error', `✗ 预览请求失败：${err.message}`);
    } finally {
      state.busy = false;
      renderState();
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
          ? '已恢复上次未保存的外观草稿；磁盘上的已保存值见每个槽位的「已保存」。'
          : '外观已读取，与磁盘一致。改动后可先「生成真实 Hugo 预览」（不写仓库），满意再保存。',
      };
    }
    renderFields();
    renderErrors();
    renderState();
    renderFeedback();
    renderBackups();
    renderInbox();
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
    renderErrors();
    renderState();
    syncFields();
    renderInbox();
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
    state.buildLog = null;
    setFeedback('busy', '正在保存：写前备份 → 写 hugo.toml / 清单 / 衍生 → 真实 Hugo 构建校验…');
    renderState();
    try {
      const res = await fetch('/api/art/apply', {
        method: 'POST', headers: HEADERS,
        body: JSON.stringify({ version: state.workbench.version, draft: state.draft }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        if (res.status === 409) {
          setFeedback('error', `✗ ${data.error || '版本冲突'}（磁盘当前版本 ${String(data.version || '').slice(0, 12)}…）。草稿保留；请点「重载外观」后再修改。`);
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
      await loadWorkbench({ silent: true });
      state.feedback = { tone: 'ok', text: savedMsg };
      renderFeedback();
      state.preview = state.preview ? { ...state.preview, saved: true } : state.preview;
      document.getElementById('art-refresh')?.click();
      window.ThemePanel?.reloadAfterExternalChange?.();
    } catch (err) {
      setFeedback('error', `✗ 保存请求失败：${err.message}（请点「重载外观」确认磁盘状态）`);
    } finally {
      state.busy = false;
      renderState();
      renderBackups();
    }
  }

  async function restore(id) {
    if (state.busy || state.loading || !state.workbench) return;
    state.busy = true;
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
      await loadWorkbench({ silent: true });
      state.feedback = { tone: 'ok', text: okMsg };
      renderFeedback();
      state.preview = null;
      showPreview(null);
      document.getElementById('art-refresh')?.click();
      window.ThemePanel?.reloadAfterExternalChange?.();
    } catch (err) {
      setFeedback('error', `✗ 回滚请求失败：${err.message}`);
    } finally {
      state.busy = false;
      state.armRestore = null;
      renderState();
      renderBackups();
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
      state.buildLog = null;
      renderFields(); renderErrors(); renderState(); renderInbox();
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
      showPreview(null);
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
      const tone = b.status === 'ok' ? 'ok' : b.rolledBack || b.status === 'restored' ? 'warn' : 'error';
      const files = [...(b.addedFiles ?? []), ...(b.overwrittenFiles ?? [])];
      return `<div class="ia-backup" data-status="${esc(b.status)}">
        <div class="ia-backup-main">
          <strong>${esc(fmtTime(b.createdAt))} · ${esc(b.status)}</strong>
          <span class="hint">版本 ${esc(String(b.versionBefore || '').slice(0, 12))}… → ${esc(String(b.versionAfter || '—').slice(0, 12))}… · 衍生文件变动 ${files.length} 个${b.candidateNames?.length ? `（${esc(b.candidateNames.join('、'))}）` : ''}</span>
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
      box.innerHTML = '<div class="art-candidate-empty">还没有本地候选。用上面的「选择本地图片…」导入一张（PNG / JPEG / WebP，≥560px 宽）。原图只保存在本机管理状态目录。</div>';
      return;
    }
    box.innerHTML = list.map((c) => {
      const slotOptions = wb.slots.map((slot) => `<option value="${esc(slot.key)}">${esc(slot.label)}</option>`).join('');
      const sizes = c.staged
        ? `<span class="ia-inbox-links">${[560, 840, 1536].map((s) => `<a href="/api/art/candidate/${esc(c.id)}?size=${s}" target="_blank" rel="noopener">${s} 衍生 ↗</a>`).join('')}${' '}<a href="${esc(c.previewUrl)}" target="_blank" rel="noopener">原图 ↗</a></span>`
        : '<span class="hint">还没有生成 560/840/1536 衍生；点「生成发布衍生」或选用后预览 / 保存时会自动生成。</span>';
      const used = SLOT_KEYS.filter((key) => state.draft && state.draft[key] === `cand:${c.id}`).length;
      return `<article class="ia-inbox-item" data-candidate="${esc(c.id)}">
        <a class="ia-inbox-thumb" href="${esc(c.previewUrl)}" target="_blank" rel="noopener" title="新标签打开原图">
          <img src="${esc(c.stagedPreviewUrl || c.previewUrl)}" alt="${esc(c.name)} 候选预览" loading="lazy" decoding="async">
        </a>
        <div class="ia-inbox-body">
          <h4>${esc(c.name)} <span class="art-tag is-candidate">本地候选 · 未公开</span>${used ? ` <span class="art-tag is-ref">草稿用于 ${used} 个槽位</span>` : ''}</h4>
          <p class="hint">${c.width ?? '?'}×${c.height ?? '?'} · ${esc(c.format)} · ${fmtBytes(c.bytes)} · <code>${esc(c.family)}</code> · 导入 ${esc(fmtTime(c.importedAt))}</p>
          ${sizes}
          ${(c.warnings ?? []).length ? `<p class="hint">⚠ ${esc(c.warnings.join('；'))}</p>` : ''}
          <div class="ia-inbox-actions">
            ${c.staged ? '' : `<button type="button" class="art-btn" data-cand-stage="${esc(c.id)}">生成发布衍生（560/840/1536）</button>`}
            <label class="ia-inbox-use"><span>选用到槽位…</span>
              <select data-cand-slot="${esc(c.id)}" aria-label="把候选 ${esc(c.name)} 选用到外观槽位"><option value="">选择用途…</option>${slotOptions}</select>
            </label>
            <button type="button" class="art-btn" data-cand-remove="${esc(c.id)}">移出候选</button>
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
        text: `${good.length ? `✓ 已导入 ${good.length} 张本地候选（原图仅在本机 art-inbox；衍生已生成）` : ''}${bad.length ? ` · ${bad.length} 张失败：${bad.map((b) => `${b.name}（${b.error}）`).join('；')}` : ''} · 在槽位下拉中选择「候选 · 名称」试用。`,
      };
      renderFeedback();
    }
    const input = $('art-import-file');
    if (input) input.value = '';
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
    $('ia-save')?.addEventListener('click', () => { void save(); });
    $('ia-reset')?.addEventListener('click', () => { void resetDraft(); });
    $('ia-reload')?.addEventListener('click', () => { void reloadFromDisk(); });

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
      persistDraft();
      setFeedback('ok', `已把候选「${cand?.name || id}」放入「${slot.label}」的草稿（尚未保存）；点「生成真实 Hugo 预览」看效果，再「保存到仓库」。`);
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
