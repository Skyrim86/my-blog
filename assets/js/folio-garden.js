/* folio-garden.js — 读本的页边「花信」：一条随阅读生长的墨藤。
 *
 * Auto-inits on a page that has `.reader-main .post-content`, and only when:
 *   - at least 4 visible h2 exist inside that article's .post-content blocks,
 *   - viewport width >= 1280,
 *   - a fine pointer is available ((any-pointer: fine) or (pointer: fine)).
 * When a condition stops holding the fixed canvas is removed and no rAF runs.
 *
 * Layout: a compact, deterministic space-colonization-inspired vine (attractors
 * -> nearest branch node -> weighted direction -> perturbed step -> kill
 * distance), seeded from location.pathname. The canvas is a fixed, aria-hidden
 * decoration <= 120 css px wide (CSS in 50-effects.css), placed in the right
 * margin. Leaf i belongs to visible h2 i (document order); leaves sit from the
 * bottom (first heading) upward. There are no buttons or hover tooltips.
 *
 * Reading progress: active = last heading whose top has crossed the reading
 * line (34% of viewport); progress = (active+1)/count, or 0 before the first.
 * Earlier leaves/branches are inked, the current leaf is highlighted, future
 * ones stay faint. A leaf click (26 css px effective hit radius, nearest leaf)
 * scrolls its heading to the top. Keyboard readers just use the real headings;
 * the canvas is decorative and aria-hidden.
 *
 * Motion: static by default; only a ~300ms tween runs when the section
 * changes. rAF is paused while the article is off screen or the tab is hidden.
 * prefers-reduced-motion jumps straight to the new state (no tween). Resize,
 * ResizeObserver and document.fonts.ready re-measure through a throttled
 * relayout. Print hides the canvas via CSS.
 *
 * Read-only stats: window.__folioGarden -> { ready, count, active, progress,
 *   running, leaves }. `leaves` is an additive QA getter: [{ index, x, y,
 *   cx, cy }] in CSS pixels relative to the canvas' top-left (x/y = leaf
 *   base, cx/cy = hit centre). active is 0-based (-1 before the first
 *   heading). count is 0 when not ready. running is true only while the short
 *   section tween is on the rAF queue.
 */
