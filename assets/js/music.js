(() => {
  const labels = document.currentScript.dataset
  const playlists = window.blogPlaylists
  const modes = labels.modes.split('|')
  const key = 'skyrim-music-v1'
  function read(storage) {
    try { return JSON.parse(window[storage].getItem(key)) || {} } catch { return {} }
  }

  // The outer document owns the only audio element, including during page changes.
  function createPlayer() {
    const controller = document.createElement('media-controller')
    for (const attr of ['audio','nohotkeys','novolumepref','nomutedpref']) controller.setAttribute(attr,'')
    controller.style.display = 'none'
    const audio = new Audio()
    audio.preload = 'none'
    audio.slot = 'media'
    controller.append(audio)
    document.body.append(controller)
    const saved = read('localStorage'), session = read('sessionStorage')
    let playlist = playlists.find(list => list.id === (session.playlist || saved.playlist)) || playlists[0]
    let tracks = playlist.tracks
    const state = {
      index: Math.max(0, tracks.findIndex(t => t.src === (session.src || saved.src))),
      loop: Number.isInteger(saved.loop) && modes[saved.loop] ? saved.loop : 0,
      show: !!saved.show, pos: saved.pos, message: ''
    }
    const track = () => tracks[state.index]
    let resume = Number([session,saved].find(p => p.src === track().src)?.time) || 0
    audio.volume = Math.min(1, Math.max(0, Number(saved.volume ?? .5) || 0))
    audio.muted = saved.muted === true
    function changePlaylist(id) {
      const list = playlists.find(p => p.id === id)
      if (!list || list === playlist) return
      playlist = list
      tracks = list.tracks
      state.index = 0
      state.message = ''
      attempt = resume = 0
      generation++
      if (wanted) {
        audio.src = track().src
        play()
      } else {
        audio.removeAttribute('src')
        audio.load()
      }
      update()
    }
    let attempt = 0, generation = 0, lastSave = 0, wanted = false
    const listeners = new Set()
    const render = () => listeners.forEach(fn => fn())
    function save() {
      const data = {playlist:playlist.id, muted:audio.muted, src:track().src, time:resume || audio.currentTime, volume:audio.volume,
        loop:state.loop, show:state.show, pos:state.pos}
      try {
        localStorage.setItem(key, JSON.stringify(data))
        sessionStorage.setItem(key, JSON.stringify({...data, playing:wanted}))
      } catch {}
      lastSave = Date.now()
    }
    function update() { render(); save() }
    function request(type, detail) { controller.mediaStore.dispatch({type, detail}) }
    function play(backup = false) {
      wanted = true
      state.message = backup === true ? labels.backup : ''
      if (!audio.hasAttribute('src') || audio.error) {
        attempt = 0
        audio.src = track().src
      }
      render()
      // Observe the play promise so blocked automatic resumes have a visible retry.
      const id = ++generation
      armFallback()
      audio.play().catch(error => {
        if (id !== generation || error.name === 'AbortError' || audio.error) return
        wanted = false
        state.message = error.name === 'NotAllowedError' ? labels.retry : labels.error
        update()
      })
    }
    function choose(index) {
      if (index !== state.index) {
        state.index = index
        resume = attempt = 0
        audio.src = track().src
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
        audio.src = next
        play(true)
      } else {
        resume ||= audio.currentTime
        wanted = false
        state.message = labels.error
        update()
      }
    }
    audio.addEventListener('error', () => { if (audio.error) switchSource() })
    // Retry a stalled connection only when the owner supplied another URL.
    let stallTimer
    function armFallback() {
      clearTimeout(stallTimer)
      if (!wanted || !track().sources[attempt + 1]) return
      const id = generation
      stallTimer = setTimeout(() => {
        if (id === generation && wanted && audio.readyState < 3) switchSource()
      }, 12000)
    }
    audio.addEventListener('waiting', armFallback)
    audio.addEventListener('playing', () => clearTimeout(stallTimer))
    audio.onloadedmetadata = () => {
      if (resume && resume < audio.duration) audio.currentTime = resume
      resume = 0
      render()
    }
    audio.onvolumechange = render
    audio.onplaying = () => { wanted = true; state.message = ''; update() }
    audio.onpause = () => {
      if (audio.paused && !audio.error && !audio.ended) { wanted = false; update() }
    }
    audio.onended = () => state.loop === 1 ? play() : step(1)
    // System media controls follow the one audio owner, never the nested documents.
    if ('mediaSession' in navigator) {
      for (const [action, handler] of Object.entries({
        play: () => play(), pause: () => audio.pause(),
        previoustrack: () => step(-1), nexttrack: () => step(1),
        seekto: event => { if (Number.isFinite(event.seekTime)) request('mediaseekrequest',event.seekTime) }
      })) {
        try { navigator.mediaSession.setActionHandler(action, handler) } catch {}
      }
      audio.addEventListener('playing', () => {
        if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({
          title:track().title, artist:track().artist || playlist.title, album:playlist.title
        })
      })
    }
    controller.mediaStore.subscribe(() => {
      render()
      if (wanted && Date.now() - lastSave > 2000) save()
    })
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
      state.show = !!recent.show
      state.pos = recent.pos
      if (index !== state.index || audio.getAttribute('src') !== tracks[index].src) {
        attempt = 0
        state.index = index
        audio.src = track().src
      }
      resume = recent.time || 0
      if (audio.readyState) { audio.currentTime = resume; resume = 0 }
      if (recent.playing) play()
      else audio.pause()
      render()
    })
    if (session.playing && session.src === track().src) play()
    return {audio, state, track, play, choose, step, update, save, request, changePlaylist,
      get playlist() { return playlist },
      get active() { return wanted || !audio.paused },
      get time() { return resume || audio.currentTime },
      watch(fn) { listeners.add(fn); fn(); return () => listeners.delete(fn) }}
  }

  // Load intact Hugo documents so each page keeps its own CSS, scripts and lifecycle.
  function navigation(player) {
    let tone
    function setTone(dark, href) {
      tone = dark
      if (frame) history.replaceState(history.state, '', href)
    }
    let frame, originalTitle = document.title
    const host = document.createElement('div')
    const dialog = document.createElement('dialog')
    host.attachShadow({mode:'open'}).append(dialog)
    dialog.style.cssText = 'border:0;padding:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden'
    dialog.oncancel = event => event.preventDefault()
    function open(url, push) {
      if (!frame) {
        originalTitle = document.title
        document.body.append(host)
        dialog.showModal()
      }
      if (push) history.pushState({musicPage:true}, '', url)
      frame = document.createElement('iframe')
      frame.style.cssText = 'display:block;border:none;width:100%;height:100%'
      frame.src = url
      frame.onload = () => {
        if (!frame?.contentDocument?.title) return
        document.title = frame.title = frame.contentDocument.title
        frame.focus()
      }
      dialog.replaceChildren(frame)
    }
    addEventListener('popstate', event => {
      if (tone !== undefined) {
        const url = new URL(location.href)
        if (tone) url.searchParams.set('tone','dark')
        else {
          url.searchParams.delete('tone')
          if (url.hash === '#night') url.hash = ''
        }
        history.replaceState(event.state, '', url.href)
        if (!event.state?.musicPage) window.applyBlogTone(tone)
      }
      if (event.state?.musicPage) open(location.href, false)
      else if (frame) {
        dialog.close()
        dialog.replaceChildren()
        host.remove()
        frame = null
        document.title = originalTitle
      }
    })
    function sync(win) {
      if (frame?.contentWindow !== win) return
      const url = win.location
      if (url.origin === location.origin && url.pathname.startsWith(labels.base) && url.href !== location.href) {
        history.replaceState({musicPage:true}, '', url.href)
      }
    }
    return {player, open, sync, setTone, owns: win => frame?.contentWindow === win}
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
  const {audio, state, update} = player
  if (shell.owns(window)) window.blogTracks = player.playlist.tracks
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
    shell.open(url.href, true)
  })

  const host = document.getElementById('music-host')
  const home = !host
  const root = home ? document : host.attachShadow({mode:'open'})
  const get = selector => root.querySelector(selector)
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
  const night = () => document.documentElement.dataset.theme === 'dark'
  const d = document.createElement('section')
  if (!home) {
    const css = document.createElement('link')
    css.rel = 'stylesheet'
    css.href = host.dataset.css
    css.onload = () => { host.hidden = false }
    function dial(n){
const id='m'+n,c=n?['#512911','#b4834e','#fff4c5','#c2874c','#793c1c','#fce29d']:['#385072','#9bb8d2','#fff','#a6c5d9','#567291','#e3f4ff'],metal='url(#'+id+')',gem='url(#g'+n+')';
return '<div class="glass"></div><svg class="etch" viewBox="-116 -116 232 232" fill="none" style="fill:none" stroke="currentColor">'+Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+')" d="M0 113v-'+(i%5?2:5)+'" stroke-width=".8"/>').join('')+
'<circle r="106" stroke-width=".55"/><circle r="62" stroke-width=".6"/><circle r="54" stroke-width="1"/>'+Array.from({length:24},(_,i)=>'<g transform="rotate('+15*i+')"><path d="M-7.5 -57Q0 -51 7.5 -57Q0 -64 -7.5 -57" stroke-width=".65"/><path d="M0 -55l1.6 -3L0 -61l-1.6 3Z" stroke="none" fill="currentColor"/>'+(i%3?'':'<path d="M0 -95Q1 -103 6 -103Q1 -103 0 -110Q-1 -103 -6 -103Q-1 -103 0 -95" fill="currentColor" stroke="none"/>')+'</g>').join('')+'</svg>'+
'<svg class="needle" viewBox="0 0 100 188"><defs><linearGradient id="'+id+'">'+c.map((x,i)=>'<stop offset="'+i/5+'" stop-color="'+x+'"/>').join('')+'</linearGradient><radialGradient id="g'+n+'" cx=".35" cy=".23"><stop stop-color="#fff"/><stop offset=".22" stop-color="var(--glow)"/><stop offset=".56" stop-color="var(--jewel)"/><stop offset="1" stop-color="#1a132d"/></radialGradient></defs>'+
'<g fill="'+metal+'" stroke="'+c[0]+'" stroke-width=".65"><circle cx="69" cy="32" r="24"/><circle cx="69" cy="32" r="20" fill="var(--base)"/><g class="rod"><rect x="61" y="3" width="16" height="29" rx="4"/><path d="M64 33V127Q64 135 58 141L39 158L46 165L66 146Q74 138 74 126V33Z"/><path d="M68 44V126Q68 136 61 143L45 158" fill="none" stroke="white" stroke-width="1.3"/><rect x="62" y="65" width="14" height="9" rx="2"/><g transform="translate(46 158) rotate(44)"><path d="M-10 -11H10L8 14L0 22L-8 14Z"/><path d="M-6 -6H6L5 10L0 16L-5 10Z" fill="'+gem+'"/><path d="M-4 -4H4L0 9Z" fill="white" opacity=".36"/></g></g><circle cx="69" cy="32" r="16"/><circle cx="69" cy="32" r="12" fill="'+gem+'"/><path d="M60 28L69 21L78 28L69 41Z" fill="white" opacity=".27" stroke="none"/><path d="M62 26L69 23L66 31Z" fill="white" stroke="none"/></g></svg>'}
const line=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.65"><path d="'+d+'"/></svg>';

    d.innerHTML='<article><div class="deck"><div class="record"></div></div><main><div class="top"><span>STEINS;GATE</span><div class="flower"></div></div><h2></h2><p>STEINS;GATE</p><div class="wave"><input type=range min=0 max=1000 value=0 step=.1 aria-label=进度></div><div class=time><span>00:00</span><span>--:--</span></div><div class=controls><button title="歌单" aria-label="歌单">'+line("M3 5H17M3 10H13M3 15H9M18 17V9l4 2M18 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0")+'</button><button aria-label="上一曲" title="上一曲">'+icon("M4 4H7V20H4ZM20 4V20L7 12Z")+'</button><media-play-button class=play notooltip mediapaused></media-play-button><button aria-label="下一曲" title="下一曲">'+icon("M17 4H20V20H17ZM4 4V20L17 12Z")+'</button><button class="mute"></button><button class="lyrics" title="浮词" aria-pressed=false aria-label="浮词">'+line("M3 5h18v14H3zM7 10h4m3 0h3M7 14h10")+'</button></div><div class="mix"><button class="loop"></button><input type="range" min="0" max="1" step=".01" aria-label="音量"><span class="vol"></span></div><a class="source" target="_blank" rel="noopener noreferrer">原曲 ↗</a><div class="status" role="status"></div><div class="queue" hidden></div></main><button class="close" aria-label="收起" hidden>×</button></article><button class="mini" aria-label="展开音乐播放器" hidden><span class="record"></span></button><aside hidden></aside>'
    root.append(css,d)
    d.classList.add('float')
    function theme() {
      d.classList.toggle('n', night())
      get('.deck').innerHTML = '<div class="record"></div>' + dial(Number(night()))
    }
    new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    theme()
    floating()
  }
  function floating() {
    const mini = get('.mini'), panel = get('article'), close = get('.close')
    mini.hidden = close.hidden = false
    panel.hidden = true
    let start, moved
    function position() {
      const pos = state.pos || {right:false,y:.88}
      mini.style.left = (pos.right ? innerWidth-70 : 14)+'px'
      mini.style.top = Math.max(72,Math.min(innerHeight-72,pos.y*innerHeight))+'px'
      mini.style.bottom = 'auto'
      panel.style.left = pos.right ? 'auto' : '16px'
      panel.style.right = pos.right ? '16px' : 'auto'
    }
    function toggle(open, focus=true) {
      if (!open) openList(false)
      panel.hidden = !open
      mini.setAttribute('aria-expanded',open)
      if (focus) (open ? get('.play') : mini).focus({preventScroll:true})
    }
    mini.onclick = e => { if (!moved || !e.detail) toggle(panel.hidden) }
    close.onclick = () => toggle(false)
    mini.onpointerdown = e => {
      moved = false
      if (innerWidth <= 740) return
      start = e
      mini.setPointerCapture(e.pointerId)
    }
    mini.onpointermove = e => {
      if (!start) return
      moved ||= Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>6
      if (moved) {
        mini.style.left = e.clientX-28+'px'
        mini.style.top = e.clientY-28+'px'
      }
    }
    mini.onpointercancel = () => { start = null; position() }
    mini.onpointerup = e => {
      if (!start) return
      start = null
      if (!moved) return
      state.pos = {right:e.clientX>innerWidth/2,y:(e.clientY-28)/innerHeight}
      position()
      player.save()
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden && get('.queue').hidden) toggle(false)
    })
    document.addEventListener('pointerdown', e => {
      if (!panel.hidden && !e.composedPath().includes(host)) toggle(false,false)
    })
    addEventListener('resize',position)
    position()
  }

  const [queue, previous, button, next] = home
    ? ['#queue','#last','#play','#next'].map(get) : get('.controls').children
  const list = get(home ? '#playlist' : '.queue')
  const repeat = get(home ? '#repeat' : '.loop')
  const range = get(home ? '#bar' : '.wave input')
  const source = get(home ? '#song-page' : '.source')
  const volume = get('.mix input')
  const mute = get('.mute')
  const lyrics = get('.lyrics')
  const heading = get(home ? '.album span' : '.top span')
  const chooser = document.createElement('select')
  chooser.setAttribute('aria-label',labels.playlist)
  if (playlists.length > 1) {
    for (const p of playlists) chooser.add(new Option(p.title,p.id))
    chooser.onchange = () => player.changePlaylist(chooser.value)
    list.prepend(chooser)
  }
  let currentList, choices = []
  function populate(playlist) {
    currentList = playlist
    window.blogTracks = playlist.tracks
    chooser.value = playlist.id
    heading.textContent = playlist.title
    if (home) get('.queue-head span').textContent = playlist.title
    choices.forEach(item => item.remove())
    choices = playlist.tracks.map((track,index) => {
      const item = document.createElement('button')
      item.dataset.track = String(index+1).padStart(2,'0')
      const title = document.createElement('span'), kind = document.createElement('small')
      title.textContent = track.title
      kind.textContent = track.kind
      item.append(title,kind)
      item.onclick = () => player.choose(index)
      list.append(item)
      return item
    })
  }
  function openList(open, focus=false) {
    list.hidden = !open
    queue.setAttribute('aria-expanded',open)
    if (open) {
      list.scrollIntoView({block:'nearest'})
      choices[state.index]?.scrollIntoView({block:'nearest'})
    }
    if (focus) (open ? choices[state.index] : queue).focus({preventScroll:true})
  }
  queue.onclick = e => openList(list.hidden,!e.detail)
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && !list.hidden) openList(false,true)
  })
  if (home) {
    // Closing on pointerdown can scroll the intended link out from under the finger.
    document.addEventListener('click', e => {
      if (!list.hidden && !e.composedPath().includes(get('.deck'))) openList(false)
    })
  } else {
    lyrics.onclick = get('aside').onclick = () => { state.show = !state.show; update() }
  }
  volume.setAttribute('aria-label',labels.volume)
  volume.oninput = () => {
    player.request('mediavolumerequest',+volume.value)
    audio.muted = false
    update()
  }
  mute.onclick = () => {
    if (!audio.volume) {
      player.request('mediavolumerequest',.5)
      audio.muted = false
    } else audio.muted = !audio.muted
    update()
  }
  button.addEventListener('mediaplayrequest',player.play)
  button.addEventListener('mediapauserequest',() => player.request('mediapauserequest'))
  previous.onclick = () => player.step(-1)
  next.onclick = () => player.step(1)
  repeat.onclick = () => { state.loop = (state.loop+1)%modes.length; update() }
  range.oninput = () => {
    if (Number.isFinite(audio.duration)) {
      player.request('mediaseekrequest',audio.duration*range.value/1000)
      update()
    }
  }
  const bars = home ? [] : Array.from({length:80},() => {
    const bar = document.createElement('i')
    range.before(bar)
    return bar
  })
  const clock = t => Number.isFinite(t) ? [Math.floor(t/60),Math.floor(t%60)].map(n => String(n).padStart(2,'0')).join(':') : '--:--'
  let lastTrack, lastMuted
  function render() {
    if (currentList !== player.playlist) populate(player.playlist)
    const track = player.track()
    if (track !== lastTrack) {
      lastTrack = track
      const title = get(home ? '#song' : 'h2')
      title.title = title.textContent = track.title
      source.hidden = !track.page
      source.href = track.page || ''
      choices.forEach((item,i) => item.setAttribute('aria-pressed',i===state.index))
      if (!home) {
        get('p').textContent = track.kind+'　/　'+(state.index+1)+' · '+currentList.tracks.length
        lyrics.hidden = !track.lyrics
        bars.forEach((bar,i) => bar.style.setProperty('--h',4+Math.abs(Math.sin(i*.24+state.index)*Math.cos(i*.65))*27+'px'))
      }
    }
    button.mediaPaused = audio.paused
    button.ariaLabel = button.title = audio.paused ? labels.play : labels.pause
    if (repeat.textContent !== modes[state.loop]) repeat.textContent = modes[state.loop]
    repeat.ariaLabel = repeat.title = modes[state.loop] + ' · ' + labels.switch + modes[(state.loop+1)%modes.length]
    repeat.removeAttribute('aria-pressed')
    const status = get(home ? '#music-status' : '.status')
    if (status.textContent !== state.message) status.textContent = state.message
    const progress = player.time/audio.duration || 0
    range.value = progress*1000
    range.style.setProperty('--pos',progress*100+'%')
    range.setAttribute('aria-valuetext',clock(player.time)+' / '+clock(audio.duration))
    get(home ? '#elapsed' : '.time span').textContent = clock(player.time)
    get(home ? '#length' : '.time span:last-child').textContent = clock(audio.duration)
    const muted = audio.muted || !audio.volume
    if (muted !== lastMuted) {
      lastMuted = muted
      mute.ariaLabel = mute.title = muted ? labels.unmute : labels.mute
      const speaker = 'M3 9h4l5-4v14l-5-4H3Z'
      mute.innerHTML = icon(speaker + (muted ? ' M16 9l6 6m0-6-6 6' : ' M16 8q4 4 0 8M19 5q7 7 0 14'))
    }
    const percent = Math.round(audio.volume*100)+'%'
    volume.value = audio.volume
    volume.style.setProperty('--pos',percent)
    get('.vol').textContent = percent
    if (home) return
    host.toggleAttribute('data-listening', audio.hasAttribute('src') || player.active || player.time > 0)
    if (get('.mini').title !== track.title) get('.mini').title = track.title
    d.classList.toggle('on',!audio.paused)
    d.style.setProperty('--tilt',6+progress*12+'deg')
    bars.forEach((bar,i) => bar.classList.toggle('lit',i<progress*bars.length))
    lyrics.setAttribute('aria-pressed',state.show)
    const lines = (track.lyrics || '').split('\n').filter(Boolean)
    get('aside').hidden = !state.show || !lines.length
    get('aside').textContent = lines[Math.min(lines.length-1,Math.floor(progress*lines.length))] || ''
  }
  let unsubscribe = player.watch(render)
  addEventListener('pagehide',() => unsubscribe())
  addEventListener('pageshow',e => { if (e.persisted) unsubscribe = player.watch(render) })
})()
