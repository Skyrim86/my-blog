/* 随堂实践与本课讨论：练习的专注视图 + 讨论锚点的即时定位。
   只在内存中保存本轮自评，不写 localStorage / sessionStorage，刷新即清空。
   无 JS 时，原文里的练习与「查看解答」保持原样可用。 */
(() => {
  'use strict';

  function initDiscussion() {
    const target = document.getElementById('discussion');
    if (!target) return;
    const links = document.querySelectorAll('.study-action[href="#discussion"], .reader-study-link[href="#discussion"]');
    if (!links.length) return;

    function go() {
      if (location.hash !== '#discussion') history.pushState(null, '', '#discussion');
      // 即时定位：长文里的平滑滚动会一路触发懒加载图片，目标会随版面位移。
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      target.focus({ preventScroll: true });
    }

    links.forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        event.stopPropagation();
        go();
      });
    });

    if (location.hash === '#discussion') {
      window.requestAnimationFrame(go);
    }
  }

  function initPractice() {
    const originals = Array.from(document.querySelectorAll('.reader-main .reader-content .reading-exercise'));
    const dialog = document.getElementById('studyPractice');
    if (!originals.length || !dialog || typeof dialog.showModal !== 'function') return;

    const find = (name) => dialog.querySelector(`[data-practice-${name}]`);
    const list = find('list');
    const stage = find('stage');
    const position = find('position');
    const score = find('score');
    const meter = find('meter');
    const meterFill = find('meter-fill');
    const status = find('status');
    const prev = find('prev');
    const next = find('next');
    const locate = find('locate');
    const labels = {
      number: dialog.dataset.labelNumber || '',
      jump: dialog.dataset.labelJump || '',
      done: dialog.dataset.labelDone || '',
      review: dialog.dataset.labelReview || '',
      position: dialog.dataset.labelPosition || '',
      score: dialog.dataset.labelScore || '',
      status: dialog.dataset.labelStatus || ''
    };
    const total = originals.length;
    const state = new Array(total).fill('');
    const pad = (n) => String(n).padStart(2, '0');
    const fill = (template, values) => String(template || '').replace(/\{(\w+)\}/g, (match, key) => (
      Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
    ));
    const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
    let current = 0;
    let opener = null;

    const entries = originals.map((exercise, index) => {
      const source = clean(exercise.dataset.practiceSource);
      const label = fill(labels.number, { n: pad(index + 1) });
      exercise.dataset.practiceItem = String(index);
      const indexLabel = exercise.querySelector('[data-practice-index]');
      if (indexLabel) indexLabel.textContent = label;
      exercise.setAttribute('aria-label', source ? `${label} · ${source}` : label);
      exercise.querySelectorAll('details').forEach((item) => { item.open = false; });

      const jump = document.createElement('button');
      jump.type = 'button';
      jump.className = 'practice-jump';
      jump.dataset.practiceJump = String(index);
      jump.setAttribute('aria-label', fill(labels.jump, { n: pad(index + 1), source: source || label }));
      const number = document.createElement('span');
      number.className = 'jump-num';
      number.textContent = pad(index + 1);
      const title = document.createElement('span');
      title.className = 'jump-source';
      title.textContent = source || label;
      jump.append(number, title);
      jump.addEventListener('click', () => show(index));
      list.append(jump);
      return jump;
    });

    function copyOf(index) {
      const copy = originals[index].cloneNode(true);
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      copy.querySelectorAll('details').forEach((item) => { item.open = false; });
      // 分节阅读会给非当前节的原题加 .part-off；面板里的副本必须始终可见。
      copy.classList.remove('part-off');
      copy.classList.add('practice-copy');
      return copy;
    }

    function paint() {
      const done = state.filter((value) => value === 'done').length;
      const review = state.filter((value) => value === 'review').length;
      const assessed = done + review;
      const scoreText = fill(labels.score, { done, review });
      position.textContent = fill(labels.position, { n: current + 1, total });
      score.textContent = scoreText;
      status.textContent = fill(labels.status, { n: current + 1, total, done, review });
      meter.setAttribute('aria-valuenow', String(assessed));
      meter.setAttribute('aria-valuetext', scoreText);
      meterFill.style.width = total ? `${(assessed / total) * 100}%` : '0%';

      document.querySelectorAll('[data-practice-item]').forEach((item) => {
        const index = Number(item.dataset.practiceItem);
        const value = state[index] || '';
        if (value) item.dataset.practiceState = value;
        else delete item.dataset.practiceState;
        const badge = item.querySelector('.practice-state');
        if (badge) {
          badge.hidden = !value;
          badge.textContent = value === 'done' ? labels.done : value === 'review' ? labels.review : '';
        }
        item.querySelectorAll('[data-practice-mark]').forEach((button) => {
          button.setAttribute('aria-pressed', String(button.dataset.practiceMark === value));
        });
      });

      entries.forEach((jump, index) => {
        const value = state[index] || '';
        if (value) jump.dataset.state = value;
        else delete jump.dataset.state;
        jump.classList.toggle('is-done', value === 'done');
        jump.classList.toggle('is-review', value === 'review');
      });
    }

    function show(index) {
      current = Math.max(0, Math.min(total - 1, index));
      stage.replaceChildren(copyOf(current));
      stage.scrollTop = 0;
      entries.forEach((jump, item) => {
        if (item === current) jump.setAttribute('aria-current', 'true');
        else jump.removeAttribute('aria-current');
      });
      const focused = document.activeElement;
      prev.disabled = current === 0;
      next.disabled = current === total - 1;
      // 被聚焦的边界按钮刚被禁用时，浏览器会把焦点丢回 body；先交给另一侧按钮。
      if (focused === prev || focused === next) {
        if (prev.disabled && !next.disabled) next.focus();
        else if (next.disabled && !prev.disabled) prev.focus();
        else if (prev.disabled && next.disabled) dialog.querySelector('.practice-close').focus();
      }
      revealCurrent();
      paint();
    }

    function revealCurrent() {
      if (!dialog.open) return;
      entries[current].scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' });
    }

    function open(trigger) {
      if (dialog.open) return;
      opener = trigger || document.activeElement;
      const drawer = trigger && trigger.closest('.study-drawer');
      if (drawer && drawer.open) drawer.close();
      show(current);
      dialog.showModal();
      document.documentElement.classList.add('practice-open');
      stage.scrollTop = 0;
      revealCurrent();
    }

    function close() {
      if (dialog.open) dialog.close();
    }

    document.querySelectorAll('.js-practice-open').forEach((trigger) => {
      trigger.hidden = false;
      trigger.addEventListener('click', () => open(trigger));
    });

    dialog.querySelectorAll('[data-practice-close]').forEach((button) => {
      button.addEventListener('click', close);
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('practice-open');
      stage.replaceChildren();
      const fallback = document.querySelector('.study-menu');
      const restore = opener && opener.isConnected && opener.getClientRects().length ? opener : fallback;
      if (restore && restore.isConnected && restore.getClientRects().length) restore.focus({ preventScroll: true });
      opener = null;
    });
    document.addEventListener('keydown', (event) => {
      if (!dialog.open || event.key !== 'Tab') return;
      const focusable = Array.from(dialog.querySelectorAll('a[href], button:not(:disabled), summary, [tabindex]:not([tabindex="-1"])'))
        .filter((node) => !node.hidden && node.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    });

    prev.addEventListener('click', () => { if (current > 0) show(current - 1); });
    next.addEventListener('click', () => { if (current < total - 1) show(current + 1); });
    locate.addEventListener('click', () => {
      const target = originals[current];
      const hiddenPart = target.closest('.part-off');
      if (hiddenPart) {
        // 分节阅读时目标在别的小节：切到对应小节并保留原文锚点。
        const content = target.closest('.reader-content');
        let heading = target.previousElementSibling;
        while (heading && heading.tagName !== 'H2') heading = heading.previousElementSibling;
        if (!heading && content) {
          for (const child of content.children) {
            if (child === target) break;
            if (child.tagName === 'H2' && child.id) heading = child;
          }
        }
        if (heading && heading.id) {
          const url = new URL(location.href);
          url.searchParams.set('part', heading.id);
          url.hash = target.id;
          close();
          location.assign(url.href);
          return;
        }
      }
      close();
      window.setTimeout(() => {
        // 直接跳到原文：平滑滚动会一路触发上方懒加载图片，目标位置随版面位移。
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        target.focus({ preventScroll: true });
        target.classList.add('is-located');
        window.setTimeout(() => target.classList.remove('is-located'), 1600);
      }, 0);
    });

    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-practice-mark]');
      if (!button) return;
      const item = button.closest('[data-practice-item]');
      if (!item) return;
      const index = Number(item.dataset.practiceItem);
      const mark = button.dataset.practiceMark;
      state[index] = state[index] === mark ? '' : mark;
      paint();
    });

    // 分节阅读切到含题小节、或从外部直接打开练习锚点时，跳转后重新对准目标。
    let hashId = '';
    try { hashId = decodeURIComponent(location.hash.slice(1)); } catch { hashId = ''; }
    const hashTarget = hashId && originals.find((item) => item.id === hashId);
    if (hashTarget && !hashTarget.classList.contains('part-off')) {
      window.requestAnimationFrame(() => {
        hashTarget.scrollIntoView({ behavior: 'instant', block: 'start' });
        hashTarget.focus({ preventScroll: true });
        hashTarget.classList.add('is-located');
        window.setTimeout(() => hashTarget.classList.remove('is-located'), 1600);
      });
    }
  }

  function initStudy() {
    initDiscussion();
    initPractice();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStudy, { once: true });
  } else {
    initStudy();
  }
})();
