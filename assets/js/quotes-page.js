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
  const render = () => {
    const query = clean(field.value)
    list.replaceChildren()
    blogQuotes.forEach((x, i) => {
      if ((lang.value && lang.value !== x.lang) || !clean([x.line, x.author, x.work, x.translation].join(' ')).includes(query)) return
      const li = document.createElement('li')
      li.id = 'q' + i
      li.classList.toggle('current', location.hash === '#' + li.id)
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
      btn.textContent = data.copy
      btn.setAttribute('aria-label', '复制第 ' + (i + 1) + ' 条语录')
      btn.onclick = async () => {
        try { await navigator.clipboard.writeText(x.line + '\n— ' + by.textContent); btn.textContent = data.copied }
        catch { const s = getSelection(); s.selectAllChildren(quote.parentElement); btn.textContent = data.selected }
        setTimeout(() => { btn.textContent = data.copy }, 1500)
      }
      li.append(index, body, btn)
      list.append(li)
    })
    count.textContent = list.children.length + ' / ' + blogQuotes.length + ' 条'
    none.hidden = !!list.children.length
  }
  field.oninput = lang.onchange = render
  if (/^#q[0-9]+$/.test(location.hash) && document.getElementById(location.hash.slice(1))) {
    jump.hidden = false
    jump.onclick = () => { field.value = lang.value = ''; render(); document.getElementById(location.hash.slice(1)).scrollIntoView({ block: 'center' }) }
    window.addEventListener('load', () => requestAnimationFrame(() => jump.click()))
  }
  render()
})()
