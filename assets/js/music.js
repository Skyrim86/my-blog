(() => {
const host=document.getElementById('music-host');
if (!host || !host.attachShadow) return;
const root=host.attachShadow({mode:'open'});
const sheet=document.createElement('link');
sheet.rel='stylesheet';
sheet.href=host.dataset.css;
sheet.onload=()=>{host.hidden=false};
const s=document.createElement('section');
const home=host.dataset.home==='true';
const tracks=JSON.parse(host.dataset.list);
const base=new URL(host.dataset.base,location.href);
const key='skyrim-music-v1';
const read=(storage)=>{try{return JSON.parse(window[storage].getItem(key))||{}}catch{return {}}};
let settings=read('localStorage'),session=read('sessionStorage');
const night=()=>document.documentElement.dataset.theme==='dark';
const n=night()?1:0;
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',play=icon('M6 3L21 12L6 21Z'),pause=icon('M5 4H10V20H5ZM14 4H19V20H14Z');
function dial(n){
const id='m'+n,c=n?['#512911','#b4834e','#fff4c5','#c2874c','#793c1c','#fce29d']:['#385072','#9bb8d2','#fff','#a6c5d9','#567291','#e3f4ff'],metal='url(#'+id+')',gem='url(#g'+n+')';
return '<div class="glass"></div><svg class="etch" viewBox="-116 -116 232 232" fill="none" style="fill:none" stroke="currentColor">'+Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+')" d="M0 113v-'+(i%5?2:5)+'" stroke-width=".8"/>').join('')+
'<circle r="106" stroke-width=".55"/><circle r="62" stroke-width=".6"/><circle r="54" stroke-width="1"/>'+Array.from({length:24},(_,i)=>'<g transform="rotate('+15*i+')"><path d="M-7.5 -57Q0 -51 7.5 -57Q0 -64 -7.5 -57" stroke-width=".65"/><path d="M0 -55l1.6 -3L0 -61l-1.6 3Z" stroke="none" fill="currentColor"/>'+(i%3?'':'<path d="M0 -95Q1 -103 6 -103Q1 -103 0 -110Q-1 -103 -6 -103Q-1 -103 0 -95" fill="currentColor" stroke="none"/>')+'</g>').join('')+'</svg>'+
'<svg class="needle" viewBox="0 0 100 188"><defs><linearGradient id="'+id+'">'+c.map((x,i)=>'<stop offset="'+i/5+'" stop-color="'+x+'"/>').join('')+'</linearGradient><radialGradient id="g'+n+'" cx=".35" cy=".23"><stop stop-color="#fff"/><stop offset=".22" stop-color="var(--glow)"/><stop offset=".56" stop-color="var(--jewel)"/><stop offset="1" stop-color="#1a132d"/></radialGradient></defs>'+
'<g fill="'+metal+'" stroke="'+c[0]+'" stroke-width=".65"><circle cx="69" cy="32" r="24"/><circle cx="69" cy="32" r="20" fill="var(--base)"/><g class="rod"><rect x="61" y="3" width="16" height="29" rx="4"/><path d="M64 33V127Q64 135 58 141L39 158L46 165L66 146Q74 138 74 126V33Z"/><path d="M68 44V126Q68 136 61 143L45 158" fill="none" stroke="white" stroke-width="1.3"/><rect x="62" y="65" width="14" height="9" rx="2"/><g transform="translate(46 158) rotate(44)"><path d="M-10 -11H10L8 14L0 22L-8 14Z"/><path d="M-6 -6H6L5 10L0 16L-5 10Z" fill="'+gem+'"/><path d="M-4 -4H4L0 9Z" fill="white" opacity=".36"/></g></g><circle cx="69" cy="32" r="16"/><circle cx="69" cy="32" r="12" fill="'+gem+'"/><path d="M60 28L69 21L78 28L69 41Z" fill="white" opacity=".27" stroke="none"/><path d="M62 26L69 23L66 31Z" fill="white" stroke="none"/></g></svg>'}
const line=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.65"><path d="'+d+'"/></svg>';

s.innerHTML='<article><div class="deck"><div class="record"></div>'+dial(n)+'</div><main><div class="top"><span>'+(n?'绯月 · 夜曲':'雪华 · 日光')+'</span><div class="flower"></div></div><h2></h2><p>Skyrim　/　器乐小样</p><div class="wave"><input type=range min=0 max=1000 value=0 step=.1 aria-label=进度></div><div class=time><span>00:00</span><span>--:--</span></div><div class=controls><button title="歌单" aria-label="歌单">'+line('M3 5H17M3 10H13M3 15H9M18 17V9l4 2M18 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0')+'</button><button aria-label="上一曲" title="上一曲">'+icon('M4 4H7V20H4ZM20 4V20L7 12Z')+'</button><button title="播放" class=play aria-label="播放">'+play+'</button><button aria-label="下一曲" title="下一曲">'+icon('M17 4H20V20H17ZM4 4V20L17 12Z')+'</button><button title="浮词" aria-pressed=false aria-label="浮词">'+line('M3 5h18v14H3zM7 10h4m3 0h3M7 14h10')+'</button></div><div class="mix"><button class="loop"></button><input type="range" min="0" max="1" step=".01" aria-label="音量"><span class="vol"></span></div><div class="status" role="status"></div><div class="queue" hidden></div></main><button class="close" aria-label="收起" hidden>×</button></article><button class="mini" aria-label="展开音乐播放器" hidden><span class="record"></span></button><aside hidden></aside>';
root.append(sheet,s);
const $=q=>s.querySelector(q);
const panel=$('article'),mini=$('.mini'),close=$('.close'),bar=$('.wave input'),volume=$('.mix input'),lyrics=$('aside'),queue=$('.queue'),mode=$('.loop');
const [list,prev,toggle,next,words]=s.querySelectorAll('.controls button');
const audio=new Audio();
audio.preload='none';
const modes=['列表循环','单曲循环','随机播放'];
let loop=settings.loop||0,show=!!settings.show,playing=false;
audio.volume=volume.value=settings.volume??.5;
let idx=tracks.findIndex(x=>x.src===(session.src||settings.src));
const byTheme=()=>Math.max(0,tracks.findIndex(x=>x.theme===(night()?'night':'day')));
if(idx<0)idx=byTheme();
let offset=tracks[idx].src===session.src?session.time:tracks[idx].src===settings.src?settings.time:0;
offset=offset||0;
const resume=!!session.playing && tracks[idx].src===session.src;
let source='',lastSave=0;
function save(){
  const state={src:tracks[idx].src,time:audio.currentTime||offset,volume:audio.volume,loop,show,pos:settings.pos};
  try{
    localStorage.setItem(key,JSON.stringify(state));
    sessionStorage.setItem(key,JSON.stringify({...state,playing}));
  }catch{}
}
const bars=Array.from({length:80},()=>{const el=document.createElement('i');$('.wave').insertBefore(el,bar);return el});
const stamp=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':');
function progress(){
  const t=audio.currentTime||offset,d=Number.isFinite(audio.duration)?audio.duration:0,r=d?t/d:0;
  bar.value=r*1000;
  $('.time span').textContent=stamp(t);
  $('.time span:last-child').textContent=d?stamp(d):'--:--';
  s.style.setProperty('--tilt',(6+r*12)+'deg');
  bars.forEach((el,j)=>el.classList.toggle('lit',j<r*bars.length));
  const lines=tracks[idx].lyrics.split('\n').filter(Boolean);
  lyrics.hidden=!show||!lines.length;
  lyrics.textContent=lines[Math.min(lines.length-1,Math.floor(r*lines.length))]||'';
  if(Date.now()-lastSave>2000&&playing){lastSave=Date.now();save()}
}
function sync(){
  s.classList.toggle('on',playing);
  toggle.innerHTML=playing?pause:play;
  toggle.ariaLabel=toggle.title=playing?'暂停':'播放';
  words.setAttribute('aria-pressed',String(show));
  mode.textContent=modes[loop];
  $('.vol').textContent=Math.round(audio.volume*100)+'%';
  progress();
}
function theme(){
  s.classList.toggle('n',night());
  $('.top span').textContent=night()?'绯月 · 夜曲':'雪华 · 日光';
  $('.needle')?.remove();
  $('.etch')?.remove();
  $('.glass')?.remove();
  $('.deck').insertAdjacentHTML('beforeend',dial(night()?1:0));
}
function select(i){
  idx=i;
  const track=tracks[i];
  $('h2').textContent=track.title;
  $('p').textContent=(track.theme==='day'?'雪华':'绯月')+'歌单　/　'+(i+1)+' · '+tracks.length;
  $('.status').textContent='';
  s.style.setProperty('--art',track.cover?'url("'+new URL(track.cover,base).href+'")':track.theme==='day'?'var(--bg-image-light)':'var(--bg-image-dark)');
  bars.forEach((el,j)=>el.style.setProperty('--h',(4+Math.abs(Math.sin(j*.24+i)*Math.cos(j*.65))*27)+'px'));
  for(const el of queue.children)el.setAttribute('aria-pressed',String(Number(el.dataset.index)===idx));
  words.disabled=!track.lyrics;
  sync();
}
function load(){
  if(source===tracks[idx].src)return;
  source=tracks[idx].src;
  audio.src=new URL(source,base).href;
}
async function start(){
  load();
  try{await audio.play()}catch(e){
    if(e.name==='AbortError')return;
    playing=false;
    $('.status').textContent=e.name==='NotAllowedError'?'点击播放继续试听':'无法播放，请检查音源或切换曲目';
    sync();
  }
}
function change(i,autoplay=true){
  audio.pause();playing=false;offset=0;pending=null;
  audio.removeAttribute('src');audio.load();source='';
  select(i);save();
  if(autoplay)start();
  else if(home && tracks[i].src.startsWith('music/')){audio.preload='metadata';load()}
}
function step(direction){
  const pool=tracks.map((x,j)=>j).filter(j=>tracks[j].theme===tracks[idx].theme);
  const delta=loop===2?1+Math.floor(Math.random()*Math.max(1,pool.length-1)):direction;
  change(pool[(pool.indexOf(idx)+delta+pool.length)%pool.length]);
}
for(const [i,track] of tracks.entries()){
  const b=document.createElement('button'),label=document.createElement('small');
  label.textContent=track.theme==='day'?'雪华':'绯月';
  b.dataset.index=i;b.append(track.title,label);b.onclick=()=>change(i);queue.append(b);
}
list.onclick=()=>{queue.hidden=!queue.hidden;list.setAttribute('aria-expanded',String(!queue.hidden))};
prev.onclick=()=>step(-1);next.onclick=()=>step(1);
toggle.onclick=()=>audio.paused?start():audio.pause();
mode.onclick=()=>{loop=(loop+1)%3;sync();save()};
words.onclick=lyrics.onclick=()=>{show=!show;sync();save()};
volume.oninput=()=>{audio.volume=+volume.value;sync();save()};
bar.oninput=()=>{
  if(Number.isFinite(audio.duration)){offset=0;audio.currentTime=audio.duration*bar.value/1000;progress();save()}
  else{pending=bar.value/1000;audio.preload='metadata';load()}
};
let pending=null;
audio.onloadedmetadata=()=>{
  if(Number.isFinite(audio.duration)){
    audio.currentTime=pending===null?Math.min(offset,audio.duration):pending*audio.duration;
    pending=null;offset=0;
  }
  progress();
};
audio.ontimeupdate=progress;
audio.onplaying=()=>{playing=true;$('.status').textContent='';sync();save()};
audio.onpause=()=>{if(!audio.paused)return;playing=false;sync();save()};
audio.onerror=()=>{if(source){playing=false;sync();$('.status').textContent='音源暂时不可用，请切换曲目'}};
audio.onended=()=>loop===1?start():step(1);
addEventListener('pagehide',save);
addEventListener('pageshow',ev=>{
  if(!ev.persisted)return;
  const last=read('sessionStorage'),i=tracks.findIndex(x=>x.src===last.src);
  if(i<0)return;
  offset=last.time||0;select(i);load();
  if(audio.readyState){audio.currentTime=offset;offset=0;}
  if(last.playing)start();else{audio.pause();playing=false;sync()}
});
new MutationObserver(()=>{theme();if(!playing)change(byTheme(),false)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
theme();select(idx);
if(resume)start();
else if(home && tracks[idx].src.startsWith('music/')){audio.preload='metadata';load()}
if(!home){
  s.classList.add('float');mini.hidden=false;close.hidden=false;panel.hidden=true;
  let pos=read('localStorage').pos||{right:false,y:.88},drag,moved=false;
  function place(){
    mini.style.left=(pos.right?innerWidth-70:14)+'px';
    mini.style.top=Math.max(72,Math.min(innerHeight-72,pos.y*innerHeight))+'px';
    panel.style.left=pos.right?'auto':'16px';
    panel.style.right=pos.right?'16px':'auto';
    mini.style.bottom='auto';
  }
  function expand(open){
    panel.hidden=!open;mini.setAttribute('aria-expanded',String(open));
    if(open)toggle.focus({preventScroll:true});else mini.focus({preventScroll:true});
  }
  mini.onclick=e=>{if(!moved||!e.detail)expand(panel.hidden)};
  close.onclick=()=>expand(false);
  mini.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};moved=false;mini.setPointerCapture(e.pointerId)};
  mini.onpointermove=e=>{
    if(!drag)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)moved=true;
    if(moved){mini.style.left=e.clientX-28+'px';mini.style.top=e.clientY-28+'px'}
  };
  mini.onpointercancel=()=>{drag=null;place()};
  mini.onpointerup=e=>{
    drag=null;
    if(moved){pos={right:e.clientX>innerWidth/2,y:(e.clientY-28)/innerHeight};settings.pos=pos;place();save()}
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)expand(false)});
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!e.composedPath().includes(host))panel.hidden=true});
  addEventListener('resize',place);place();
}
})();
