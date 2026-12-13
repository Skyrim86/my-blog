// Retire the previous offline player without touching user-imported audio.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all(['bell-home-v1','bell-soundtrack-v1'].map(name=>caches.delete(name)))
 await self.registration.unregister()
})()))
