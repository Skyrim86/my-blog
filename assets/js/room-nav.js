// Hugo calls this function with the same trusted markup and rules used on home.
function mountRoomHeader(markup, css) {
  const host = document.getElementById('room-head')
  const root = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = css
  const room = document.createElement('div')
  room.className = 'room'
  room.innerHTML = markup
  root.append(style, room)
  const slug = host.dataset.slug
  for (const link of room.querySelectorAll('nav a')) {
    if (slug && link.pathname === host.dataset.base + slug + '/') {
      // 只有地址就是这一页时才叫 page；课程/工坊等子页仍高亮所属栏目，语义是 location。
      link.setAttribute('aria-current', link.pathname === location.pathname ? 'page' : 'location')
    }
  }
  const toggle = room.querySelector('.toggle')
  function sync() {
    const dark = document.documentElement.dataset.theme === 'dark'
    room.classList.toggle('dark', dark)
    toggle.setAttribute('aria-label', dark ? toggle.dataset.day : toggle.dataset.night)
  }
  sync()
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}
