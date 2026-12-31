/* /courses/ 的轻量筛选：按学科与关键词在已发布课程中查找。
   无 JS 时目录仍完整可读；控件由本脚本解除 hidden。 */
(function () {
  'use strict';
  var tools = document.querySelector('[data-course-tools]');
  var list = document.querySelector('[data-course-list]');
  if (!tools || !list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('[data-course-card]'));
  var sections = Array.prototype.slice.call(list.querySelectorAll('[data-course-section]'));
  var input = tools.querySelector('[data-course-search]');
  var facets = Array.prototype.slice.call(tools.querySelectorAll('[data-course-subject]'));
  var clear = tools.querySelector('[data-course-clear]');
  var status = tools.querySelector('[data-course-result]');
  var empty = document.querySelector('[data-course-empty]');
  var resultTemplate = tools.dataset.resultTemplate || '{shown} / {total}';
  var subjectIds = facets.map(function (button) { return button.dataset.courseSubject; });
  var state = { subject: 'all', query: '' };

  function normalise(value) {
    return String(value || '').normalize('NFKC').trim().toLowerCase();
  }

  function readURL() {
    var params = new URLSearchParams(location.search);
    var subject = params.get('subject');
    if (subjectIds.indexOf(subject) < 0) subject = 'all';
    state.subject = subject;
    state.query = normalise(params.get('q'));
    input.value = params.get('q') || '';
  }

  function writeURL() {
    if (!window.history || !window.history.replaceState) return;
    var params = new URLSearchParams(location.search);
    if (state.subject === 'all') params.delete('subject');
    else params.set('subject', state.subject);
    if (!state.query) params.delete('q');
    else params.set('q', state.query);
    var suffix = params.toString();
    history.replaceState(null, '', location.pathname + (suffix ? '?' + suffix : '') + location.hash);
  }

  function apply() {
    var tokens = state.query ? state.query.split(/\s+/).filter(Boolean) : [];
    var shown = 0;
    cards.forEach(function (card) {
      var haystack = normalise(card.dataset.search || card.textContent);
      var matchesSubject = state.subject === 'all' || card.dataset.subject === state.subject;
      var matchesQuery = tokens.every(function (token) { return haystack.indexOf(token) >= 0; });
      var visible = matchesSubject && matchesQuery;
      card.hidden = !visible;
      if (visible) shown += 1;
    });
    sections.forEach(function (section) {
      section.hidden = !section.querySelector('[data-course-card]:not([hidden])');
    });
    facets.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.courseSubject === state.subject));
    });
    if (empty) empty.hidden = shown > 0;
    if (clear) clear.hidden = state.subject === 'all' && !state.query;
    if (status) {
      status.textContent = resultTemplate
        .replace('{shown}', String(shown))
        .replace('{total}', String(cards.length));
    }
  }

  function update(options) {
    if (!options || options.url !== false) writeURL();
    apply();
  }

  readURL();
  tools.hidden = false;
  update({ url: false });

  function filterInput(event) {
    if (event.isComposing) return;
    state.query = normalise(input.value);
    update();
  }
  input.addEventListener('input', filterInput);
  input.addEventListener('compositionend', filterInput);
  facets.forEach(function (button) {
    button.addEventListener('click', function () {
      state.subject = button.dataset.courseSubject;
      update();
    });
  });
  if (clear) {
    clear.addEventListener('click', function () {
      state.subject = 'all';
      state.query = '';
      input.value = '';
      update();
      input.focus();
    });
  }
  window.addEventListener('popstate', function () {
    readURL();
    apply();
  });
})();
