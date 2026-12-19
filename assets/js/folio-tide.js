/* folio-tide.js — 潮汐帖 · 月色焦散水盘 (WebGL2, no libraries, no bitmaps).
 *
 * Auto-inits each `[data-folio-tide] canvas.folio-tide-canvas`:
 *   - needs WebGL2 + EXT_color_buffer_float, a visible layout size, and no
 *     prefers-reduced-motion. Otherwise `.folio-tide[data-state="fallback"]`
 *     and the lead/designer's `.folio-tide-poster` stays visible.
 *   - ready plates get `data-state="ready"`. At rest the engraved poster
 *     stays visible: 50-effects.css reveals the canvas and hides the poster
 *     only while the host has `data-active="true"` (set here for the length
 *     of a burst). A lost context, failed shader compile or failed
 *     framebuffer falls back; the canvas is hidden and nothing throws.
 *   - water is a fixed-step 2D wave (RGBA16F height+velocity ping-pong) shown
 *     through a Hessian caustic. It is STATIC on load (seeded then drawn once)
 *     and simulates only after a pointer/tap: pointerdown drops one stone,
 *     pointermove (fine pointers only) adds a small impulse. No keyboard,
 *     no pointer capture, no preventDefault, no idle/ambient animation.
 *   - rAF stops when the field is damped or after MAX_ACTIVE_SECONDS of
 *     simulation time. It is suspended by IntersectionObserver while off
 *     screen and by visibilitychange while the tab is hidden.
 *   - simulation grid <= 384 x 228 CSS px (208 x 128 at <= 320 px plates);
 *     canvas backing store DPR cap 1.5 (1.25 for tiny plates).
 *   - palette follows html[data-theme] (MutationObserver redraws one frame;
 *     no loop).
 *
 * Read-only stats: window.__folioTide -> { ready, running, fallback, steps,
 *   ripples, maxSteps }. Aggregated over plates: steps/ripples are sums.
 *   steps = simulation steps of the current / most recent burst (reset to 0
 *   when a new burst starts; the initial static seed is not counted), so
 *   steps <= maxSteps always holds. maxSteps is the per-plate burst budget
 *   (660 = 150 Hz * 4.4 s). ripples counts pointerdown stones only.
 *   ready/running = any plate; fallback = at least one mount is in fallback
 *   and none is ready. With no plate every number is 0 and fallback is false:
 *   the module is a quiet no-op.
 */
