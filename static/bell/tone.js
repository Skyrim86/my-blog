/* Theme state, same-site tone links and the optional home-page ritual.
   One click owner: the static header's .toggle. The canonical state is
   html[data-theme]; skyrim-tone-v1 is the only saved preference. */
(() => {
  const root = document.documentElement
  const header = document.querySelector('.ix-header, .folio-header')
  const brand = header && header.querySelector('.ix-brand, .brand')
  const base = brand ? new URL(brand.href, location.href).pathname : '/'
  // The floating music player reads these two custom properties. Without them
  // its fallback is the unused wallpaper variable (a 372 KB legacy image);
  // point both moods at the real bell discs before the player paints.
  const discBase = new URL('./', brand ? brand.href : location.href)
  for (const mood of ['light', 'dark']) {
    root.style.setProperty('--disc-art-' + mood,
      'url("' + new URL('bell/disc-' + (mood === 'dark' ? 'night' : 'day') + '.webp', discBase).href + '")')
  }
  const isNight = () => root.dataset.theme === 'dark'

  function withTone(url, dark) {
    if (dark) url.searchParams.set('tone', 'dark')
    else {
      url.searchParams.delete('tone')
      if (url.hash === '#night') url.hash = ''
      try { if (localStorage.getItem('skyrim-tone-v1') === 'dark') url.searchParams.set('tone', 'light') } catch {}
    }
    return url.href
  }

  // Carry the chosen volume across same-site links, as before. The static
  // header's links do not depend on this enhancement.
  document.addEventListener('click', e => {
    const a = e.composedPath().find(v => v.tagName === 'A')
    if (!a || !a.href || a.getAttribute('href')?.startsWith('#')) return
    const url = new URL(a.href)
    if (url.origin !== location.origin || !url.pathname.startsWith(base) || !url.pathname.endsWith('/')) return
    a.href = withTone(url, isNight())
  }, true)

  const button = header && header.querySelector('.toggle')
  if (!button) return
  button.setAttribute('aria-label', isNight() ? button.dataset.day : button.dataset.night)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = matchMedia('(pointer: coarse)')
  let running = null

  function apply() {
    const dark = !isNight()
    window.applyBlogTone(dark, true)
    const href = withTone(new URL(location.href), dark)
    if (href !== location.href) history.replaceState(history.state, '', href)
    if (parent !== window) {
      try {
        if (parent.blogMusic?.owns(window)) parent.blogMusic.setTone(dark, href)
      } catch {}
    } else window.blogMusic?.setTone(dark, href)
  }

  function switchTheme() {
    if (running) {
      if (running.ritual) {
        window.__folioRitual?.cancel()
        running = null
        return
      }
      if (typeof running.skip === 'function') running.skip()
      else running.skipTransition()
      apply()
      return
    }
    if (reduced.matches || !document.startViewTransition || document.hidden) {
      apply()
      return
    }
    // The home cover can turn the switch into a short fish → bird ritual.
    // The module owns the overlay and calls commit at its midpoint; any
    // unavailable capability returns false and we keep the native transition.
    const ritual = window.__folioRitual
    if (ritual && typeof ritual.play === 'function' && !ritual.state.error) {
      let committed = false
      const commit = () => {
        if (committed) return
        committed = true
        apply()
      }
      const direction = isNight() ? 'to-light' : 'to-dark'
      let started = false
      try { started = ritual.play(commit, direction) === true } catch {}
      if (started) {
        const token = { ritual: true }
        running = token
        // The module finishes itself (~0.9 s). Keep a tiny guard so a late
        // click resolves through cancel() instead of starting a second run.
        window.setTimeout(() => { if (running === token) running = null }, 960)
        return
      }
    }
    root.classList.add('room-switch')
    let transition
    try { transition = document.startViewTransition(apply) }
    catch { root.classList.remove('room-switch'); apply(); return }
    running = transition
    transition.ready.catch(() => {})
    const finish = () => {
      if (running === transition) { running = null; root.classList.remove('room-switch') }
    }
    transition.finished.then(finish, finish)
  }

  button.addEventListener('click', switchTheme)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && running?.ritual) {
      window.__folioRitual?.cancel()
      running = null
    }
  })

  // Warm the two small sprites only when the reader reaches for the theme
  // control. No idle auto-download: the cover's own image stays the only
  // first-paint artwork and a direct click still has the native fallback.
  const ritual = window.__folioRitual
  if (ritual && typeof ritual.preload === 'function') {
    const warm = () => {
      if (reduced.matches || coarse.matches) return
      try { if (navigator.connection?.saveData) return } catch {}
      try { ritual.preload() } catch {}
    }
    button.addEventListener('pointerenter', warm, { passive: true })
    button.addEventListener('focus', warm)
  }
  reduced.addEventListener('change', () => {
    if (running?.ritual) { window.__folioRitual?.cancel(); running = null }
    else running?.skipTransition()
  })
  window.addEventListener('pagehide', () => {
    if (running?.ritual) window.__folioRitual?.cancel()
    else running?.skipTransition()
  })
})()
