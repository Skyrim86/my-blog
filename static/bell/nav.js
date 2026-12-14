(()=> {
const h=document.getElementById('room-head')
const s=h.attachShadow({mode:'open'})
const base=h.dataset.base
// Minimal layout while the shared navigation stylesheet is loading.
s.innerHTML=`<style>
*{box-sizing:border-box}.room{--ink:#192f54;--accent:#35578a;--muted:#536783;--bg:#f7f9fd;--line:#c7d2e2;--glass:#ffffff80;--inv:#fff;--stone:#6495ca;--paper:#eef4fc;--serif:Georgia,"Songti SC",SimSun,serif;margin:0;color:var(--ink);background:var(--bg);font:16px/1.65 "Microsoft YaHei",sans-serif;transition:background .5s,color .4s}.room.dark{--ink:#fff1df;--accent:#f2c48d;--muted:#c8bebe;--line:#51404a;--glass:#16132280;--bg:#161520;--paper:#211c29;--inv:#251828;--stone:#c42b52;color-scheme:dark}
a,button{color:inherit;font:inherit;text-decoration:none}button{background:none;border:0;padding:0;cursor:pointer}a:hover,button:hover{color:var(--accent)}header,nav,nav a,.brand,.toggle{display:flex;align-items:center}header{padding:0 4%;gap:2vw;border-bottom:1px solid var(--line);justify-content:space-between;background:var(--bg);position:relative;z-index:1}.brand{font:22px var(--serif);letter-spacing:.045em;gap:9px}.brand svg{width:40px;height:52px;color:var(--accent)}.dark .bell,.room:not(.dark) .rose{display:none}nav{gap:clamp(12px,1.55vw,32px);white-space:nowrap;font-size:clamp(14px,1.08vw,18px)}nav a{gap:5px;height:72px;position:relative}nav svg{width:1.12em;height:1.12em}nav a:after{content:"";position:absolute;bottom:12px;left:50%;right:50%;height:1px;background:var(--accent);transition:.25s}nav a:hover:after,nav [aria-current]:after{left:4%;right:4%}nav [aria-current]{color:var(--accent);font-weight:bold}
.toggle{position:relative;gap:0;border:1px solid var(--line);border-radius:24px;background:var(--paper);padding:3px;color:var(--muted);flex:none}.toggle i{width:32px;height:30px;display:grid;place-items:center;position:relative}.toggle svg{width:18px;height:18px;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;fill:none;stroke-width:1.6}.toggle:before{content:"";position:absolute;width:32px;height:30px;background:var(--accent);border-radius:50%;transition:.45s}.dark .toggle:before{transform:translateX(100%)}.dark .toggle i:last-child,.room:not(.dark) .toggle i:first-child{color:var(--inv)}
.room{--serif:"Noto Serif SC","Source Han Serif SC","Songti SC",STZhongsong,SimSun,serif;--ink:#172e50;--accent:#325684;--edge:#7c96ba;--sheet:rgba(250,252,255,.94);--jewel:#3a6eb9;--lit:#b9edff;--shade:#28437b;--line:#ccd7e6;--bg:#f8fafd;--paper:#eef3fa;--muted:#546682}
.room.dark{--ink:#f9ebda;--accent:#f2ce9a;--edge:#b89565;--sheet:rgba(23,20,30,.95);--jewel:#c22554;--lit:#ffafa4;--shade:#650e33;--bg:#14131d;--paper:#211c28;--line:#4c3e46;--muted:#cbbebd}
header{background:linear-gradient(105deg,var(--paper),var(--sheet) 31% 72%,var(--paper));border-bottom:1px solid var(--line);box-shadow:0 2px 14px #111a3010;gap:1.2vw;padding:0 3.7%}
.brand{font:normal 25px Georgia,serif;letter-spacing:.065em;gap:9px}.brand svg{height:50px;width:39px;filter:drop-shadow(0 2px 2px #233c581c)}
nav{gap:clamp(13px,1.68vw,32px);font-size:clamp(14px,1.08vw,18px)}nav a{height:74px;gap:6px;letter-spacing:.025em;font-weight:400}
nav svg{height:1.12em;width:1.12em;display:block;stroke-width:1.55;color:var(--accent);transition:transform .22s}
nav a:hover svg{transform:translateY(-2px)}nav a:after{bottom:11px;background:linear-gradient(90deg,transparent,var(--edge) 28% 72%,transparent)}nav [aria-current]{font-weight:500}
nav [aria-current]:before{background:linear-gradient(140deg,#ffffffe6,transparent 48%),conic-gradient(from 45deg,var(--lit),var(--jewel) 12%,var(--shade) 24%,var(--jewel) 25%,var(--lit) 49%,#fff 50%,var(--jewel) 64%,var(--shade) 75%,var(--jewel) 92%,var(--lit));border:1px solid var(--edge);outline:1px solid var(--edge);outline-offset:2px;box-shadow:0 1px 5px #18245526,inset 0 0 2px white;transform:rotate(45deg)}
nav [aria-current]:before{content:'';position:absolute;bottom:8px;left:calc(50% - 3.5px);width:7px;height:7px;z-index:1;outline:0}
.toggle{border-color:var(--line);background:linear-gradient(180deg,#36426015,#fff2),var(--paper);box-shadow:inset 0 1px 4px #0001}.toggle:before{background:linear-gradient(155deg,#779cc8,#355c94 55%,#273e65);box-shadow:0 1px 4px #11294a42,inset 0 1px 2px #fffb}.dark .toggle:before{background:linear-gradient(145deg,#ffeecf,#e6b87d);box-shadow:0 0 8px #e99c533b}

@media(max-width:940px){
 header{flex-wrap:wrap;gap:0}
 nav{order:3;width:100%;justify-content:space-between}
}
@media(max-width:740px){
 nav{display:grid}
 nav a{justify-content:center}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}nav svg{transition:none}}
</style><div class="room">`+
`<header><a class="brand" href="./"><svg viewBox="0 0 48 58" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="ice" x2="1" y2="1"><stop stop-color="#fcffff"/><stop offset=".5" stop-color="#93baf4"/><stop offset="1" stop-color="white"/></linearGradient></defs><path d="M24 2Q19 9 7 17L3 25Q16 41 24 46Q38 35 45 25L41 17Q30 10 24 2ZM24 46l-3 5 3 5 3-5z"/><g class="bell"><path d="M24 3V14M24 31V40"/><path fill="url(#ice)" d="M13 31C17 26 12 15 24 14C36 15 31 26 35 31Q24 34 13 31Z"/><path d="M18 29q1-5 9-10M20 25l6-1M22 30l5-3M9 28l-4-1M39 28l4-1"/></g><g class="rose"><path fill="#851d3e" d="M24 14Q36 10 35 21Q42 31 24 36Q8 32 13 22Q11 12 24 14Z"/><path d="M13 21Q21 18 28 29L35 20Q23 16 21 23M24 14Q30 16 30 20M16 31Q16 24 24 24M24 36v9"/></g></svg>Skyrim</a>
<nav aria-label="主导航">
<a href="./"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 11 12 2l10 9M5 10v11h14V10M12 10l2.5 3.5L12 17l-2.5-3.5Z"/></svg>首页</a>
<a href="courses/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14M5 9q2-.6 4 .3M15 9.3q2-.9 4-.3"/></svg>课程</a>
<a href="library/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h4v16H3zM3 8h4M10 3v17M10 16h2M14 5l4-1 4 15-4 1zM17 16l4-1"/></svg>知识库</a>
<a href="notes/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h14v18H6q-2 0-2-2V5q0-2 2-2M8 3v18M12 3v8l2.5-2 2.5 2V3"/></svg>笔记</a>
<a href="projects/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V6q0-2 2-2h5l2.5 3H20q1 0 1 1M2 20l3-9h17l-3 9z"/></svg>工坊</a>
<a href="search/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM15.5 15.5 22 22"/></svg>搜索<kbd aria-hidden="true">/</kbd></a>
<button type="button" class="nav-more" popovertarget="nav-secondary">更多</button>
<div id="nav-secondary" popover="auto"><a href="posts/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21 16 8M6 18l1-8 6-6a5 5 0 0 1 7 7l-3 3h-4l1 2-2 2H6ZM15 21h6"/></svg>手记</a>
<a href="collection/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9l5-6h10l5 6-10 12zM2 9h20M7 9l5 12 5-12-5-6z"/></svg>收藏馆</a>
<a href="tags/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h8l10 10-8 8L3 11zM9 7.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0"/></svg>标签索引</a>
<a href="about/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM3 21c0-9.5 18-9.5 18 0"/></svg>关于</a>
</div></nav><button class="toggle" aria-label="切换夜间主题"><i><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg></i><i><svg viewBox="0 0 24 24"><path d="M20 15A9 9 0 019 3a9 9 0 1011 12Z"/></svg></i></button></header>`.replaceAll('href="','href="'+base)+'</div>'
const skin=document.createElement('link')
skin.rel='stylesheet'
skin.href=base+'bell/navigation.css'
s.append(skin)
const slug=h.dataset.slug
for(const a of s.querySelectorAll('nav a')){
 if(slug&&a.href.includes('/'+slug+'/'))a.setAttribute('aria-current','page')
}
function sync(){
 const dark=document.documentElement.dataset.theme==='dark'
 s.querySelector('.room').classList.toggle('dark',dark)
 s.querySelector('.toggle').setAttribute('aria-label',dark?'切换日间主题':'切换夜间主题')
}
sync()
new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
s.querySelector('.toggle').onclick=()=>document.querySelector('#theme-toggle').click()
})()
