/* 行间 · 校勘台 — 按文件的带版本浏览器暂存、对比与保存后预览计划。
   纯函数 + localStorage 适配；浏览器挂到 window.XingjianStaging，Node 测试走 CommonJS 默认导入。
   只写浏览器本地；**从不写磁盘**。写入磁盘仍走 PUT /api/content/file（带 version，409 由服务端判定）。 */
(function (root, factory) {
  if (typeof module === 'object' && module && module.exports) module.exports = factory();
  else root.XingjianStaging = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGE_KEY = 'admin-stage-v2';
  const LEGACY_KEY = 'admin-drafts';
  const STAGE_MAX_CHARS = 400 * 1024;
  const COVER_KEYS = ['image', 'alt', 'caption'];

  function isObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  }

  function cloneValue(v) {
    if (v == null) return v;
    try {
      return JSON.parse(JSON.stringify(v));
    } catch {
      return v;
    }
  }

  // 字段比较用「界面看到的等价」：true 与 'true'、数字 1 与 '1'、数组顺序与成员都归一。
  function comparable(v) {
    if (v == null) return '';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (Array.isArray(v)) return JSON.stringify(v.map((x) => String(x)));
    if (typeof v === 'object') {
      try {
        return JSON.stringify(v);
      } catch {
        return String(v);
      }
    }
    return String(v);
  }

  function sameValue(a, b) {
    return comparable(a) === comparable(b);
  }

  function valuesEqual(a, b) {
    const left = isObject(a) ? a : {};
    const right = isObject(b) ? b : {};
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    for (const k of keys) if (!sameValue(left[k], right[k])) return false;
    return true;
  }

  function asMap(value) {
    if (value instanceof Map) return new Map(value);
    if (isObject(value)) return new Map(Object.entries(value));
    return new Map();
  }

  function snapshotOf(pending) {
    const values = Object.assign({}, isObject(pending?.values) ? pending.values : {});
    for (const [k, v] of asMap(pending?.changed)) values[k] = v;
    const cover = Object.assign({}, isObject(pending?.cover) ? pending.cover : {});
    for (const [k, v] of asMap(pending?.coverChanged)) cover[k] = v;
    return { values, cover, body: typeof pending?.body === 'string' ? pending.body : '' };
  }

  function isPendingDirty(pending) {
    if (!pending) return false;
    const bodyDirty = typeof pending.bodyDirty === 'boolean'
      ? pending.bodyDirty
      : (typeof pending.body === 'string' && pending.body !== (pending.bodyOriginal ?? ''));
    return asMap(pending.changed).size > 0 || asMap(pending.coverChanged).size > 0 || bodyDirty;
  }

  // 生成一条按文件、带 baseVersion 的暂存记录。values/cover/body 都是「恢复后编辑器里应有什么」。
  function buildStageEntry(pending, { now = Date.now(), maxChars = STAGE_MAX_CHARS, savedAt = null } = {}) {
    const local = snapshotOf(pending);
    const bodyChanged = typeof pending.bodyDirty === 'boolean'
      ? pending.bodyDirty
      : local.body !== (pending.bodyOriginal ?? '');
    const bodyFits = local.body.length <= maxChars;
    return {
      path: pending.path,
      baseVersion: pending.version ?? null,
      savedAt: savedAt ?? now,
      updatedAt: now,
      legacy: false,
      bodyChanged,
      bodyOmitted: !bodyFits,
      base: {
        values: cloneValue(isObject(pending.values) ? pending.values : {}),
        cover: cloneValue(isObject(pending.cover) ? pending.cover : {}),
        body: typeof pending.bodyOriginal === 'string' ? pending.bodyOriginal : '',
      },
      local: {
        values: cloneValue(local.values),
        cover: cloneValue(local.cover),
        body: bodyFits ? local.body : null,
      },
    };
  }

  // 两边快照的字段 / 封面 / 正文差异；local.body 为 null 表示正文超过上限未暂存。
  function diffSnapshots(disk, local, { fieldKeys = null } = {}) {
    const dv = isObject(disk?.values) ? disk.values : {};
    const lv = isObject(local?.values) ? local.values : {};
    const keys = Array.isArray(fieldKeys)
      ? fieldKeys.filter((k) => k in dv || k in lv)
      : [...new Set([...Object.keys(dv), ...Object.keys(lv)])].sort();
    const fields = [];
    for (const key of keys) {
      if (!sameValue(dv[key], lv[key])) fields.push({ key, before: dv[key], after: lv[key] });
    }
    const dc = isObject(disk?.cover) ? disk.cover : {};
    const lc = isObject(local?.cover) ? local.cover : {};
    const coverKeys = [...new Set([...COVER_KEYS, ...Object.keys(dc), ...Object.keys(lc)])];
    const cover = [];
    for (const key of coverKeys) {
      if (!sameValue(dc[key], lc[key])) cover.push({ key, before: dc[key], after: lc[key] });
    }
    const bodyChanged = typeof local?.body === 'string' && local.body !== (disk?.body ?? '');
    return { fields, cover, bodyChanged };
  }

  // entry（浏览器暂存）相对 disk（当前打开的磁盘版本）处在什么状态。
  //   same    = 没有差异
  //   restore = 基于同一版本，可直接恢复
  //   stale   = 基于旧版本，磁盘已被外部改写；恢复后保存会进 409 冲突流程
  //   legacy  = 从旧 admin-drafts（只有正文）迁移来的
  function classifyStage(entry, disk, { fieldKeys = null } = {}) {
    if (!entry) return { state: 'missing', versionMatches: false, fields: [], cover: [], bodyChanged: false, bodyOmitted: false, baseVersion: null, diskVersion: disk?.version ?? null, at: null };
    const legacy = Boolean(entry.legacy) || !entry.baseVersion;
    const local = {
      values: isObject(entry.local?.values) ? entry.local.values : {},
      cover: isObject(entry.local?.cover) ? entry.local.cover : {},
      body: typeof entry.local?.body === 'string' ? entry.local.body : null,
    };
    const diff = legacy
      ? { fields: [], cover: [], bodyChanged: local.body === null ? Boolean(entry.bodyChanged) : local.body !== (disk?.body ?? '') }
      : diffSnapshots(disk, local, { fieldKeys });
    const bodyChanged = local.body === null ? Boolean(entry.bodyChanged) : diff.bodyChanged;
    const differs = diff.fields.length > 0 || diff.cover.length > 0 || bodyChanged;
    const versionMatches = Boolean(entry.baseVersion) && entry.baseVersion === disk?.version;
    let state = 'same';
    if (differs) state = legacy ? 'legacy' : versionMatches ? 'restore' : 'stale';
    return {
      state,
      versionMatches,
      fields: diff.fields,
      cover: diff.cover,
      bodyChanged,
      bodyOmitted: Boolean(entry.bodyOmitted),
      baseVersion: entry.baseVersion ?? null,
      diskVersion: disk?.version ?? null,
      at: entry.savedAt ?? entry.at ?? null,
      summary: changedSummary({ fields: diff.fields, cover: diff.cover, bodyChanged, legacy }),
    };
  }

  function changedSummary(cls) {
    const parts = [];
    if (cls?.legacy) return '旧版暂存正文';
    if (cls?.bodyChanged) parts.push('正文');
    if (cls?.fields?.length) parts.push(`字段 ${cls.fields.map((f) => f.key).join('、')}`);
    if (cls?.cover?.length) parts.push(`封面 ${cls.cover.map((c) => `cover.${c.key}`).join('、')}`);
    return parts.length ? parts.join(' + ') : '无差异';
  }

  // 把暂存恢复进 pending（不写盘）。bodyOnly 只替换正文、保留其余已填字段。
  function restoreStage(pending, entry, { bodyOnly = false } = {}) {
    if (!pending || !entry || entry.path !== pending.path || !entry.local) return pending;
    const changed = pending.changed instanceof Map ? pending.changed : new Map(Object.entries(isObject(pending.changed) ? pending.changed : {}));
    const coverChanged = pending.coverChanged instanceof Map ? pending.coverChanged : new Map(Object.entries(isObject(pending.coverChanged) ? pending.coverChanged : {}));
    pending.changed = changed;
    pending.coverChanged = coverChanged;

    if (!bodyOnly && isObject(entry.local.values)) {
      const allowed = new Set((pending.schema?.fields ?? []).map((f) => f.key));
      for (const key of Object.keys(entry.local.values)) {
        if (allowed.size && !allowed.has(key)) continue;
        if (sameValue(entry.local.values[key], pending.values?.[key])) changed.delete(key);
        else changed.set(key, cloneValue(entry.local.values[key]));
      }
      const baseCover = isObject(pending.cover) ? pending.cover : {};
      const localCover = isObject(entry.local.cover) ? entry.local.cover : {};
      for (const key of new Set([...COVER_KEYS, ...Object.keys(baseCover), ...Object.keys(localCover)])) {
        if (sameValue(localCover[key], baseCover[key])) coverChanged.delete(key);
        else coverChanged.set(key, localCover[key] ?? '');
      }
    }
    if (typeof entry.local.body === 'string') {
      if (entry.local.body === (pending.bodyOriginal ?? '')) {
        pending.body = pending.bodyOriginal ?? '';
        pending.bodyDirty = false;
      } else {
        pending.body = entry.local.body;
        pending.bodyDirty = true;
      }
    }
    return pending;
  }

  // 当前编辑器里的内容是否就是这条暂存（用于不给自己正在敲的内容反复弹「恢复」提示）。
  function entryMatchesPending(entry, pending) {
    if (!entry || !pending || entry.path !== pending.path || !entry.local || entry.bodyOmitted) return false;
    const snap = snapshotOf(pending);
    if (typeof entry.local.body === 'string' && entry.local.body !== snap.body) return false;
    return valuesEqual(entry.local.values, snap.values) && valuesEqual(entry.local.cover, snap.cover);
  }

  // ---------------- 正文行级差异（简单 LCS，带上下文，够对比用，不引依赖） ----------------

  function buildOps(a, b) {
    const A = String(a ?? '').replace(/\r\n/g, '\n').split('\n');
    const B = String(b ?? '').replace(/\r\n/g, '\n').split('\n');
    if (A.length > 700 || B.length > 700 || A.length * B.length > 1500000) {
      let p = 0;
      while (p < A.length && p < B.length && A[p] === B[p]) p++;
      let s = 0;
      while (s < A.length - p && s < B.length - p && A[A.length - 1 - s] === B[B.length - 1 - s]) s++;
      const ops = [];
      const pre = Math.max(0, p - 2);
      for (let i = pre; i < p; i++) ops.push({ type: ' ', text: A[i] });
      for (let i = p; i < A.length - s; i++) ops.push({ type: '-', text: A[i] });
      for (let i = p; i < B.length - s; i++) ops.push({ type: '+', text: B[i] });
      for (let i = Math.max(p, A.length - s); i < A.length; i++) ops.push({ type: ' ', text: A[i] });
      return ops;
    }
    const dp = Array.from({ length: A.length + 1 }, () => new Uint32Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) {
      for (let j = B.length - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const ops = [];
    let i = 0;
    let j = 0;
    while (i < A.length && j < B.length) {
      if (A[i] === B[j]) {
        ops.push({ type: ' ', text: A[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: '-', text: A[i++] });
      } else {
        ops.push({ type: '+', text: B[j++] });
      }
    }
    while (i < A.length) ops.push({ type: '-', text: A[i++] });
    while (j < B.length) ops.push({ type: '+', text: B[j++] });
    return ops;
  }

  function diffHunks(a, b, { context = 2 } = {}) {
    const ops = buildOps(a, b);
    let oldNo = 1;
    let newNo = 1;
    for (const op of ops) {
      op.oldNo = oldNo;
      op.newNo = newNo;
      if (op.type === ' ') {
        oldNo++;
        newNo++;
      } else if (op.type === '-') oldNo++;
      else newNo++;
    }
    const changed = [];
    ops.forEach((op, idx) => {
      if (op.type !== ' ') changed.push(idx);
    });
    if (!changed.length) return [];
    const ranges = [];
    for (const idx of changed) {
      const start = Math.max(0, idx - context);
      const end = Math.min(ops.length - 1, idx + context);
      const last = ranges[ranges.length - 1];
      if (last && start <= last.end + 1) last.end = end;
      else ranges.push({ start, end });
    }
    const lines = [];
    for (const { start, end } of ranges) {
      const slice = ops.slice(start, end + 1);
      const oldStart = slice[0].oldNo;
      const newStart = slice[0].newNo;
      const oldCount = slice.filter((o) => o.type !== '+').length;
      const newCount = slice.filter((o) => o.type !== '-').length;
      lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`);
      for (const op of slice) lines.push(op.type + op.text);
    }
    return lines;
  }

  function unifiedDiff(fromText, toText, { fromLabel = '磁盘', toLabel = '本地暂存', context = 2 } = {}) {
    const lines = diffHunks(fromText, toText, { context });
    if (!lines.length) return '';
    return [`--- ${fromLabel}`, `+++ ${toLabel}`, ...lines].join('\n');
  }

  function formatFieldValue(v) {
    let text;
    if (Array.isArray(v)) text = v.length ? `[${v.join(', ')}]` : '[]';
    else if (v == null) text = '（空）';
    else if (typeof v === 'object') {
      try {
        text = JSON.stringify(v);
      } catch {
        text = String(v);
      }
    } else text = String(v);
    text = text.replace(/\n/g, '\\n');
    return text.length > 160 ? `${text.slice(0, 157)}…` : text;
  }

  // 对比面板文本：字段逐项列出 + 正文 unified diff。
  function formatStageDiff(disk, entry, { fieldKeys = null } = {}) {
    const legacy = Boolean(entry?.legacy) || !entry?.baseVersion;
    const local = {
      values: isObject(entry?.local?.values) ? entry.local.values : (disk?.values ?? {}),
      cover: isObject(entry?.local?.cover) ? entry.local.cover : (disk?.cover ?? {}),
      body: typeof entry?.local?.body === 'string' ? entry.local.body : (disk?.body ?? ''),
    };
    const diff = legacy
      ? { fields: [], cover: [], bodyChanged: local.body !== (disk?.body ?? '') }
      : diffSnapshots(disk, local, { fieldKeys });
    const lines = [];
    for (const f of diff.fields) lines.push(`~ ${f.key}: ${formatFieldValue(f.before)} → ${formatFieldValue(f.after)}`);
    for (const c of diff.cover) lines.push(`~ cover.${c.key}: ${formatFieldValue(c.before)} → ${formatFieldValue(c.after)}`);
    if (entry?.bodyOmitted) lines.push('', '（正文超过暂存上限，未包含在浏览器暂存中）');
    const bodyDiff = unifiedDiff(disk?.body ?? '', local.body, { fromLabel: '磁盘正文', toLabel: '本地暂存正文' });
    if (bodyDiff) {
      if (lines.length) lines.push('');
      lines.push(bodyDiff);
    }
    if (!lines.length) lines.push('（与磁盘相同）');
    return lines.join('\n');
  }

  // ---------------- 预览口径与保存后刷新计划 ----------------

  function shortPath(relPath) {
    const parts = String(relPath ?? '').split('/').filter(Boolean);
    return parts.length <= 2 ? parts.join('/') : `…/${parts.slice(-2).join('/')}`;
  }

  // 预览永远只代表「上次保存到磁盘的版本」：未保存改动时明确标出，不谎称即时渲染。
  function describePreviewState({ previewEnabled = true, previewRunning = null, previewReady = false, previewPort = null, previewPath = null, activePath = null, dirty = false } = {}) {
    if (!previewEnabled) return { text: '预览已关闭（--no-preview）', tone: 'idle', dirty: false };
    if (previewRunning == null) return { text: '预览：未知', tone: 'idle', dirty: false };
    if (!previewRunning) return { text: '预览未运行（点「重启」启动）', tone: 'idle', dirty: false };
    if (!previewReady) return { text: '预览启动中…', tone: 'busy', dirty: false };
    const base = `预览 :${previewPort ?? '…'} · 已保存版本`;
    if (activePath && previewPath === activePath) {
      if (dirty) return { text: `${base} · 未含未保存改动`, tone: 'warn', dirty: true };
      return { text: `${base} · 当前文件`, tone: 'ok', dirty: false };
    }
    return { text: `${base} · ${previewPath ? shortPath(previewPath) : '未选页面'}`, tone: 'idle', dirty: false };
  }

  // 保存成功后完全以服务端返回的 preview 为准：
  //   地址没变 → refresh（同一 URL 重新载入）；地址变了 → restart（Hugo server 的已知限制，不按 type/字段猜）。
  function planPreviewAfterSave({ savedPath, previewPath, previousUrl = null, preview = null, savedVersion = null } = {}) {
    if (!savedPath || savedPath !== previewPath) {
      return { action: 'none', reason: 'not-previewing', url: preview?.url ?? null, href: preview?.href ?? null, savedVersion };
    }
    if (!preview) return { action: 'fetch-url', reason: 'preview-info-missing', url: null, href: null, savedVersion };
    if (!preview.previewRunning) {
      return { action: 'none', reason: 'preview-not-running', url: preview.url ?? null, href: null, savedVersion };
    }
    if (!preview.href || !preview.url) {
      return { action: 'none', reason: 'preview-url-missing', url: preview.url ?? null, href: preview.href ?? null, savedVersion };
    }
    if (previousUrl && preview.url !== previousUrl) {
      return { action: 'restart', reason: 'url-changed', url: preview.url, href: preview.href, previousUrl, savedVersion };
    }
    return { action: 'refresh', reason: 'same-url', url: preview.url, href: preview.href, previousUrl: previousUrl ?? preview.url, savedVersion };
  }

  // ---------------- localStorage 适配 ----------------

  function createStageStore(storage, { key = STAGE_KEY, legacyKey = LEGACY_KEY } = {}) {
    function readAll() {
      try {
        const raw = storage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : {};
        return isObject(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }
    function writeAll(all) {
      try {
        storage.setItem(key, JSON.stringify(all));
        return true;
      } catch {
        return false; // 配额满 / 隐私模式：调用方提示，但不影响编辑
      }
    }
    function get(path) {
      const entry = readAll()[path];
      return isObject(entry) ? entry : null;
    }
    function put(entry) {
      if (!entry || typeof entry.path !== 'string') return false;
      const all = readAll();
      all[entry.path] = entry;
      return writeAll(all);
    }
    function remove(path) {
      const all = readAll();
      if (!(path in all)) return true;
      delete all[path];
      return writeAll(all);
    }
    function paths() {
      return Object.keys(readAll());
    }
    // 旧 admin-drafts（只有正文）→ 新结构（legacy，baseVersion 为空，不应静默当同版本恢复）。
    // 只迁 content/ 下的文件；data/reader1801/*.yaml 的读本暂存仍留在旧 key 给读本编辑器用。
    function migrateLegacy() {
      let legacy;
      try {
        legacy = JSON.parse(storage.getItem(legacyKey) ?? '{}');
      } catch {
        legacy = {};
      }
      if (!isObject(legacy)) return 0;
      const all = readAll();
      let migrated = 0;
      const remaining = {};
      for (const [path, item] of Object.entries(legacy)) {
        if (!isObject(item) || typeof item.body !== 'string') continue;
        if (!path.startsWith('content/')) {
          remaining[path] = item;
          continue;
        }
        if (all[path]) continue;
        const at = Number(item.at) || Date.now();
        all[path] = {
          path,
          baseVersion: null,
          legacy: true,
          savedAt: at,
          updatedAt: at,
          bodyChanged: true,
          bodyOmitted: false,
          base: null,
          local: { values: null, cover: null, body: item.body },
        };
        migrated++;
      }
      if (!migrated) return 0;
      if (!writeAll(all)) return 0;
      try {
        if (Object.keys(remaining).length) storage.setItem(legacyKey, JSON.stringify(remaining));
        else storage.removeItem(legacyKey);
      } catch {
        /* 旧 key 删不掉也不影响新结构 */
      }
      return migrated;
    }
    return { readAll, get, put, remove, paths, migrateLegacy };
  }

  return {
    STAGE_KEY, LEGACY_KEY, STAGE_MAX_CHARS, COVER_KEYS,
    comparable, sameValue, valuesEqual, snapshotOf, isPendingDirty, buildStageEntry,
    diffSnapshots, classifyStage, changedSummary, restoreStage, entryMatchesPending,
    unifiedDiff, diffHunks, formatStageDiff, describePreviewState, planPreviewAfterSave,
    createStageStore,
  };
});
