const book = document.querySelector('.reader-book-content');
const solutions = book.querySelector('.reader-book-solutions');

function revealSolutions() {
  if (solutions && location.hash === '#solutions') solutions.open = true;
}

revealSolutions();
window.addEventListener('hashchange', revealSolutions);

const secants = book.querySelector('[data-book-secants]');
if (secants) {
  const point = secants.querySelector('[data-point]');
  const step = secants.querySelector('[data-step]');
  const tangent = secants.querySelector('[data-tangent]');
  const distance = secants.querySelector('[data-distance]');
  const secantSlope = secants.querySelector('[data-secant-slope]');
  const tangentSlope = secants.querySelector('[data-tangent-slope]');
  const tangentResult = secants.querySelector('[data-tangent-result]');
  const undefinedStep = secants.querySelector('[data-undefined-step]');

  function updateSlopes() {
    const x = Number(point.value);
    const h = Number(step.value);
    const derivative = 1.5 * x * x - 1;
    const secant = derivative + 1.5 * x * h + 0.5 * h * h;
    distance.value = h.toFixed(2);
    secantSlope.value = h === 0 ? '—' : secant.toFixed(5);
    tangentSlope.value = derivative.toFixed(5);
    tangentResult.hidden = !tangent.checked;
    undefinedStep.hidden = h !== 0;
  }

  secants.addEventListener('input', updateSlopes);
  updateSlopes();
}

const video = book.querySelector('.reader-book-video');
if (video) {
  const player = video.querySelector('.reader-book-player');
  video.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-video]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = link.dataset.video;
    frame.title = link.textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    player.replaceChildren(frame);
    frame.scrollIntoView({ block: 'nearest' });
  });
  video.addEventListener('toggle', () => {
    if (!video.open) player.replaceChildren();
  });
}
