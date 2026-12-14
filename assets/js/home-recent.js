(() => {
  const recent = document.querySelector('.recent');
  if (!recent) return;
  for (const button of recent.querySelectorAll('.expand')) {
    button.hidden = false;
    button.addEventListener('click', () => {
      const summary = document.getElementById(button.getAttribute('aria-controls'));
      summary.hidden = !summary.hidden;
      button.setAttribute('aria-expanded', String(!summary.hidden));
    });
  }
  const more = recent.querySelector('#more');
  if (more) {
    more.hidden = false;
    more.addEventListener('click', () => {
      const open = recent.classList.toggle('show');
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? more.dataset.hide + ' ↑' : more.dataset.show + ' ↓';
      if (!open) recent.scrollIntoView({block: 'nearest'});
    });
  }
  const random = recent.querySelector('.random-read');
  if (random) {
    const pages = JSON.parse(random.dataset.pages);
    const choose = () => {
      random.href = pages[Math.floor(Math.random() * pages.length)];
    };
    choose();
    random.hidden = false;
    random.addEventListener('click', () => setTimeout(choose, 0));
  }
})();
