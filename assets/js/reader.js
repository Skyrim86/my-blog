/* 6.042 读本搜索：读取页面内嵌的章节索引，纯前端过滤，不依赖后端。 */
(function () {
  'use strict';

  var dataEl = document.getElementById('readerSearchData');
  var modal = document.getElementById('readerSearch');
  var input = document.getElementById('readerSearchInput');
  var results = document.getElementById('readerSearchResults');
  if (!dataEl || !modal || !input || !results) return;

  var data = [];
  try { data = JSON.parse(dataEl.textContent); } catch (e) { data = []; }

  var sel = -1;
  var opener = null;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function snippet(text, q) {
    var i = text.toLowerCase().indexOf(q);
    if (i < 0) return escapeHtml(text.slice(0, 86)) + (text.length > 86 ? '…' : '');
    var start = Math.max(0, i - 26);
    var frag = (start > 0 ? '…' : '') + text.slice(start, i + q.length + 64);
    var out = escapeHtml(frag);
    var re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
    return out.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
  }

  function render(q) {
    q = q.trim().toLowerCase();
    if (!q) {
      results.innerHTML = '<p class="reader-search-hint">输入关键词开始搜索；Esc 关闭。</p>';
      sel = -1;
      return;
    }
    var hits = [];
    data.forEach(function (note) {
      var title = (note.title || '').toLowerCase();
      var desc = (note.desc || '').toLowerCase();
      var text = (note.text || '').toLowerCase();
      var inTitle = title.indexOf(q) >= 0;
      var inDesc = desc.indexOf(q) >= 0;
      var pos = text.indexOf(q);
      if (!inTitle && !inDesc && pos < 0) return;
      hits.push({
        score: inTitle ? 0 : (inDesc ? 50 : 100 + pos / 100),
        title: note.title,
        href: note.href,
        desc: note.desc || '',
        text: note.text || ''
      });
    });
    hits.sort(function (a, b) { return a.score - b.score; });
    hits = hits.slice(0, 20);
    if (!hits.length) {
      results.innerHTML = '<p class="reader-search-empty">没有找到「' + escapeHtml(q) + '」</p>';
      sel = -1;
      return;
    }
    results.innerHTML = hits.map(function (h) {
      return '<a class="reader-search-hit" href="' + h.href + '">' +
        '<span class="hit-title">' + snippet(h.title, q) + '</span>' +
        '<span class="hit-desc">' + snippet(h.desc || h.text, q) + '</span>' +
        '</a>';
    }).join('');
    sel = -1;
  }

  function open(trigger) {
    opener = trigger || document.activeElement;
    modal.hidden = false;
    document.body.classList.add('reader-search-open');
    input.value = '';
    render('');
    input.focus();
  }

  function close() {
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

  input.addEventListener('input', function () { render(input.value); });

  document.addEventListener('keydown', function (e) {
    var active = document.activeElement;
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable;
    if (e.isComposing) return;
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

  /* 右侧“本页目录”随滚动高亮当前节 */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.reader-toc nav a'));
  if (tocLinks.length) {
    var tocHeads = tocLinks.map(function (a) {
      var id = decodeURIComponent((a.getAttribute('href') || '').slice(1));
      return document.getElementById(id);
    });
    var ticking = false;
    function syncToc() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var active = 0;
        tocHeads.forEach(function (h, i) {
          if (h && h.getBoundingClientRect().top < 130) active = i;
        });
        tocLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === active); });
        ticking = false;
      });
    }
    window.addEventListener('scroll', syncToc, { passive: true });
    window.addEventListener('resize', syncToc);
    syncToc();
  }
})();
