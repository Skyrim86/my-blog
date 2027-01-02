// This collection is optional. Keep its images inert until the reader opens it.
(() => {
  const archive = document.getElementById('art-archive');
  if (!archive) return;
  const links = [...archive.querySelectorAll('.il-archive-work')];
  const dialog = document.querySelector('.il-art-view');

  function reveal() {
    if (!archive.open) return;
    for (const template of archive.querySelectorAll('template')) {
      template.replaceWith(template.content);
    }
  }
  function followLink() {
    if (location.hash === '#' + archive.id) archive.open = true;
  }
  archive.addEventListener('toggle', reveal);
  window.addEventListener('hashchange', followLink);
  followLink();
  reveal();

  // Keep the full image links usable when native dialogs are unavailable.
  if (!dialog?.showModal || !links.length) return;
  const image = dialog.querySelector('img');
  const title = dialog.querySelector('#il-art-view-title');
  let index = 0;
  let opener;
  function show(i) {
    index = (i + links.length) % links.length;
    const link = links[index];
    image.alt = link.querySelector('img')?.alt || '';
    image.src = link.href;
    title.textContent = (index + 1) + ' / ' + links.length + '　' + link.querySelector('strong').textContent;
  }
  links.forEach((link, i) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      opener = link;
      show(i);
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.step) show(index + Number(button.dataset.step));
    else if (button || event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });
})();
