(() => {
  const labels = document.currentScript.dataset;
  // Native print and the toolbar share this path: open folded proofs, then restore the reader's choices.
  let closedForPrint = [];
  window.addEventListener('beforeprint', () => {
    closedForPrint = Array.from(document.querySelectorAll('.paper .post-content details:not([open])'));
    for (const details of closedForPrint) details.open = true;
  });
  window.addEventListener('afterprint', () => {
    for (const details of closedForPrint) details.open = false;
    closedForPrint = [];
  });
  const filter = document.querySelector('.paper-filter');
  if (filter) {
    const input = filter.querySelector('input');
    const entries = Array.from(document.querySelectorAll('[id^="entry-"]'), node =>
      [node, node.textContent.normalize('NFKC').toLowerCase()]);
    const years = document.querySelectorAll('.journal-year');
    function update() {
      const words = input.value.normalize('NFKC').toLowerCase().trim().split(/\s+/);
      let matches = 0;
      for (const [node, text] of entries) {
        node.hidden = !words.every(word => text.includes(word));
        if (!node.hidden) matches++;
      }
      for (const year of years) year.hidden = !year.querySelector('article:not([hidden])');
      filter.querySelector('p').hidden = matches > 0;
    }
    filter.hidden = false;
    input.oninput = update;
    window.addEventListener('pageshow', update);
  }

  function enhance(article) {
    const body = article?.querySelector('.post-content');
    if (!body) return;
    article.classList.add('paper');
    const bar = document.createElement('nav');
    bar.className = 'paper-tools';
    body.before(bar);
    function button(text, name, action) {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = text;
      el.setAttribute('aria-label', name);
      el.onclick = action;
      bar.append(el);
      return el;
    }
    const root = document.documentElement;
    const close = article.dataset.close;
    if (close) {
      button(close, close, () => {
        focusMode(false);
        article.dispatchEvent(new Event('paper-close'));
      });
    } else {
      const link = document.createElement('a');
      link.href = labels.back;
      link.textContent = '← ' + labels.label;
      bar.append(link);
      article.querySelector('.kb-return')?.remove();
    }
    const headings = body.querySelectorAll('h2,h3,.study-block>header');
    if (headings.length) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', labels.toc);
      select.add(new Option(labels.toc, ''));
      select.add(new Option(labels.top, 'top'));
      headings.forEach((h, i) => {
        const title = h.querySelector('strong') || h;
        select.add(new Option((h.matches('h3') ? '　' : '') + title.textContent.trim().replace(/#$/, ''), String(i)));
      });
      select.onchange = () => {
        if (!select.value) return;
        const target = select.value === 'top' ? article : headings[Number(select.value)];
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView();
        select.value = '';
      };
      bar.append(select);
    }
    const down = button('A−', labels.smaller, () => resize(size - 1));
    const up = button('A+', labels.larger, () => resize(size + 1));
    let size = 18;
    try { size = Number(localStorage.getItem('paper-size')) || size; } catch {}
    function resize(value, save = true) {
      size = Math.max(16, Math.min(24, value));
      body.style.setProperty('--paper-size', size + 'px');
      down.disabled = size <= 16;
      up.disabled = size >= 24;
      if (save) try { localStorage.setItem('paper-size', String(size)); } catch {}
    }
    resize(size, false);
    const focus = button(labels.focus, labels.focus, () => focusMode(!root.classList.contains('paper-focus')));
    focus.setAttribute('aria-pressed','false');
    function escape(e) {
      if (e.key === 'Escape' && !e.defaultPrevented) focusMode(false);
    }
    function focusMode(active) {
      const y = body.getBoundingClientRect().top;
      root.classList.toggle('paper-focus', active);
      focus.setAttribute('aria-pressed', String(active));
      focus.textContent = active ? labels.exit : labels.focus;
      if (active) document.addEventListener('keydown', escape);
      else document.removeEventListener('keydown', escape);
      window.scrollBy({top: body.getBoundingClientRect().top - y, behavior:'instant'});
    }
    if (close) bar.firstChild.focus();
    button(labels.print, labels.print, async () => {
      const images = Array.from(body.querySelectorAll('img'));
      for (const image of images) image.loading = 'eager';
      await Promise.allSettled(images.map((image) => image.decode()));
      await document.fonts.ready;
      window.print();
    });
  }
  if (labels.back) enhance(document.querySelector('article.post-single,article.study'));
  document.addEventListener('paper-open', e => enhance(e.target));
})();
