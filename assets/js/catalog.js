/* 课程库分类标签页：一次只显示一个分类，支持键盘与 URL hash。
 *
 * 卡片本身是普通链接（整张卡指向该课自己的主页 /courses/<id>/），没有折叠、没有展开态，
 * 所以这里只剩分类切换。2026-12-09 之前那套「点开卡片就地展开资源」与随后的深链逻辑
 * 已随改版删除 —— 页面不再有 details，hash 也不需要再被课程卡改写。
 */
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-catalog-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-catalog-panel]'));
  if (!tabs.length || !panels.length) return;

  function panelFor(id) {
    return panels.filter(function (p) { return p.getAttribute('data-catalog-panel') === id; })[0];
  }

  function activate(id, focusTab) {
    var target = panelFor(id);
    if (!target) return;
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-catalog-tab') === id;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (on && focusTab) tab.focus();
    });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-catalog-panel') === id;
      p.hidden = !on;
      p.classList.toggle('is-hidden', !on);
    });
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + id);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      activate(tab.getAttribute('data-catalog-tab'), false);
    });
    tab.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(tab);
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      activate(next.getAttribute('data-catalog-tab'), true);
    });
  });

  var hash = (window.location.hash || '').replace(/^#/, '');
  if (hash && panelFor(hash)) activate(hash, false);
})();
