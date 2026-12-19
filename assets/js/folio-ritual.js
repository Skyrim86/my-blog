/* folio-ritual.js — 首页换场的「鱼跃成鸟」。
 *
 * 只在访客主动切换主题、且调用方明确调用 play() 时播放：
 *   window.__folioRitual.play(apply, direction) -> boolean
 *     direction: 'to-dark' | 'to-light'；apply: 同步切换主题的函数。
 *     true  = 动画已经启动，并且由本模块在动画中点（约 430ms）调用 apply 一次。
 *     false = 未启动（尚未预载、图片失败、减少动态、粗指针、saveData、隐藏页、
 *             页面缺 body 或正在播放时），调用方自行立即 apply，行为不丢。
 *   window.__folioRitual.cancel() -> boolean
 *     立即收尾。若本次播放尚未到中点，会同步补调 apply 一次（且只一次）。
 *     没有播放时是 no-op。第二次点击由调用方调用它。
 *   window.__folioRitual.preload() -> Promise<boolean>
 *     取图并 decode 两枚精灵，只在切换意图 / 空闲期调用；不创建 DOM、不播动画。
 *   window.__folioRitual.state -> 只读快照 { ready, running, stage, error }
 *     stage: 'idle' | 'loading' | 'rise' | 'turn' | 'settle'。
 *
 * 图像地址优先读脚本标签的 data-goldfish / data-firebird（由模板给全路径，
 * 例如 /my-blog/bell/ritual/sprite-goldfish.webp）；缺省时相对脚本所在
 * 目录取 ../bell/ritual/。精灵是黑底发光线稿，页面用 mix-blend-mode: screen
 * 叠在深色幕布上，黑色隐去，所以两枚图都是 RGB WebP。
 * 遮罩固定、pointer-events:none、aria-hidden，不锁滚动，不拦截点击，无全局键。
 * 总时长 860ms，中点 430ms；填充只写在本模块自建的 .folio-ritual 节点上。
 */
