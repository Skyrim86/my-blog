import { followPage, reveal } from './reader-rail.mjs';
(() => {
  const root = document.querySelector('.lr');
  if (!root) return;
  const button = root.querySelector('.lr-actions button');
  const caption = button.querySelector('span');
  const label = caption.textContent;
  button.hidden = false;
  function focusMode(on) {
    const anchor = [...root.querySelectorAll('h1,h2,p,.lr-lab,.lr-task')]
      .find(el => el.getBoundingClientRect().bottom > 12);
    const top = anchor?.getBoundingClientRect().top;
    document.documentElement.classList.toggle('reading-focus', on);
    caption.textContent = on ? button.dataset.exit : label;
    button.title = caption.textContent;
    button.setAttribute('aria-pressed', String(on));
    if (anchor) window.scrollBy({top: anchor.getBoundingClientRect().top - top, behavior:'instant'});
  }
  button.addEventListener('click', () => focusMode(button.getAttribute('aria-pressed') !== 'true'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]') &&
        button.getAttribute('aria-pressed') === 'true') focusMode(false);
  });
  const book = root.querySelector('.lr-book > details');
  const wide = matchMedia('(min-width: 1200px)');
  book.open = wide.matches;
  wide.addEventListener('change', () => { book.open = wide.matches; });
  followPage(book.parentElement);
  const toc = root.querySelector('.lr-local details');
  const sections = [...root.querySelectorAll('article section')];
  const links = [...toc.querySelectorAll('a')];
  let active;
  function highlight() {
    const section = sections.filter(s => s.getBoundingClientRect().top <= 58).pop() || sections[0];
    if (active === section) return;
    active = section;
    links.forEach(a => {
      if (a.hash === '#' + active.id) {
        a.setAttribute('aria-current','location');
        reveal(toc.parentElement, a);
      }
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlight, {passive:true});
  highlight();
  const narrow = matchMedia('(max-width: 900px)');
  toc.open = !narrow.matches;
  narrow.addEventListener('change', () => { toc.open = !narrow.matches; });
  toc.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!narrow.matches || !link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    toc.open = false;
    requestAnimationFrame(() => document.getElementById(link.hash.slice(1)).scrollIntoView({block:'start',behavior:'instant'}));
  });
  const lab = root.querySelector('.lr-lab');
  if (!lab) return;
  if (lab.classList.contains('height-lab')) {
    const lift = lab.querySelector('input');
    const bars = [...lab.querySelectorAll('.height-plot > div')];
    const output = lab.querySelector('output');
    lab.querySelector('.lr-control').hidden = false;
    function renderHeights() {
      const units = Math.round(lift.valueAsNumber * 100);
      lab.querySelector('label b').textContent = units / 100;
      const heights = [2,5,4].map(h => (100*h + units)/100);
      bars.forEach((bar,i) => {
        bar.style.height = heights[i]*11 + '%';
        bar.querySelector('b').textContent = heights[i];
      });
      output.value = 'A x = (' + heights[0] + ', 3, −1)';
    }
    lift.addEventListener('input',renderHeights);
    lab.querySelector('button').onclick = () => {
      lift.value = lift.defaultValue;
      renderHeights();
    };
    renderHeights();
    return;
  }

  const get = id => document.getElementById(id);
  const slider = get('lr-t');
  const labels = lab.querySelectorAll('b');
  lab.querySelector('.lr-control').hidden = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Integer hundredths keep the half-step coefficients exact in the labels.
  const read = () => Math.round(slider.valueAsNumber * 100);
  let current = read(), goal = current, frame = 0, last = 0;
  function draw(units) {
    const t = units / 100;
    const x = (300 + units) / 200, y = (300 - units) / 200;
    labels.forEach(el => el.textContent = t);
    get('lr-point').value = '(' + x + ', ' + y + ')';
    get('lr-goal').value = '(3, ' + t + ')';
    get('lr-x').textContent = x + '(1, 1)';
    get('lr-y').textContent = y + '(1, −1)';
    get('row-title').textContent = 'x + y = 3, x − y = ' + t;
    get('col-title').textContent = get('lr-x').textContent + ' + ' + get('lr-y').textContent + ' = ' + get('lr-goal').value;
    const row = u => (72+52*u) + ' ' + (208-52*(u-t));
    get('moving-line').setAttribute('d', 'M' + row(Math.max(-.5,t-.5)) + 'L' + row(Math.min(3.5,3.5+t)));
    get('solution').setAttribute('cx',72+52*x);
    get('solution').setAttribute('cy',208-52*y);
    const joint = (104+34*x) + ' ' + (130-34*x);
    const end = 130-34*t;
    get('first-vector').setAttribute('d','M104 130L' + joint);
    get('second-vector').setAttribute('d','M' + joint + 'L206 ' + end);
    get('target').setAttribute('cy',end);
    // Scale down arrowheads when the vector is shorter than the marker.
    for (const [i, length] of [x,y].entries()) {
      const size = Math.min(6, length * 15);
      get('tip'+i).setAttribute('markerWidth',size);
      get('tip'+i).setAttribute('markerHeight',size);
    }
    get('first-vector').style.display = x ? '' : 'none';
    get('second-vector').style.display = y ? '' : 'none';
  }
  function tick(now) {
    const dt = Math.max(1, now - last);
    last = now;
    const delta = goal - current;
    current = reduced.matches || Math.abs(delta) < 2
      ? goal : goal - delta * Math.exp(-dt / 22);
    draw(Math.round(current));
    frame = current === goal ? 0 : requestAnimationFrame(tick);
  }
  function update() {
    goal = read();
    if (!frame) {
      last = performance.now() - 8;
      frame = requestAnimationFrame(tick);
    }
  }
  slider.addEventListener('input',update);
  lab.querySelector('button').addEventListener('click', () => {
    slider.value = slider.defaultValue;
    update();
  });
  draw(current);
})();
