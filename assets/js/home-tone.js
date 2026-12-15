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
    if (home) document.body.classList.toggle('dark', value)
    const button = home && document.querySelector('header .toggle')
    if (button) button.setAttribute('aria-label', value ? button.dataset.day : button.dataset.night)
    if (remember) {
      try { localStorage.setItem(key, value ? 'dark' : 'light') } catch {}
    }
  }
  window.applyBlogTone = apply
  apply(dark)
  if (!home) return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.fetchPriority = 'high'
  link.href = script.dataset[dark ? 'night' : 'day']
  document.head.append(link)
})()
