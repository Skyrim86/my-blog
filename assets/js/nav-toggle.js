(function () {
  var menu = document.getElementById('menu');
  if (!menu) return;

  var nav = menu.closest('.header-nav') || menu.parentNode;
  var label = document.currentScript && document.currentScript.dataset.label;
  var wide = window.matchMedia('(min-width: 960px)');

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-toggle';
  btn.setAttribute('aria-controls', 'menu');
  btn.setAttribute('aria-expanded', 'false');
  if (label) btn.setAttribute('aria-label', label);
  btn.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<line x1="4" y1="7" x2="20" y2="7"></line>' +
    '<line x1="4" y1="12" x2="20" y2="12"></line>' +
    '<line x1="4" y1="17" x2="20" y2="17"></line></svg>';

  // 保留 Hugo 输出的扁平链接，禁用脚本也能访问所有页面。
  var items = Array.from(menu.children);
  var labels = document.currentScript.dataset;
  var search = menu.querySelector('.np-search').closest('a');
  var searchItem = search.parentElement;
  search.classList.add('nav-search');
  search.setAttribute('aria-label', search.textContent.trim());
  var groups = [];
  var current = items.find(function (item) {
    return item.querySelector('.active');
  });
  if (current) current.querySelector('a').setAttribute('aria-current', 'page');
  else {
    current = items.find(function (item) {
      var link = item.querySelector('a');
      return !item.querySelector('.np-home') && location.pathname.startsWith(link.pathname);
    });
    if (current) current.querySelector('a > span').classList.add('active');
  }

  function closeGroups(except) {
    groups.forEach(function (group) {
      if (group !== except) group.open = false;
    });
  }

  function groupLinks(name, ids) {
    var entries = ids.map(function (id) { return menu.querySelector('.np-' + id).closest('li'); });
    var holder = document.createElement('li');
    var group = document.createElement('details');
    var title = document.createElement('summary');
    var text = document.createElement('span');
    var panel = document.createElement('ul');
    panel.className = 'nav-panel';
    var icon = document.createElement('span');
    icon.className = 'nav-px np-' + ids[0] + '-group';
    icon.setAttribute('aria-hidden', 'true');
    text.append(icon, name);
    if (entries.includes(current)) text.className = 'active';
    title.append(text);
    group.append(title, panel);
    holder.append(group);
    menu.insertBefore(holder, entries[0]);
    panel.append(...entries);
    groups.push(group);

    var hovered = false;
    var timer;
    group.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      if (group.open || groups.some(function (g) { return g.contains(document.activeElement); })) return;
      timer = setTimeout(function () {
        closeGroups(group);
        group.open = hovered = true;
      }, 100);
    });
    group.addEventListener('pointerleave', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!group.contains(document.activeElement)) group.open = false;
        hovered = false;
      }, 180);
    });
    title.addEventListener('click', function (e) {
      clearTimeout(timer);
      closeGroups(group);
      if (hovered && group.open && e.detail) e.preventDefault();
      hovered = false;
    });
    group.addEventListener('focusout', function (e) {
      if (!group.contains(e.relatedTarget)) group.open = false;
    });
  }

  function close() {
    closeGroups();
    menu.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
  }

  var quick = document.createElement('ul');
  quick.className = 'menu nav-quick';
  function layout() {
    quick.remove();
    close();
    groups = [];
    searchItem.append(search);
    menu.replaceChildren(...items);
    if (wide.matches) {
      groupLinks(labels.more, ['tags', 'about']);
    } else {
      searchItem.remove();
      nav.insertBefore(search, btn);
      items.forEach(function (item) {
        if (item.querySelector('.np-library, .np-notes, .np-courses, .np-projects, .np-posts, .np-collection')) quick.append(item);
      });
      nav.insertBefore(quick, menu);
    }
  }

  btn.addEventListener('click', function () {
    btn.setAttribute('aria-expanded', String(menu.classList.toggle('is-open')));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var opened = groups.find(function (group) { return group.open; });
    if (opened) {
      opened.open = false;
      if (opened.contains(document.activeElement)) opened.querySelector('summary').focus();
    } else if (menu.classList.contains('is-open')) {
      close();
      btn.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) close();
    else if (!e.target.closest('details')) closeGroups();
  });
  wide.addEventListener('change', layout);
  nav.insertBefore(btn, menu);
  layout();
  document.documentElement.classList.add('has-nav-toggle');
})();
