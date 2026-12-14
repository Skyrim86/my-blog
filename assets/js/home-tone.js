// Select the cover before the hero is rendered. Preload only the active scene.
(() => {
  const dark = location.hash === '#night' || new URLSearchParams(location.search).get('tone') === 'dark'
  document.body.classList.toggle('dark', dark)
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.fetchPriority = 'high'
  link.href = document.currentScript.dataset[dark ? 'night' : 'day']
  document.head.append(link)
})()
