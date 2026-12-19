// Both shells select the same tone before drawing. html[data-theme] is the
// canonical state; the home body keeps the .dark class only for legacy home CSS.
// A shared URL can override this visit without changing the reader's saved choice.
(() => {
  const key = 'skyrim-tone-v1'
  const script = document.currentScript
  const home = !!script.dataset.day
  const tone = new URLSearchParams(location.search).get('tone')
  let saved
  try { saved = localStorage.getItem(key) || localStorage.getItem('pref-theme') } catch {}
  const dark = tone === 'dark' || (tone !== 'light' && (location.hash === '#night' || saved === 'dark'))
  function apply(value, remember = false) {
    document.documentElement.dataset.theme = value ? 'dark' : 'light'
    if (home && document.body) document.body.classList.toggle('dark', value)
    const button = document.querySelector('.ix-header .toggle, .folio-header .toggle')
    if (button) button.setAttribute('aria-label', value ? button.dataset.day : button.dataset.night)
    if (remember) {
      try { localStorage.setItem(key, value ? 'dark' : 'light') } catch {}
    }
  }
  window.applyBlogTone = apply
  apply(dark)
  // 2026-12-18：阅读清单、课程续读与最近查阅已不再提供。顺带清掉旧版本
  // 在访客浏览器里留下的这些记录；明暗、音乐等设置偏好不动。
  try {
    localStorage.removeItem('skyrim-course-progress-v1')
    localStorage.removeItem('study.recent.v1')
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const oldKey = localStorage.key(i)
      if (oldKey && oldKey.startsWith('reading-list:')) localStorage.removeItem(oldKey)
    }
  } catch {}
  if (!home) return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.fetchPriority = 'high'
  // 只在校勘后的手机断点（与 interlinear-home.css 的 560px 同界）取竖幅；
  // 平板用 3:2 横幅、桌面用全幅，避免预取与实际渲染不是同一张。
  const mobile = window.matchMedia('(max-width: 560px)').matches
  link.href = script.dataset[dark ? (mobile ? 'nightMobile' : 'night') : (mobile ? 'dayMobile' : 'day')]
  document.head.append(link)
})()
