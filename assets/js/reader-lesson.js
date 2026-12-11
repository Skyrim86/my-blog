(() => {
  const lesson = document.querySelector('.reader-lesson-text');
  const switcher = lesson.querySelector('.reader-language-switch');
  const buttons = switcher.querySelectorAll('[data-reader-language]');
  const text = lesson.querySelectorAll('[data-language]');
  const url = new URL(window.location.href);
  const supported = new Set(['zh', 'en']);
  const preference = 'course-reader-language';

  function setLanguage(language) {
    for (const node of text) node.hidden = node.dataset.language !== language;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.readerLanguage === language));
    }
  }

  let saved;
  try { saved = localStorage.getItem(preference); } catch { /* storage is optional */ }
  const requested = url.searchParams.get('lang');
  setLanguage(supported.has(requested) ? requested : supported.has(saved) ? saved : 'zh');
  switcher.hidden = false;

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const language = button.dataset.readerLanguage;
      setLanguage(language);
      try { localStorage.setItem(preference, language); } catch { /* storage is optional */ }
      url.searchParams.set('lang', language);
      url.hash = window.location.hash;
      window.history.replaceState(null, '', url);
    });
  }

  function revealSection() {
    const section = document.getElementById(window.location.hash.slice(1));
    const details = section?.querySelector('.reader-lesson-solution');
    if (details) details.open = true;
  }

  revealSection();
  window.addEventListener('hashchange', revealSection);
})();
