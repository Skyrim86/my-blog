/* 将分类锚点升级为标签页，并沿用作为深链接的分类 ID。 */
(function () {
  'use strict';

  var list = document.querySelector('.catalog-tabs');
  if (!list) return;
  var entries = Array.from(list.querySelectorAll('[data-catalog-tab]')).map(function (tab) {
    return { tab: tab, panel: document.getElementById(tab.dataset.catalogTab) };
  });
  if (!entries.length || entries.some(function (entry) { return !entry.panel; })) return;

  function fromHash() {
    var id = window.location.hash.slice(1);
    return entries.find(function (entry) { return entry.panel.id === id; });
  }

  function activate(current, updateHash) {
    entries.forEach(function (entry) {
      var active = entry === current;
      entry.tab.setAttribute('aria-selected', String(active));
      entry.tab.tabIndex = active ? 0 : -1;
      entry.panel.hidden = !active;
    });
    if (updateHash && window.location.hash !== '#' + current.panel.id) {
      window.history.replaceState(window.history.state, '', '#' + current.panel.id);
    }
  }

  list.setAttribute('role', 'tablist');
  entries.forEach(function (entry, index) {
    var tab = entry.tab;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', entry.panel.id);
    entry.panel.setAttribute('role', 'tabpanel');
    entry.panel.setAttribute('aria-labelledby', tab.id);
    entry.panel.tabIndex = 0;

    tab.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activate(entry, true);
    });

    tab.addEventListener('keydown', function (event) {
      var next;
      if (event.key === 'ArrowRight') next = entries[(index + 1) % entries.length];
      else if (event.key === 'ArrowLeft') next = entries[(index + entries.length - 1) % entries.length];
      else if (event.key === 'Home') next = entries[0];
      else if (event.key === 'End') next = entries[entries.length - 1];
      else if (event.key === ' ') next = entry;
      if (!next) return;
      event.preventDefault();
      activate(next, true);
      next.tab.focus();
    });
  });

  activate(fromHash() || entries[0], false);
  window.addEventListener('hashchange', function () {
    var entry = window.location.hash ? fromHash() : entries[0];
    if (entry) activate(entry, false);
  });
})();