(function () {
  'use strict';

  if (window.__folioRitual) return;

  var doc = document;
  var root = doc.documentElement;
  var DURATION = 860;          // 全程 < 0.9s
  var MIDPOINT = 430;          // 主题提交帧
  var TURN_END = 580;          // 中点后的“焰羽成形”小段
  var FISH_FILE = 'bell/ritual/sprite-goldfish.webp';
  var BIRD_FILE = 'bell/ritual/sprite-firebird.webp';

  var script = doc.currentScript || doc.querySelector('script[data-goldfish][data-firebird]') ||
    doc.querySelector('script[src*="folio-ritual"]');

  function absolute(value, base) {
    try { return new URL(value, base || doc.baseURI).href; } catch (e) { return value || ''; }
  }

  function spriteUrl(dataName, fileName) {
    var given = script && script.getAttribute('data-' + dataName);
    if (given) return absolute(given, doc.baseURI);
    // 相对脚本自身解析：/my-blog/js/xxx.js -> /my-blog/bell/ritual/xxx.webp
    if (script && script.src) return absolute('../' + fileName, script.src);
    return absolute(fileName, doc.baseURI);
  }

  var fishUrl = spriteUrl('goldfish', FISH_FILE);
  var birdUrl = spriteUrl('firebird', BIRD_FILE);

  var ready = false;
  var running = false;
  var stage = 'idle';
  var error = null;
  var loading = null;
  var sprites = null;             // { fish: HTMLImageElement, bird: HTMLImageElement }
  var pendingApply = null;
  var applied = false;
  var timers = [];
  var overlay = null;
  var nodes = null;
  var animations = [];

  function snapshot() {
    return Object.freeze({ ready: ready, running: running, stage: stage, error: error });
  }

  function reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  function coarse() {
    try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
    catch (e) { return false; }
  }

  function saveData() {
    try {
      var c = navigator.connection;
      return !!(c && c.saveData === true);
    } catch (e) { return false; }
  }

  function canAnimate() {
    return !!(
      window.Element && Element.prototype.animate &&
      doc.body && !doc.hidden &&
      !reduced() && !coarse() && !saveData()
    );
  }

  /* ---------- 预载：只在切换意图/空闲期调用 ---------- */

  function loadImage(url, label) {
    return new Promise(function (resolve, reject) {
      if (!url) { reject(new Error(label + ' sprite has no URL')); return; }
      var img = new Image();
      img.decoding = 'async';
      img.alt = '';
      img.draggable = false;
      img.onload = function () {
        if (typeof img.decode === 'function') {
          img.decode().then(function () { resolve(img); }, function () { resolve(img); });
        } else resolve(img);
      };
      img.onerror = function () { reject(new Error(label + ' sprite failed to load: ' + url)); };
      img.src = url;
    });
  }

  function preload() {
    if (ready && sprites) return Promise.resolve(true);
    if (loading) return loading;
    stage = 'loading';
    loading = Promise.all([
      loadImage(fishUrl, 'goldfish'),
      loadImage(birdUrl, 'firebird')
    ]).then(function (imgs) {
      sprites = { fish: imgs[0], bird: imgs[1] };
      ready = true;
      error = null;
      return true;
    }).catch(function (err) {
      ready = false;
      error = String((err && err.message) || err || 'sprite preload failed');
      return false;
    }).then(function (ok) {
      loading = null;
      if (stage === 'loading') stage = 'idle';
      return ok;
    });
    return loading;
  }

  /* ---------- 遮罩（一次创建，多次复用） ---------- */

  function buildOverlay(direction) {
    if (!overlay) {
      overlay = doc.createElement('div');
      overlay.className = 'folio-ritual';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.hidden = true;
      overlay.innerHTML =
        '<div class="folio-ritual__veil"></div>' +
        '<div class="folio-ritual__glow"></div>' +
        '<svg class="folio-ritual__trail" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
          '<defs><linearGradient id="folio-ritual-ink" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#ffe8aa"/><stop offset=".5" stop-color="#ffb26b"/><stop offset="1" stop-color="#ff5f78"/>' +
          '</linearGradient></defs>' +
          '<path class="folio-ritual__trail-line" pathLength="1" d=""/>' +
        '</svg>' +
        '<div class="folio-ritual__ripple" aria-hidden="true"><i></i><i></i></div>' +
        '<div class="folio-ritual__courier">' +
          '<img class="folio-ritual__sprite folio-ritual__sprite--fish" alt="" draggable="false" decoding="async">' +
          '<img class="folio-ritual__sprite folio-ritual__sprite--bird" alt="" draggable="false" decoding="async">' +
        '</div>';
      doc.body.appendChild(overlay);
      nodes = {
        veil: overlay.querySelector('.folio-ritual__veil'),
        glow: overlay.querySelector('.folio-ritual__glow'),
        trail: overlay.querySelector('.folio-ritual__trail-line'),
        rings: overlay.querySelectorAll('.folio-ritual__ripple i'),
        ripple: overlay.querySelector('.folio-ritual__ripple'),
        courier: overlay.querySelector('.folio-ritual__courier'),
        fish: overlay.querySelector('.folio-ritual__sprite--fish'),
        bird: overlay.querySelector('.folio-ritual__sprite--bird')
      };
      nodes.fish.src = fishUrl;
      nodes.bird.src = birdUrl;
    }
    overlay.dataset.direction = direction;
    overlay.hidden = false;
  }

  function stopAnimations() {
    for (var i = 0; i < animations.length; i++) {
      try { animations[i].cancel(); } catch (e) { /* already gone */ }
    }
    animations = [];
    if (overlay) {
      // 兜底：清掉任何残留的 WAAPI 效果（例如动画由外部取消）。
      try { overlay.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); } catch (e) { /* old browser */ }
      overlay.hidden = true;
      overlay.removeAttribute('data-direction');
    }
    if (nodes) {
      nodes.trail.style.strokeDashoffset = '1';
      nodes.trail.style.opacity = '0';
    }
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    timers = [];
  }

  function after(ms, fn) { timers.push(window.setTimeout(fn, ms)); }

  function run(animation) {
    animations.push(animation);
    return animation;
  }

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------- 关键帧：鱼跃（to-dark）/ 鸟归（to-light） ---------- */

  function point(px, py) {
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 800;
    return { x: clamp(vw * px, 70, Math.max(70, vw - 70)), y: clamp(vh * py, 70, Math.max(70, vh - 70)) };
  }

  function courierFrames(direction) {
    var pct = direction === 'to-dark' ? [
      [.40, .72, .70, -10, 0], [.44, .67, .96, -6, 1], [.55, .53, 1.06, -8, 1],
      [.60, .42, 1.08, 0, 1], [.67, .30, .94, 5, 1], [.72, .22, .76, 8, .8], [.73, .20, .66, 8, 0]
    ] : [
      [.66, .26, .72, 6, 0], [.65, .30, .96, 4, 1], [.56, .48, 1.06, -6, 1],
      [.52, .56, 1.08, -2, 1], [.45, .70, .96, -8, 1], [.40, .79, .80, -10, .8], [.39, .81, .68, -10, 0]
    ];
    var offsets = [0, .12, .38, .50, .74, .90, 1];
    return pct.map(function (k, i) {
      var p = point(k[0], k[1]);
      return {
        offset: offsets[i],
        transform: 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + k[3] + 'deg) scale(' + k[2] + ')',
        opacity: k[4]
      };
    });
  }

  function spriteFrames(which, direction) {
    var dark = direction === 'to-dark';
    if (which === 'fish') {
      return dark ? [
        { opacity: 1, transform: 'rotate(-9deg) scale(.94)' },
        { opacity: 1, transform: 'rotate(-2deg) scale(1)', offset: .4 },
        { opacity: 0, transform: 'rotate(10deg) scale(.8)', offset: .5 },
        { opacity: 0, offset: 1 }
      ] : [
        { opacity: 0, offset: 0 },
        { opacity: 0, transform: 'rotate(-10deg) scale(.82)', offset: .42 },
        { opacity: .88, transform: 'rotate(-6deg) scale(.86)', offset: .53 },
        { opacity: 1, transform: 'rotate(0deg) scale(1)', offset: .68 },
        { opacity: 1, offset: .9 },
        { opacity: 0, transform: 'rotate(3deg) scale(1.04)', offset: 1 }
      ];
    }
    return dark ? [
      { opacity: 0, offset: 0 },
      { opacity: 0, transform: 'rotate(-16deg) scale(.84)', offset: .42 },
      { opacity: .9, transform: 'rotate(-9deg) scale(.88)', offset: .53 },
      { opacity: 1, transform: 'rotate(0deg) scale(1)', offset: .68 },
      { opacity: 1, offset: .9 },
      { opacity: 0, transform: 'rotate(5deg) scale(1.08)', offset: 1 }
    ] : [
      { opacity: 1, transform: 'rotate(4deg) scale(1)' },
      { opacity: 1, transform: 'rotate(0deg) scale(.98)', offset: .38 },
      { opacity: 0, transform: 'rotate(8deg) scale(.84)', offset: .52 },
      { opacity: 0, offset: 1 }
    ];
  }

  var TRAIL = {
    'to-dark': 'M 420 426 C 376 354 495 302 588 266 C 652 241 681 195 690 130',
    'to-light': 'M 662 150 C 706 238 606 300 532 338 C 466 374 424 424 404 480'
  };

  function buildAnimations(direction) {
    var dark = direction === 'to-dark';
    var opt = { duration: DURATION, easing: 'linear', fill: 'both' };
    var anims = [];

    anims.push(nodes.veil.animate(dark ? [
      { opacity: 0 }, { opacity: .58, offset: .16 }, { opacity: .88, offset: .46 },
      { opacity: .92, offset: .52 }, { opacity: .56, offset: .82 }, { opacity: 0 }
    ] : [
      { opacity: 0 }, { opacity: .54, offset: .16 }, { opacity: .84, offset: .46 },
      { opacity: .88, offset: .52 }, { opacity: .5, offset: .82 }, { opacity: 0 }
    ], opt));

    anims.push(nodes.glow.animate([
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.62) rotate(0deg)' },
      { opacity: .72, offset: .3, transform: 'translate(-50%,-50%) scale(.9) rotate(8deg)' },
      { opacity: .95, offset: .5, transform: 'translate(-50%,-50%) scale(1.08) rotate(12deg)' },
      { opacity: .5, offset: .78, transform: 'translate(-50%,-50%) scale(1.24) rotate(20deg)' },
      { opacity: 0, transform: 'translate(-50%,-50%) scale(1.4) rotate(24deg)' }
    ], opt));

    anims.push(nodes.courier.animate(courierFrames(direction), opt));
    anims.push(nodes.fish.animate(spriteFrames('fish', direction), opt));
    anims.push(nodes.bird.animate(spriteFrames('bird', direction), opt));

    nodes.trail.setAttribute('d', TRAIL[direction]);
    nodes.trail.style.strokeDasharray = '1 1';
    nodes.trail.style.strokeDashoffset = '1';
    nodes.trail.style.opacity = '0';
    anims.push(nodes.trail.animate([
      { strokeDashoffset: 1, opacity: 0 },
      { opacity: .82, offset: .08 },
      { strokeDashoffset: .16, opacity: .6, offset: .72 },
      { strokeDashoffset: 0, opacity: 0 }
    ], opt));

    var rippleAt = dark ? 20 : MIDPOINT + 70;
    for (var i = 0; i < nodes.rings.length; i++) {
      var ring = nodes.rings[i];
      anims.push(ring.animate([
        { transform: 'scale(.12)', opacity: .82 },
        { transform: 'scale(.62)', opacity: .36, offset: .56 },
        { transform: 'scale(1.14)', opacity: 0 }
      ], {
        duration: (dark ? 540 : 520) - i * 70,
        delay: rippleAt + i * 120,
        easing: 'cubic-bezier(.16,.68,.3,1)',
        fill: 'both'
      }));
    }

    return anims;
  }

  /* ---------- 播放 / 收尾 ---------- */

  function cleanupDom() {
    stopAnimations();
    nodes && nodes.rings.forEach(function (ring) {
      try { ring.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) { /* ignore */ }
    });
  }

  function finish() {
    if (!running) return;
    clearTimers();
    running = false;
    stage = 'idle';
    var pending = pendingApply;
    var needsApply = !!pending && !applied;
    pendingApply = null;
    applied = false;
    cleanupDom();
    if (needsApply) {
      try { pending(); } catch (err) {
        error = String((err && err.message) || err || 'apply failed');
      }
    }
  }

  function commit() {
    if (!running || applied) return;
    applied = true;
    stage = 'turn';
    var fn = pendingApply;
    if (fn) {
      try { fn(); } catch (err) {
        error = String((err && err.message) || err || 'apply failed');
      }
    }
    after(TURN_END - MIDPOINT, function () { if (running) stage = 'settle'; });
  }

  function play(apply, direction) {
    if (typeof apply !== 'function') return false;
    if (direction !== 'to-dark' && direction !== 'to-light') return false;
    // 若调用方在播放中再次 play：先把上一程结清（已提交则只收尾，未提交则补 apply），
    // 再由调用方按 false 的约定自己立即切换。正常第二次点击由调用方直接 cancel()。
    if (running) { finish(); return false; }
    if (!canAnimate()) return false;
    if (!ready || !sprites) {
      if (!loading) preload();          // 本次不播，但让下一次点击有机会用上
      return false;
    }

    error = null;
    applied = false;
    pendingApply = apply;
    running = true;
    stage = 'rise';

    try {
      buildOverlay(direction);
      animations = buildAnimations(direction);
    } catch (err) {
      error = String((err && err.message) || err || 'overlay failed');
      // Nothing was committed and the caller gets false: release our claim
      // without calling apply (the caller will do that itself).
      clearTimers();
      running = false;
      stage = 'idle';
      pendingApply = null;
      applied = false;
      stopAnimations();
      return false;
    }

    after(MIDPOINT, commit);
    after(DURATION, function () { finish(); });
    // 动画 Promise 先到就自然收尾；标签页切走/WAAPI 不结算时由上面的定时器兜底。
    Promise.all(animations.map(function (a) { return a.finished.catch(function () { return null; }); }))
      .then(function () { if (running) finish(); }, function () { if (running) finish(); });
    return true;
  }

  /* ---------- 全局生命周期（不注册任何键盘/滚动处理） ---------- */

  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden && running) finish();
  });
  window.addEventListener('pagehide', function () { if (running) finish(); });
  try {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches && running) finish(); });
    else if (mq.addListener) mq.addListener(function (e) { if (e.matches && running) finish(); });
  } catch (e) { /* matchMedia optional */ }

  var api = { play: play, cancel: function () { if (!running) return false; finish(); return true; }, preload: preload };
  try {
    Object.defineProperty(api, 'state', { get: snapshot, enumerable: true });
    window.__folioRitual = Object.freeze(api);
  } catch (e) {
    api.state = snapshot;
    window.__folioRitual = api;
  }
})();
