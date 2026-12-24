/* Accessibility polish and the shared code-copy action.
 *
 * The static folio header now carries its own Chinese labels and navigation.
 * This file only adds accessible names where the upstream search form still
 * hard-codes English, and boots code-copy buttons without the PaperMod footer
 * inline script. Missing elements are intentionally a no-op.
 */
(function () {
  'use strict';

  var ds = (document.currentScript || {}).dataset || {};

  function hideIcons(el) {
    var svgs = el.querySelectorAll('svg');
    for (var i = 0; i < svgs.length; i++) svgs[i].setAttribute('aria-hidden', 'true');
  }

  function apply(id, label, title) {
    var el = document.getElementById(id);
    if (!el) return;
    if (label) el.setAttribute('aria-label', label);
    if (title) el.setAttribute('title', title);
    hideIcons(el);
  }

  apply('theme-toggle', ds.themeToggleLabel, ds.themeToggleTitle);
  apply('searchInput', ds.searchInputLabel);
  apply('searchResults', ds.searchResultsLabel);

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(area);
        area.select();
        var ok = document.execCommand('copy');
        area.remove();
        if (ok) resolve(); else reject(new Error('copy failed'));
      } catch (err) { reject(err); }
    });
  }

  var copyLabel = ds.codeCopy || '复制';
  var copiedLabel = ds.codeCopied || '已复制！';
  document.querySelectorAll('.code-block').forEach(function (block) {
    var bar = block.querySelector('.code-head');
    // Chroma's line-numbered output has two pre>code cells; the first is the
    // gutter (1,2,3...). Copy the last cell, which is the untouched source.
    var cells = block.querySelectorAll('.highlight pre > code');
    var code = cells.length ? cells[cells.length - 1] : block.querySelector('pre > code');
    if (!bar || !code || bar.querySelector('.copy-code')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = copyLabel;
    button.setAttribute('aria-label', copyLabel + ' — ' + (block.querySelector('.code-file')?.textContent || block.querySelector('.code-lang')?.textContent || 'code'));
    var timer;
    button.addEventListener('click', function () {
      copyText(code.textContent).then(function () {
        button.textContent = copiedLabel;
        clearTimeout(timer);
        timer = setTimeout(function () { button.textContent = copyLabel; }, 2000);
      }).catch(function () {
        button.textContent = copyLabel;
      });
    });
    bar.appendChild(button);
  });
})();
