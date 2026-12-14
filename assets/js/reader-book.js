const book = document.querySelector('.reader-book-content');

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

book.closest('article').preparePrint = () =>
  Promise.all([...book.querySelectorAll('[data-reader-text]')].map(loadText));
