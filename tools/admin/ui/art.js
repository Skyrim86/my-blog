/* ITERLIGHT Studio — 艺术资源只读清单（已发布资产）。
   数据来自 GET /api/art/overview（真实扫描磁盘 + data/art-assets.yaml 人工说明）。
   这里只浏览、筛选、复制、打开预览与核对当前文件哈希；候选导入 / 衍生 / 新站外观槽位 /
   真实预览 / 保存 / 回滚在同面板上方的 art-workbench.js「ITERLIGHT 新站外观」工位。 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const state = {
    data: null,
    loading: false,
    error: null,
    loadedAt: 0,
    query: '',
    category: 'all',
    tone: 'all',
    referencedOnly: false,
    selectedId: null,
    verified: new Map(),
    initialized: false,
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
    return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function setStatus(text, tone = 'idle') {
    const el = $('art-status');
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone;
  }

  async function copyText(text, label) {
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    setStatus(ok ? `已复制${label}` : `复制失败：请手动选择${label}`, ok ? 'ok' : 'warn');
  }

  function filteredAssets() {
    const assets = state.data?.assets ?? [];
    const q = state.query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (state.category !== 'all' && asset.category !== state.category) return false;
      if (state.tone !== 'all' && asset.tone !== state.tone && asset.tone !== 'both') return false;
      if (state.referencedOnly && !asset.referenced) return false;
      if (!q) return true;
      return [asset.title, asset.work, asset.character, asset.path, asset.usage, asset.categoryLabel, asset.toneLabel, asset.source, asset.variants]
        .join(' ').toLowerCase().includes(q);
    });
  }

  function renderBanner() {
    const el = $('art-banner');
    if (!el) return;
    if (state.error && !state.data) {
      el.dataset.tone = 'error';
      el.textContent = `读取艺术资源清单失败：${state.error}`;
      return;
    }
    if (!state.data) {
      el.dataset.tone = 'idle';
      el.textContent = '正在读取艺术资源清单…';
      return;
    }
    const s = state.data.summary;
    el.dataset.tone = 'ok';
    el.innerHTML = `<strong>已发布资产总览</strong> · 已发布 <b>${s.published}</b> 项 · 检出引用 <b>${s.referenced}</b> 项 · 未检出引用 <b>${s.unreferenced}</b> 项 · 清单候选占位 <b>${s.candidates}</b>（${s.candidateGroups} 组） · 替换 / 本地候选 / 预览 / 保存见上方「ITERLIGHT 新站外观」工位`;
  }

  function renderFilters() {
    const data = state.data;
    const catBox = $('art-category-filters');
    const toneBox = $('art-tone-filters');
    if (!catBox || !toneBox) return;
    if (!data) {
      catBox.replaceChildren();
      toneBox.replaceChildren();
      return;
    }
    const s = data.summary;
    const catButtons = [{ id: 'all', label: '全部', count: s.published }, ...s.categories.map((c) => ({ id: c.id, label: c.label, count: c.count }))];
    const toneButtons = [{ id: 'all', label: '全部昼夜', count: s.published }, ...s.tones.map((t) => ({ id: t.id, label: t.label, count: t.count }))];
    catBox.innerHTML = catButtons.map((c) => `<button type="button" class="art-chip" data-art-cat="${esc(c.id)}" aria-pressed="${state.category === c.id}">${esc(c.label)} <b>${c.count}</b></button>`).join('');
    toneBox.innerHTML = toneButtons.map((t) => `<button type="button" class="art-chip" data-art-tone="${esc(t.id)}" aria-pressed="${state.tone === t.id}">${esc(t.label)} <b>${t.count}</b></button>`).join('');
  }

  function syncFilterState() {
    for (const btn of document.querySelectorAll('#art-category-filters [data-art-cat]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.artCat === state.category));
    }
    for (const btn of document.querySelectorAll('#art-tone-filters [data-art-tone]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.artTone === state.tone));
    }
    const ref = $('art-referenced-only');
    if (ref) ref.checked = state.referencedOnly;
  }

  function cardHtml(asset) {
    const selected = asset.id === state.selectedId;
    const dims = asset.width != null && asset.height != null ? `${asset.width}×${asset.height}` : (asset.viewBox ? `viewBox ${asset.viewBox.join(' ')}` : '尺寸未知');
    return `<div class="art-card-wrap" role="listitem">
      <button type="button" class="art-card${selected ? ' is-selected' : ''}" data-art-id="${esc(asset.id)}" aria-pressed="${selected}">
        <span class="art-thumb">
          <img src="${esc(asset.previewUrl)}" alt="" loading="lazy" decoding="async">
          <span class="art-thumb-flag">${asset.referenced ? `引用 ${asset.referenceCount}` : '未检出引用'}</span>
        </span>
        <span class="art-card-body">
          <span class="art-card-title">${esc(asset.title)}</span>
          <span class="art-card-tags"><span class="art-tag">${esc(asset.categoryLabel)}</span><span class="art-tag tone-${esc(asset.tone)}">${esc(asset.toneLabel)}</span></span>
          <span class="art-card-spec">${esc(dims)} · ${fmtBytes(asset.bytes)} · ${esc(asset.format)}</span>
        </span>
      </button>
    </div>`;
  }

  function renderGrid() {
    const grid = $('art-grid');
    const empty = $('art-empty');
    if (!grid || !empty) return;
    if (!state.data) {
      grid.replaceChildren();
      empty.hidden = true;
      return;
    }
    const list = filteredAssets();
    grid.innerHTML = list.map(cardHtml).join('');
    empty.hidden = list.length > 0;
    if (state.selectedId && !list.some((asset) => asset.id === state.selectedId)) {
      // 当前选中项被筛掉时，详情保持原样（仍可查看），不强行改选；只有条目完全不存在时才清空。
      if (!state.data.assets.some((asset) => asset.id === state.selectedId)) state.selectedId = null;
    }
  }

  function renderDetail() {
    const box = $('art-detail');
    if (!box) return;
    const asset = state.data?.assets.find((item) => item.id === state.selectedId);
    if (!asset) {
      box.innerHTML = `<div class="art-detail-empty">${state.data ? '选择左侧任意资产查看真实尺寸、哈希、引用位置与预览。' : '正在等待清单…'}</div>`;
      return;
    }
    const verified = state.verified.get(asset.id);
    const verifyHtml = verified ? `<div class="art-verify ${verified.unchanged ? 'is-ok' : 'is-warn'}" role="status">${verified.unchanged
      ? `✓ 当前文件与清单一致（${fmtTime(verified.checkedAt)} 重新核对哈希/字节/尺寸）`
      : `⚠ 当前文件已变化（${fmtTime(verified.checkedAt)}）：重新计算 SHA-256 ${esc(verified.sha256.slice(0, 16))}…，请刷新清单`}</div>` : '';
    const refs = asset.references.length
      ? `<ol class="art-refs">${asset.references.map((ref) => `<li><code>${esc(ref.file)}:${ref.line}</code><span>${esc(ref.text)}</span></li>`).join('')}</ol>${asset.referenceCount > asset.references.length ? `<p class="hint">仅列出前 ${asset.references.length} 条，共 ${asset.referenceCount} 处。</p>` : ''}`
      : `<p class="art-ref-none">未在 <code>layouts/</code>、<code>assets/</code>、<code>static/</code> 文本与 <code>hugo.toml</code> 中检出直接引用。数据驱动引用（如内容 front matter 的封面字段）不在文本搜索范围，未检出不等于未使用。</p>`;
    const dims = asset.width != null && asset.height != null
      ? `${asset.width} × ${asset.height} px${asset.viewBox ? `（SVG viewBox ${esc(asset.viewBox.join(' '))}）` : ''}`
      : (asset.viewBox ? `viewBox ${esc(asset.viewBox.join(' '))}` : '未能读取');
    const urlRow = asset.url
      ? `<code>${esc(asset.url)}</code>`
      : `<span>Hugo 资源管线（<code>assets/${esc(asset.assetPath ?? '')}</code>，公开 URL 带构建指纹，不在模板里硬编码）</span>`;
    box.innerHTML = `
      <div class="art-detail-head">
        <div>
          <p class="art-detail-kicker">已发布资产 · 只读总览</p>
          <h3 id="art-detail-title">${esc(asset.title)}</h3>
        </div>
        <span class="art-status-flag">已发布 · 公开可用</span>
      </div>
      <a class="art-detail-preview" href="${esc(asset.previewUrl)}" target="_blank" rel="noopener" title="在新标签打开预览">
        <img src="${esc(asset.previewUrl)}" alt="${esc(asset.title)} 预览" decoding="async">
        <span>新标签打开预览 ↗</span>
      </a>
      <div class="art-detail-tags">
        <span class="art-tag">${esc(asset.categoryLabel)}</span>
        <span class="art-tag tone-${esc(asset.tone)}">${esc(asset.toneLabel)}</span>
        <span class="art-tag ${asset.referenced ? 'is-ref' : 'is-unref'}">${asset.referenced ? `检出引用 ${asset.referenceCount} 处` : '未检出引用'}</span>
      </div>
      ${verifyHtml}
      <div class="art-actions">
        <a class="art-btn primary" href="${esc(asset.previewUrl)}" target="_blank" rel="noopener">新标签打开预览 ↗</a>
        <button type="button" class="art-btn" data-art-action="copy-path">复制路径</button>
        <button type="button" class="art-btn" data-art-action="copy-url"${asset.url ? '' : ' disabled title="经 Hugo 资源管线，公开 URL 由构建指纹生成"'}>复制站内 URL</button>
        <button type="button" class="art-btn" data-art-action="copy-sha">复制 SHA-256</button>
        <button type="button" class="art-btn" data-art-action="verify" id="art-verify-btn">校验当前文件</button>
      </div>
      <dl class="art-facts">
        <div><dt>真实路径</dt><dd><code class="art-path">${esc(asset.path)}</code></dd></div>
        <div><dt>公开 URL</dt><dd>${urlRow}</dd></div>
        <div><dt>格式 / 类型</dt><dd>${esc(asset.format)} · <code>${esc(asset.mime)}</code></dd></div>
        <div><dt>实际像素</dt><dd>${dims}</dd></div>
        <div><dt>字节数</dt><dd>${asset.bytes.toLocaleString('en-US')} B（${fmtBytes(asset.bytes)}）</dd></div>
        <div><dt>SHA-256</dt><dd><code class="art-hash">${esc(asset.sha256)}</code></dd></div>
        <div><dt>作品 / 角色</dt><dd>${esc(asset.work || '—')}${asset.character ? ` · ${esc(asset.character)}` : ''}</dd></div>
        <div><dt>衍生规格</dt><dd>${esc(asset.variants || '—')}</dd></div>
        <div><dt>来源</dt><dd>${esc(asset.source || '—')}</dd></div>
        <div><dt>许可</dt><dd>${esc(asset.license || '未登记许可说明')}</dd></div>
        <div><dt>用途</dt><dd>${esc(asset.usage || '—')}</dd></div>
        ${asset.notes ? `<div><dt>说明</dt><dd>${esc(asset.notes)}</dd></div>` : ''}
        <div><dt>清单登记</dt><dd>${asset.manifestListed ? `已登记（${esc(state.data.manifest)}）` : '仅磁盘扫描；尚未登记人工说明'}</dd></div>
      </dl>
      <section class="art-ref-section" aria-labelledby="art-refs-title">
        <h4 id="art-refs-title">引用位置（layouts / assets / static / hugo.toml 只读搜索）</h4>
        ${refs}
      </section>`;
  }

  function renderCandidates() {
    const box = $('art-candidates');
    const note = $('art-candidates-note');
    if (!box) return;
    if (!state.data) { box.replaceChildren(); return; }
    const list = state.data.candidates ?? [];
    if (note) note.textContent = state.data.policy;
    if (!list.length) {
      box.innerHTML = '<div class="art-candidate-empty">当前没有登记候选/参考占位。</div>';
      return;
    }
    box.innerHTML = list.map((group) => `<article class="art-candidate" aria-label="候选占位：${esc(group.label)}">
      <div class="art-candidate-top">
        <span class="art-candidate-lock" aria-hidden="true">◇</span>
        <span class="art-tag is-candidate">仅本地候选</span>
        ${group.count != null ? `<span class="art-candidate-count">${group.count} 项</span>` : '<span class="art-candidate-count">安全占位</span>'}
      </div>
      <h4>${esc(group.label)}</h4>
      <p>${esc(group.note)}</p>
      <div class="art-candidate-foot"><span class="art-tag">${esc(group.categoryLabel)}</span><span class="art-tag tone-${esc(group.tone)}">${esc(group.toneLabel)}</span><span class="art-tag is-unshared">不显示路径 / 缩略图</span></div>
    </article>`).join('');
  }

  function renderAll() {
    renderBanner();
    renderFilters();
    syncFilterState();
    renderGrid();
    renderDetail();
    renderCandidates();
  }

  async function load() {
    if (state.loading) return;
    state.loading = true;
    if (!state.data) renderBanner();
    setStatus('正在扫描已发布资产与引用…');
    try {
      const res = await fetch('/api/art/overview', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      state.data = data;
      state.error = null;
      state.loadedAt = Date.now();
      state.verified.clear();
      if (!state.selectedId || !data.assets.some((asset) => asset.id === state.selectedId)) state.selectedId = data.assets[0]?.id ?? null;
      renderAll();
      setStatus(`清单已更新：${data.summary.published} 项已发布，${data.summary.candidates} 项清单候选占位；只读总览，未写入任何文件。`, 'ok');
    } catch (err) {
      state.error = err.message;
      renderBanner();
      setStatus(`读取失败：${err.message}`, 'error');
    } finally {
      state.loading = false;
    }
  }

  function selectAsset(id) {
    if (!state.data?.assets.some((asset) => asset.id === id)) return;
    state.selectedId = id;
    for (const card of document.querySelectorAll('#art-grid [data-art-id]')) {
      const on = card.dataset.artId === id;
      card.classList.toggle('is-selected', on);
      card.setAttribute('aria-pressed', String(on));
    }
    renderDetail();
  }

  async function verifySelected() {
    const asset = state.data?.assets.find((item) => item.id === state.selectedId);
    if (!asset) return;
    const btn = $('art-verify-btn');
    if (btn) { btn.disabled = true; btn.textContent = '正在重算哈希…'; }
    setStatus(`正在核对 ${asset.path} 的 SHA-256 / 字节 / 像素…`);
    try {
      const res = await fetch('/api/art/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
        body: JSON.stringify({ path: asset.path, sha256: asset.sha256, bytes: asset.bytes, width: asset.width, height: asset.height }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      state.verified.set(asset.id, data);
      renderDetail();
      setStatus(data.unchanged ? `✓ ${asset.title}：文件与清单一致（只读校验，未写入）` : `⚠ ${asset.title}：文件自清单读取后已变化，请刷新清单`, data.unchanged ? 'ok' : 'warn');
      const again = $('art-verify-btn');
      if (again) again.focus();
    } catch (err) {
      setStatus(`校验失败：${err.message}`, 'error');
      renderDetail();
    }
  }

  function bind() {
    if (state.initialized) return;
    state.initialized = true;
    $('art-refresh')?.addEventListener('click', () => { void load(); });
    $('art-search')?.addEventListener('input', (ev) => {
      state.query = ev.target.value;
      renderGrid();
      const count = filteredAssets().length;
      setStatus(`筛选结果：${count} / ${state.data?.assets.length ?? 0} 项`);
    });
    $('art-category-filters')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-art-cat]');
      if (!btn) return;
      state.category = btn.dataset.artCat;
      syncFilterState();
      renderGrid();
      setStatus(`筛选结果：${filteredAssets().length} / ${state.data?.assets.length ?? 0} 项`);
    });
    $('art-tone-filters')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-art-tone]');
      if (!btn) return;
      state.tone = btn.dataset.artTone;
      syncFilterState();
      renderGrid();
      setStatus(`筛选结果：${filteredAssets().length} / ${state.data?.assets.length ?? 0} 项`);
    });
    $('art-referenced-only')?.addEventListener('change', (ev) => {
      state.referencedOnly = ev.target.checked;
      renderGrid();
      setStatus(`筛选结果：${filteredAssets().length} / ${state.data?.assets.length ?? 0} 项`);
    });
    $('art-empty-reset')?.addEventListener('click', () => {
      state.query = '';
      state.category = 'all';
      state.tone = 'all';
      state.referencedOnly = false;
      const search = $('art-search');
      if (search) search.value = '';
      syncFilterState();
      renderGrid();
      setStatus(`已清空筛选：${state.data?.assets.length ?? 0} 项`);
      search?.focus();
    });
    $('art-grid')?.addEventListener('click', (ev) => {
      const card = ev.target.closest('[data-art-id]');
      if (card) selectAsset(card.dataset.artId);
    });
    $('art-detail')?.addEventListener('click', (ev) => {
      const actionBtn = ev.target.closest('[data-art-action]');
      if (!actionBtn) return;
      const asset = state.data?.assets.find((item) => item.id === state.selectedId);
      if (!asset) return;
      const action = actionBtn.dataset.artAction;
      if (action === 'copy-path') void copyText(asset.path, '真实路径');
      else if (action === 'copy-url') { if (asset.url) void copyText(asset.url, '站内 URL'); }
      else if (action === 'copy-sha') void copyText(asset.sha256, 'SHA-256');
      else if (action === 'verify') void verifySelected();
    });
  }

  window.ArtPanel = {
    init() { bind(); },
    activate() {
      bind();
      if (!state.data || Date.now() - state.loadedAt > 15000) void load();
    },
    // 供调试/测试读取（不写文件）
    _state: state,
  };
})();
