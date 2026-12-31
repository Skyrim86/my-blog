import { initCourseMode } from './course-mode.mjs';
import { followPage, reveal, setupStudyRail } from './reader-rail.mjs';
(function () {
  'use strict';

  initCourseMode();
  var side = document.querySelector('.reader-side');
  var drawer = side?.matches('.study-side') ? setupStudyRail(side) : null;
  followPage(side);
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
