(() => {
const $ = selector => document.querySelector(selector)
const toggle = $('.toggle')
const night = () => document.body.classList.contains('dark')
function syncLabel() {
  toggle.setAttribute('aria-label', night() ? toggle.dataset.day : toggle.dataset.night)
}
syncLabel()
toggle.onclick = () => {
  document.body.classList.toggle('dark')
  syncLabel()
}
const quotes=window.blogQuotes
function localDay() {const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
let today=localDay(),q=today%quotes.length;
function refreshQuote(){const day=localDay();if(day!==today){today=day;q=day%quotes.length;quote()}}
document.addEventListener('visibilitychange',refreshQuote)
function nextDay(){const d=new Date();d.setHours(24,0,0,0);setTimeout(()=>{refreshQuote();nextDay()},d.getTime()-Date.now()+100)}
nextDay();
function quote(){
 const x=quotes[q],line=$('.daily blockquote'),credit=$('.credit small')
 renderQuote(line,x,'daily-translation');credit.lang=x.lang;credit.textContent=blogCredit(x)
 const jump=$('.quote-index');if(jump)jump.hash='q'+q
}
quote()
$('#change').onclick=()=>{q=(q+1)%quotes.length;quote()}
// Preserve the old collection links without a gallery on the cover.
const n = Number(new URLSearchParams(location.search).get('card'))
if (!Number.isInteger(n) || n < 1 || n > window.sampleCards.length) return
const cards=window.sampleCards,turn=$('.turn'),dlg=$('#gallery'),still=matchMedia('(prefers-reduced-motion: reduce)'),front=$('#front')
let index=0,back=false,down=null;
function flip(v){
if(v) $('.seal img').src=index%2?'bell/rose-emblem.webp':'bell/bell-emblem.webp';
back=v;turn.classList.toggle('back',v);$('.flip').textContent=v?dlg.dataset.front:dlg.dataset.back;turn.setAttribute('aria-label',cards[index][0]+' · '+$('.flip').textContent);$('.reverse').setAttribute('aria-hidden',!v)}
function present(i,animate=true){
index=(i+cards.length)%cards.length;$('.extras a').href=$('.extras a').pathname+'?card='+(index+1);const [name,pic,who,style,rank,text]=cards[index];flip(false);
const no = String(index + 1).padStart(2,'0')
const el = $('#sample-front').content.firstElementChild.cloneNode(true)
el.classList.add('home-card--'+style,'home-card-rank--'+rank)
el.style.setProperty('--art','url('+pic+')')
const img = el.querySelector('img')
img.src = pic
img.style.objectPosition = ['50% 39%','50% 38%','78% center','74% center'][index]
front.replaceChildren(el)
$('.reverse').style.setProperty('--base',index%2?'#481629':'#1a365e');$('.revName').textContent=name;$('.revText').textContent=text;$('.revNo').textContent='SKYRIM · '+no;
$('.titlecard strong').textContent=name;$('.titlecard small').textContent=who+'　·　'+no+' / '+String(cards.length).padStart(2,'0');
if(animate&&!still.matches)front.animate([{opacity:.5,transform:'translateX(12px) rotate(2deg)'},{opacity:1,transform:'none'}],{duration:300});
document.querySelectorAll('.tiles button').forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
}
function prepareCards() {
  if (!dlg.querySelector('.tiles button')) {
    const template = $('#effects')
    dlg.append(template.content)
    cards.forEach(([name,pic],j)=>{
      const button=document.createElement('button')
      const art=document.createElement('img')
      art.alt=''
      art.src=pic
      art.style.objectPosition=['center','center','78% center','74% center'][j]
      button.append(art,name)
      button.onclick=()=>present(j)
      $('.tiles').append(button)
    })
  }
}
$('.close-gallery').onclick = () => dlg.close()
$('.prev').onclick=()=>present(index-1)
$('.next').onclick=()=>present(index+1)
$('.flip').onclick=()=>flip(!back)
dlg.onclick=e=>{
  if (e.target!==dlg) return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dlg.close()
}
dlg.onkeydown=e=>{
  if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
    e.preventDefault()
    present(index+(e.key==='ArrowLeft'?-1:1))
  }
}
turn.onpointermove=e=>{if(e.pointerType!=='mouse'||still.matches)return;let r=$('.stack').getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;for(let [key,v] of Object.entries({ax:((x-.5)*13)+'deg',ay:((.5-y)*12)+'deg',gx:x*100+'%',gy:y*100+'%'}))turn.style.setProperty('--'+key,v)}
turn.onpointerleave=()=>{turn.style.removeProperty('--ax');turn.style.removeProperty('--ay')};
let dragged=false;turn.onpointerdown=e=>{dragged=false;down=e.clientX;turn.setPointerCapture(e.pointerId)};turn.onpointercancel=()=>down=null;turn.onpointerup=e=>{if(down!==null&&Math.abs(e.clientX-down)>40){dragged=true;present(index+(e.clientX<down?1:-1))}down=null};
turn.onclick=e=>{if(!dragged||!e.detail)flip(!back);dragged=false}
prepareCards()
present(n-1,false)
dlg.showModal()
})()
