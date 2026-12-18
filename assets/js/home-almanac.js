// 潮汐帖的星盘：纯 SVG，无依赖、无网络请求。
// 环上长短针按读者本地时间定一次（每分钟走一格），不读写定位、不请求时间服务。
// 指针倾斜与三颗星屑的呼吸只在精细指针且未要求减少动态时开启；无 JS 时封面照常完整。
(() => {
  const hero = document.querySelector('.hero');
  const host = hero && hero.querySelector('.alm');
  const copy = hero && hero.querySelector('.copy');
  const kicker = hero && hero.querySelector('.alm-kicker');
  if (!host || host.dataset.ready === '1') return;
  host.dataset.ready = '1';

  const NS = 'http://www.w3.org/2000/svg';
  const C = 360;
  const el = (name, attrs = {}) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const polar = (r, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return [C + Math.cos(a) * r, C + Math.sin(a) * r];
  };
  const circle = (r, cls) => el('circle', { cx: C, cy: C, r, class: cls });
  const star = (x, y, size, cls = 'star') => {
    const t = size * .26;
    const pts = [[0, -size], [t, -t], [size, 0], [t, t], [0, size], [-t, t], [-size, 0], [-t, -t]]
      .map(([a, b]) => `${(x + a).toFixed(2)},${(y + b).toFixed(2)}`).join(' ');
    return el('polygon', { points: pts, class: cls });
  };

  const svg = el('svg', { viewBox: '0 0 720 720', 'aria-hidden': 'true' });
  const ring = el('g');
  svg.append(ring);

  // 黄铜仪器的外圈：三道主环、细密刻度、四个方位的罗马数字。
  ring.append(circle(336, 'line'), circle(326, 'line'), circle(318, 'line-soft'),
    circle(250, 'line line-soft'), circle(170, 'line line-faint'));
  const dotted = circle(294, 'line line-faint');
  dotted.setAttribute('stroke-dasharray', '1 7');
  ring.append(dotted);
  const dashed = circle(222, 'line line-soft');
  dashed.setAttribute('stroke-dasharray', '18 9 2 9');
  ring.append(dashed);
  for (let deg = 0; deg < 360; deg += 2) {
    const major = deg % 30 === 0;
    const middle = deg % 10 === 0;
    const [x1, y1] = polar(major ? 305 : middle ? 311 : 315, deg);
    const [x2, y2] = polar(322, deg);
    ring.append(el('line', {
      x1: x1.toFixed(2), y1: y1.toFixed(2), x2: x2.toFixed(2), y2: y2.toFixed(2),
      class: major ? 'tick tick-major' : 'tick'
    }));
  }
  ['XII', 'III', 'VI', 'IX'].forEach((txt, i) => {
    const [x, y] = polar(279, i * 90);
    const label = el('text', { x, y, class: 'roman' });
    label.textContent = txt;
    ring.append(label);
  });
  for (const [rot, rx, ry] of [[-28, 312, 202], [28, 300, 228]]) {
    ring.append(el('ellipse', { cx: C, cy: C, rx, ry, class: 'orbit', transform: `rotate(${rot} ${C} ${C})` }));
  }

  // 位置固定的星屑：不随机，刷新也不跳。
  const stars = [[34, 284, 2.7], [66, 244, 1.7], [88, 266, 1.4], [116, 236, 2.1],
    [143, 287, 1.5], [169, 222, 1.8], [197, 250, 2.4], [224, 214, 1.4],
    [252, 281, 1.7], [278, 224, 2.1], [301, 260, 1.5], [330, 240, 1.8]];
  const twinkles = { 2: 'twinkle-a', 6: 'twinkle-b', 9: 'twinkle-c' };
  stars.forEach(([deg, r, size], i) => {
    const [x, y] = polar(r, deg);
    ring.append(star(x, y, size, twinkles[i] ? `star star-breathe ${twinkles[i]}` : 'star'));
  });
  ring.append(el('polyline', {
    points: [[189, 243], [197, 250], [224, 214]].map(([deg, r]) =>
      polar(r, deg).map((n) => n.toFixed(2)).join(',')).join(' '),
    class: 'line line-faint', style: 'opacity:.22'
  }));

  // 昼为日轮，夜为月牙；两个都画好，由 html[data-theme] 显隐，切主题不用重建。
  const sun = el('g', { class: 'sun-only' });
  sun.append(el('circle', { cx: C, cy: C, r: 54, class: 'disc-sun' }));
  for (let i = 0; i < 16; i++) {
    const deg = i * 22.5;
    const [x1, y1] = polar(i % 2 ? 61 : 66, deg);
    const [x2, y2] = polar(i % 2 ? 73 : 86, deg);
    sun.append(el('line', { x1, y1, x2, y2, class: 'ray' }));
  }
  sun.append(circle(41, 'line line-soft'));
  const moon = el('g', { class: 'moon-only' });
  const defs = el('defs');
  const mask = el('mask', { id: 'alm-moon-cut' });
  mask.append(el('rect', { x: 250, y: 250, width: 220, height: 220, fill: 'white' }));
  mask.append(el('circle', { cx: C + 20, cy: C - 10, r: 48, fill: 'black' }));
  defs.append(mask);
  svg.prepend(defs);
  moon.append(el('circle', { cx: C, cy: C, r: 54, class: 'moon', mask: 'url(#alm-moon-cut)' }));
  moon.append(circle(40, 'line line-soft'));
  ring.append(sun, moon);

  // 时针：读者电脑的本地时间。分钟只在每分钟变化一次，不做常驻动画；
  // 减少动态时去掉过渡（样式表），时间仍然准确。
  const hand = el('g', { class: 'hour-arm' });
  hand.append(el('line', { x1: C, y1: C - 30, x2: C, y2: C - 305, class: 'hour-line' }));
  hand.append(star(C, C - 307, 7, 'hour-star'));
  hand.append(el('circle', { cx: C, cy: C, r: 35, class: 'pulse' }));
  ring.append(hand);
  const setHour = () => {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    hand.style.transform = `rotate(${(hour % 12) / 12 * 360}deg)`;
  };
  setHour();
  window.setInterval(setHour, 60000);

  host.append(svg);

  // 圆心落在题签上方 65px（圆盘下缘距题签 11px），横向与题签左缘对齐后再内收 55px。
  // 用实际排版量出来的位置，不是固定像素：两行标题、不同字体、断点变化都不会压住标题。
  // 这是装饰层，不参与布局，也不触发重排；只在加载/缩放/字体就绪时改一次 left/top。
  const place = () => {
    const h = hero.getBoundingClientRect();
    const c = copy.getBoundingClientRect();
    const k = kicker.getBoundingClientRect();
    const size = host.offsetWidth || 900;
    host.style.left = `${c.left - h.left + 55 - size / 2}px`;
    host.style.top = `${k.top - h.top - 65 - size / 2}px`;
  };
  place();
  addEventListener('resize', place, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  // 星盘随指针偏转不到 2°：只动一层合成变换，不抢文字，也不在触屏上生效。
  if (matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
    let pending = 0;
    let angle = 0;
    addEventListener('pointermove', (event) => {
      angle = Math.max(-1.8, Math.min(1.8, (event.clientX / innerWidth - .5) * 3.6));
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        host.style.setProperty('--tilt', `${angle.toFixed(2)}deg`);
      });
    }, { passive: true });
  }
})();
