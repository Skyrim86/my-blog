const book = document.querySelector('.reader-book-content');
const solutions = book.querySelector('.reader-book-solutions');

function revealSolutions() {
  if (solutions && location.hash === '#solutions') solutions.open = true;
}

revealSolutions();
window.addEventListener('hashchange', revealSolutions);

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
