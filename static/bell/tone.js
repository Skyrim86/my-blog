const head=document.getElementById('room-head');if(head)for(let mood of ['light','dark'])document.documentElement.style.setProperty('--disc-art-'+mood,'url("'+new URL(head.dataset.base+'bell/disc-'+(mood==='dark'?'night':'day')+'.webp',location.href).href+'")');
const isNight = () => {
  const theme = document.documentElement.dataset.theme
  return theme ? theme === 'dark' : document.body.classList.contains('dark')
}
function withTone(url, dark) {
  if (dark) url.searchParams.set('tone','dark')
  else {
    url.searchParams.delete('tone')
    if (url.hash === '#night') url.hash = ''
    try { if (localStorage.getItem('skyrim-tone-v1') === 'dark') url.searchParams.set('tone','light') } catch {}
  }
  return url.href
}
document.addEventListener('click', e => {
  const a = e.composedPath().find(v => v.tagName === 'A')
  if (!a?.href || a.getAttribute('href')?.startsWith('#')) return
  const url = new URL(a.href)
  if (url.origin !== location.origin || !url.pathname.startsWith(head?.dataset.base || location.pathname) || !url.pathname.endsWith('/')) return
  a.href = withTone(url, isNight())
}, true)
;(()=>{
 const root=document.documentElement
 const header=document.querySelector('#room-head')?.shadowRoot
 const button=(header||document).querySelector('header .toggle')
 if(!button)return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 if (!header) window.applyBlogTone(isNight())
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
 let running=null
 function switchTheme(){
   if(running){running.skipTransition();apply();return}
   if(reduced.matches||!document.startViewTransition||document.hidden){apply();return}
   root.classList.add('room-switch')
   let transition
   try{transition=document.startViewTransition(apply)}
   catch{root.classList.remove('room-switch');apply();return}
   running=transition
   transition.ready.catch(()=>{})
   const finish=()=>{
     if(running===transition){running=null;root.classList.remove('room-switch')}
   }
   transition.finished.then(finish,finish)
 }
 button.onclick=switchTheme
 if(header){
   const style=document.createElement('style')
   style.textContent='@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}'
   header.append(style)
 }
 reduced.addEventListener('change',()=>running?.skipTransition())
 window.addEventListener('pagehide',()=>running?.skipTransition())
})()

document.addEventListener('keydown',event=>{
 if(event.isComposing||event.defaultPrevented||event.altKey||event.target.isContentEditable||event.target.closest('input,textarea,select')||document.querySelector('dialog[open],#readerSearch[data-ready]'))return
 const command=event.ctrlKey||event.metaKey
 if(!(command&&event.key.toLowerCase()==='k'||!command&&event.key==='/'))return
 const field=document.getElementById('searchInput')
 const link=(head?.shadowRoot||document).querySelector('header nav a[href*="/search/"]')
 if(!field&&!link)return
 event.preventDefault();event.stopImmediatePropagation()
 if(field){field.focus();field.select()}else link.click()
},true)
