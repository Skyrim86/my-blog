// CSS 负责运动。仅在封面可见、页面处于前台时播放。
(() => {
    const layer = document.querySelector('.scene-weather');
    const button = document.querySelector('.scene-toggle');
    if (!layer || !button) return;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const key = 'home-weather-paused';
    let paused = false;
    let visible = true;
    try { paused = localStorage.getItem(key) === '1'; } catch {}

    function update() {
        button.hidden = motion.matches;
        button.title = paused ? button.dataset.start : button.dataset.stop;
        button.setAttribute('aria-label', button.title);
        button.classList.toggle('is-paused', paused);
        layer.hidden = paused || motion.matches;
        layer.classList.toggle('is-playing', visible && !document.hidden && !layer.hidden);
    }

    // 错开初始位置、速度与景深，避免粒子成排落下。
    for (let i = 0; i < 21; i++) {
        const flake = document.createElement('span');
        flake.style.left = (10 + (i * 37 % 89)) + '%';
        flake.style.setProperty('--fall', (9 + (i * 5 % 8)) + 's');
        flake.style.setProperty('--phase', -(i * 3.73 % 15) + 's');
        flake.style.setProperty('--size', (3 + (i * 7 % 5)) + 'px');
        layer.appendChild(flake);
    }
    button.addEventListener('click', () => {
        paused = !paused;
        try { localStorage.setItem(key, paused ? '1' : '0'); } catch {}
        update();
    });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        }).observe(layer.parentElement);
    }
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);
    update();
})();
