// ITERLIGHT theme boot (synchronous, tiny, loaded before first paint).
// html[data-theme] is canonical; skyrim-tone-v1 is the only saved preference.
(() => {
  document.documentElement.classList.add('js');
  const key = 'skyrim-tone-v1';
  const script = document.currentScript;
  const home = !!(script && script.dataset.home);
  const tone = new URLSearchParams(location.search).get('tone');
  let saved;
  try { saved = localStorage.getItem(key) || localStorage.getItem('pref-theme'); } catch {}
  let systemDark = false;
  try { systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch {}
  const dark = tone === 'dark' || (tone !== 'light' && (location.hash === '#night' || saved === 'dark' || (saved === null && systemDark)));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = window.matchMedia('(max-width: 860px)');
  let painted = null;

  function syncButton(value) {
    const button = document.querySelector('.il-header .toggle');
    if (!button) return;
    button.setAttribute('aria-label', value ? button.dataset.day : button.dataset.night);
    button.setAttribute('aria-pressed', value ? 'true' : 'false');
    const label = button.querySelector('[data-theme-label]');
    if (label) label.textContent = value ? (button.dataset.labelDay || '日间') : (button.dataset.labelNight || '夜间');
  }

  function apply(value, remember = false) {
    const v = !!value;
    document.documentElement.dataset.theme = v ? 'dark' : 'light';
    document.documentElement.style.colorScheme = v ? 'dark' : 'light';
    if (document.body) document.body.classList.toggle('dark', v);
    syncButton(v);
    if (remember) {
      try { localStorage.setItem(key, v ? 'dark' : 'light'); } catch {}
    }
  }

  window.applyBlogTone = apply;
  apply(dark);

  // Remove stale progress keys from retired experiments once, as before.
  try {
    localStorage.removeItem('skyrim-course-progress-v1');
    localStorage.removeItem('study.recent.v1');
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const oldKey = localStorage.key(i);
      if (oldKey && oldKey.startsWith('reading-list:')) localStorage.removeItem(oldKey);
    }
  } catch {}

  if (!home) {
    document.addEventListener('DOMContentLoaded', () => syncButton(document.documentElement.dataset.theme === 'dark'));
    return;
  }

  // Preload only the artwork for the active theme. The other theme is fetched
  // lazily after load or on the first theme switch (handled in tone.js).
  if (!script) return;
  const w = narrow.matches ? 560 : 1122;
  const src = script.dataset[dark ? 'night' : 'day'];
  if (!src && !script.dataset.day) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.fetchPriority = 'high';
  link.href = script.dataset[(dark ? 'night' : 'day') + (w === 560 ? 'Small' : '')] || script.dataset[dark ? 'night' : 'day'] || '';
  if (link.href) document.head.append(link);
  document.addEventListener('DOMContentLoaded', () => syncButton(document.documentElement.dataset.theme === 'dark'));
})();
