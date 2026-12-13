// Only the blog home and its local assets. Music stays in the device cache.
const base=new URL(self.registration.scope)
const basePath=base.pathname
const store='bell-home-v1'
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('message',event=>{
 if(event.data?.type!=='cache-home')return
 event.waitUntil((async()=>{
  const cache=await caches.open(store)
  const paths=event.data.urls.filter(x=>{const u=new URL(x);return u.origin===base.origin&&(u.pathname.startsWith(basePath+'bell/')||u.pathname.startsWith(basePath+'assets/css/'))})
  await cache.addAll([...new Set([base.href,...paths])])
  event.ports[0]?.postMessage('ok')
 })().catch(()=>event.ports[0]?.postMessage('error')))
})
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(url.pathname.startsWith(basePath+'bell/music/'))return
 const home=url.pathname===basePath||url.pathname===basePath+'index.html'
 if(req.method!=='GET'||url.origin!==base.origin||!(home||url.pathname.startsWith(basePath+'bell/')||url.pathname.startsWith(basePath+'assets/css/')))return
 event.respondWith(fetch(req).catch(async()=> (await (await caches.open(store)).match(home?base.href:req))||Response.error()))
})