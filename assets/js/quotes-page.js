// 语录库：从静态页迁入行间学社后仍保持离线、可筛、可复制与 #qN 深链。
(() => {
  const data = document.currentScript.dataset
  const list = document.getElementById('ix-quotes-list')
  const field = document.getElementById('ix-quotes-search')
  const lang = document.getElementById('ix-quotes-lang')
  const count = document.getElementById('ix-quotes-count')
  const none = document.getElementById('ix-quotes-none')
  const jump = document.getElementById('ix-quotes-jump')
  const clean = s => s.normalize('NFKC').toLowerCase().trim()
  const languages = new Set(blogQuotes.map(x => x.lang))
  for (const code of languages) {
    const label = data['lang' + code[0].toUpperCase() + code.slice(1)]
    lang.add(new Option(label || code, code))
  }
  const currentId = () => {
    const match = /^#q(0|[1-9]\d*)$/.exec(location.hash)
    return match && Number(match[1]) < blogQuotes.length ? 'q' + match[1] : ''
  }
  const render = () => {
    const current = currentId()
    jump.hidden = !current
    const query = clean(field.value)
    list.replaceChildren()
    blogQuotes.forEach((x, i) => {
      if ((lang.value && lang.value !== x.lang) || !clean([x.line, x.author, x.work, x.translation].join(' ')).includes(query)) return
      const li = document.createElement('li')
      li.id = 'q' + i
      li.classList.toggle('current', current === li.id)
      const index = document.createElement('small')
      index.textContent = String(i + 1).padStart(2, '0')
      const body = document.createElement('div')
      const quote = document.createElement('blockquote')
      const by = document.createElement('p')
      renderQuote(quote, x, 'translation-' + i)
      by.lang = x.lang
      by.textContent = blogCredit(x)
      body.append(quote, by)
      const btn = document.createElement('button')
      btn.type = 'button'
      const setLabel = text => {
        btn.textContent = text
        btn.setAttribute('aria-label', text + ' · 第 ' + (i + 1) + ' 条语录')
      }
      setLabel(data.copy)
      let reset
      btn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(x.line + '\n— ' + by.textContent)
          setLabel(data.copied)
        } catch {
          if (!btn.isConnected) return
          getSelection().selectAllChildren(body)
          setLabel(data.selected)
        }
        clearTimeout(reset)
        reset = setTimeout(() => setLabel(data.copy), 1500)
      }
      li.append(index, body, btn)
      list.append(li)
    })
    count.textContent = list.children.length + ' / ' + blogQuotes.length + ' 条'
    none.hidden = !!list.children.length
  }
  const filter = event => {
    if (event?.isComposing) return
    const url = new URL(location.href)
    for (const [key, value] of [['q', field.value.trim()], ['lang', lang.value]]) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    history.replaceState(history.state, '', url)
    render()
  }
  const locate = () => {
    const id = currentId()
    if (!id) return
    if (!document.getElementById(id)) {
      field.value = lang.value = ''
      filter()
    }
    document.getElementById(id).scrollIntoView({ block: 'center' })
  }
  const restore = () => {
    const params = new URLSearchParams(location.search)
    field.value = params.get('q') || ''
    const code = params.get('lang')
    lang.value = languages.has(code) ? code : ''
    render()
  }
  field.oninput = field.oncompositionend = lang.onchange = filter
  jump.onclick = locate
  window.addEventListener('popstate', restore)
  window.addEventListener('hashchange', locate)
  restore()
  if (currentId()) {
    window.addEventListener('load', () => document.fonts.ready.then(locate), { once: true })
  }
})()
