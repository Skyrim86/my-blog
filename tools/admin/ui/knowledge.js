/* ITERLIGHT Studio · 知识确认
   唯一写入口是 tools/knowledge/kb.mjs（经 /api/knowledge/* 的 CLI 包装）。
   这里只做展示与把用户填写的原话、标识送回服务端；不在浏览器里解析笔记或猜确认。 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const kb = { data: null, busy: false, bound: false, candidates: [] };

  async function send(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: method === 'GET' ? undefined : { 'Content-Type': 'application/json', 'X-Admin-Request': '1' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function setAction(text, tone = '') {
    const el = $('kb-action-status');
    if (!el) return;
    el.textContent = text;
    el.dataset.tone = tone;
  }

  function showOutput(title, lines) {
    const box = $('kb-output');
    if (!box) return;
    box.hidden = !lines?.length;
    box.textContent = lines?.length ? `${title}\n${'─'.repeat(Math.min(48, title.length + 8))}\n${lines.join('\n')}` : '';
  }

  function fmtTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value || '');
    try {
      return new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
    } catch {
      return date.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function renderStatus(data) {
    const box = $('kb-status');
    if (!box) return;
    const snap = data.snapshots || {};
    const counts = data.counts || {};
    const primary = [];
    primary.push(data.vaultExists
      ? '<span class="kb-stat is-ok">vault 已连接</span>'
      : '<span class="kb-stat is-warn">未连接 vault</span>');
    primary.push(`<span class="kb-stat">笔记 <b>${Number(counts.notes) || 0}</b> 篇</span>`);
    primary.push(`<span class="kb-stat">候选 <b>${Number(counts.candidates) || 0}</b> 块</span>`);
    primary.push(`<span class="kb-stat">已确认 <b>${Number(counts.confirmed) || 0}</b> 块</span>`);
    if (data.registryError) primary.push(`<span class="kb-stat is-err">登记表校验失败</span>`);
    if (data.errorsTotal) primary.push(`<span class="kb-stat is-warn">${Number(data.errorsTotal)} 个笔记文件未进入候选 · 见下方「环境与诊断」</span>`);
    if (data.truncated) primary.push('<span class="kb-stat is-warn">vault 文件数超过扫描上限，列表已截断</span>');
    box.innerHTML = primary.join('');

    const diag = $('kb-diagnostics');
    if (!diag) return;
    const details = [];
    details.push(data.vaultExists
      ? `<span class="kb-stat">vault <code>${esc(data.vault)}</code> · 来源 ${esc(data.vaultSource || 'default')}</span>`
      : `<span class="kb-stat is-warn">未找到 vault：<code>${esc(data.vault)}</code>。可设置 <code>ADMIN_KB_VAULT</code> 后重启；已确认登记仍可查看 / 撤销。</span>`);
    details.push(`<span class="kb-stat">快照 notebook <b>${snap.notebook ?? '—'}</b> / concepts <b>${snap.concepts ?? '—'}</b></span>`);
    details.push(`<span class="kb-stat">KB_ROOT <code>${esc(data.root)}</code></span>`);
    details.push(`<span class="kb-stat ${data.legacyKbEnabled ? 'is-warn' : 'is-ok'}">旧版直写 ${data.legacyKbEnabled ? '已启用（ADMIN_LEGACY_KB=1）' : '已停用'}</span>`);
    if (data.registryError) details.push(`<span class="kb-stat is-err">registry 校验失败：${esc(data.registryError)}</span>`);
    if (data.errorsTotal) {
      const first = (data.errors || []).slice(0, 3).map((e) => `${e.path}：${e.message}`).join('；');
      details.push(`<span class="kb-stat is-warn">${esc(first)}${data.errorsTotal > 3 ? ' …' : ''}</span>`);
    }
    diag.innerHTML = details.join('');
  }

  function renderCandidates(data) {
    const box = $('kb-candidates');
    if (!box) return;
    kb.candidates = data.candidates || [];
    $('kb-candidate-count').textContent = String(kb.candidates.length);
    if (!data.vaultExists) {
      box.innerHTML = '<div class="kb-empty"><strong>没有连接到笔记 vault</strong><span>候选块只从 Obsidian vault 的原始笔记里读取；确认前不会写入任何 content 或知识数据。</span></div>';
      return;
    }
    if (!kb.candidates.length) {
      const demoNotes = (data.notes || []).filter((note) => note.demo);
      const demoBlocks = demoNotes.reduce((sum, note) => sum + (note.blocks || []).length, 0);
      const demoLine = demoBlocks
        ? `<span class="kb-demo-note">vault 里有 ${demoNotes.length} 篇 demo 笔记（<code>demo: true</code>）共 ${demoBlocks} 个块：demo 只作预览，不参与确认收录。</span>`
        : '';
      box.innerHTML = `<div class="kb-empty"><strong>当前没有待确认的候选块</strong><span>在 vault 的 Study 笔记里写 <code>&gt; [!definition] 标题</code> 等知识点 callout（且不是 demo 笔记）后，点右上角「刷新」。</span>${demoLine}</div>`;
      return;
    }
    const notes = new Map();
    for (const item of data.notes || []) notes.set(item.path, item);
    box.innerHTML = kb.candidates.map((item, index) => {
      const note = notes.get(item.note);
      const meta = note ? [note.subject, note.branch, note.course].filter(Boolean).join(' · ') : '';
      return `
      <article class="kb-cand" data-candidate="${index}">
        <header class="kb-cand-head">
          <span class="kb-kind">${esc(item.kind)}</span>
          <strong class="kb-cand-title">${esc(item.title)}</strong>
          <span class="kb-num">${esc(item.number || '')}${item.hint ? ' · 推测标题，需复核' : ''}</span>
        </header>
        <p class="kb-source">来源：<b>${esc(item.noteTitle)}</b> <code>${esc(item.note)}</code>${meta ? ` · ${esc(meta)}` : ''}${item.demo ? ' · demo' : ''}</p>
        <pre class="kb-body">${esc(item.body)}</pre>
        <details class="kb-confirm">
          <summary>确认收录这个块…</summary>
          <form class="kb-confirm-form" data-candidate="${index}" autocomplete="off">
            <div class="kb-form-row">
              <label>知识标识（稳定 id）<input type="text" name="id" required pattern="[a-z][a-z0-9\\-]{1,59}" maxlength="60" placeholder="如 ar-model、linear-independence" spellcheck="false"></label>
              <label>别名（可选，逗号分隔）<input type="text" name="aliases" maxlength="600" placeholder="如 自回归模型, AR(p)"></label>
            </div>
            <label>你的确认原话（必填）<textarea name="quote" rows="2" required maxlength="1200" placeholder="写下你本人确认收录这条内容的原话；不得代填或留空"></textarea></label>
            <p class="hint">确认会在原笔记的该 callout 前写入 <code>&lt;!-- kb:你的标识 --&gt;</code> 标记，并把确认人、时间与原话记入 <code>data/knowledge-registry.json</code>；<code>kb.mjs confirm</code> 随后自动编译快照。</p>
            <div class="kb-form-actions">
              <button type="submit" class="primary tiny">确认收录</button>
              <span class="hint kb-form-err" role="alert"></span>
            </div>
          </form>
        </details>
      </article>`;
    }).join('');
  }

  function renderConfirmed(data) {
    const box = $('kb-confirmed');
    if (!box) return;
    const list = data.confirmed || [];
    $('kb-confirmed-count').textContent = String(list.length);
    if (!list.length) {
      box.innerHTML = '<div class="kb-empty"><strong>还没有已确认的知识点</strong><span>从左侧候选块开始：填一个稳定标识，写一句你本人的确认原话。</span></div>';
      return;
    }
    box.innerHTML = list.map((entry) => {
      const flags = [];
      if (!entry.noteExists) flags.push('<span class="kb-flag is-bad">笔记不存在</span>');
      else if (!entry.markerFound) flags.push('<span class="kb-flag is-bad">找不到稳定标记（已停用）</span>');
      else flags.push('<span class="kb-flag is-ok">标记生效</span>');
      const aliases = (entry.aliases || []).length
        ? `<div class="kb-aliases">${entry.aliases.map((a) => `<span>${esc(a)}</span>`).join('')}</div>`
        : '<span class="hint">（无别名）</span>';
      const by = entry.confirmed ? `${esc(entry.confirmed.by || '')} · ${esc(fmtTime(entry.confirmed.at))}` : '缺少确认记录';
      return `
      <article class="kb-entry" data-kb-entry="${esc(entry.id)}">
        <header class="kb-entry-head">
          <div>
            <strong class="kb-entry-title">${esc(entry.liveTitle || entry.id)}</strong>
            <code class="kb-entry-id">${esc(entry.id)}</code>
          </div>
          ${flags.join('')}
        </header>
        <p class="kb-source">来源：<code>${esc(entry.note)}</code>${entry.noteTitle ? ` · ${esc(entry.noteTitle)}` : ''}${entry.kind ? ` · ${esc(entry.kind)}` : ''}</p>
        <div class="kb-aliases-row"><span class="kb-label">别名</span>${aliases}</div>
        <blockquote class="kb-quote">${entry.confirmed?.quote ? esc(entry.confirmed.quote) : '（没有确认原话）'}</blockquote>
        <p class="kb-meta">确认人：${by}</p>
        <div class="kb-entry-actions">
          <button type="button" class="ghost tiny" data-kb-remove="${esc(entry.id)}">移除确认…</button>
          <span class="hint">只移除 registry 登记；笔记中的标记保留，重新确认同一 id 可恢复。移除后需 sync 才会更新快照。</span>
        </div>
      </article>`;
    }).join('');
  }

  function render(data) {
    kb.data = data;
    renderStatus(data);
    renderCandidates(data);
    renderConfirmed(data);
  }

  async function loadKnowledge({ quiet = false } = {}) {
    if (kb.busy && !quiet) return;
    if (!quiet) $('kb-status').textContent = '正在读取知识库状态…';
    try {
      const data = await send('GET', '/api/knowledge/overview');
      render(data);
      if (!quiet) setAction('');
    } catch (err) {
      $('kb-status').innerHTML = `<span class="kb-stat is-err">读取失败：${esc(err.message)}</span>`;
      $('kb-candidates').innerHTML = '';
      $('kb-confirmed').innerHTML = '';
    }
  }

  async function confirmCandidate(form) {
    if (kb.busy) return;
    const index = Number(form.dataset.candidate);
    const candidate = kb.candidates[index];
    if (!candidate) return;
    const errBox = form.querySelector('.kb-form-err');
    const id = form.elements.id.value.trim();
    const quote = form.elements.quote.value.trim();
    const aliases = form.elements.aliases.value.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
    if (!/^[a-z][a-z0-9-]{1,59}$/.test(id)) {
      errBox.textContent = '知识标识需小写字母开头，只含小写字母、数字、短横线，长度 2–60。';
      form.elements.id.focus();
      return;
    }
    if (!quote) {
      errBox.textContent = '确认原话必填：请写下你本人确认收录这条内容的原话。';
      form.elements.quote.focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    kb.busy = true;
    button.disabled = true;
    errBox.textContent = '正在调用 kb.mjs confirm…';
    try {
      const result = await send('POST', '/api/knowledge/confirm', { note: candidate.note, id, title: candidate.title, quote, aliases });
      setAction(`已确认 ${id} 并编译快照`, 'ok');
      showOutput(`kb.mjs confirm · ${id}`, [
        `笔记：${candidate.note}`,
        `标题：${candidate.title}`,
        result.result?.entry?.confirmed ? `确认人：${result.result.entry.confirmed.by} · ${fmtTime(result.result.entry.confirmed.at)}` : '',
        result.result?.notes !== undefined ? `快照：${result.result.notes} 篇笔记 / ${result.result.concepts} 个知识点` : '',
        ...(result.result?.warnings || []).map((w) => `! ${w.message}`),
      ].filter(Boolean));
      kb.busy = false;
      await loadKnowledge({ quiet: true });
      window.toast?.(`已确认 ${id}`, 'ok');
    } catch (err) {
      errBox.textContent = err.message;
      kb.busy = false;
      button.disabled = false;
    }
  }

  async function removeEntry(id) {
    if (kb.busy) return;
    if (!window.confirm(`移除「${id}」的确认登记？\n\n只从 data/knowledge-registry.json 移除登记，笔记里的 <!-- kb:${id} --> 标记保留；快照要再点「编译快照（sync）」才会更新。`)) return;
    kb.busy = true;
    try {
      const result = await send('POST', '/api/knowledge/remove', { id });
      setAction(`已移除确认 ${id}（记得 sync）`, 'ok');
      showOutput(`kb.mjs remove · ${id}`, [result.output || result.result?.note || 'registry 已移除']);
      kb.busy = false;
      await loadKnowledge({ quiet: true });
      window.toast?.(`已移除确认 ${id}`, '');
    } catch (err) {
      kb.busy = false;
      setAction(err.message, 'error');
    }
  }

  async function runAction(action) {
    if (kb.busy) return;
    const isSync = action === 'sync';
    if (isSync && !window.confirm('sync 会按已确认的 registry 重新编译 data/notebook.json 与 data/concepts.json（只影响知识库快照，不提交、不推送）。继续吗？')) return;
    kb.busy = true;
    setAction(isSync ? '正在运行 kb.mjs sync…' : '正在运行 kb.mjs check…', '');
    try {
      const result = await send('POST', action === 'sync' ? '/api/knowledge/sync' : '/api/knowledge/check');
      kb.busy = false;
      if (isSync) {
        const r = result.result || {};
        const lines = [
          `快照：${r.notes ?? '—'} 篇笔记 / ${r.concepts ?? '—'} 个知识点`,
          r.changed ? `notebook ${r.changed.notebook ? '已更新' : '未变'} · concepts ${r.changed.concepts ? '已更新' : '未变'}` : '',
          ...(r.warnings || []).map((w) => `! ${w.message}`),
        ].filter(Boolean);
        showOutput('kb.mjs sync', lines.length ? lines : [result.output || '完成']);
        setAction('sync 完成', 'ok');
      } else {
        const r = result.result || {};
        const lines = [
          r.ok ? '✓ 知识库快照与笔记 / registry 一致' : '✗ 知识库校验未通过',
          r.counts ? `生效：${r.counts.notes} 篇笔记 / ${r.counts.concepts} 个知识点` : '',
          ...(r.errors || []).map((e) => `✗ [${e.code || 'KB'}] ${e.message}`),
          ...(r.warnings || []).map((w) => `! [${w.code || 'KB'}] ${w.message}`),
        ].filter(Boolean);
        showOutput('kb.mjs check', lines);
        setAction(result.ok ? 'check 通过' : 'check 发现问题（见下方输出）', result.ok ? 'ok' : 'error');
      }
      await loadKnowledge({ quiet: true });
    } catch (err) {
      kb.busy = false;
      setAction(err.message, 'error');
    }
  }

  function initKnowledge() {
    if (kb.bound) return;
    kb.bound = true;
    $('kb-refresh')?.addEventListener('click', () => { loadKnowledge(); });
    $('kb-sync')?.addEventListener('click', () => { runAction('sync'); });
    $('kb-check')?.addEventListener('click', () => { runAction('check'); });
    $('kb-candidates')?.addEventListener('submit', (ev) => {
      const form = ev.target.closest('form.kb-confirm-form');
      if (!form) return;
      ev.preventDefault();
      confirmCandidate(form);
    });
    $('kb-confirmed')?.addEventListener('click', (ev) => {
      const button = ev.target.closest('button[data-kb-remove]');
      if (button) removeEntry(button.dataset.kbRemove);
    });
    loadKnowledge();
  }

  window.loadKnowledge = loadKnowledge;
  window.initKnowledge = initKnowledge;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initKnowledge, { once: true });
  else initKnowledge();
})();
