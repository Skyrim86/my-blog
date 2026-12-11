(() => {
  const lesson = document.querySelector('.reader-lesson-text, .reader-book-entry');
  const switcher = lesson.querySelector('.reader-language-switch');
  const buttons = switcher?.querySelectorAll('[data-reader-language]') ?? [];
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

  if (switcher) {
    let saved;
    try { saved = localStorage.getItem(preference); } catch { /* storage is optional */ }
    const requested = url.searchParams.get('lang');
    setLanguage(supported.has(requested) ? requested : supported.has(saved) ? saved : 'zh');
    switcher.hidden = false;
  }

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

  const downloadStatus = lesson.querySelector('.reader-download-status');
  if (downloadStatus) {
    const fallback = downloadStatus.querySelector('[data-download-fallback]');
    lesson.addEventListener('click', async (event) => {
      const link = event.target.closest('a[data-original-pdf]');
      if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      if (link.getAttribute('aria-busy') === 'true') return;
      link.setAttribute('aria-busy', 'true');
      downloadStatus.hidden = true;
      try {
        const response = await fetch(link.href);
        if (!response.ok) throw new Error('Unable to retrieve PDF');
        const objectURL = URL.createObjectURL(await response.blob());
        const binary = document.createElement('a');
        binary.href = objectURL;
        binary.download = new URL(link.href).pathname.split('/').at(-1).replace(/^[a-f0-9]{32}_/i, '');
        document.body.append(binary);
        binary.click();
        binary.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectURL), 30000);
      } catch {
        fallback.href = link.href;
        downloadStatus.hidden = false;
      } finally {
        link.removeAttribute('aria-busy');
      }
    });
  }
})();
