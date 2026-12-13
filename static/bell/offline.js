if('serviceWorker' in navigator && 'caches' in window){
async function saveHome(){
 if(!('serviceWorker' in navigator))return false
 await navigator.serviceWorker.register('/my-blog/bell-offline.js')
 const registration=await navigator.serviceWorker.ready
 const urls=[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(el=>el.src||el.href)
 for(const item of ['rose.svg','camellia.svg','type.css','motion.css','rose-emblem.webp','bell-emblem.webp'])urls.push(new URL('bell/'+item,location.href).href)
 for(const card of sampleCards)urls.push(new URL(card[1],location.href).href)
 return new Promise(resolve=>{
  const channel=new MessageChannel()
  channel.port1.onmessage=e=>resolve(e.data==='ok')
  registration.active.postMessage({type:'cache-home',urls},[channel.port2])
  setTimeout(()=>resolve(false),60000)
 })
}

 const box=document.createElement('div')
 box.className='local-audio'
 box.setAttribute('role','status')
 document.querySelector('.deck').append(box)
 const originals=tracks.map(t=>t.src)
 let busy=false,done=false
 async function prepare(download){
  if(busy||done)return
  busy=true
  try{
   const cache=await caches.open('bell-soundtrack-v1')
   let count=0
   for(const [i,url] of originals.entries()){
    let response=await cache.match(url)
    if(!response&&download){
     box.textContent='缓存歌单中 · '+count+' / '+tracks.length
     await cache.add(url)
     response=await cache.match(url)
    }
    if(!response)continue
    count++
    if(!tracks[i].src.startsWith('blob:')){
     tracks[i].src=URL.createObjectURL(await response.blob())
     if(idx===i&&a.paused&&!a.currentTime)song(i)
    }
   }
   if(download){
    if(!await saveHome())throw Error('offline')
    await cache.put('bell/offline-ready',new Response('1'))
   }
   done=count===tracks.length&&!!await cache.match('bell/offline-ready')
   box.textContent=done?'已离线保存 · '+count+' 首':''
  }catch{
   box.textContent=download?'缓存未完成，联网播放时重试':''
  }finally{busy=false}
 }
 const restored=prepare(false)
 a.addEventListener('playing',async()=>{await restored;prepare(true)})
 window.addEventListener('online',()=>{if(!a.paused)prepare(true)})
}
