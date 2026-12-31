// Keep the keyboard entry lightweight. The ranking engine and the indexes
// are only needed after a reader opens the panel and starts typing.
(() => {
    const config = document.currentScript.dataset;
    const panel = document.querySelector('.il-search-dialog');
    const input = panel?.querySelector('input') || document.getElementById('searchInput');
    let runtime;
    let opening = 0;

    if (config.landingSrc && new URLSearchParams(location.search).has('find')) {
        const landing = document.createElement('script');
        landing.src = config.landingSrc;
        landing.async = false;
        document.head.appendChild(landing);
    }

    function loadRuntime() {
        if (runtime) return runtime;
        const script = document.createElement('script');
        script.src = config.panelSrc;
        script.integrity = config.panelIntegrity;
        script.crossOrigin = 'anonymous';
        runtime = new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = () => {
                runtime = null;
                script.remove();
                reject();
            };
            document.head.appendChild(script);
        });
        return runtime;
    }

    async function open(restore = false, retrying = false) {
        if (!panel) {
            if (input) {
                input.focus();
                input.select();
            } else {
                location.href = config.searchUrl;
            }
            return;
        }
        if (panel.open && !retrying) return;
        const request = ++opening;
        document.querySelector('.il-index:popover-open')?.hidePopover();
        if (!panel.open) panel.showModal();
        input.focus({ preventScroll: true });
        const status = panel.querySelector('[role="status"]');
        const retry = panel.querySelector('.il-search-retry');
        const link = panel.querySelector('.il-search-more');
        retry.hidden = true;
        link.hidden = true;
        status.hidden = false;
        status.textContent = config.loading;
        try {
            await loadRuntime();
            if (panel.open && request === opening) {
                panel.dispatchEvent(new CustomEvent('search-open', { detail: restore }));
            }
        } catch {
            if (!panel.open || request !== opening) return;
            status.textContent = config.indexError;
            retry.hidden = false;
            link.hidden = false;
            fallbackLink();
        }
    }

    function fallbackLink() {
        if (runtime) return;
        const url = new URL(config.searchUrl, location.href);
        if (input.value.trim()) url.searchParams.set('q', input.value.trim());
        panel.querySelector('.il-search-more').href = url.href;
    }

    if (panel) {
        input.addEventListener('input', fallbackLink);
        panel.querySelector('.il-search-retry').addEventListener('click', () => {
            if (!runtime) open(false, true);
        });
        panel.querySelector('[data-search-close]').addEventListener('click', () => panel.close());
        panel.addEventListener('click', event => {
            if (event.target === panel) panel.close();
        });
        document.querySelectorAll('[data-site-search], .js-reader-search').forEach(trigger => {
            trigger.hidden = false;
            trigger.setAttribute('aria-haspopup', 'dialog');
            trigger.addEventListener('click', event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                open();
            });
        });
        const restore = () => {
            if (history.state?.searchPanel && !panel.open) open(true);
        };
        window.addEventListener('pageshow', restore);
        panel.addEventListener('close', () => {
            if (!panel.open) opening++;
        });
        if (document.readyState === 'complete') restore();
    }
    document.addEventListener('keydown', event => {
        const command = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);
        const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
        if ((!command && !slash) || event.defaultPrevented || event.isComposing) return;
        if (panel?.open) {
            if (command) {
                event.preventDefault();
                panel.close();
            }
            return;
        }
        if (document.querySelector('dialog[open]')) return;
        const target = event.target;
        if (target.matches('input, textarea, select') || target.isContentEditable) return;
        if (slash && document.querySelector('.kb-query')) return;
        event.preventDefault();
        open();
    });
})();
