(() => {
  const lab = document.querySelector('[data-book-secants]');
  if (!lab) return;
  const get = sel => lab.querySelector(sel);
  const base = get('[data-point]');
  const step = get('[data-step]');
  const compare = get('[data-tangent]');
  const presets = lab.querySelectorAll('[data-h]');
  const f = x => x ** 3 / 2 - x;
  const fmt = (n, digits = 6) => n.toFixed(digits).replace('-', '−');

  function mark(group, x, direction) {
    group.setAttribute('transform', 'translate(' + (270 + 172*x) + ' ' + (142 - 172*f(x)) + ')');
    const label = group.querySelector('text');
    label.setAttribute('x', direction * 14);
    label.setAttribute('y', direction * 21 + 6);
  }

  function draw() {
    const x = Number(base.value);
    const h = Number(step.value);
    const tangent = 1.5*x*x - 1;
    // Cancel h algebraically for precision. The quotient still excludes h = 0.
    const delta = h * (1.5*x + h/2);
    const slope = tangent + delta;
    const line = m => 'M-1.5 ' + (f(x) + m*(-1.5-x)) + ' L1.5 ' + (f(x) + m*(1.5-x));
    const direction = Math.sign(h) || 1;
    mark(get('[data-base-point]'), x, -direction);
    const moving = get('[data-moving-point]');
    mark(moving, x+h, direction);
    moving.style.display = h ? '' : 'none';
    get('[data-rise]').setAttribute('d', h ? 'M'+x+' '+f(x)+' H'+(x+h)+' V'+f(x+h) : '');
    get('[data-secant-line]').setAttribute('d', h ? line(slope) : '');
    get('[data-tangent-line]').setAttribute('d', compare.checked ? line(tangent) : '');
    get('[data-distance]').value = fmt(h, 3);
    get('[data-secant-slope]').value = h ? fmt(slope) : '—';
    get('[data-tangent-slope]').value = fmt(tangent);
    get('[data-error]').value = h ? fmt(Math.abs(delta)) : '—';
    for (const item of lab.querySelectorAll('[data-comparison]')) item.hidden = !compare.checked;
    for (const button of presets) button.setAttribute('aria-pressed', Number(button.dataset.h) === h);
    const status = !h ? 'zero' : !compare.checked ? 'try' : Math.abs(delta) < 0.1 ? 'near' : 'far';
    for (const message of lab.querySelectorAll('[data-message]')) message.hidden = message.dataset.message !== status;
  }

  for (const button of presets) button.onclick = () => {
    step.value = button.dataset.h;
    draw();
  };
  step.addEventListener('keydown', event => {
    if (!['PageUp', 'PageDown'].includes(event.key)) return;
    event.preventDefault();
    step.stepUp(event.key === 'PageUp' ? 10 : -10);
    draw();
  });
  lab.addEventListener('input', draw);
  draw();
  lab.hidden = false;
})();
