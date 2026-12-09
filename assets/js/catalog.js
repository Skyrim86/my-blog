/* 课程库分类标签页：一次只显示一个分类，支持键盘与 URL hash。
 *
 * 2026-12-09 追加：课程卡改成 <details> 折叠，默认只露课程名与简介。
 * 折叠本身完全交给原生 details/summary（禁 JS 也能开合、键盘可达、读屏播报展开状态），
 * 这里只补两件它自己做不到的事：
 *   ① 深链：/courses/#course-07 要自动切到这门课所在分类、展开卡片、滚到位；
 *   ② 展开时把地址栏 hash 换成该课，展开的卡因此能单独发出去。用 replaceState 而不是
 *      pushState —— 往历史里塞记录的话，按一次后退只能退回「上一张卡展开前」，
 *      连着开三张就要按三次才离开这个页面。
 */
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-catalog-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-catalog-panel]'));
  if (!tabs.length || !panels.length) return;

  function panelFor(id) {
    return panels.filter(function (p) { return p.getAttribute('data-catalog-panel') === id; })[0];
  }

  /* writeHash 默认 true：切分类照旧把 hash 写成分类 id（刷新后停在同一个分类）。
     深链那条路径要传 false —— 它随后要把 hash 换成具体的课程。 */
  function activate(id, focusTab, writeHash) {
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
    if (writeHash !== false && window.history && window.history.replaceState) {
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

  /* ---------- 课程卡的深链与 hash 回写 ---------- */

  function cardFor(hash) {
    if (!/^course-\d+$/.test(hash)) return null;
    return document.getElementById(hash);
  }

  function panelOf(el) {
    var node = el.parentNode;
    while (node && node.nodeType === 1) {
      if (node.hasAttribute('data-catalog-panel')) return node;
      node = node.parentNode;
    }
    return null;
  }

  /* 目标卡可能躺在还没显示的分类里：先切分类（不写 hash），再展开、再滚。
     顺序不能反 —— 面板 hidden 时量不到位置，scrollIntoView 会什么都不做。 */
  function openCard(card) {
    var panel = panelOf(card);
    if (panel) activate(panel.getAttribute('data-catalog-panel'), false, false);
    var details = card.querySelector('details');
    if (details) details.open = true;
    card.scrollIntoView({ block: 'start' });
  }

  var hash = (window.location.hash || '').replace(/^#/, '');
  var linkedCard = cardFor(hash);
  if (linkedCard) {
    openCard(linkedCard);
    /* 字体/壁纸就位后版面还会动一次，落点因此会偏上几十像素。访客自己开始滚了就不要再抢。 */
    var scrolledByUser = false;
    window.addEventListener('scroll', function () { scrolledByUser = true; }, { once: true, passive: true });
    window.addEventListener('load', function () {
      if (!scrolledByUser) linkedCard.scrollIntoView({ block: 'start' });
    });
  } else if (hash && panelFor(hash)) {
    activate(hash, false);
  }

  Array.prototype.forEach.call(document.querySelectorAll('.course-disclosure'), function (details) {
    details.addEventListener('toggle', function () {
      var card = details.parentNode;
      if (!details.open || !card || !card.id) return;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + card.id);
      }
    });
  });
})();
