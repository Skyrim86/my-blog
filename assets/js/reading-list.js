(() => {
    const labels = document.currentScript.dataset;
    const key = 'reading-list:' + labels.base;
    const shelf = document.querySelector('.reading-shelf');
    const button = document.querySelector('.reading-save');

    function read() {
        let items;
        try { items = JSON.parse(localStorage.getItem(key)); } catch { return []; }
        if (!Array.isArray(items)) return [];
        return items.filter(item => {
            if (!item || typeof item.path !== 'string' || typeof item.title !== 'string') return false;
            try {
                const url = new URL(item.path, location.origin);
                return url.origin === location.origin && url.pathname.startsWith(labels.base)
                    && url.pathname === item.path;
            } catch { return false; }
        });
    }

    function write(items) {
        try { localStorage.setItem(key, JSON.stringify(items)); return true; }
        catch { return false; }
    }

    function render() {
        const items = read();
        if (button) {
            const saved = items.some(item => item.path === button.dataset.url);
            button.textContent = saved ? labels.saved : labels.save;
            button.setAttribute('aria-pressed', String(saved));
        }
        if (!shelf) return;
        const list = shelf.querySelector('ul');
        list.replaceChildren();
        for (const item of items) {
            const row = document.createElement('li');
            const link = document.createElement('a');
            link.href = item.path + (item.anchor ? '#' + encodeURIComponent(item.anchor) : '');
            link.textContent = item.title;
            if (item.section) {
                const subtitle = document.createElement('small');
                subtitle.textContent = item.section;
                link.append(subtitle);
            }
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = labels.remove;
            remove.setAttribute('aria-label', labels.remove + ' ' + item.title);
            remove.onclick = () => {
                const next = row.nextElementSibling || row.previousElementSibling;
                const path = next?.querySelector('a').href;
                if (!write(read().filter(entry => entry.path !== item.path))) return;
                render();
                const target = [...list.querySelectorAll('a')].find(a => a.href === path);
                (target || document.querySelector('.home-study a'))?.focus();
            };
            row.append(link, remove);
            list.append(row);
        }
        shelf.hidden = items.length === 0;
    }

    if (button) {
        const header = document.querySelector('.post-header');
        if (header) header.append(button);
        try { localStorage.getItem(key); button.hidden = false; } catch { return; }
        const path = button.dataset.url;
        button.onclick = () => {
            const items = read();
            const remaining = items.filter(item => item.path !== path);
            if (remaining.length === items.length) remaining.unshift({path, title: button.dataset.title});
            if (write(remaining)) render();
        };
        function rememberSection() {
            const items = read();
            const item = items.find(entry => entry.path === path);
            if (!item) return;
            let current;
            for (const heading of document.querySelectorAll('.post-content :is(h2,h3)[id]')) {
                if (heading.getBoundingClientRect().top > window.innerHeight / 3) break;
                current = heading;
            }
            item.anchor = current?.id || '';
            item.section = current?.textContent.trim().replace(/\s*#$/, '') || '';
            write(items);
        }
        window.addEventListener('pagehide', rememberSection);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) rememberSection();
        });
    }
    render();
    window.addEventListener('pageshow', render);
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) render();
    });
})();
