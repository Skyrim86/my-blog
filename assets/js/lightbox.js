/* 正文图片灯箱：点正文里的图 → 在原生 <dialog> 里放大看。
 *
 * 含正文图片的阅读页按需加载脚本与 css/features/lightbox.css。
 * 可放大的图片支持点击、Enter 和空格键。链接内的图片保留原有导航行为。
 * 复用浏览器选定的 currentSrc，关闭后恢复焦点。
 */
(() => {
    'use strict';

    const content = document.querySelector('.post-content');
    if (!content) {
        return;
    }

    /* 文案经自己 <script> 标签的 data-* 传入（JS 里不硬编码中文，AGENTS 规则 7）；
       写法与 nav-toggle.js / terms-filter.js 一致。取不到就退化成空标签，
       功能不受影响（关闭按钮里还有 × 字形）。 */
    const self = document.currentScript || {};
    const label = (self.dataset && self.dataset.label) || '';
    const closeLabel = (self.dataset && self.dataset.closeLabel) || '';

    // Ignore images that already belong to an in-content link/button or are
    // themselves focusable. The bound matters: <main id="main-content"
    // tabindex="-1"> (our skip-link target) is an ancestor of the article, so
    // a bare closest('[tabindex]') would exclude every image on every page.
    const images = [...content.querySelectorAll('img')].filter(img => {
        const owner = img.closest('a, button, [tabindex], [role="button"]');
        return !owner || owner === content || !content.contains(owner);
    });
    if (!images.length) return;

    const dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', label);
    const bigImg = document.createElement('img');
    bigImg.className = 'lightbox-img';
    bigImg.alt = '';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lightbox-close';
    closeBtn.setAttribute('aria-label', closeLabel);
    closeBtn.textContent = '×';
    dialog.append(bigImg, closeBtn);
    document.body.appendChild(dialog);

    /* Explicit tab loop. With only one focusable control (the close button),
       Chromium lets the next Tab leave the modal focus chain for the browser
       UI before wrapping back; keep keyboard focus inside the dialog. */
    dialog.addEventListener('keydown', (event) => {
        if (event.key !== 'Tab') return;
        const items = [...dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
            .filter(el => el.getClientRects().length);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (!dialog.contains(document.activeElement)) {
            event.preventDefault();
            first.focus();
        } else if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    let opener = null;   /* 关闭后把焦点还给谁 */

    const open = (img) => {
        if (dialog.open) return;
        bigImg.src = img.currentSrc || img.src;
        /* alt 抄过来：放大后的图仍然是同一张图，读屏描述不该变。
           <dialog> 里的 img 是重复内容，所以正文那张不加 aria-hidden（两处都在 DOM 里，
           但同一时刻只有一处可见，读屏按可见性处理）。 */
        bigImg.alt = img.alt || '';
        opener = img;
        dialog.showModal();
    };

    const activate = event => {
        const img = event.target;
        if (!img.matches('img.post-image-zoom')) return;
        if (event.type === 'keydown') {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
        }
        open(img);
    };
    content.addEventListener('click', activate);
    content.addEventListener('keydown', activate);

    /* 点大图本身 = 关闭（放大后最常见的动作是「看完了，收起来」）。
       点 dialog 的空白区（::backdrop 之外的内边距区）也关 —— 用 target 判定，
       不监听 backdrop 的点击（那要读鼠标坐标，边界情况多）。 */
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog || event.target === bigImg || event.target === closeBtn) {
            dialog.close();
        }
    });

    /* Esc 由 showModal 自己处理（close 事件照样触发）。
       close 时清掉 src：一张 1500px 的图留在 DOM 里没有意义，清掉后
       浏览器可以回收解码后的位图（也避免「关了还占着内存」）。 */
    dialog.addEventListener('close', () => {
        bigImg.removeAttribute('src');
        if (opener) {
            opener.focus({ preventScroll: true });
            opener = null;
        }
    });

    // 窄屏使用正文宽度的三分之二，宽屏保留 480px 上限。
    const markZoomable = () => {
        const threshold = Math.min(480, content.clientWidth * 2 / 3);
        for (const img of images) {
            const enabled = threshold > 0 && img.getBoundingClientRect().width >= threshold;
            img.classList.toggle('post-image-zoom', enabled);
            if (enabled) {
                img.tabIndex = 0;
                img.setAttribute('role', 'button');
                img.setAttribute('aria-haspopup', 'dialog');
                img.setAttribute('aria-label', img.alt || label);
            } else if (img.hasAttribute('aria-haspopup')) {
                for (const attr of ['tabindex', 'role', 'aria-haspopup', 'aria-label']) {
                    img.removeAttribute(attr);
                }
            }
        }
    };
    markZoomable();
    const observer = new ResizeObserver(markZoomable);
    observer.observe(content);
    images.forEach(img => observer.observe(img));
})();
