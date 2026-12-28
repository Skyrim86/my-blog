/* 搜索快捷键 + 搜索页 URL 预填。
 *
 * 全站：Ctrl/⌘ + K，或不在输入框里时按 "/"，跳到搜索页（URL 经 data-search-url 传入，
 *       由 extend_head.html 用 relLangURL 填值，站点在子路径下也正确）。
 * 搜索页内的预填与结果由 fastsearch.js 处理。
 */
(() => {
    const script = document.currentScript;
    const searchURL = script?.dataset.searchUrl || '';
    const input = document.getElementById('searchInput');

    // Search-result landing pages are the only consumers of this helper.
    // Loading the matcher only when ?find= is present keeps ordinary pages
    // free of a script they would never execute.
    const landingSrc = script?.dataset.landingSrc || '';
    if (landingSrc && new URLSearchParams(location.search).has('find')) {
        const landing = document.createElement('script');
        landing.src = landingSrc;
        landing.async = false;
        document.head.appendChild(landing);
    }

    const isTyping = (el) => {
        if (!el) {
            return false;
        }
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    document.addEventListener('keydown', (event) => {
        const wantsSearch =
            (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) ||
            (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey);

        if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]') ||
            (event.key === '/' && document.querySelector('.kb-query'))) return;
        if (!wantsSearch || isTyping(event.target) || document.querySelector('#readerSearch[data-ready]')) {
            return;
        }

        event.preventDefault();

        if (input && input.offsetParent !== null) {
            input.focus();
            input.select();
            return;
        }

        if (searchURL) {
            window.location.href = searchURL;
        }
    });
})();