(function () {
  'use strict';
  if (window.__folioGarden) return;

  var doc = document;
  var root = doc.documentElement;
  var TWEEN_MS = 300;
  var MIN_WIDTH = 1280;
  var MIN_HEADINGS = 4;
  var HIT_RADIUS = 26;
  var MAX_DPR = 2;

  /* public read-only state */
  var ready = false;
  var count = 0;
  var active = -1;
  var running = false;

  var article = null;
  var initialized = false;
  var canvas = null;
  var ctx = null;
  var dpr = 1;
  var W = 0, H = 0;
  var nodes = [], leaves = [], headingEls = [];
  var tops = [];
  var displayFocus = -1;
  var tweenRaf = 0, tweenStart = 0, tweenFrom = -1, tweenTo = -1;
  var palette = null;
  var layoutTimer = 0;
  var inView = true;
  var io = null, ro = null, themeObserver = null;
  var reduceMq = null, fineMq = null;

  function reduced() { return !!(reduceMq && reduceMq.matches); }
  function finePointer() {
    try {
      return (window.matchMedia && (window.matchMedia('(any-pointer: fine)').matches || window.matchMedia('(pointer: fine)').matches));
    } catch (e) { return false; }
  }

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function hashPath(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- discover / eligibility ---------------- */

  function isVisibleHeading(el) {
    if (!el || !el.getClientRects || !el.getClientRects().length) return false;
    try {
      var cs = window.getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.display !== 'none';
    } catch (e) { return true; }
  }

  function collectHeadings() {
    if (!article) return [];
    var list = article.querySelectorAll('.post-content h2');
    var out = [];
    for (var i = 0; i < list.length; i++) if (isVisibleHeading(list[i])) out.push(list[i]);
    return out;
  }

  function eligible(list) {
    return list.length >= MIN_HEADINGS && (window.innerWidth || 0) >= MIN_WIDTH && finePointer();
  }

  /* ---------------- palette ---------------- */

  function readPalette() {
    try {
      var cs = window.getComputedStyle(canvas || article || root);
      function tok(name, fallback) {
        var v = cs.getPropertyValue(name);
        v = v && v.replace(/^\s+|\s+$/g, '');
        return v || fallback;
      }
      palette = {
        ink: tok('--f-ink', '#142b4c'),
        inkSoft: tok('--f-ink-soft', '#304963'),
        accent: tok('--f-accent', '#2e5a94'),
        accentDeep: tok('--f-accent-deep', '#1f4174'),
        sea: tok('--f-sea', '#86bfd0'),
        metal: tok('--f-metal', '#987641'),
        muted: tok('--f-muted', '#52677e')
      };
    } catch (e) {
      palette = { ink: '#142b4c', inkSoft: '#304963', accent: '#2e5a94', accentDeep: '#1f4174', sea: '#86bfd0', metal: '#987641', muted: '#52677e' };
    }
  }

  /* ---------------- deterministic colony ---------------- */

  function makeLayout() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(48, Math.round(rect.width));
    H = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));

    var rng = mulberry32((hashPath(location.pathname) ^ 0x9E3779B9) >>> 0);
    var n = count;
    var phase = rng() * Math.PI * 2;
    var topY = 74;
    var baseY = H - 58;
    var span = Math.max(36, baseY - topY);
    var stepY = n > 1 ? span / (n - 1) : span / 2;

    leaves = [];
    for (var i = 0; i < n; i++) {
      var ly = baseY - i * stepY;
      var len = clamp(14 + rng() * 6, 9, 23) * clamp(stepY / 34, 0.72, 1);
      var ang = -0.62 + (rng() - 0.5) * 0.75;
      var wid = len * (0.40 + rng() * 0.08);
      var maxBase = W - 7 - Math.abs(Math.cos(ang)) * len;
      var minBase = W * 0.30;
      var wantX = W * (0.62 + 0.17 * Math.sin(i * 1.37 + phase));
      var lx = clamp(wantX, Math.min(minBase, maxBase), Math.max(minBase, maxBase));
      leaves.push({
        index: i, x: lx, y: ly, len: len, wid: wid, angle: ang,
        tone: rng() < 0.26 ? 'gold' : 'blue',
        x2: lx + Math.cos(ang) * len, y2: ly + Math.sin(ang) * len
      });
    }

    var rootY = H - 28;
    var root = { id: 0, x: W * 0.30, y: rootY, parent: -1, children: 0, sub: 1, depth: 0, r: 1 };
    nodes = [root];

    var attrs = [];
    for (var gy = rootY - 12; gy > topY - 34; gy -= 12) {
      var t = (rootY - gy) / Math.max(1, rootY - topY);
      attrs.push({
        x: W * 0.30 + W * 0.14 * Math.sin(t * 2.5 + phase) - W * 0.04 * t,
        y: gy, leaf: -1
      });
    }
    for (var li = 0; li < leaves.length; li++) attrs.push({ x: leaves[li].x, y: leaves[li].y, leaf: li });

    var step = clamp(W * 0.062, 5.4, 7.2);
    var influence = step * 5.2;
    var kill = step * 1.3;
    var inf2 = influence * influence, kill2 = kill * kill;
    var maxIter = 90;

    for (var iter = 0; iter < maxIter && attrs.length; iter++) {
      var marks = {};
      for (var ai = attrs.length - 1; ai >= 0; ai--) {
        var a = attrs[ai];
        var best = -1, bestD = Infinity;
        for (var ni = 0; ni < nodes.length; ni++) {
          var dx = a.x - nodes[ni].x, dy = a.y - nodes[ni].y;
          var d2 = dx * dx + dy * dy;
          if (d2 < bestD) { bestD = d2; best = ni; }
        }
        if (best < 0) { attrs.splice(ai, 1); continue; }
        if (bestD <= kill2) { attrs.splice(ai, 1); continue; }
        if (bestD > inf2) continue;
        var inv = 1 / Math.sqrt(bestD);
        var mk = marks[best] || (marks[best] = { x: 0, y: 0, n: 0, node: nodes[best] });
        mk.x += (a.x - nodes[best].x) * inv;
        mk.y += (a.y - nodes[best].y) * inv;
        mk.n++;
      }

      var added = 0;
      for (var key in marks) {
        if (!Object.prototype.hasOwnProperty.call(marks, key)) continue;
        var m = marks[key], node = m.node;
        if (node.children >= 3) continue;
        var vx = m.x, vy = m.y, vl = Math.hypot(vx, vy);
        if (vl < 1e-6) continue;
        vx /= vl; vy /= vl;
        if (node.parent >= 0) {
          var p = nodes[node.parent];
          var ix = node.x - p.x, iy = node.y - p.y, il = Math.hypot(ix, iy) || 1;
          vx += (ix / il) * 0.23; vy += (iy / il) * 0.23;
          vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
        }
        var jitter = (rng() * 2 - 1) * 0.44;
        var ca = Math.cos(jitter), sa = Math.sin(jitter);
        var rx = vx * ca - vy * sa, ry = vx * sa + vy * ca;
        var nx = node.x + rx * step, ny = node.y + ry * step;
        if (nx < 4 || nx > W - 4 || ny < topY - 56 || ny > H - 5) continue;
        var min2 = (step * 0.62) * (step * 0.62);
        var ok = true;
        for (var j = 0; j < nodes.length; j++) {
          var ox = nodes[j].x - nx, oy = nodes[j].y - ny;
          if (ox * ox + oy * oy < min2) { ok = false; break; }
        }
        if (!ok) continue;
        var nn = { id: nodes.length, x: nx, y: ny, parent: node.id, children: 0, sub: 1, depth: node.depth + 1, r: 1 };
        nodes.push(nn);
        node.children++;
        added++;
        for (var ki = attrs.length - 1; ki >= 0; ki--) {
          var adx = attrs[ki].x - nx, ady = attrs[ki].y - ny;
          if (adx * adx + ady * ady <= kill2) attrs.splice(ki, 1);
        }
      }
      if (!added) break;
    }

    // subtree sizes -> tapered branch radii
    for (var s = nodes.length - 1; s > 0; s--) nodes[nodes[s].parent].sub += nodes[s].sub;
    var total = nodes.length || 1;
    for (var r = 0; r < nodes.length; r++) {
      nodes[r].r = 0.55 + 2.45 * Math.pow(nodes[r].sub / total, 0.62);
    }
    // heights -> reading zone (0 at root, count-1 at the top leaf)
    var yMax = leaves.length ? leaves[leaves.length - 1].y : topY;
    for (var q = 0; q < nodes.length; q++) {
      nodes[q].zone = clamp((rootY - nodes[q].y) / Math.max(1, rootY - yMax) * (count - 1), 0, count - 1);
    }
    // nearest branch node per leaf, for the petiole twig + hit geometry
    for (var l = 0; l < leaves.length; l++) {
      var lf = leaves[l], near = 0, nd = Infinity;
      for (var t2 = 0; t2 < nodes.length; t2++) {
        var qx = lf.x - nodes[t2].x, qy = lf.y - nodes[t2].y;
        var qd = qx * qx + qy * qy;
        if (qd < nd) { nd = qd; near = t2; }
      }
      lf.node = near;
      // hit centre sits inside the leaf blade
      lf.cx = lf.x + Math.cos(lf.angle) * lf.len * 0.55;
      lf.cy = lf.y + Math.sin(lf.angle) * lf.len * 0.55;
    }
    tops = [];
    for (var hi = 0; hi < headingEls.length; hi++) {
      tops.push(headingEls[hi].getBoundingClientRect().top + window.scrollY);
    }
  }

  /* ---------------- drawing ---------------- */

  function leafInk(i) { return clamp(displayFocus - i + 1, 0, 1); }
  function leafHl(i) { return clamp(1 - Math.abs(displayFocus - i), 0, 1); }

  function leafPath(c, lf) {
    var len = lf.len, wid = lf.wid;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(len * 0.28, -wid, len * 0.72, -wid * 0.86, len, 0);
    c.bezierCurveTo(len * 0.70, wid * 0.9, len * 0.30, wid * 0.98, 0, 0);
    c.closePath();
  }

  function draw() {
    if (!ctx || !palette) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // branches: faint when ahead of the reader, inked once passed
    for (var i = 1; i < nodes.length; i++) {
      var n = nodes[i], p = nodes[n.parent];
      var ink = clamp(displayFocus + 1 - n.zone, 0, 1);
      ctx.globalAlpha = 0.15 + 0.62 * ink;
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = Math.max(0.55, (p.r + n.r) * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(n.x, n.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.15 + 0.62 * clamp(displayFocus + 1, 0, 1);
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.arc(nodes[0].x, nodes[0].y, nodes[0].r, 0, Math.PI * 2);
    ctx.fill();

    // petioles: small twig from the nearest branch node to each leaf base
    for (var li = 0; li < leaves.length; li++) {
      var lf = leaves[li], nn = nodes[lf.node];
      var inkl = leafInk(li);
      ctx.globalAlpha = 0.13 + 0.58 * inkl;
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(nn.x, nn.y);
      ctx.quadraticCurveTo(
        (nn.x + lf.x) / 2 + (lf.y - nn.y) * 0.10,
        (nn.y + lf.y) / 2 - (lf.x - nn.x) * 0.10,
        lf.x, lf.y
      );
      ctx.stroke();
    }

    // leaves
    for (var k = 0; k < leaves.length; k++) {
      var l3 = leaves[k];
      var ink3 = leafInk(k), hl = leafHl(k);

      ctx.save();
      ctx.translate(l3.x, l3.y);
      ctx.rotate(l3.angle);
      var baseAlpha = 0.15 + 0.68 * ink3;
      ctx.globalAlpha = baseAlpha;
      ctx.fillStyle = (l3.tone === 'gold' && ink3 > 0.3) ? palette.metal : palette.ink;
      leafPath(ctx, l3);
      ctx.fill();
      // midrib: a faint leaf-coloured line, only once inked enough to read
      if (ink3 > 0.25) {
        ctx.globalAlpha = 0.22 + 0.36 * ink3;
        ctx.strokeStyle = palette.sea;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(l3.len * 0.13, 0);
        ctx.quadraticCurveTo(l3.len * 0.55, -l3.wid * 0.12, l3.len * 0.9, 0);
        ctx.stroke();
      }
      ctx.restore();

      if (hl > 0.015) {
        // current leaf: accent ink plus a soft glow. No permanent animation.
        ctx.save();
        ctx.translate(l3.x, l3.y);
        ctx.rotate(l3.angle);
        ctx.globalAlpha = Math.min(1, 0.35 + 0.65 * hl);
        ctx.shadowColor = palette.accent;
        ctx.shadowBlur = 15 * hl;
        ctx.fillStyle = palette.accent;
        leafPath(ctx, l3);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 0.9 * hl;
        ctx.fillStyle = palette.accentDeep;
        leafPath(ctx, l3);
        ctx.fill();
        ctx.restore();

        // small seed-dot at the leaf base marks the current section
        ctx.globalAlpha = 0.85 * hl;
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(l3.x, l3.y, 1.4 + 1.2 * hl, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.32 * hl;
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(l3.x, l3.y, 3.6 + 1.6 * hl, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- scroll progress + tween ---------------- */

  function activeFromScroll() {
    if (!tops.length) return -1;
    var line = (window.innerHeight || 800) * 0.34;
    var y = (window.scrollY || window.pageYOffset || 0) + line;
    var a = -1;
    for (var i = 0; i < tops.length; i++) {
      if (y >= tops[i]) a = i; else break;
    }
    return a;
  }

  function stopTween() {
    if (tweenRaf) window.cancelAnimationFrame(tweenRaf);
    tweenRaf = 0;
    running = false;
  }

  function tweenStep(now) {
    tweenRaf = 0;
    if (!ready) { running = false; return; }
    if (doc.hidden || !inView) { running = false; return; }   // paused; resume re-syncs
    var t = clamp((now - tweenStart) / TWEEN_MS, 0, 1);
    var e = 1 - Math.pow(1 - t, 3);
    displayFocus = tweenFrom + (tweenTo - tweenFrom) * e;
    draw();
    if (t < 1) {
      tweenRaf = window.requestAnimationFrame(tweenStep);
      running = true;
    } else {
      displayFocus = tweenTo;
      running = false;
      draw();
    }
  }

  function startTween(to) {
    tweenFrom = displayFocus;
    tweenTo = to;
    tweenStart = performance.now();
    if (tweenRaf) return;
    running = true;
    tweenRaf = window.requestAnimationFrame(tweenStep);
  }

  function syncActive(animate) {
    if (!ready) return;
    var next = activeFromScroll();
    if (next !== active) {
      active = next;
      if (!animate || reduced() || doc.hidden || !inView) {
        stopTween();
        displayFocus = active;
        draw();
      } else {
        startTween(active);
      }
      return;
    }
    // Same section, but a tween that was paused mid-flight must resume.
    if (!animate || reduced() || doc.hidden || !inView) {
      if (displayFocus !== active) { stopTween(); displayFocus = active; draw(); }
      return;
    }
    if (!tweenRaf && displayFocus !== active) startTween(active);
  }

  function onScroll() {
    if (!ready || doc.hidden || !inView) return;
    syncActive(true);
  }

  /* ---------------- click a leaf -> jump to its heading ---------------- */

  function hitTest(clientX, clientY) {
    if (!ready || !leaves.length) return -1;
    var rect = canvas.getBoundingClientRect();
    var sx = rect.width ? W / rect.width : 1;
    var sy = rect.height ? H / rect.height : 1;
    var px = (clientX - rect.left) * sx;
    var py = (clientY - rect.top) * sy;
    if (px < -HIT_RADIUS || py < -HIT_RADIUS || px > W + HIT_RADIUS || py > H + HIT_RADIUS) return -1;
    var best = -1, bestD = HIT_RADIUS + 0.001;
    for (var i = 0; i < leaves.length; i++) {
      var l = leaves[i];
      var d = Math.hypot(px - l.cx, py - l.cy);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function jumpTo(i) {
    var el = headingEls[i];
    if (!el) return;
    var header = doc.querySelector('.folio-header');
    var hh = 0;
    try { hh = header ? header.getBoundingClientRect().height : 0; } catch (e) { hh = 0; }
    var y = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0) - hh - 24;
    try {
      window.scrollTo({ top: Math.max(0, y), behavior: reduced() ? 'auto' : 'smooth' });
    } catch (e) {
      window.scrollTo(0, Math.max(0, y));
    }
  }

  function onCanvasClick(e) {
    var i = hitTest(e.clientX, e.clientY);
    if (i >= 0) jumpTo(i);
  }

  /* ---------------- lifecycle ---------------- */

  function teardownCanvas() {
    stopTween();
    if (canvas) {
      canvas.removeEventListener('click', onCanvasClick);
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    canvas = null;
    ctx = null;
    nodes = []; leaves = []; tops = [];
    ready = false; count = 0; active = -1; running = false;
    displayFocus = -1;
  }

  function ensureCanvas() {
    if (canvas) return;
    canvas = doc.createElement('canvas');
    canvas.className = 'folio-garden-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'presentation');
    canvas.addEventListener('click', onCanvasClick);
    (doc.body || doc.documentElement).appendChild(canvas);
    ctx = canvas.getContext('2d');
  }

  function scheduleLayout() {
    if (!initialized) return;
    if (layoutTimer) window.clearTimeout(layoutTimer);
    layoutTimer = window.setTimeout(function () { layoutTimer = 0; relayout(); }, 140);
  }

  function relayout() {
    if (!initialized) return;
    var list = collectHeadings();
    if (!eligible(list)) {
      if (canvas) teardownCanvas();
      else { ready = false; count = 0; active = -1; running = false; displayFocus = -1; }
      return;
    }
    if (count !== list.length && canvas) {
      // heading count changed: rebuild everything on a fresh canvas
      teardownCanvas();
    }
    headingEls = list;
    count = list.length;
    if (!canvas) ensureCanvas();
    if (canvas) canvas.style.removeProperty('display');
    readPalette();
    stopTween();
    makeLayout();
    ready = true;
    active = activeFromScroll();
    displayFocus = active;
    draw();
  }

  function init() {
    if (initialized) return;
    article = doc.querySelector('.reader-main');
    if (!article) return;
    var hasContent = !!article.querySelector('.post-content');
    if (!hasContent) return;
    initialized = true;

    try {
      reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      fineMq = window.matchMedia ? window.matchMedia('(any-pointer: fine)') : null;
    } catch (e) { reduceMq = null; fineMq = null; }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleLayout, { passive: true });
    window.addEventListener('load', scheduleLayout, { passive: true });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) { stopTween(); return; }
      if (ready) syncActive(true);
    });

    if (reduceMq) {
      var onReduce = function () {
        if (!ready) return;
        if (reduced()) { stopTween(); displayFocus = active; draw(); }
      };
      if (reduceMq.addEventListener) reduceMq.addEventListener('change', onReduce);
      else if (reduceMq.addListener) reduceMq.addListener(onReduce);
    }
    if (fineMq) {
      var onFine = function () { scheduleLayout(); };
      if (fineMq.addEventListener) fineMq.addEventListener('change', onFine);
      else if (fineMq.addListener) fineMq.addListener(onFine);
    }

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
        if (!inView) { stopTween(); return; }
        if (ready) syncActive(true);
      }, { threshold: 0 });
      io.observe(article);
    }

    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { scheduleLayout(); });
      ro.observe(article);
    }

    if ('MutationObserver' in window) {
      themeObserver = new MutationObserver(function () {
        if (!ready) return;
        readPalette();
        draw();                       // one static repaint for the new theme
      });
      themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }

    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(scheduleLayout, function () {});
    }

    relayout();
    scheduleLayout();                 // second pass after first layout settles
  }

  /* ---------------- public, read-only ---------------- */

  var api = {};
  try {
    Object.defineProperties(api, {
      ready: { get: function () { return ready; }, enumerable: true },
      count: { get: function () { return count; }, enumerable: true },
      active: { get: function () { return active; }, enumerable: true },
      progress: { get: function () { return count > 0 && active >= 0 ? Math.min(1, (active + 1) / count) : 0; }, enumerable: true },
      running: { get: function () { return running; }, enumerable: true },
      leaves: {
        get: function () {
          if (!ready) return Object.freeze([]);
          var out = [];
          for (var i = 0; i < leaves.length; i++) {
            out.push(Object.freeze({
              index: i, x: leaves[i].x, y: leaves[i].y,
              cx: leaves[i].cx, cy: leaves[i].cy
            }));
          }
          return Object.freeze(out);
        },
        enumerable: true
      }
    });
    window.__folioGarden = Object.freeze(api);
  } catch (e) {
    window.__folioGarden = api;
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
