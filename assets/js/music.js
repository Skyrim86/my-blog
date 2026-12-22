(() => {
  'use strict';
  const labels = document.currentScript.dataset
  const playlists = window.blogPlaylists || []
  const modes = labels.modes.split('|')
  const key = 'skyrim-music-v1'
  function read(storage) {
    try { return JSON.parse(window[storage].getItem(key)) || {} } catch { return {} }
  }

  // The outer document owns the only audio element, including during page changes.
  function createPlayer() {
    const audio = new Audio()
    audio.preload = 'none'
    audio.hidden = true
    audio.style.display = 'none'
    audio.setAttribute('aria-hidden', 'true')
    document.body.append(audio)
    const saved = read('localStorage'), session = read('sessionStorage')
    let playlist = playlists.find(list => list.id === (session.playlist || saved.playlist)) || playlists[0]
    let tracks = playlist.tracks
    const state = {
      index: Math.max(0, tracks.findIndex(t => t.src === (session.src || saved.src))),
      loop: Number.isInteger(saved.loop) && modes[saved.loop] ? saved.loop : 0,
      message: ''
    }
    const track = () => tracks[state.index]
    let resume = Number([session, saved].find(p => p.src === track().src)?.time) || 0
    audio.volume = Math.min(1, Math.max(0, Number(saved.volume ?? .5) || 0))
    audio.muted = saved.muted === true
    let attempt = 0, generation = 0, lastSave = 0, wanted = false, stallTimer
    // Recovery/loading flags owned by this controller. They are combined with the
    // media element's own state (never with the copy) in mediaPhase() below.
    let blocked = false, playFailed = false, started = false, awaiting = false
    const listeners = new Set()
    const render = () => listeners.forEach(fn => fn())

    function hasSource() { return audio.hasAttribute('src') }

    // The one source of truth for every visible/accessible state. Priority matters:
    // a real error wins over everything; ended only when the element is actually
    // ended+paused; loading/buffering/playing only while not paused; and the paused
    // family distinguishes autoplay-blocked and saved-position states from plain pause.
    function mediaPhase() {
      if (audio.error || playFailed || (hasSource() && audio.networkState === 3)) return 'error'
      if (audio.ended && audio.paused) return 'ended'
      if (!audio.paused) {
        if (audio.readyState >= 3 && !awaiting) return 'playing'
        if (started || audio.readyState === 2) return 'buffering'
        return 'loading'
      }
      if (blocked) return 'blocked'
      if (wanted) return 'loading'
      if (!hasSource() || (audio.readyState === 0 && audio.networkState === 0)) {
        return resume > 0 ? 'resume' : 'unloaded'
      }
      return 'paused'
    }

    function setSource(url) {
      started = false
      awaiting = false
      audio.src = url
    }

    // Keep a saved position pending until the media is actually seekable. Chromium can
    // clamp a seek to 0 when seekable is [0,0] (a plain 200 without Range support); only
    // seek after HAVE_FUTURE_DATA and when seekable covers the target. player.time keeps
    // showing the saved position while this is pending.
    function resumeTarget() {
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return resume
      return Math.max(0, Math.min(resume, audio.duration - 0.05))
    }
    function canSeekTo(target) {
      for (let i = 0; i < audio.seekable.length; i++) {
        if (target >= audio.seekable.start(i) - 0.05 && target <= audio.seekable.end(i) + 0.05) return true
      }
      return false
    }
    function applyResume() {
      // Wait for HAVE_FUTURE_DATA and a seekable range that covers the target. Seeking
      // an early or non-seekable source can be clamped, stall loading, or loop forever.
      if (!(resume > 0) || audio.readyState < 3) return
      const target = resumeTarget()
      if (Math.abs(audio.currentTime - target) < 0.25) { resume = 0; return }
      // A plain 200 with no Range support exposes seekable [0,0] in Chromium. Do not
      // keep requesting a seek that can never land: give up the saved position and
      // let the UI show the real 0 instead of lying or getting stuck in seeking.
      if (!canSeekTo(target)) { resume = 0; return }
      try { audio.currentTime = target } catch {}
    }

    function save() {
      const data = {
        playlist: playlist.id, muted: audio.muted, src: track().src,
        time: resume || audio.currentTime, volume: audio.volume, loop: state.loop
      }
      try {
        localStorage.setItem(key, JSON.stringify(data))
        sessionStorage.setItem(key, JSON.stringify({ ...data, playing: wanted }))
      } catch {}
      lastSave = Date.now()
    }
    function update() { render(); save() }

    function changePlaylist(id) {
      const list = playlists.find(p => p.id === id)
      if (!list || list === playlist) return
      playlist = list
      tracks = list.tracks
      state.index = 0
      state.message = ''
      attempt = resume = 0
      blocked = playFailed = awaiting = false
      generation++
      if (wanted) {
        setSource(track().src)
        play()
      } else {
        started = false
        audio.removeAttribute('src')
        audio.load()
      }
      update()
    }

    function play(backup = false) {
      wanted = true
      blocked = false
      playFailed = false
      state.message = backup === true ? labels.backup : ''
      if (!audio.hasAttribute('src') || audio.error) {
        attempt = 0
        setSource(track().src)
      }
      render()
      // Observe the play promise so blocked automatic resumes have a visible retry.
      const id = ++generation
      armFallback()
      audio.play().catch(error => {
        if (id !== generation || error.name === 'AbortError' || audio.error) return
        wanted = false
        blocked = error.name === 'NotAllowedError'
        if (!blocked) playFailed = true
        state.message = error.name === 'NotAllowedError' ? labels.retry : labels.error
        update()
      })
    }

    function choose(index) {
      if (index !== state.index) {
        state.index = index
        resume = attempt = 0
        blocked = playFailed = awaiting = false
        state.message = ''
        setSource(track().src)
      }
      play()
    }
    function step(delta) {
      const count = tracks.length
      if (state.loop === 2) delta = 1 + Math.floor(Math.random() * (count - 1))
      choose((state.index + delta + count) % count)
    }
    function switchSource() {
      if (!wanted) return
      const next = track().sources[attempt + 1]
      if (next) {
        resume ||= audio.currentTime
        attempt++
        setSource(next)
        play(true)
      } else {
        resume ||= audio.currentTime
        wanted = false
        playFailed = true
        state.message = labels.error
        update()
      }
    }
    audio.addEventListener('error', () => { if (audio.error) switchSource() })
    // Retry a stalled connection only when the owner supplied another URL.
    function armFallback() {
      clearTimeout(stallTimer)
      if (!wanted || !track().sources[attempt + 1]) return
      const id = generation
      stallTimer = setTimeout(() => {
        if (id === generation && wanted && audio.readyState < 3) switchSource()
      }, 12000)
    }
    audio.addEventListener('waiting', () => { awaiting = true; armFallback(); render() })
    audio.addEventListener('playing', () => clearTimeout(stallTimer))
    audio.addEventListener('loadstart', () => { started = false; awaiting = false; render() })
    audio.addEventListener('emptied', () => { started = false; awaiting = false; render() })
    audio.addEventListener('loadeddata', render)
    audio.addEventListener('canplay', () => { awaiting = false; applyResume(); render() })
    audio.addEventListener('seeking', render)
    audio.addEventListener('stalled', render)
    audio.onloadedmetadata = () => {
      render()
    }
    audio.onvolumechange = render
    audio.onplaying = () => {
      started = true; awaiting = false; wanted = true; blocked = false; playFailed = false
      state.message = ''
      applyResume()
      update()
    }
    audio.onpause = () => {
      if (audio.paused && !audio.error && !audio.ended) {
        wanted = false; blocked = false; playFailed = false; awaiting = false; state.message = ''
        update()
      }
    }
    audio.onended = () => state.loop === 1 ? play() : step(1)
    // Native timeupdate replaces media-chrome's store subscription: keep the
    // scrubber current and checkpoint progress every couple of seconds.
    audio.addEventListener('timeupdate', () => {
      render()
      if (wanted && Date.now() - lastSave > 2000) save()
    })
    audio.addEventListener('durationchange', render)
    audio.addEventListener('seeked', () => {
      if (resume > 0 && Math.abs(audio.currentTime - resumeTarget()) < 0.75) resume = 0
      save(); render()
    })

    // System media controls follow the one audio owner, never the nested documents.
    if ('mediaSession' in navigator) {
      const sessionActions = {
        play: () => { play() },
        pause: () => { audio.pause() },
        previoustrack: () => step(-1),
        nexttrack: () => step(1),
        seekto: event => {
          if (Number.isFinite(event.seekTime)) {
            resume = 0
            try { audio.currentTime = event.seekTime } catch {}
            render()
          }
        }
      }
      for (const [action, handler] of Object.entries(sessionActions)) {
        try { navigator.mediaSession.setActionHandler(action, handler) } catch {}
      }
      const syncMetadata = () => {
        if (!window.MediaMetadata) return
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track().title,
            artist: track().artist || playlist.title,
            album: playlist.title
          })
        } catch {}
      }
      audio.addEventListener('playing', syncMetadata)
      audio.addEventListener('loadedmetadata', syncMetadata)
    }

    // An untouched background tab must not overwrite a different tab's progress.
    addEventListener('pagehide', () => { if (wanted || !audio.paused) save() })
    addEventListener('pageshow', event => {
      if (!event.persisted) return
      const recent = read('sessionStorage')
      const list = playlists.find(p => p.id === recent.playlist)
      if (list) { playlist = list; tracks = list.tracks }
      const index = tracks.findIndex(t => t.src === recent.src)
      if (index < 0) return
      if (Number.isInteger(recent.loop) && modes[recent.loop]) state.loop = recent.loop
      if (Number.isFinite(recent.volume)) audio.volume = Math.min(1, Math.max(0, recent.volume))
      audio.muted = recent.muted === true
      if (index !== state.index || audio.getAttribute('src') !== tracks[index].src) {
        attempt = 0
        state.index = index
        setSource(track().src)
      }
      resume = recent.time || 0
      applyResume()
      if (recent.playing) play()
      else audio.pause()
      render()
    })
    if (session.playing && session.src === track().src) play()
    return {
      audio, state, track, play, choose, step, update, save, changePlaylist,
      get playlist() { return playlist },
      get active() { return wanted || !audio.paused },
      get time() { return resume || audio.currentTime },
      get phase() { return mediaPhase() },
      seek(seconds) {
        resume = 0
        if (Number.isFinite(seconds)) { try { audio.currentTime = seconds } catch {} }
        render()
      },
      watch(fn) { listeners.add(fn); fn(); return () => listeners.delete(fn) }
    }
  }

  // When audio is active, same-origin pages load intact in a top-layer frame so
  // the single outer audio element keeps playing. Escape/Back returns safely.
  function navigation(player) {
    let frame = null, wrap = null, dialog = null, originalTitle = document.title
    let lastOpener = null, dismissing = false

    function labelDialog() {
      if (!dialog) return
      let title = ''
      try { title = frame?.contentDocument?.title || '' } catch {}
      dialog.setAttribute('aria-label', title ? `${labels.nav} — ${title}` : labels.nav)
      if (frame) frame.title = title || labels.nav
    }
    function ensureDialog() {
      if (wrap) return
      wrap = document.createElement('div')
      wrap.className = 'il-music-shell'
      dialog = document.createElement('dialog')
      dialog.style.cssText = 'border:0;padding:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden;outline:0;background:var(--il-paper,#f4f0e7);color:inherit'
      dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss() })
      wrap.attachShadow({ mode: 'open' }).append(dialog)
    }
    function focusRestoreTarget(target) {
      return target && target.isConnected && target.getClientRects().length ? target : null
    }
    function closeFrame(restore = true) {
      const opener = lastOpener
      if (dialog?.open) dialog.close()
      if (dialog) dialog.replaceChildren()
      if (wrap) wrap.remove()
      frame = null
      dismissing = false
      document.title = originalTitle
      lastOpener = null
      if (restore) focusRestoreTarget(opener)?.focus({ preventScroll: true })
    }
    function dismiss() {
      if (!frame || dismissing) return
      dismissing = true
      if (history.state && history.state.musicPage) history.back()
      else closeFrame(true)
    }
    function armFrameKeys(doc) {
      let wasFocus = false
      doc.addEventListener('keydown', event => {
        if (event.key === 'Escape') wasFocus = !!doc.body?.classList.contains('reading-focus')
      }, true)
      doc.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        // Let an open in-page dialog or the reader's own first Escape win.
        if (doc.querySelector('dialog[open], .reader-search:not([hidden])')) return
        if (wasFocus && !doc.body?.classList.contains('reading-focus')) return
        event.preventDefault()
        event.stopPropagation()
        dismiss()
      })
    }
    function open(url, push, opener) {
      if (opener && opener.ownerDocument === document) lastOpener = opener
      dismissing = false
      ensureDialog()
      if (!wrap.isConnected) document.body.append(wrap)
      if (!frame) {
        originalTitle = document.title
        labelDialog()
        dialog.showModal()
      }
      if (push) history.pushState({ musicPage: true }, '', url)
      const next = document.createElement('iframe')
      next.style.cssText = 'display:block;border:0;width:100vw;height:100dvh;background:var(--il-paper,#f4f0e7)'
      next.title = labels.nav
      next.src = url
      next.onload = () => {
        if (frame !== next) return
        const doc = next.contentDocument
        if (!doc?.title) return
        document.title = doc.title
        labelDialog()
        armFrameKeys(doc)
        next.focus({ preventScroll: true })
      }
      frame = next
      dialog.replaceChildren(next)
    }
    addEventListener('popstate', event => {
      if (event.state && event.state.musicPage) {
        dismissing = false
        open(location.href, false)
      } else if (frame) {
        closeFrame(true)
      }
    })
    function sync(win) {
      if (frame?.contentWindow !== win) return
      const url = win.location
      if (url.origin === location.origin && url.pathname.startsWith(labels.base) && url.href !== location.href) {
        history.replaceState({ musicPage: true }, '', url.href)
      }
    }
    return { player, open, sync, owns: win => frame?.contentWindow === win }
  }

  let shell
  try { if (parent !== window && parent.blogMusic?.owns(window)) shell = parent.blogMusic } catch {}
  if (!shell) shell = window.blogMusic = navigation(createPlayer())
  if (shell.owns(window)) {
    const sync = () => shell.sync(window)
    window.navigation?.addEventListener('currententrychange', sync)
    addEventListener('hashchange', sync)
    sync()
  }
  const player = shell.player
  const { audio, state } = player
  window.blogTracks = player.playlist.tracks

  window.addEventListener('click', event => {
    if (!event.cancelable || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    const link = event.composedPath().find(el => el.tagName === 'A')
    if (!link?.href || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
    const url = new URL(link.href)
    if (link.getAttribute('href')?.startsWith('#') ||
        (url.pathname === location.pathname && url.search === location.search && url.hash)) return
    if (url.origin !== location.origin || !url.pathname.startsWith(labels.base) || !url.pathname.endsWith('/')) {
      if (parent !== window && shell.owns(window)) link.target = '_top'
      return
    }
    if (!window.HTMLDialogElement?.prototype.showModal || (!player.active && !shell.owns(window))) return
    event.preventDefault()
    shell.open(url.href, true, link)
  })

  const host = document.getElementById('music-host')
  if (!host) return
  if (document.querySelector('.reader-shell.study-reader')) host.classList.add('has-reader-rail')
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' })
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.href = host.dataset.css
  css.onload = () => { host.hidden = false }

  const cover = `<svg viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <defs><clipPath id="ilm-cover-lens"><circle cx="102" cy="68" r="38"/></clipPath></defs>
    <rect width="160" height="160" fill="#101118"/>
    <text x="15" y="21" fill="#F8F2E9" fill-opacity=".62" font-family="monospace" font-size="7.2" letter-spacing="1.2">ITERLIGHT</text>
    <text x="145" y="21" text-anchor="end" fill="#F8F2E9" fill-opacity=".62" font-family="monospace" font-size="7.2" letter-spacing="1.2">SND—01</text>
    <path d="M126 26l17 29h-34z" fill="none" stroke="#F8F2E9" stroke-width="1" opacity=".62"/>
    <path d="M126 32v17" stroke="#F8F2E9" stroke-width="1" opacity=".42"/>
    <circle cx="58" cy="68" r="38" fill="var(--il-blue,#1F3BFF)"/>
    <circle cx="102" cy="68" r="38" fill="var(--il-pink,#FF3F83)"/>
    <g clip-path="url(#ilm-cover-lens)"><circle cx="58" cy="68" r="38" fill="#101118"/></g>
    <circle cx="80" cy="68" r="10.5" fill="var(--il-acid,#DFFF3F)"/>
    <rect x="15" y="128" width="20" height="3.5" fill="var(--il-blue,#1F3BFF)"/>
    <rect x="38" y="128" width="20" height="3.5" fill="var(--il-cyan,#02A6EE)"/>
    <rect x="61" y="128" width="20" height="3.5" fill="var(--il-acid,#DFFF3F)"/>
    <rect x="84" y="128" width="20" height="3.5" fill="var(--il-pink,#FF3F83)"/>
    <rect x="107" y="128" width="20" height="3.5" fill="var(--il-orange,#FF7E2D)"/>
    <text x="15" y="145" fill="#F8F2E9" fill-opacity=".76" font-family="monospace" font-size="6.6" letter-spacing="1.3">SOUND INDEX / 01</text>
  </svg>`

  const mini = `<svg class="mini-face" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <defs><clipPath id="ilm-mini-lens"><circle cx="34.5" cy="28" r="11"/></clipPath></defs>
      <circle cx="28" cy="28" r="25" fill="var(--il-surface,#FFFDF8)" stroke="var(--il-hair,#d9d4de)" stroke-width="1"/>
      <circle cx="21.5" cy="28" r="11" fill="var(--il-blue,#1F3BFF)"/>
      <circle cx="34.5" cy="28" r="11" fill="var(--il-pink,#FF3F83)"/>
      <g clip-path="url(#ilm-mini-lens)"><circle cx="21.5" cy="28" r="11" fill="#101118"/></g>
      <circle cx="28" cy="28" r="3.2" fill="var(--il-acid,#DFFF3F)"/>
    </svg>
    <svg class="mini-ring" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <circle class="mini-ring-track" cx="28" cy="28" r="26" />
      <circle class="mini-ring-value" cx="28" cy="28" r="26" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" />
    </svg>`

  const ui = document.createElement('div')
  ui.className = 'il-music-ui'
  ui.innerHTML = `<button class="mini" type="button" hidden aria-controls="music-panel" aria-expanded="false">${mini}</button>
    <section class="panel" id="music-panel" role="dialog" aria-modal="false" aria-labelledby="music-title" hidden>
      <div class="spectrum-rule" aria-hidden="true"></div>
      <div class="panel-head">
        <p class="masthead">ITERLIGHT <span aria-hidden="true">/</span> SOUND INDEX</p>
        <button class="icon-btn close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg></button>
      </div>
      <div class="sleeve-row">
        <figure class="cover">${cover}</figure>
        <div class="track-copy">
          <p class="now"><span class="now-dot" aria-hidden="true"></span><span data-now></span></p>
          <h2 id="music-title" data-title></h2>
          <p class="byline" data-byline></p>
          <p class="meta"><span data-kind></span><span class="meta-slash" aria-hidden="true">/</span><span data-index></span></p>
        </div>
      </div>
      <div class="progress-block">
        <input class="progress-range" id="music-progress" type="range" min="0" max="1000" step="1" value="0">
        <div class="time-row"><span data-elapsed>00:00</span><span class="time-slash" aria-hidden="true">/</span><span data-length>--:--</span></div>
      </div>
      <div class="transport">
        <div class="transport-main">
          <button class="icon-btn prev" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6 5h2v14H6zM19 5v14L8.5 12z"/></svg></button>
          <button class="play" type="button"><svg class="play-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5.4v13.2L19 12z"/></svg><svg class="pause-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg></button>
          <button class="icon-btn next" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16 5h2v14h-2zM5 5v14l10.5-7z"/></svg></button>
        </div>
        <button class="text-btn repeat" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-repeat></span></button>
      </div>
      <div class="mix-row">
        <button class="icon-btn mute" type="button"></button>
        <input class="volume-range" type="range" min="0" max="1" step="0.01" value="0.5">
        <output class="vol">50%</output>
      </div>
      <div class="panel-foot">
        <button class="text-btn queue-toggle" type="button" aria-controls="music-queue" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h11M4 18h8" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg><span data-queue></span><span class="queue-count" data-count>06</span></button>
        <a class="source" target="_blank" rel="noopener noreferrer"><span data-source></span> <span aria-hidden="true">↗</span></a>
      </div>
      <div class="queue" id="music-queue" hidden>
        <div class="queue-head"></div>
        <ol class="queue-list"></ol>
      </div>
      <p class="status" role="status" aria-live="polite"></p>
    </section>`
  root.append(css, ui)

  const get = selector => ui.querySelector(selector)
  const panel = get('.panel')
  const panelRefs = {
    mini: get('.mini'), ring: get('.mini-ring-value'), close: get('.close'),
    now: get('[data-now]'), title: get('[data-title]'), byline: get('[data-byline]'), kind: get('[data-kind]'), index: get('[data-index]'),
    progress: get('.progress-range'), elapsed: get('[data-elapsed]'), length: get('[data-length]'),
    play: get('.play'), previous: get('.prev'), next: get('.next'), repeat: get('.repeat'), repeatLabel: get('[data-repeat]'),
    mute: get('.mute'), volume: get('.volume-range'), vol: get('.vol'),
    queueToggle: get('.queue-toggle'), queue: get('.queue'), queueHead: get('.queue-head'), qList: get('.queue-list'), count: get('[data-count]'),
    source: get('.source'), status: get('.status')
  }
  const triggers = [...document.querySelectorAll('[data-music-open]')]
  const pad = n => String(n).padStart(2, '0')
  const clock = t => Number.isFinite(t) ? [Math.floor(t / 60), Math.floor(t % 60)].map(n => pad(n)).join(':') : '--:--'
  const isVisible = el => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
  const firstVisibleTrigger = () => triggers.find(isVisible) || null

  const iconPlay = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5.4v13.2L19 12z"/></svg>'
  const iconPause = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>'
  const iconMuted = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/></svg>'
  const iconSound = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>'

  // Static labels and trigger semantics.
  triggers.forEach(trigger => {
    trigger.setAttribute('aria-controls', 'music-host')
    trigger.setAttribute('aria-haspopup', 'dialog')
    trigger.setAttribute('aria-expanded', 'false')
  })
  panelRefs.close.setAttribute('aria-label', labels.close)
  panelRefs.close.title = labels.close
  panelRefs.previous.setAttribute('aria-label', labels.prev)
  panelRefs.previous.title = labels.prev
  panelRefs.next.setAttribute('aria-label', labels.next)
  panelRefs.next.title = labels.next
  panelRefs.progress.setAttribute('aria-label', labels.progress)
  panelRefs.volume.setAttribute('aria-label', labels.volume)
  get('[data-queue]').textContent = labels.queue
  get('[data-source]').textContent = labels.source

  let currentList = null, choices = [], chooser = null
  let panelOpen = false, opener = null, lastTrack, lastMuted, lastAction

  function populate(list) {
    currentList = list
    window.blogTracks = list.tracks
    panelRefs.count.textContent = pad(list.tracks.length)
    choices.forEach(item => item.parentElement.remove())
    choices = list.tracks.map((item, index) => {
      const li = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'queue-item'
      const no = document.createElement('span'); no.className = 'queue-no'; no.textContent = pad(index + 1)
      const name = document.createElement('span'); name.className = 'queue-name'; name.textContent = item.title
      const kind = document.createElement('span'); kind.className = 'queue-kind'; kind.textContent = item.kind || ''
      button.append(no, name, kind)
      button.onclick = () => player.choose(index)
      li.append(button)
      panelRefs.qList.append(li)
      return button
    })
    if (chooser) chooser.value = list.id
  }

  function syncChrome() {
    for (const trigger of triggers) trigger.setAttribute('aria-expanded', String(panelOpen))
    panelRefs.mini.setAttribute('aria-expanded', String(panelOpen))
    panel.hidden = !panelOpen
    const listening = audio.hasAttribute('src') || player.active
    host.toggleAttribute('data-listening', listening)
    panelRefs.mini.hidden = panelOpen || !listening
  }

  function setQueue(show, focus = false) {
    panelRefs.queue.hidden = !show
    panelRefs.queueToggle.setAttribute('aria-expanded', String(show))
    if (show) {
      const current = choices[state.index]
      if (current) current.scrollIntoView({ block: 'nearest' })
    }
    if (focus) (show ? choices[state.index] : panelRefs.queueToggle)?.focus({ preventScroll: true })
  }

  function openPanel(source) {
    if (panelOpen) return
    panelOpen = true
    opener = source || firstVisibleTrigger()
    setQueue(false)
    syncChrome()
    render()
    panelRefs.play.focus({ preventScroll: true })
  }

  function closePanel(focus = true) {
    if (!panelOpen) return
    panelOpen = false
    setQueue(false)
    syncChrome()
    const returnTo = opener
    opener = null
    if (!focus) return
    if (isVisible(returnTo)) returnTo.focus({ preventScroll: true })
    else if (isVisible(panelRefs.mini)) panelRefs.mini.focus({ preventScroll: true })
    else firstVisibleTrigger()?.focus({ preventScroll: true })
  }

  function render() {
    if (currentList !== player.playlist) populate(player.playlist)
    const track = player.track()
    const list = player.playlist
    if (track !== lastTrack) {
      lastTrack = track
      panelRefs.title.textContent = track.title
      panelRefs.title.title = track.title
      panelRefs.byline.textContent = [track.artist, list.title].filter(Boolean).join(' · ')
      panelRefs.kind.textContent = track.kind || ''
      panelRefs.index.textContent = pad(state.index + 1) + ' / ' + pad(list.tracks.length)
      panelRefs.source.hidden = !track.page
      if (track.page) panelRefs.source.href = track.page
      else panelRefs.source.removeAttribute('href')
      panelRefs.source.setAttribute('aria-label', labels.source + (track.title ? '：' + track.title : ''))
      choices.forEach((item, index) => {
        item.setAttribute('aria-pressed', String(index === state.index))
        item.classList.toggle('is-current', index === state.index)
        if (index === state.index) item.setAttribute('aria-current', 'true')
        else item.removeAttribute('aria-current')
      })
    }
    const phase = player.phase
    host.dataset.state = phase
    const nowText = {
      unloaded: labels.nowIdle, loading: labels.nowLoading, buffering: labels.nowBuffering,
      playing: labels.now, paused: labels.nowPaused, resume: labels.nowResume,
      blocked: labels.nowResume, error: labels.nowError, ended: labels.nowEnded
    }[phase]
    panelRefs.now.textContent = nowText
    panelRefs.now.dataset.state = phase

    const action = phase === 'error' ? 'retry' : phase === 'ended' ? 'replay'
      : (phase === 'playing' || phase === 'loading' || phase === 'buffering') ? 'pause' : 'play'
    const actionLabel = action === 'retry' ? labels.retryAction : action === 'replay' ? labels.replay
      : action === 'pause' ? labels.pause : labels.play
    if (action !== lastAction) {
      lastAction = action
      panelRefs.play.innerHTML = action === 'pause' ? iconPause : iconPlay
    }
    panelRefs.play.dataset.action = action
    panelRefs.play.setAttribute('aria-label', actionLabel)
    panelRefs.play.title = actionLabel

    const mode = modes[state.loop]
    const nextMode = modes[(state.loop + 1) % modes.length]
    panelRefs.repeatLabel.textContent = mode
    panelRefs.repeat.setAttribute('aria-label', mode + ' · ' + labels.switch + nextMode)
    panelRefs.repeat.title = mode + ' · ' + labels.switch + nextMode
    const phaseMessage = {
      loading: labels.loading, buffering: labels.buffering, error: labels.error,
      ended: labels.ended, blocked: labels.retry, resume: labels.retry
    }[phase] || ''
    panelRefs.status.textContent = state.message || phaseMessage

    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : NaN
    const time = Number.isFinite(player.time) ? Math.max(0, player.time) : 0
    const canSeek = Number.isFinite(duration) && phase !== 'error'
    const progress = canSeek ? Math.min(1, Math.max(0, time / duration)) : 0
    if (!panelRefs.progress.matches(':active')) panelRefs.progress.value = String(Math.round(progress * 1000))
    panelRefs.progress.style.setProperty('--pos', (progress * 100).toFixed(1) + '%')
    panelRefs.progress.disabled = !canSeek
    panelRefs.progress.setAttribute('aria-valuetext', clock(time) + ' / ' + (canSeek ? clock(duration) : labels.unknownDuration))
    panelRefs.elapsed.textContent = clock(time)
    panelRefs.length.textContent = clock(duration)
    panelRefs.ring.style.strokeDashoffset = String(100 - progress * 100)

    const muted = audio.muted || !audio.volume
    if (muted !== lastMuted) {
      lastMuted = muted
      panelRefs.mute.innerHTML = muted ? iconMuted : iconSound
      panelRefs.mute.setAttribute('aria-label', muted ? labels.unmute : labels.mute)
      panelRefs.mute.title = muted ? labels.unmute : labels.mute
    }
    panelRefs.volume.value = String(audio.volume)
    panelRefs.volume.style.setProperty('--pos', Math.round(audio.volume * 100) + '%')
    panelRefs.vol.textContent = Math.round(audio.volume * 100) + '%'

    const listening = audio.hasAttribute('src') || player.active
    host.toggleAttribute('data-listening', listening)
    panelRefs.mini.hidden = panelOpen || !listening
    panelRefs.mini.setAttribute('aria-label', labels.open + '：' + track.title)
    panelRefs.mini.title = track.title
    syncChrome()
  }

  // Native controls.
  panelRefs.play.onclick = () => { if (audio.paused) player.play(); else audio.pause() }
  panelRefs.previous.onclick = () => player.step(-1)
  panelRefs.next.onclick = () => player.step(1)
  panelRefs.repeat.onclick = () => { state.loop = (state.loop + 1) % modes.length; player.update() }
  panelRefs.mute.onclick = () => {
    if (!audio.volume) {
      audio.volume = .5
      audio.muted = false
    } else {
      audio.muted = !audio.muted
    }
    player.update()
  }
  panelRefs.volume.oninput = () => {
    audio.volume = Math.min(1, Math.max(0, Number(panelRefs.volume.value)))
    audio.muted = false
    player.update()
  }
  panelRefs.progress.oninput = () => {
    if (!panelRefs.progress.disabled && Number.isFinite(audio.duration)) {
      player.seek(audio.duration * Number(panelRefs.progress.value) / 1000)
    }
    render()
  }
  panelRefs.progress.onchange = () => { if (player.active) player.save() }

  panelRefs.queueToggle.onclick = event => setQueue(panelRefs.queue.hidden, !event.detail)
  panelRefs.close.onclick = () => closePanel(true)

  // Footer trigger reaches the panel through tone.js's existing `.mini` hook.
  // A programmatic (untrusted) click opens non-destructively and remembers the
  // footer button that initiated it; a real click on the mini uses the mini.
  panelRefs.mini.addEventListener('click', event => {
    if (panelOpen) return
    const active = document.activeElement
    const source = event.isTrusted
      ? panelRefs.mini
      : (active && active.matches?.('[data-music-open]') ? active : firstVisibleTrigger() || panelRefs.mini)
    openPanel(source)
  })

  // Remember whether the page was in reading-focus before its own Escape
  // handler exits that mode; one Escape must not also close the player.
  let focusEscape = false
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') focusEscape = document.body.classList.contains('reading-focus')
  }, true)
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !panelOpen || event.defaultPrevented) return
    if (focusEscape || document.body.classList.contains('reading-focus') || getComputedStyle(host).display === 'none') {
      focusEscape = false
      return
    }
    if (!panelRefs.queue.hidden) {
      event.preventDefault()
      setQueue(false, true)
      return
    }
    event.preventDefault()
    event.stopPropagation()
    closePanel(true)
  })
  document.addEventListener('pointerdown', event => {
    if (!panelOpen) return
    const path = event.composedPath()
    if (path.includes(host) || path.some(node => node?.matches?.('[data-music-open]'))) return
    closePanel(false)
  }, true)

  if (playlists.length > 1) {
    chooser = document.createElement('select')
    chooser.setAttribute('aria-label', labels.playlist)
    for (const list of playlists) chooser.add(new Option(list.title, list.id))
    chooser.onchange = () => player.changePlaylist(chooser.value)
    panelRefs.queueHead.append(chooser)
  }

  let unsubscribe = player.watch(render)
  addEventListener('pagehide', () => unsubscribe())
  addEventListener('pageshow', event => { if (event.persisted) unsubscribe = player.watch(render) })
})()
