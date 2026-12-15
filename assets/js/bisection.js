const lab = document.querySelector('.root-lab');
const input = lab.querySelector('input');
const f = x => x*x*x + x - 1;
const X = x => 20 + 320*x;
const Y = x => 100 - 86*f(x);
const points = Array.from({length:161}, (_, i) => X(i/160) + ' ' + Y(i/160));
lab.querySelector('[data-curve]').setAttribute('d', 'M' + points.join('L'));
function update() {
  let a = 0, b = 1;
  for (let i=0; i<input.valueAsNumber; i++) {
    const m = (a+b)/2;
    if (f(m) < 0) a = m;
    else b = m;
  }
  const x = (a+b)/2;
  const rect = lab.querySelector('rect');
  rect.setAttribute('x', X(a));
  rect.setAttribute('width', X(b)-X(a));
  const dot = lab.querySelector('circle');
  dot.setAttribute('cx', X(x));
  dot.setAttribute('cy', Y(x));
  lab.querySelector('output').value = input.value;
  const values = ['[' + a + ', ' + b + ']', x, Number(f(x).toPrecision(8)), (b-a)/2];
  lab.querySelectorAll('dd').forEach((el,i) => { el.textContent = values[i]; });
}
input.oninput = update;
update();
