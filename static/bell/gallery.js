(()=>{
 const gallery=document.querySelector('.samples')
 const dialog=document.querySelector('.sample-view')
 const art=dialog.querySelector('.sample-art')
 let i=0
 function show(n){
  i=(n+sampleCards.length)%sampleCards.length
  const [name,src,who,style,rank,caption]=sampleCards[i]
  art.src=src;art.alt=name;art.style.objectPosition=i<2?'50% 38%':'76% center'
  dialog.querySelector('h2').textContent=name
  dialog.querySelector('p').textContent=caption
  dialog.querySelector('small').textContent=who+'　·　0'+(i+1)+' / 0'+sampleCards.length
  dialog.querySelector('a').href='/my-blog/?card='+(i+1)
  if(!dialog.open)dialog.showModal()
 }
 sampleCards.forEach(([name,src,who],j)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<img alt=""><strong></strong><small></small>'
  const img=btn.querySelector('img')
  img.src=(window.sampleCardGrid||[])[j]||src
  img.alt=name
  img.loading='lazy'
  img.decoding='async'
  btn.querySelector('strong').textContent=name
  btn.querySelector('small').textContent=who+'　·　0'+(j+1)
  btn.onclick=()=>show(j)
  gallery.append(btn)
 })
 dialog.querySelector('.before').onclick=()=>show(i-1)
 dialog.querySelector('.after').onclick=()=>show(i+1)
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)}
 const n=Number(new URLSearchParams(location.search).get('card'))
 if(n>=1&&n<=sampleCards.length)show(n-1)
})()