// Browser-only audio. No request is sent for a selected file.
const musicStore='skyrim-local-audio-v1'
const songKey=t=>location.origin+'/my-blog/local-music/'+t.file
async function loadSongs(){
 if(!('caches' in window))return []
 const store=await caches.open(musicStore)
 for(const t of window.blogTracks){
  const response=await store.match(songKey(t))
  if(response)t.src=URL.createObjectURL(await response.blob())
 }
 return window.blogTracks.filter(t=>t.src)
}
if(document.querySelector('#music-host')){
 loadSongs().then(available=>{
  if(!available.length)return
  window.blogTracks=available
  const script=document.createElement('script')
  script.src='/my-blog/bell/player.js'
  document.body.append(script)
 }).catch(()=>{})
}else{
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
  setTimeout(()=>resolve(false),12000)
 })
}
 const deck=document.querySelector('.deck')
 deck.insertAdjacentHTML('beforeend','<div class="local-audio"><button id="import-songs">导入本地音乐</button><input id="pick-audio" type="file" accept="audio/*,.flac" multiple hidden><span role="status">仅在此浏览器保存</span><button id="forget-songs" hidden>移除</button></div>')
 const picker=document.querySelector('#pick-audio'),status=deck.querySelector('[role=status]'),forget=document.querySelector('#forget-songs')
 let changed=false
 function refresh(message){
  const total=tracks.filter(t=>t.src).length
  forget.hidden=!total
  status.textContent=message||('本机已载入 '+total+' 首')
  choices.forEach((btn,i)=>btn.querySelector('small').textContent=tracks[i].src?tracks[i].kind:'导入')
  if(!tracks[idx].src&&total)idx=tracks.findIndex(t=>t.src)
  song(idx);showAudio()
 }
 const ready=loadSongs().then(found=>{if(found.length&&!changed)refresh()}).catch(()=>{})
 const tidy=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,'')
 document.querySelector('#import-songs').onclick=()=>picker.click()
 picker.onchange=async()=>{
  changed=true
  await ready
  const files=Array.from(picker.files)
  picker.value=''
  let count=0,saved=true
  for(const file of files){
   if(!file.size||!(/^(audio\/)/.test(file.type)||/\.(mp3|flac|m4a|wav|ogg)$/i.test(file.name)))continue
   const t=tracks.find(t=>t.file===file.name||tidy(file.name).includes(tidy(t.title)))||(files.length===1?tracks[idx]:null)
   if(!t)continue
   if(t.src)URL.revokeObjectURL(t.src)
   t.src=URL.createObjectURL(file)
   try{await (await caches.open(musicStore)).put(songKey(t),new Response(file))}catch{saved=false}
   count++
  }
  if(count)refresh((saved?'已保存 ':'仅本页可用 ')+count+' 首'+(count<files.length?'，其余未匹配':''))
  else status.textContent='请按曲名匹配，或单独选择当前曲目'
  if(count&&saved){const ok=await saveHome().catch(()=>false);if(ok)status.textContent+=' · 首页可离线'}
 }
 forget.onclick=async()=>{
  if(!confirm('从此浏览器移除已导入的歌曲？原文件会保留。'))return
  a.pause()
  if('caches' in window)await caches.delete(musicStore)
  for(const t of tracks){if(t.src)URL.revokeObjectURL(t.src);t.src=''}
  refresh('已移除本机缓存')
 }
 function advance(step){
  for(let n=1;n<=tracks.length;n++){
   const i=(idx+step*n+tracks.length)%tracks.length
   if(tracks[i].src){song(i,true);return}
  }
  song((idx+step+tracks.length)%tracks.length)
 }
 document.querySelector('#last').onclick=()=>advance(-1)
 document.querySelector('#next').onclick=a.onended=()=>advance(1)
}