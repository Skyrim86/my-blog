/* ITERLIGHT Studio — 壳层纯函数与导航接线。
   浏览器里挂到 window.XingjianShell；Node 测试用 CommonJS 默认导入（UMD，无构建步骤）。
   这里只放导航元数据、旧 hash 兼容、状态摘要与 DOM 接线；业务仍在 app.js。 */
(function (root, factory) {
  if (typeof module === 'object' && module && module.exports) module.exports = factory();
  else root.XingjianShell = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // tab id 保持旧值（#create / #edit/<path> / #deck …）—— 旧深链、历史记录与快捷键都还认它。
  // ITERLIGHT 3.0 把入口收拢成四个工作区；旧 tab 仍保留，只是变成工作区内的子视图或折叠工具。
  // 知识收录归入「内容」，课程协作归入「课程」；旧 hash 与 tab id 不变。
  const TAB_ORDER = ['create', 'edit', 'course', 'collab', 'knowledge', 'publish', 'art', 'theme', 'deck', 'cards', 'notes', 'concepts', 'music', 'check'];
  const LIBRARY_TABS = ['deck', 'cards', 'notes', 'concepts', 'music'];
  const WORKSPACE_ORDER = ['content', 'course', 'appearance', 'publish'];
  const WORKSPACE_CODES = {
    content: '01 / CONTENT',
    course: '02 / COURSE',
    appearance: '03 / APPEARANCE',
    publish: '04 / PUBLISH',
  };
  const WORKSPACES = {
    content: { label: '内容', hint: '新建 · 文稿 · 知识收录', defaultTab: 'create' },
    course: { label: '课程', hint: '课程工作台 · 协作与反馈', defaultTab: 'course' },
    appearance: { label: '外观', hint: '配色 · 主视觉 · 真实预览', defaultTab: 'art' },
    publish: { label: '发布', hint: '差异 · 校验 · 提交', defaultTab: 'publish' },
  };
  const TAB_WORKSPACE = {
    create: 'content', edit: 'content', deck: 'content',
    knowledge: 'content', cards: 'content', concepts: 'content', notes: 'content',
    course: 'course', collab: 'course',
    art: 'appearance', theme: 'appearance', music: 'appearance',
    publish: 'publish', check: 'publish',
  };
  const TAB_META = {
    create: { group: 'desk', primary: '内容', label: '新建', title: '新建内容', eyebrow: 'ITERLIGHT STUDIO / 内容', sub: '新建内容、导入 Markdown' },
    edit: { group: 'manuscripts', primary: '内容', label: '文稿', title: '文稿', eyebrow: 'ITERLIGHT STUDIO / 内容', sub: '按文件编辑正文与元数据' },
    course: { group: 'course', primary: '课程', label: '课程工作台', title: '课程', eyebrow: 'ITERLIGHT STUDIO / 课程', sub: '课程目录、读本、章节、PDF 出版（Course Studio）' },
    collab: { group: 'course', primary: '课程', label: '协作与反馈', title: '课程协作', eyebrow: 'ITERLIGHT STUDIO / 课程', sub: '真实 CourseForge 状态、来源/大纲/样章对照与所有者反馈' },
    knowledge: { group: 'knowledge', primary: '内容', label: '确认与编译', title: '知识库', eyebrow: 'ITERLIGHT STUDIO / 知识', sub: '笔记块确认、撤销、sync 与 check（kb.mjs）' },
    publish: { group: 'publish', primary: '发布', label: '发布', title: '发布', eyebrow: 'ITERLIGHT STUDIO / 发布', sub: '核对差异、校验、提交与推送（含课程改动）' },
    art: { group: 'appearance', primary: '外观', label: '新站外观', title: '新站外观', eyebrow: 'ITERLIGHT STUDIO / 外观', sub: '配色、对比与主视觉槽位；真实 Hugo 草稿预览、保存与回滚' },
    theme: { group: 'appearance', primary: '外观', label: '旧主题', title: '旧主题', eyebrow: 'ITERLIGHT STUDIO / 外观', sub: 'PaperMod 内页的预设、壁纸与蒙版；保留旧主题的保存与回滚' },
    deck: { group: 'library', primary: '库务', label: '收藏库', title: '收藏库', eyebrow: '库务 / 首页卡片', sub: '首页卡片墙清单' },
    cards: { group: 'library', primary: '库务', label: '卡片库', title: '卡片库', eyebrow: '库务 / 知识卡片', sub: '数学库 / CS 库卡片' },
    notes: { group: 'library', primary: '库务', label: '旧版笔记', title: '旧版笔记', eyebrow: '库务 / 旧版', sub: '旧版 Obsidian 同步（写入默认停用）' },
    concepts: { group: 'library', primary: '库务', label: '旧版知识库', title: '旧版知识库', eyebrow: '库务 / 旧版', sub: '旧版概念快照（只读；写入默认停用）' },
    music: { group: 'library', primary: '库务', label: '昼夜歌单', title: '昼夜歌单', eyebrow: '库务 / 歌单', sub: '昼夜歌单与音源' },
    check: { group: 'check', primary: '体检', label: '体检', title: '体检', eyebrow: 'ITERLIGHT STUDIO / 体检', sub: '校验脚本与依赖状态' },
  };

  // 新壳可用的地址别名，全部归一到旧 tab id。旧的 #tab 与 #edit/<path> 原样可用。
  const HASH_ALIASES = {
    desk: 'create', new: 'create', create: 'create',
    content: 'create',
    manuscript: 'edit', manuscripts: 'edit', edit: 'edit',
    course: 'course', courses: 'course', curriculum: 'course',
    collab: 'collab', collaboration: 'collab', 'course-collab': 'collab', feedback: 'collab',
    knowledge: 'knowledge', kb: 'knowledge', confirm: 'knowledge',
    publish: 'publish',
    art: 'art', arts: 'art', artwork: 'art', artworks: 'art', gallery: 'art',
    theme: 'theme', themes: 'theme', oldtheme: 'theme', tokens: 'theme',
    appearance: 'art',
    library: 'deck', archives: 'deck', archive: 'deck', deck: 'deck', collection: 'deck',
    cards: 'cards', notes: 'notes', concepts: 'concepts', music: 'music',
    checkup: 'check', qa: 'check', check: 'check',
  };

  function tabOf(value) {
    return TAB_ORDER.includes(value) ? value : null;
  }

  function groupOfTab(tab) {
    return TAB_META[tab]?.group ?? 'desk';
  }

  function tabLabel(tab) {
    return TAB_META[tab]?.label ?? String(tab ?? '');
  }

  function workspaceOfTab(tab) {
    return TAB_WORKSPACE[tab] ?? 'content';
  }

  function workspaceMeta(workspace) {
    return WORKSPACES[workspace] ?? WORKSPACES.content;
  }

  function defaultTabOfWorkspace(workspace) {
    return workspaceMeta(workspace).defaultTab;
  }

  // '#edit/content/posts/...' / '#library/cards' / '#desk' / '#library' → { tab, relPath }
  function resolveHashLocation(hash) {
    let raw = String(hash ?? '').replace(/^#/, '');
    try {
      raw = decodeURIComponent(raw);
    } catch {
      /* 保留未解码的原文，下面匹配不到就会返回 null */
    }
    raw = raw.trim();
    if (!raw) return null;
    const slash = raw.indexOf('/');
    let head = (slash === -1 ? raw : raw.slice(0, slash)).trim();
    let rest = slash === -1 ? '' : raw.slice(slash + 1);

    if (head === 'library' && rest) {
      const subSlash = rest.indexOf('/');
      const sub = (subSlash === -1 ? rest : rest.slice(0, subSlash)).trim();
      const subTab = tabOf(sub);
      if (subTab && LIBRARY_TABS.includes(subTab)) {
        return { tab: subTab, relPath: subSlash === -1 ? null : rest.slice(subSlash + 1) || null };
      }
      return { tab: 'deck', relPath: rest || null };
    }
    head = HASH_ALIASES[head] ?? head;
    if (!TAB_ORDER.includes(head)) return null;
    return { tab: head, relPath: rest || null };
  }

  // 耗时：1.2s / 42ms / 1m 05s。体检面板与状态摘要共用，别在界面里各处 toFixed。
  function formatDuration(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n < 0) return '—';
    if (n < 1000) return `${Math.round(n)}ms`;
    const sec = n / 1000;
    if (sec < 60) return `${sec.toFixed(1)}s`;
    const min = Math.floor(sec / 60);
    const rem = Math.round(sec % 60);
    return `${min}m ${String(rem === 60 ? 0 : rem).padStart(2, '0')}s`;
  }

  // 结果状态：idle / running / ok / warn / fail / disabled。
  // disabled 是主动跳过（例如空卡片组清单），既不算通过也不算失败。
  function resultTone(result) {
    if (!result) return 'idle';
    if (result.status === 'running') return 'running';
    if (result.status === 'disabled' || result.skipped) return 'disabled';
    if (result.ok === false) return 'fail';
    if (Array.isArray(result.issues) && result.issues.some((i) => i && i.level === 'warn')) return 'warn';
    return 'ok';
  }

  // 体检摘要（命令面板状态入口 / 侧栏常驻体检 / check 状态栏共用）。
  // results: 已完成结果数组（可含 { status:'done'|'disabled', ok, blocking, skipped, issues }）。
  function summarizeChecks(results, { running = false, activeCount = null } = {}) {
    const list = Array.isArray(results) ? results : [];
    const finished = list.filter((r) => r && (r.status === 'done' || r.status === 'disabled'));
    if (running) {
      return { state: 'running', text: `运行中 ${finished.length}/${activeCount ?? '…'}`, badge: '…' };
    }
    if (!finished.length) return { state: 'idle', text: '尚未运行', badge: '—' };
    const disabled = finished.filter((r) => r.status === 'disabled' || r.skipped);
    const failed = finished.filter((r) => !disabled.includes(r) && r.ok === false);
    const blocking = failed.filter((r) => r.blocking);
    const warnings = finished.filter((r) => !disabled.includes(r) && r.ok !== false && Array.isArray(r.issues) && r.issues.some((i) => i && i.level === 'warn'));
    const passed = finished.length - failed.length - disabled.length;
    if (failed.length) {
      return {
        state: blocking.length ? 'fail' : 'warn',
        text: `${failed.length} 项未通过${blocking.length ? `（${blocking.length} 项阻断发布）` : '（不阻断发布）'}`,
        badge: `${passed}/${finished.length}`,
      };
    }
    const parts = [];
    if (passed) parts.push(`${passed} 项通过`);
    if (warnings.length) parts.push(`${warnings.length} 项提醒`);
    if (disabled.length) parts.push(`${disabled.length} 项未启用`);
    return {
      state: warnings.length ? 'warn' : disabled.length && !passed ? 'idle' : 'ok',
      text: parts.join(' · ') || '尚未运行',
      badge: `${passed + warnings.length}/${finished.length}`,
    };
  }

  // ---------------- 浏览器接线 ----------------

  function syncNav(tab) {
    if (typeof document === 'undefined') return;
    const meta = TAB_META[tab] ?? TAB_META.create;
    const workspace = workspaceOfTab(tab);
    const wsMeta = workspaceMeta(workspace);
    document.body.dataset.tab = tab;
    document.body.dataset.workspace = workspace;
    if (LIBRARY_TABS.includes(tab)) document.body.dataset.lastLibraryTab = tab;
    for (const btn of document.querySelectorAll('#tabs [data-workspace]')) {
      const active = btn.dataset.workspace === workspace;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    for (const btn of document.querySelectorAll('#tabs [data-tab]')) {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    for (const btn of document.querySelectorAll('#workspace-subnav [data-tab]')) {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    for (const group of document.querySelectorAll('#workspace-subnav .subnav-group')) {
      group.hidden = group.dataset.workspace !== workspace;
    }
    for (const btn of document.querySelectorAll('#tabs [data-nav]')) {
      const active = btn.dataset.nav === 'library' && LIBRARY_TABS.includes(tab);
      btn.classList.toggle('has-active', active);
    }
    const title = document.getElementById('top-title');
    if (title) title.textContent = wsMeta.label;
    const code = document.getElementById('top-code');
    if (code) code.textContent = WORKSPACE_CODES[workspace] ?? '';
    const eyebrow = document.getElementById('top-eyebrow');
    if (eyebrow) eyebrow.textContent = meta.eyebrow;
    const sub = document.getElementById('top-sub');
    if (sub) sub.textContent = wsMeta.hint;
  }

  function setCheckStatus({ state = 'idle', text = '尚未运行', badge = '—' } = {}) {
    if (typeof document === 'undefined') return;
    const entry = document.getElementById('nav-check');
    const dot = document.getElementById('nav-check-dot');
    const label = document.getElementById('nav-check-status');
    const count = document.getElementById('nav-check-badge');
    if (entry) entry.dataset.state = state;
    if (dot) dot.dataset.state = state;
    if (label) label.textContent = text;
    if (count) count.textContent = badge;
    if (entry) entry.title = `体检：${text}`;
  }

  function setPreviewFact({ tone = 'idle', text = '', dirty = false } = {}) {
    if (typeof document === 'undefined') return;
    const status = document.getElementById('preview-status');
    if (status) {
      status.dataset.tone = tone;
      status.textContent = text;
    }
    const badge = document.getElementById('preview-dirty-badge');
    if (badge) badge.hidden = !dirty;
  }

  function bindShell() {
    if (typeof document === 'undefined') return;
    document.addEventListener('keydown', (ev) => {
      // 窄屏上导航是横向条：把焦点里的当前项滚进可见范围（不抢键盘行为）
      const active = document.querySelector('#tabs [aria-current="page"], #workspace-subnav [aria-current="page"]');
      if (active && ev.key === 'Tab') active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindShell, { once: true });
    else bindShell();
  }

  const api = {
    TAB_ORDER, LIBRARY_TABS, WORKSPACE_ORDER, WORKSPACE_CODES, WORKSPACES, TAB_WORKSPACE, TAB_META, HASH_ALIASES,
    tabOf, groupOfTab, tabLabel, resolveHashLocation,
    workspaceOfTab, workspaceMeta, defaultTabOfWorkspace,
    formatDuration, resultTone, summarizeChecks,
    syncNav, setCheckStatus, setPreviewFact, bindShell,
  };
  if (typeof window !== 'undefined') window.XingjianShell = api;
  return api;
});
