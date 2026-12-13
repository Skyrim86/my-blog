// Shared disclosure for the daily line and the archive.
window.renderQuote = function (box, entry, id) {
  box.lang = entry.lang
  box.textContent = entry.line
  if (!entry.translation) return
  const trigger = document.createElement('button')
  const hint = document.createElement('span')
  const translation = document.createElement('span')
  trigger.type = 'button'
  trigger.className = 'quote-original'
  trigger.textContent = entry.line
  trigger.setAttribute('aria-controls', id)
  hint.lang = translation.lang = 'zh-CN'
  hint.className = 'quote-hint'
  translation.className = 'quote-translation'
  translation.id = id
  translation.textContent = entry.translation
  trigger.append(hint)
  function show(open) {
    translation.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
    hint.textContent = open ? '收起' : '译'
    trigger.title = open ? '收起译文' : '查看中文译文'
  }
  show(false)
  trigger.onclick = () => show(translation.hidden)
  box.replaceChildren(trigger, translation)
}
