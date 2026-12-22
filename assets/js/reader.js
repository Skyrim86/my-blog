import { initCourseMode } from './course-mode.mjs';
import { followPage, reveal, setupStudyRail } from './reader-rail.mjs';
/* 读本搜索：首次查询时读取共享章节索引。 */
import { analyzeQuery, findHighlights, findReaderPages, highlightParts, indexLoader, normalizeQuery } from './search-rank.mjs';
(function () {
  'use strict';

  initCourseMode();
  var side = document.querySelector('.reader-side');
  var drawer = side?.matches('.study-side') ? setupStudyRail(side) : null;
  followPage(side);
  var modal = document.getElementById('readerSearch');
  var input = document.getElementById('readerSearchInput');
  var results = document.getElementById('readerSearchResults');
  if (!modal || !input || !results) return;
  var loadIndex = indexLoader(modal.dataset.index);
  var version = 0;
  var timer;
  var sel = -1;
  var opener = null;

  function appendMarked(parent, text, parsed, allowWords) {
    highlightParts(String(text == null ? '' : text), parsed, allowWords).forEach(function (part) {
      if (!part.text) return;
      if (!part.mark) {
        parent.appendChild(document.createTextNode(part.text));
        return;
      }
      var mark = document.createElement('mark');
      mark.textContent = part.text;
      parent.appendChild(mark);
    });
  }

  // 读本结果也带上 find/hit，跳到目标章节后由 search-landing 用同一规则标出命中块。
  function hitURL(page, query, snippetText, parsed) {
    var url = new URL(page.permalink, location.href);
    url.searchParams.set('find', query);
    var clean = String(snippetText || '').replace(/^…|…$/g, '').trim();
    var ranges = findHighlights(clean, parsed);
    if (ranges.length) {
      var start = Math.max(0, ranges[0].start - 12);
      var near = clean.slice(start, start + 48).trim();
      if (near) url.searchParams.set('hit', near);
    }
    return url.href;
  }

  function message(text, className) {
    var row = document.createElement('p');
    row.className = className;
    row.textContent = text;
    results.replaceChildren(row);
  }

  async function render(query, request) {
    try {
      var data = await loadIndex();
      if (request !== version || modal.hidden) return;
      var hits = findReaderPages(data, query);
      if (!hits.length) {
        message('没有找到「' + query + '」', 'reader-search-empty');
        return;
      }
      var parsed = analyzeQuery(query);
      var fragment = document.createDocumentFragment();
      hits.forEach(function (page) {
        var snippetText = page.snippet || page.summary || page.content || '';
        var link = document.createElement('a');
        link.className = 'reader-search-hit';
        link.href = hitURL(page, query, snippetText, parsed);
        var title = document.createElement('span');
        title.className = 'hit-title';
        var allowWords = page.matchType === 'words' || page.matchType === 'partial';
        appendMarked(title, page.title, parsed, allowWords);
        var desc = document.createElement('span');
        desc.className = 'hit-desc';
        appendMarked(desc, snippetText, parsed, allowWords);
        link.append(title, desc);
        fragment.append(link);
      });
      results.replaceChildren(fragment);
    } catch {
      if (request === version && !modal.hidden) message(modal.dataset.indexError, 'reader-search-empty');
    }
  }

  function schedule() {
    window.clearTimeout(timer);
    var request = ++version;
    var query = normalizeQuery(input.value);
    sel = -1;
    if (!query) {
      message('输入关键词开始搜索；Esc 关闭。', 'reader-search-hint');
      return;
    }
    message(modal.dataset.loading, 'reader-search-hint');
    timer = window.setTimeout(function () { void render(query, request); }, 110);
  }

  function open(trigger) {
    if (drawer?.open) {
      drawer.close();
      opener = document.querySelector('.study-menu');
    } else opener = trigger || document.activeElement;
    modal.hidden = false;
    document.body.classList.add('reader-search-open');
    input.value = '';
    schedule();
    input.focus();
  }

  function close() {
    window.clearTimeout(timer);
    version++;
    modal.hidden = true;
    document.body.classList.remove('reader-search-open');
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  function move(step) {
    var items = results.querySelectorAll('.reader-search-hit');
    if (!items.length) return;
    sel = (sel + step + items.length) % items.length;
    Array.prototype.forEach.call(items, function (el, i) {
      el.classList.toggle('is-selected', i === sel);
    });
    items[sel].scrollIntoView({ block: 'nearest' });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.js-reader-search'), function (btn) {
    btn.addEventListener('click', function () { open(btn); });
    btn.hidden = false;
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-reader-search-close]'), function (el) {
    el.addEventListener('click', close);
  });

  results.addEventListener('click', function (event) {
    var link = event.target.closest('.reader-search-hit');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.pathname === location.pathname && link.hash) {
      var target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      close();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      target.scrollIntoView({block:'start'});
    }
  });
  input.addEventListener('input', function (event) { if (!event.isComposing) schedule(); });
  input.addEventListener('compositionend', schedule);

  document.addEventListener('keydown', function (e) {
    var active = document.activeElement;
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable;
    if (e.isComposing || document.querySelector('dialog[open]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      modal.hidden ? open() : close();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && modal.hidden) {
      e.preventDefault();
      open();
      return;
    }
    if (e.key === 'Escape' && !modal.hidden) {
      e.preventDefault();
      close();
      return;
    }
    if (modal.hidden) return;
    if (e.key === 'Tab') {
      var controls = modal.querySelectorAll('button, input, a[href]');
      var first = controls[0];
      var last = controls[controls.length - 1];
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (active !== input) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      var items = results.querySelectorAll('.reader-search-hit');
      var target = items[sel < 0 ? 0 : sel];
      if (target) target.click();
    }
  });
  modal.dataset.ready = 'true';

  /* 本页目录随滚动高亮当前节。全书目录里只让「当前阅读课」的小节参与高亮，
     其他课展开的目录只是浏览态，不随正文滚动抢回焦点或位置。目录中可见的
     是顶层 h2 小节；指向更低级标题的深链由所属顶层小节承接高亮。 */
  var currentOutline = document.querySelector('.study-outline.is-current');
  var currentOutlineLinks = currentOutline
    ? Array.prototype.slice.call(currentOutline.querySelectorAll('.study-outline-sections nav > ul > li > a'))
    : [];
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.reader-toc nav a')).concat(currentOutlineLinks);
  if (tocLinks.length) {
    var collapsedToc = drawer ? null : window.matchMedia('(max-width: 1200px)');
    var tocHeads = tocLinks.map(function (a) {
      var href = a.getAttribute('href') || '';
      var at = href.indexOf('#');
      var id = at < 0 ? '' : href.slice(at + 1);
      try { id = decodeURIComponent(id); } catch (e) { /* keep the literal fragment */ }
      return id ? document.getElementById(id) : null;
    });
    var ticking = false;
    var previous = -1;
    var rail = drawer ? side : document.querySelector('.reader-toc');
    function syncToc() {
      if (collapsedToc?.matches || ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        if (collapsedToc?.matches) return;
        var active = Math.max(0, tocHeads.findIndex(h => h && h.getClientRects().length));
        var threshold = drawer ? 145 : 130;
        if (drawer && window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1) {
          threshold = innerHeight;
        }
        tocHeads.forEach(function (h, i) {
          if (h && h.getClientRects().length && h.getBoundingClientRect().top < threshold) active = i;
        });
        if (previous === active) return;
        tocLinks.forEach(function (a, i) {
          if (i === active) {
            a.classList.add('is-active');
            a.setAttribute('aria-current','location');
          } else {
            a.classList.remove('is-active');
            a.removeAttribute('aria-current');
          }
        });
        if (!drawer || previous !== -1) {
          // Another chapter may be expanded for browsing. Leave the rail where
          // the reader put it; the hidden highlight below still stays current.
          if (!currentOutline || currentOutline.open) reveal(rail, tocLinks[active]);
        }
        if (drawer && tocHeads[active] && tocLinks[active]) {
          document.dispatchEvent(new CustomEvent('course-section', {
            detail: { id: tocHeads[active].id, label: tocLinks[active].textContent.trim() }
          }));
        }
        previous = active;
      });
    }
    window.addEventListener('scroll', syncToc, { passive: true });
    window.addEventListener('resize', syncToc);
    document.addEventListener('course-part-change', syncToc);
    syncToc();
  }
})();
/* MathML headers are exposed to assistive tech, but axe still treats a <th>
   containing only KaTeX as empty. Give those headers the source TeX label. */
document.querySelectorAll('.reader-content th').forEach(function (th) {
  if (th.hasAttribute('aria-label') || !th.querySelector('.katex')) return;
  var annotation = th.querySelector('annotation[encoding="application/x-tex"]');
  if (annotation && annotation.textContent.trim()) {
    var label = annotation.textContent.trim();
    th.setAttribute('aria-label', label);
    var mathml = th.querySelector('.katex-mathml');
    if (mathml) mathml.setAttribute('aria-hidden', 'true');
    var sr = document.createElement('span');
    sr.className = 'table-math-label';
    sr.textContent = label;
    th.appendChild(sr);
  }
});
import { initReading } from './reading-controls.mjs';
import { initReaderMemory } from './reader-memory.mjs';
initReading();
initReaderMemory();
