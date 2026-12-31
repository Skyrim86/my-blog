import { canResume, positionKey, readerPositions } from './reader-position.mjs';

function refreshShelf() {
  const positions = readerPositions();
  const recent = document.querySelector('[data-recent-reader]');
  let latest;
  for (const shelf of document.querySelectorAll('[data-resume-reader]')) {
    const saved = positions[shelf.dataset.resumeReader];
    const links = [...shelf.querySelectorAll('a')];
    const link = canResume(saved) && links.find(item => item.pathname === saved.slug);
    if (shelf.contains(document.activeElement) && document.activeElement !== link) {
      shelf.parentElement.querySelector('.il-shelf-link, .il-course-actions a')?.focus({ preventScroll: true });
    }
    for (const item of links) item.hidden = item !== link;
    shelf.hidden = !link;
    // Only reuse a published chapter link. Storage never supplies a URL or label.
    if (link && recent && Number.isFinite(saved.updated) && saved.updated > (latest?.updated ?? 0)) {
      latest = { link, shelf, updated: saved.updated };
    }
  }
  if (!recent) return;
  if (latest) {
    const chapter = latest.link.querySelector('[data-chapter-title]').textContent;
    const [number, ...detail] = chapter.split(' · ');
    const title = latest.shelf.dataset.courseTitle + ' · ' + chapter;
    const label = recent.querySelector('span');
    label.textContent = latest.shelf.dataset.courseTitle + ' · ' + number;
    if (detail.length) {
      const rest = document.createElement('span');
      rest.className = 'il-resume-detail';
      rest.textContent = ' · ' + detail.join(' · ');
      label.append(rest);
    }
    recent.setAttribute('aria-label', recent.querySelector('strong').textContent + ' · ' + title);
    recent.title = title;
    recent.href = latest.link.href;
  } else {
    if (recent === document.activeElement) document.querySelector('.il-hero-actions a')?.focus({ preventScroll: true });
    recent.removeAttribute('href');
    recent.removeAttribute('title');
    recent.removeAttribute('aria-label');
    recent.querySelector('span').textContent = '';
  }
  recent.hidden = !latest;
}

refreshShelf();
window.addEventListener('pageshow', refreshShelf);
window.addEventListener('storage', event => {
  if (event.key === positionKey || event.key === null) refreshShelf();
});
