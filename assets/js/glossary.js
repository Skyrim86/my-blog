(() => {
  const labels = document.currentScript.dataset;
  const dialog = document.querySelector('#term-dialog');
  if (!dialog?.showModal) return;
  const preview = dialog.querySelector('[data-preview]');
  const picker = dialog.querySelector('[data-picker]');
  const source = dialog.querySelector('[data-source]');
  const back = dialog.querySelector('[data-back]');
  const opener = document.querySelector('[data-glossary-open]');
  let index = document.querySelector('#lecture-terms');
  let generation = 0, previous, saved;
  const docs = new Map([[location.pathname,document]]);
  async function read(url) {
    const path = new URL(url, location.href).pathname;
    if (docs.has(path)) return docs.get(path);
    const response = await fetch(path);
    if (!response.ok) throw Error();
    const parsed = new DOMParser().parseFromString(await response.text(),'text/html');
    docs.set(path,parsed);
    return parsed;
  }
  function copy(name, text) {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = async () => {
      try { await navigator.clipboard.writeText(text); button.textContent = labels.done; }
      catch { button.textContent = labels.fail; }
      setTimeout(() => {button.textContent = name;}, 1800);
    };
    return button;
  }
  function showList() {
    ++generation;
    picker.hidden = false;
    preview.replaceChildren();
    source.hidden = back.hidden = true;
    dialog.scrollTop = saved || 0;
    (previous || index.querySelector('input')).focus({preventScroll:true});
  }
  async function show(link) {
    const request = ++generation;
    if (picker.contains(link)) {
      previous = link;
      saved = dialog.scrollTop;
    }
    picker.hidden = true;
    source.hidden = false;
    back.hidden = !opener;
    source.href = link.href;
    preview.textContent = labels.loading;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (opener ? back : source).focus({preventScroll:true});
    try {
      const page = await read(link.href);
      if (generation !== request) return;
      const block = page.getElementById(link.hash.slice(1)).cloneNode(true);
      block.removeAttribute('id');
      const group = link.dataset.group;
      const section = document.createElement('small');
      section.textContent = group;
      preview.replaceChildren(section,block,copy(labels.link,link.href));
      const math = [...block.querySelectorAll('annotation[encoding="application/x-tex"]')];
      if (math.length) preview.append(copy(labels.copy, math.map(el=>el.textContent).join('\n')));
      const related = [...index.querySelectorAll(':scope > a')].filter(a =>
        a.dataset.group === group && a.pathname === link.pathname && a.hash !== link.hash);
      if (related.length) {
        const title = document.createElement('h4');
        title.textContent = labels.related;
        preview.append(title);
        for (const a of related) {
          const item = a.cloneNode(false);
          item.textContent = a.querySelector('span').firstChild.textContent;
          preview.append(item);
        }
      }
    } catch { if (request === generation) preview.textContent = labels.error; }
  }
  function activate() {
    const field = index.querySelector('input');
    const rows = [...index.querySelectorAll(':scope > a')];
    const map = index.querySelector('[data-map]');
    field.hidden = map.hidden = false;
    field.oninput = () => {
      const query = field.value.trim().normalize('NFKC').toLowerCase();
      for (const a of rows) a.hidden = !(a.textContent + a.dataset.group).normalize('NFKC').toLowerCase().includes(query);
      for (const title of index.querySelectorAll('h3')) {
        let row = title.nextElementSibling;
        while (row?.hidden && row.matches('a')) row = row.nextElementSibling;
        title.hidden = !row?.matches('a');
      }
      index.querySelector('[role=status]').hidden = rows.some(a=>!a.hidden);
      map.hidden = !!query;
    };
    field.onkeydown = e => {
      if (!e.isComposing && e.key === 'Enter') {
        e.preventDefault();
        const exact = rows.find(a => a.querySelector('span').firstChild.textContent.trim() === field.value.trim());
        (exact || rows.find(a => !a.hidden))?.click();
      }
    };
    map.ontoggle = () => {
      if (!map.open || map.querySelector('ul')) return;
      const tree = document.createElement('ul');
      const branches = new Map();
      for (const a of rows) {
        const key = a.pathname + a.dataset.group;
        if (!branches.has(key)) {
          const branch = document.createElement('li');
          branch.textContent = a.dataset.group;
          tree.append(branch);
          branches.set(key,branch);
        }
        const leaf = a.cloneNode(false);
        leaf.textContent = a.querySelector('span').firstChild.textContent;
        branches.get(key).append(leaf);
      }
      map.append(tree);
    };
  }
  if (index) activate();
  if (opener) opener.onclick = async e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const request = ++generation;
    previous = null;
    saved = 0;
    preview.textContent = labels.loading;
    dialog.showModal();
    try {
      if (!index) {
        const page = await read(opener.href);
        if (request !== generation) return;
        index = page.querySelector('#lecture-terms').cloneNode(true);
        picker.replaceChildren(index);
        activate();
      }
      showList();
    } catch { if (request === generation) preview.textContent = labels.error; }
  };
  document.addEventListener('click', e => {
    const link = e.target.closest('a[data-group]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    e.preventDefault();
    show(link);
  });
  back.onclick = showList;
  source.onclick = () => dialog.close();
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclose = () => {
    ++generation;
    preview.replaceChildren();
    back.hidden = source.hidden = picker.hidden = true;
  };
  const lab = document.querySelector('[data-lab]');
  if (lab) lab.ontoggle = () => {
    if (!lab.open) return;
    lab.ontoggle = null;
    const script = document.createElement('script');
    script.src = lab.dataset.lab;
    script.type = 'module';
    script.onerror = () => lab.append(labels.error);
    document.head.append(script);
  };
})();
