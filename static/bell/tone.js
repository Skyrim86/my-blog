const head=document.getElementById('room-head');if(head)for(let mood of ['light','dark'])document.documentElement.style.setProperty('--bg-image-'+mood,'url("'+new URL(head.dataset.base+'bell/'+(mood==='dark'?'night':'day')+'-fine.webp',location.href).href+'")');window.addEventListener('load',()=>{const s=document.querySelector('#music-host')?.shadowRoot;if(!s)return;let style=document.createElement('style');style.textContent='@media(max-width:740px){.float .mini{position:absolute!important;left:auto!important;right:106px!important;scale:.7;transform-origin:top right;top:7px!important;bottom:auto!important;width:32px!important;height:32px!important;z-index:9!important}}';s.append(style)});document.addEventListener('click',e=>{let a=e.composedPath().find(v=>v.tagName==='A');if(!a||!a.href||a.getAttribute('href').startsWith('#'))return;let u=new URL(a.href);if(u.origin!==location.origin||!u.pathname.startsWith('/my-blog/')||!u.pathname.endsWith('/'))return;let night=document.getElementById('room-head')?document.documentElement.dataset.theme==='dark':document.body.classList.contains('dark');if(night)u.searchParams.set('tone','dark');else u.searchParams.delete('tone');a.href=u.href},true)
// Shared theme control for the preview header and home page.
;(()=>{
 const root=document.documentElement
 const header=document.querySelector('#room-head')?.shadowRoot
 const button=(header||document).querySelector('header .toggle')
 if(!button)return
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const original=button.onclick
 const apply=header?()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'}:()=>original.call(button)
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
