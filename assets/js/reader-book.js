const book = document.querySelector('.reader-book-content');
const solutions = book.querySelector('.reader-book-solutions');

const attachedTexts = new Map();

async function loadText(node) {
  const url = node.dataset.readerText;
  if (!attachedTexts.has(url)) {
    attachedTexts.set(url, (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Book text could not be loaded');
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      const text = html.querySelector('[data-course-text]');
      if (!text) throw new Error('Book text is missing');
      return text;
    })());
  }
  node.setAttribute('aria-busy', 'true');
  try {
    const text = await attachedTexts.get(url);
    node.replaceWith(...Array.from(text.cloneNode(true).childNodes));
  } catch {
    attachedTexts.delete(url);
    node.removeAttribute('aria-busy');
  }
}

const deferredTexts = book.querySelectorAll('[data-reader-text]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      void loadText(target);
    }
  }, { rootMargin: '280px' });
  for (const text of deferredTexts) observer.observe(text);
} else {
  for (const text of deferredTexts) void loadText(text);
}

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
