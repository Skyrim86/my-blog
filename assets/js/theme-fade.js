// 首页由画面右侧向左过渡，阅读页只淡入。PaperMod 仍负责切换属性和保存偏好。
// 不支持视图过渡的浏览器使用下面的局部颜色与壁纸淡入。
(function () {
  'use strict';

  var root = document.documentElement;
  var FADE_MS = 320;              // 与 20-theme-fade.css 的 300ms 对齐（略长，见那里的注释）
  var GHOST_MS = 250;             // 与 00-theme.css 里 .bg-ghost 的 transition 时长一致
  var DECODE_MAX_MS = 600;        // 目标壁纸没就绪时最多等这么久，超时就照淡（同 bg-switch.js）
  var SAFETY_MS = 1500;           // 兜底：万一 observer 没等到翻转，别让 ghost 永远盖着页面

  function reduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- 一、颜色过渡 ---------- */

  var fadeTimer = null;

  function pulseFadeClass() {
    root.classList.add('theme-fading');
    if (fadeTimer) window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(function () {
      fadeTimer = null;
      root.classList.remove('theme-fading');
    }, FADE_MS);
  }

  /* ---------- 二、壁纸交叉淡入 ---------- */

  var ghost = null;
  var ghostTimer = null;
  var safetyTimer = null;

  // 读当前 body::before 的**已解析**背景栈（含蒙版渐变与图片 URL），CSS 里不抄第二份。
  function bgStack() {
    var cs;
    try {
      cs = getComputedStyle(document.body, '::before');
    } catch (e) {
      return null;
    }
    if (!cs) return null;
    var bg = cs.backgroundImage;
    if (!bg || bg === 'none') return null;
    return {
      image: bg,
      size: cs.backgroundSize,
      position: cs.backgroundPosition,
      repeat: cs.backgroundRepeat
    };
  }

  function makeGhost(stack) {
    dropGhost(true);            // 连点：上一层的淡出立刻收掉，不叠层
    var el = document.createElement('div');
    el.className = 'bg-ghost';
    el.setAttribute('aria-hidden', 'true');
    el.style.backgroundImage = stack.image;
    el.style.backgroundSize = stack.size;
    el.style.backgroundPosition = stack.position;
    el.style.backgroundRepeat = stack.repeat;
    document.body.insertBefore(el, document.body.firstChild);
    ghost = el;
    safetyTimer = window.setTimeout(function () {
      safetyTimer = null;
      dropGhost(true);
    }, SAFETY_MS);
  }

  function dropGhost(immediately) {
    if (safetyTimer) {
      window.clearTimeout(safetyTimer);
      safetyTimer = null;
    }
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
    // 兜底：过渡被中断（掉帧、中途改了「减少动态」设置）时别把图层永久留在页面上
    ghostTimer = window.setTimeout(done, GHOST_MS + 150);
  }

  // 等「下一帧」，但必须有定时器兜底：后台标签页里 rAF 不跑。要的只是「ghost 先被画过一次」，
  // 不画就加 class，浏览器会认为前后样式属于同一帧、过渡不成立、直接跳变。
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

  // 背景栈是「渐变, url("…")」，取出图片 URL 先 decode 一下：只下载不解码的话，淡出那一刻
  // 仍要现解码。取不到 URL（纯渐变 = 背景被关掉）就直接进下一步，不等。
  function bgUrl(stack) {
    var m = stack.image.match(/url\((["']?)([^"')]+)\1\)/g);
    if (!m || !m.length) return '';
    var last = m[m.length - 1];
    return last.replace(/^url\((["']?)/, '').replace(/["']?\)$/, '');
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

  // 只对用户发起的切换截取一对视图，避免给公式的数千个节点分配动画。
  var active = null;
  var replay = false;
  function swap(button) {
    var job = { applied: false };
    function commit() {
      if (job.applied) return;
      job.applied = true;
      replay = true;
      try { button.click(); } finally { replay = false; }
    }
    function finish() {
      if (active !== job) return;
      active = null;
      root.classList.remove('theme-sweep', 'theme-landscape');
    }
    active = job;
    root.classList.add('theme-sweep');
    var scene = document.querySelector('.home-hero');
    if (scene && scene.getBoundingClientRect().bottom > 0) root.classList.add('theme-landscape');
    try {
      job.transition = document.startViewTransition(commit);
      job.transition.ready.catch(function () {}); // 连点或被导航打断时浏览器跳过动画
      job.transition.finished.then(finish, finish);
    } catch (error) {
      finish();
      // 捕获阶段的原生点击尚未被拦截，直接交给主题。
      return false;
    }
    return true;
  }

  document.addEventListener('click', function (e) {
    if (replay) return;
    var button = e.target.closest && e.target.closest('#theme-toggle');
    if (!button) return;
    if (active) {
      active.transition.skipTransition();
      // 再次点击直接交给主题。即使上次回调还在排队，两次翻转也都会执行。
      return;
    }
    if (reduced()) return;
    if (document.startViewTransition && swap(button)) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    pulseFadeClass();
    var stack = bgStack();
    if (stack) makeGhost(stack);
  }, true);

  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (active) return;
      if (reduced()) {
        dropGhost(true);
        return;
      }
      // 兜底：主题被别的方式改掉（不经过那个按钮）时，颜色过渡仍然要有。类已存在时是幂等的。
      pulseFadeClass();
      var mine = ghost;
      if (!mine) return;                    // 没建到 ghost（背景关掉、或漏了点击）：只做颜色过渡
      // 此刻属性已经翻过，读到的就是**新**背景栈 —— 要等的正是它的图
      var next = bgStack();
      decodeThen(bgUrl(next || { image: '' }), function () {
        // 连点：这期间另一次切换已经把它收掉/换掉了，就交给那一次收尾
        if (!ghost || ghost !== mine) return;
        void mine.offsetHeight;             // 强制一次样式计算，给下面的过渡确立起始值
        dropGhost(false);
      });
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
})();
