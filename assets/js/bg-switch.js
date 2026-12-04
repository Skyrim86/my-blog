(function () {
  'use strict';

  var script = document.currentScript;
  if (!script) return;

  function parseList(s) {
    try { return JSON.parse(s || '[]'); } catch (e) { return []; }
  }

  var presets = parseList(script.dataset.presets);   // 静态套（有图）
  var dyns = parseList(script.dataset.dyn);          // 动态套（无图，只有 id 与名字）
  if (!presets.length && !dyns.length) return;

  // 动态背景按钮只在 shader 真的挂上了才建：三条早退路径（减少动态 / 无 WebGL / GLSL 编译失败）
  // 下它点了不会有任何变化，那种按钮不如不出现。bg-shader.js 排在前面（模板保证顺序）。
  var bgOk = !!(window.__bg && window.__bg.ok);
  if (!bgOk) dyns = [];

  var root = document.documentElement;
  var ids = presets.map(function (p) { return p.id; });
  var dynIds = dyns.map(function (d) { return d.id; });
  var staticDefault = script.dataset.default || ids[0] || '';
  /* ---------- 状态 ---------- */
  // 静态侧的当前值：屏幕上显示的是它，或者（动态开着时）是**下次会回来的那一套**。
  var staticId = root.getAttribute('data-bg');
  if (ids.indexOf(staticId) < 0) {
    try { staticId = localStorage.getItem('pref-bg'); } catch (e) { staticId = null; }
  }
  if (ids.indexOf(staticId) < 0) staticId = staticDefault;
  if (ids.indexOf(staticId) < 0) staticId = ids[0] || '';

  // 动态侧：只有 shader 活着、且屏幕上那个属性确实是这套动态套时才算「开着」——
  // 早退路径下 bg-shader.js 已经把属性换回静态套了，这里读属性自然不会误判。
  var dynId = root.getAttribute('data-bg');
  if (dynIds.indexOf(dynId) < 0) dynId = '';

  function themeKey() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function urlOf(id, theme) {
    var p = presets[ids.indexOf(id)];
    return (p && p[theme]) || '';
  }

  const container = document.querySelector('.logo-switches') || document.querySelector('.logo');
  if (!container || presets.length + dyns.length < 2) return;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'bg-switch';
  trigger.className = 'theme-toggle bg-switch';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 18 5-5 3 3 4-6 5 7"/></svg>';
  container.append(trigger);

  const dialog = document.createElement('dialog');
  dialog.className = 'bg-picker';
  dialog.setAttribute('aria-labelledby', 'bg-picker-title');
  const header = document.createElement('header');
  const title = document.createElement('h2');
  title.id = 'bg-picker-title';
  title.textContent = script.dataset.title;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', script.dataset.close);
  close.onclick = () => dialog.close();
  header.append(title, close);
  dialog.append(header);
  document.body.append(dialog);

  const options = new Map();
  let version = 0;
  function group(items, name, dynamic) {
    if (!items.length) return;
    const field = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = name;
    field.append(legend);
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.name;
      options.set(item.id, button);
      button.onclick = () => {
        version++;
        dropGhost(true);
        if (dynamic) {
          window.__bg.prepare();
          if (!window.__bg.ok) return;
        }
        dialog.close();
        go({static: dynamic ? staticId : item.id, dyn: dynamic ? item.id : ''});
      };
      field.append(button);
    }
    dialog.append(field);
    return field;
  }
  group(presets, script.dataset.static, false);
  const motionGroup = group(dyns, script.dataset.motion, true);
  function sync() {
    const active = options.get(root.dataset.bg);
    trigger.title = script.dataset.title + (active ? ' · ' + active.textContent : '');
    trigger.setAttribute('aria-label', trigger.title);
    for (const button of options.values()) button.setAttribute('aria-pressed', String(button === active));
  }
  trigger.onclick = () => {
    sync();
    dialog.showModal();
    (options.get(root.dataset.bg) || close).focus();
  };
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  };
  const live = document.createElement('span');
  live.className = 'sr-only';
  live.setAttribute('role', 'status');
  document.body.append(live);
  document.addEventListener('bg:dyn-unavailable', () => {
    version++;
    dropGhost(true);
    if (motionGroup) motionGroup.remove();
    dynId = '';
    try { localStorage.setItem('pref-bg-dyn', ''); } catch {}
    sync();
    live.textContent = script.dataset.dynUnavailable.replace('{name}', options.get(staticId)?.textContent || '');
    if (dialog.open) (options.get(staticId) || close).focus();
    if (presets.length < 2) {
      if (dialog.open) dialog.close();
      trigger.remove();
    }
  });
  sync();

  /* ---------- 交叉淡入的两种模式 ---------- */
  var FADE_MS = 250;        // 与 00-theme.css 里 .bg-ghost 的 transition 时长一致
  var DECODE_MAX_MS = 600;  // 目标图没就绪时最多等这么久：超时就照切，宁可轻微跳一下也不要点了没反应
  var ghost = null;
  var ghostTimer = null;

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function pseudoCS() {
    try { return getComputedStyle(document.body, '::before'); } catch (e) { return null; }
  }

  // body::before 里现在有没有图。没有 = 动态背景正开着（那条 CSS 把 --bg-image-* 置成了 none），
  // 也就是「旧栈快照出来是空的」—— 由此决定用哪种淡入，不必另存一份状态。
  function hasImage() {
    var cs = pseudoCS();
    return !!(cs && cs.backgroundImage && cs.backgroundImage.indexOf('url(') >= 0);
  }

  // 建 ghost 图层。image 传 null = 快照当前 body::before 的**已解析**背景栈（这样 CSS 里不必
  // 再抄一份背景栈 —— 抄的第二份迟早与 00-theme.css 漂移）；传 url(...) = 用目标图。
  function makeGhost(image) {
    var cs = pseudoCS();
    var bg = image || (cs && cs.backgroundImage) || '';
    if (!bg || bg === 'none') return null;
    var el = document.createElement('div');
    el.className = 'bg-ghost';
    el.setAttribute('aria-hidden', 'true');
    el.style.backgroundImage = bg;
    if (cs) {
      el.style.backgroundSize = cs.backgroundSize;
      el.style.backgroundPosition = cs.backgroundPosition;
      el.style.backgroundRepeat = cs.backgroundRepeat;
    }
    document.body.insertBefore(el, document.body.firstChild);
    ghost = el;
    return el;
  }

  function dropGhost(immediately) {
    if (!ghost) return;
    if (ghostTimer) {
      window.clearTimeout(ghostTimer);
      ghostTimer = null;
    }
    var el = ghost;
    ghost = null;
    if (immediately) {
      el.remove();
      return;
    }
    el.classList.add('bg-ghost--out');
    var done = function () { el.remove(); };
    el.addEventListener('transitionend', done);
    // 兜底：过渡被中断（切页、掉帧、中途改了「减少动态」设置）时别把图层永久留在页面上
    ghostTimer = window.setTimeout(done, FADE_MS + 150);
  }

  /* 上纸（当前是动态背景）：目标壁纸先在 ghost 上从 0 淡到 1 盖住画布，落定后再改属性、
     并且**同一帧里**把 ghost 的背景换成新套的已解析栈（含蒙版）再撤掉 —— 两者像素等价，
     接缝为 0。不这么做的话撤 ghost 那一瞬会从「无蒙版的图」跳到「带蒙版的图」。 */
  function fadeInWallpaper(url, st) {
    var mine = makeGhost('url("' + url + '")');
    if (!mine) { commit(st); return; }
    mine.style.opacity = '0';
    void mine.offsetHeight;                                  // 给下面的过渡确立起始值
    mine.style.opacity = '1';
    var finish = function () {
      if (ghost !== mine) return;
      commit(st);
      var cs = pseudoCS();
      if (cs) {
        mine.style.backgroundImage = cs.backgroundImage;
        mine.style.backgroundSize = cs.backgroundSize;
        mine.style.backgroundPosition = cs.backgroundPosition;
        mine.style.backgroundRepeat = cs.backgroundRepeat;
      }
      mine.remove();
      if (ghost === mine) ghost = null;
      if (ghostTimer) { window.clearTimeout(ghostTimer); ghostTimer = null; }

    };
    mine.addEventListener('transitionend', finish);
    // 兜底同上：过渡被中断时也要落定，否则 data-bg 会一直不换（页面停在旧背景上）
    ghostTimer = window.setTimeout(finish, FADE_MS + 150);
  }

  /* 等「下一帧」，但**必须**有定时器兜底：标签页在后台时 rAF 完全不跑（实测：加了 rAF 的切换
     会停在中途，ghost 留在页面上、data-bg 一直不换）。这里要的只是「ghost 先被画过一次」——
     不画就改 class，浏览器会认为前后样式属于同一帧，过渡不成立、直接跳变。 */
  function afterPaint(fn) {
    var done = false;
    var fire = function () {
      if (done) return;
      done = true;
      fn();
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(fire);
    window.setTimeout(fire, 120);
  }

  function decodeThen(url, cb) {
    if (!url || !window.Image) {
      afterPaint(cb);
      return;
    }
    var img = new Image();
    var called = false;
    var fire = function () {
      if (called) return;
      called = true;
      afterPaint(cb);
    };
    img.src = url;
    window.setTimeout(fire, DECODE_MAX_MS);
    if (img.decode) img.decode().then(fire, fire);
    else if (img.complete) fire();
    else img.onload = img.onerror = fire;
  }

  /* ---------- 落定（唯一改属性的地方） ---------- */
  // st = {static: <静态套 id>, dyn: <动态套 id 或 ''>}。
  function commit(st) {
    staticId = st.static;
    dynId = st.dyn;
    root.setAttribute('data-bg', dynId || staticId);
    // shader 跑不跑由它自己读属性决定（这个文件不认识「动态」以外的任何细节）
    if (window.__bg && window.__bg.refresh) window.__bg.refresh();
    // 隐私模式下 localStorage 会抛，存不上就只当次生效，不影响切换本身。
    try {
      localStorage.setItem('pref-bg', staticId);
      localStorage.setItem('pref-bg-dyn', dynId);
    } catch (e) { /* 忽略 */ }
    sync();
    live.textContent = trigger.title;
  }

  /* ---------- 切换 ---------- */
  // 目标状态 → 过渡 → 落定。三种情形共用这一条路径：
  //   静态 → 静态：淡出旧栈；静态 → 动态：淡出旧栈；动态 → 静态：从上淡入新壁纸；
  //   动态 → 动态：没有图可淡，画布自己在换程序时压一下（bg-shader.js 里）。
  function go(st) {
    if (reduced()) { commit(st); return; }
    var url = st.dyn ? '' : urlOf(st.static, themeKey());
    if (hasImage()) {
      var mine = makeGhost(null);
      if (!mine) { commit(st); return; }
      // ghost 此刻已经盖住旧图（画面与点击前一致），所以这段等目标图就绪的时间里不会露底色
      decodeThen(url, function () {
        // 连点：这期间另一次切换已经把这一层收掉/换掉了，就交给那一次去收尾
        if (ghost !== mine) return;
        commit(st);
        void mine.offsetHeight;   // 强制一次样式计算，给下面的过渡确立起始值
        dropGhost(false);

      });
      return;
    }
    if (!url) { commit(st); return; }
    const request = version;
    decodeThen(url, function () { if (request === version) fadeInWallpaper(url, st); });
  }
})();