(function () {
  'use strict';
  if (window.__folioTide) return;

  var doc = document;
  var root = doc.documentElement;

  var WAVE_K = 0.30;
  var WAVE_DAMP = 0.9955;
  var STEP_RATE = 150;             // steps per second of active time
  var MAX_STEPS_FRAME = 5;
  var MAX_ACTIVE_SECONDS = 4.4;    // wall target < 6s including measurement
  var SEED_STEPS = 54;
  var BURST_STEPS = Math.round(STEP_RATE * MAX_ACTIVE_SECONDS);
  var ENERGY_MIN = 2e-7;
  var FOCUS = 300.0;
  var STONE_R = 0.05;
  var STONE_A = -0.24;
  var STIR_R = 0.022;
  var STIR_A = 0.0020;
  var MAX_DPR = 1.5;
  var SMALL_DPR = 1.25;
  var MAX_SIM_W = 384, MAX_SIM_H = 228;
  var SMALL_SIM_W = 208, SMALL_SIM_H = 128;

  var reduce = null;
  try { reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { reduce = null; }
  function reduced() { return !!(reduce && reduce.matches); }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- GLSL ---------------- */

  var VS = '#version 300 es\nprecision highp float; in vec2 aPos; out vec2 vUv; void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos,0.,1.); }';

  var FS_SIM = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 o;',
    'uniform sampler2D uState;',
    'uniform vec2 uRes;',
    'uniform float uK;',
    'uniform float uDamp;',
    'uniform vec4 uStone;',
    'uniform vec4 uStir;',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / uRes;',
    '  vec2 px = 1.0 / uRes;',
    '  vec4 s = texture(uState, uv);',
    '  float h = s.r, v = s.g;',
    '  float hN = texture(uState, uv + vec2(0.0, px.y)).r;',
    '  float hS = texture(uState, uv - vec2(0.0, px.y)).r;',
    '  float hE = texture(uState, uv + vec2(px.x, 0.0)).r;',
    '  float hW = texture(uState, uv - vec2(px.x, 0.0)).r;',
    '  float hNE = texture(uState, uv + vec2(px.x, px.y)).r;',
    '  float hNW = texture(uState, uv + vec2(-px.x, px.y)).r;',
    '  float hSE = texture(uState, uv + vec2(px.x, -px.y)).r;',
    '  float hSW = texture(uState, uv + vec2(-px.x, -px.y)).r;',
    '  // 9-point isotropic Laplacian; clamped edges = zero-gradient pool walls.',
    '  float lap = (4.0*(hN+hS+hE+hW) + (hNE+hNW+hSE+hSW) - 20.0*h) / 6.0;',
    '  // symplectic Euler for h_tt = c^2 lap(h), velocity damping per step.',
    '  float nv = (v + uK*lap) * uDamp;',
    '  float nh = h + nv;',
    '  vec2 d1 = (uv - uStone.xy) * uRes;',
    '  float g1 = exp(-dot(d1,d1) / (uStone.z*uStone.z + 1e-6));',
    '  nh -= uStone.w * g1;',
    '  nv -= uStone.w * 0.16 * g1;',
    '  vec2 d2 = (uv - uStir.xy) * uRes;',
    '  float g2 = exp(-dot(d2,d2) / (uStir.z*uStir.z + 1e-6));',
    '  nh += uStir.w * 0.30 * g2;',
    '  nv += uStir.w * 1.10 * g2;',
    '  nv = clamp(nv, -1.6, 1.6);',
    '  nh = clamp(nh, -1.6, 1.6);',
    '  vec2 edgeDist = min(uv, 1.0 - uv) * uRes;',
    '  float sponge = smoothstep(0.0, 16.0, min(edgeDist.x, edgeDist.y));',
    '  nh *= mix(0.965, 1.0, sponge);',
    '  nv *= mix(0.940, 1.0, sponge);',
    '  o = vec4(nh, nv, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FS_SHOW = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'out vec4 o;',
    'uniform sampler2D uState;',
    'uniform vec2 uSim;',
    'uniform float uFocus;',
    'uniform float uTheme;',
    'float hash21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
    'float vnoise(vec2 p){',
    '  vec2 i = floor(p), f = fract(p);',
    '  f = f*f*(3.0-2.0*f);',
    '  return mix(mix(hash21(i), hash21(i+vec2(1.0,0.0)), f.x),',
    '             mix(hash21(i+vec2(0.0,1.0)), hash21(i+vec2(1.0,1.0)), f.x), f.y);',
    '}',
    '// Caustics: rays refract by k*grad(h); light ~ 1/|det(I + k Hess h)|.',
    'vec2 caustic(vec2 suv, float d){',
    '  vec2 px = d / uSim;',
    '  float c = texture(uState, suv).r;',
    '  float l = texture(uState, suv - vec2(px.x,0.0)).r;',
    '  float r = texture(uState, suv + vec2(px.x,0.0)).r;',
    '  float b = texture(uState, suv - vec2(0.0,px.y)).r;',
    '  float t = texture(uState, suv + vec2(0.0,px.y)).r;',
    '  float bl = texture(uState, suv + vec2(-px.x,-px.y)).r;',
    '  float br = texture(uState, suv + vec2( px.x,-px.y)).r;',
    '  float tl = texture(uState, suv + vec2(-px.x, px.y)).r;',
    '  float tr = texture(uState, suv + vec2( px.x, px.y)).r;',
    '  float hxx = (l + r - 2.0*c) * uFocus;',
    '  float hyy = (b + t - 2.0*c) * uFocus;',
    '  float hxy = (tr - tl - br + bl) * 0.25 * uFocus;',
    '  float det = (1.0 + hxx)*(1.0 + hyy) - hxy*hxy;',
    '  float inv = 1.0 / (abs(det) + 0.10);',
    '  float glow = smoothstep(1.18, 3.05, inv);',
    '  float core = pow(smoothstep(1.65, 6.0, inv), 1.35);',
    '  return vec2(glow, core);',
    '}',
    'void main(){',
    '  vec2 uv = vUv;',
    '  vec2 ca = caustic(uv, 2.6);',
    '  float glow = ca.x, core = ca.y;',
    '  float gy = smoothstep(0.0, 1.0, uv.y);',
    '  vec3 light = mix(vec3(0.965,0.962,0.932), vec3(0.875,0.925,0.955), gy);',
    '  vec3 dark = mix(vec3(0.028,0.092,0.122), vec3(0.048,0.058,0.110), gy);',
    '  vec3 base = mix(light, dark, uTheme);',
    '  float fibre = (vnoise(uv*vec2(90.0,24.0)) - 0.5) * 0.018 + (vnoise(uv*vec2(16.0,74.0)+3.7) - 0.5) * 0.011;',
    '  base += mix(vec3(0.20,0.25,0.30), vec3(0.020,0.028,0.040), uTheme) * fibre;',
    '  vec3 cool = mix(vec3(0.24,0.47,0.59), vec3(0.48,0.72,0.79), core);',
    '  vec3 warm = mix(vec3(0.86,0.63,0.30), vec3(1.0,0.94,0.78), core);',
    '  vec3 ink = mix(cool, warm, smoothstep(0.10, 0.82, core));',
    '  vec3 col = base;',
    '  if (uTheme < 0.5) {',
    '    col = mix(col, mix(base*0.62, ink, 0.64), glow*0.62);',
    '    col = mix(col, ink, core*0.42);',
    '  } else {',
    '    col += ink * (glow*0.24 + core*0.50);',
    '  }',
    '  col += mix(vec3(0.06,0.07,0.065), vec3(0.030,0.050,0.060), uTheme) * exp(-length(vec2(uv.x-0.24, (uv.y-0.86)*1.4))*2.3);',
    '  float vig = smoothstep(0.88, 0.26, length((uv-0.5)*vec2(1.0,1.65)));',
    '  col *= mix(0.90, 1.0, vig);',
    '  col += (hash21(gl_FragCoord.xy*0.71 + 3.1) - 0.5) * 0.014;',
    '  o = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  /* ---------------- per-plate controller ---------------- */

  function makePlate(plate, canvas) {
    var stats = { ready: false, fallback: false, running: false, steps: 0, ripples: 0 };
    var maxSteps = BURST_STEPS;

    var gl = null, progSim = null, progShow = null;
    var uSim = null, uShow = null;
    var simTex = [], simFbo = [], simW = 0, simH = 0, cur = 0, cell = 1;
    var cssW = 0, cssH = 0, dpr = 1;
    var raf = 0, lastT = 0, acc = 0, activeTime = 0, burstSteps = 0;
    var active = false, lowCount = 0, nextCheck = 0, peakE = 0, statsBuf = null;
    var pendingStone = null, pendingStir = null;
    var inView = true, fatal = false, booted = false, stopped = false;
    var resizeTimer = 0, ro = null, io = null, themeObserver = null;
    var lastMoveX = -9999, lastMoveY = -9999;
    var rnd = mulberry32(0x71D3E5);

    function setState(value) { plate.dataset.state = value; }
    function markActive(on) {
      if (on) plate.dataset.active = 'true';
      else plate.removeAttribute('data-active');
    }

    /* ---------- WebGL ---------- */

    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        var log = gl.getShaderInfoLog(s) || 'shader compile failed';
        gl.deleteShader(s);
        throw new Error(log);
      }
      return s;
    }

    function makeProgram(vsSrc, fsSrc) {
      var p = gl.createProgram();
      var vs = compile(gl.VERTEX_SHADER, vsSrc);
      var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
      return p;
    }

    function uniforms(prog, names) {
      var out = {};
      for (var i = 0; i < names.length; i++) out[names[i]] = gl.getUniformLocation(prog, names[i]);
      return out;
    }

    function initGL() {
      gl = canvas.getContext('webgl2', {
        alpha: false, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'default'
      });
      if (!gl) throw new Error('WebGL2 unavailable');
      if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float unavailable');
      progSim = makeProgram(VS, FS_SIM);
      progShow = makeProgram(VS, FS_SHOW);
      uSim = uniforms(progSim, ['uState', 'uRes', 'uK', 'uDamp', 'uStone', 'uStir']);
      uShow = uniforms(progShow, ['uState', 'uSim', 'uFocus', 'uTheme']);
      var quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
    }

    function freeSim() {
      if (!gl) return;
      for (var i = 0; i < simTex.length; i++) gl.deleteTexture(simTex[i]);
      for (var j = 0; j < simFbo.length; j++) gl.deleteFramebuffer(simFbo[j]);
      simTex = []; simFbo = [];
    }

    function createTarget(w, h) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        throw new Error('RGBA16F framebuffer incomplete');
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex: tex, fbo: fbo };
    }

    /* ---------- layout / targets ---------- */

    function measure() {
      var r = canvas.getBoundingClientRect();
      cssW = Math.round(r.width || canvas.clientWidth || 0);
      cssH = Math.round(r.height || canvas.clientHeight || 0);
    }

    function setupTargets() {
      var small = cssW <= 320;
      dpr = Math.min(window.devicePixelRatio || 1, small ? SMALL_DPR : MAX_DPR);
      var bw = Math.max(1, Math.round(cssW * dpr));
      var bh = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;

      var cw = small ? SMALL_SIM_W : MAX_SIM_W;
      var ch = small ? SMALL_SIM_H : MAX_SIM_H;
      var scale = Math.min(1, cw / cssW, ch / cssH);
      simW = Math.min(cw, Math.max(40, Math.round(cssW * scale)));
      simH = Math.min(ch, Math.max(28, Math.round(cssH * scale)));
      cell = Math.min(simW, simH);

      freeSim();
      statsBuf = null;
      var a = createTarget(simW, simH);
      var b = createTarget(simW, simH);
      simTex = [a.tex, b.tex];
      simFbo = [a.fbo, b.fbo];
    }

    function clearSim() {
      for (var i = 0; i < 2; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, simFbo[i]);
        gl.viewport(0, 0, simW, simH);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      cur = 0;
    }

    /* ---------- simulation ---------- */

    function rawStep() {
      if (!simFbo.length) return;
      var write = 1 - cur;
      gl.bindFramebuffer(gl.FRAMEBUFFER, simFbo[write]);
      gl.viewport(0, 0, simW, simH);
      gl.useProgram(progSim);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, simTex[cur]);
      gl.uniform1i(uSim.uState, 0);
      gl.uniform2f(uSim.uRes, simW, simH);
      gl.uniform1f(uSim.uK, WAVE_K);
      gl.uniform1f(uSim.uDamp, WAVE_DAMP);
      var st = pendingStone, sr = pendingStir;
      gl.uniform4f(uSim.uStone, st ? st.x : 0, st ? st.y : 0, st ? st.r : 0, st ? st.a : 0);
      gl.uniform4f(uSim.uStir, sr ? sr.x : 0, sr ? sr.y : 0, sr ? sr.r : 0, sr ? sr.a : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cur = write;
      stats.steps++;
      pendingStone = null;
      pendingStir = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    function seedField() {
      clearSim();
      pendingStone = null;
      pendingStir = null;
      stats.steps = 0;
      rnd = mulberry32(0x71D3E5);
      var seedRnd = mulberry32(0x57A9E);
      var drops = 14;
      for (var i = 0; i < drops; i++) {
        pendingStone = {
          x: 0.07 + seedRnd() * 0.86,
          y: 0.16 + seedRnd() * 0.68,
          r: cell * (0.030 + seedRnd() * 0.022),
          a: -(0.030 + seedRnd() * 0.034)
        };
        rawStep();
        if (i % 3 === 0) rawStep();
      }
      pendingStone = null;
      pendingStir = null;
      while (stats.steps < SEED_STEPS) rawStep();
      stats.steps = 0;                  // the static seed is setup, not a burst
      active = false; activeTime = 0; burstSteps = 0; acc = 0; lowCount = 0; peakE = 0; nextCheck = 0;
      markActive(false);
    }

    function draw() {
      if (!gl || !simTex.length) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(progShow);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, simTex[cur]);
      gl.uniform1i(uShow.uState, 0);
      gl.uniform2f(uShow.uSim, simW, simH);
      gl.uniform1f(uShow.uFocus, FOCUS);
      gl.uniform1f(uShow.uTheme, root.dataset.theme === 'dark' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function readEnergy() {
      if (!gl || !simFbo.length) return null;
      var n = simW * simH;
      if (!statsBuf || statsBuf.length !== n * 4) statsBuf = new Float32Array(n * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, simFbo[cur]);
      gl.readPixels(0, 0, simW, simH, gl.RGBA, gl.FLOAT, statsBuf);
      var err = gl.getError();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (err !== gl.NO_ERROR) return null;
      var sum = 0;
      for (var i = 0; i < n; i++) {
        var h = statsBuf[i * 4], v = statsBuf[i * 4 + 1];
        sum += h * h + v * v;
      }
      return sum / n;
    }

    /* ---------- loop ---------- */

    function suspend() {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      stats.running = false;
    }

    function wake() {
      if (!active || !stats.ready || fatal) return;
      if (raf) { stats.running = true; return; }
      if (doc.hidden || !inView) { stats.running = false; return; }
      lastT = performance.now();
      acc = 0;
      nextCheck = 0;
      stats.running = true;
      raf = window.requestAnimationFrame(frame);
    }

    function noteInput() {
      if (!active) {
        active = true; activeTime = 0; burstSteps = 0; acc = 0;
        lowCount = 0; peakE = 0; nextCheck = 0;
        stats.steps = 0;
        markActive(true);
      }
      wake();
    }

    function frame(now) {
      raf = 0;
      if (!stats.ready || !active || fatal) { stats.running = false; return; }
      if (doc.hidden || !inView) { stats.running = false; lastT = 0; return; }
      if (gl && gl.isContextLost()) { fatal = true; fallback(); return; }
      if (!lastT) lastT = now;
      var dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
      lastT = now;
      if (!(dt > 0)) dt = 1 / 60;
      activeTime += dt;
      acc += dt * STEP_RATE;

      var guard = 0;
      while (acc >= 1 && guard < MAX_STEPS_FRAME && burstSteps < BURST_STEPS && activeTime < MAX_ACTIVE_SECONDS) {
        rawStep();
        acc -= 1;
        guard++;
        burstSteps++;
      }
      if (guard >= MAX_STEPS_FRAME) acc = 0;

      if (now >= nextCheck) {
        nextCheck = now + 180;
        var e = readEnergy();
        if (e !== null) {
          peakE = Math.max(peakE, e);
          if (e < Math.max(ENERGY_MIN, peakE * 0.012)) lowCount++; else lowCount = 0;
        }
      }

      draw();

      if (burstSteps >= BURST_STEPS || activeTime >= MAX_ACTIVE_SECONDS || lowCount >= 3) {
        active = false;
        stats.running = false;
        acc = 0;
        pendingStone = null;
        pendingStir = null;
        markActive(false);
        draw();
        return;
      }

      raf = window.requestAnimationFrame(frame);
      stats.running = true;
    }

    /* ---------- fallback / boot ---------- */

    function fallback() {
      suspend();
      active = false;
      stats.ready = false;
      stats.fallback = true;
      stats.running = false;
      markActive(false);
      setState('fallback');
    }

    function attempt() {
      if (stopped || fatal) return;
      if (reduced()) { fallback(); return; }
      measure();
      if (cssW < 24 || cssH < 24) return;    // wait for ResizeObserver
      try {
        if (gl && gl.isContextLost()) throw new Error('context lost');
        if (!gl) initGL();
        setupTargets();
        seedField();
        draw();
        stats.ready = true;
        stats.fallback = false;
        booted = true;
        setState('ready');
      } catch (err) {
        fatal = true;
        fallback();
      }
    }

    /* ---------- interaction ---------- */

    function uv(e) {
      var r = canvas.getBoundingClientRect();
      return {
        x: Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width))),
        y: 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / Math.max(1, r.height)))
      };
    }

    function isFine(e) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') return true;
      if (e.pointerType === 'touch') return false;
      try { return window.matchMedia('(pointer: fine)').matches; } catch (err) { return false; }
    }

    function onPointerDown(e) {
      if (!stats.ready) return;
      if (e.pointerType === 'mouse' && e.pointerType !== undefined && e.button !== 0) return;
      var p = uv(e);
      pendingStone = { x: p.x, y: p.y, r: cell * STONE_R, a: STONE_A };
      pendingStir = null;
      stats.ripples++;
      lowCount = 0;
      noteInput();
    }

    function onPointerMove(e) {
      if (!stats.ready || !isFine(e)) return;
      if (Math.abs(e.clientX - lastMoveX) + Math.abs(e.clientY - lastMoveY) < 3) return;
      lastMoveX = e.clientX;
      lastMoveY = e.clientY;
      var p = uv(e);
      pendingStir = { x: p.x, y: p.y, r: cell * STIR_R, a: STIR_A };
      noteInput();
    }

    function onTheme() {
      if (!stats.ready) return;
      if (!active || !raf) draw();        // one static repaint, no loop
    }

    function onResize() {
      if (stopped) return;
      if (fatal) return;
      if (!stats.ready) { attempt(); return; }
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        if (stopped || fatal || !stats.ready) return;
        var oldW = cssW, oldH = cssH;
        measure();
        if (cssW < 24 || cssH < 24) return;
        if (Math.abs(cssW - oldW) < 1 && Math.abs(cssH - oldH) < 1) return;
        suspend();
        active = false;
        try {
          setupTargets();
          seedField();
          draw();
        } catch (err) {
          fatal = true;
          fallback();
        }
      }, 140);
    }

    /* ---------- wiring ---------- */

    // Listeners live on the host: while idle the canvas is hidden and the
    // poster receives the pointer, so the first tap/move must still wake us.
    plate.addEventListener('pointerdown', onPointerDown, { passive: true });
    plate.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('webglcontextlost', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      fatal = true;
      fallback();
    }, false);

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) suspend();
      else if (active) wake();
    });

    if (reduce) {
      var onReduce = function () {
        if (reduced()) { fallback(); }
        else if (!fatal && !stats.ready) { fallback(); attempt(); }
      };
      if (reduce.addEventListener) reduce.addEventListener('change', onReduce);
      else if (reduce.addListener) reduce.addListener(onReduce);
    }

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
        if (inView) { if (active) wake(); } else suspend();
      }, { threshold: 0 });
      io.observe(canvas);
    }

    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { onResize(); });
      ro.observe(canvas);
    }
    window.addEventListener('resize', onResize, { passive: true });

    if ('MutationObserver' in window) {
      themeObserver = new MutationObserver(onTheme);
      themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    }

    if (root.dataset.theme === undefined) root.dataset.theme = 'light';

    attempt();

    return {
      stats: stats,
      get maxSteps() { return maxSteps; }
    };
  }

  /* ---------------- discover + aggregate ---------------- */

  var plates = [];
  var bareFallbacks = 0;
  var mounts = doc.querySelectorAll('[data-folio-tide]');
  for (var i = 0; i < mounts.length; i++) {
    var host = mounts[i];
    var canvas = host.querySelector('canvas.folio-tide-canvas');
    if (!canvas) { host.dataset.state = 'fallback'; bareFallbacks++; continue; }
    var controller = makePlate(host, canvas);
    if (controller) plates.push(controller);
  }

  var api = {};
  function any(key) { for (var i = 0; i < plates.length; i++) if (plates[i].stats[key]) return true; return false; }
  function sum(key) { var n = 0; for (var i = 0; i < plates.length; i++) n += plates[i].stats[key]; return n; }
  function maxOf(key) { var n = 0; for (var i = 0; i < plates.length; i++) n = Math.max(n, plates[i][key]); return n; }
  function anyFallback() { return (plates.length > 0 && any('fallback')) || bareFallbacks > 0; }
  function allFallback() { return !any('ready') && anyFallback(); }
  try {
    Object.defineProperties(api, {
      ready: { get: function () { return any('ready'); }, enumerable: true },
      running: { get: function () { return any('running'); }, enumerable: true },
      fallback: { get: allFallback, enumerable: true },
      steps: { get: function () { return sum('steps'); }, enumerable: true },
      ripples: { get: function () { return sum('ripples'); }, enumerable: true },
      maxSteps: { get: function () { return maxOf('maxSteps'); }, enumerable: true }
    });
    window.__folioTide = Object.freeze(api);
  } catch (e) {
    window.__folioTide = {
      get ready() { return any('ready'); }, get running() { return any('running'); },
      get fallback() { return allFallback(); },
      get steps() { return sum('steps'); }, get ripples() { return sum('ripples'); },
      get maxSteps() { return maxOf('maxSteps'); }
    };
  }
})();
