(() => {
  const page=document.querySelector('.catalog-page');
  if(!page)return;
  const find=s=>page.querySelector(s);
  const tabs=[...page.querySelectorAll('[data-discipline]')];
  const sections=[...page.querySelectorAll('.catalog-section')];
  const search=find('[type=search]'),start=find('[type=checkbox]');
  const cross=find('.catalog-cross'),panel=find('.course-route');
  const back=find('.route-back'),returnToList=find('.route-list');
  const split=s=>s.split(' ').filter(Boolean);
  const norm=s=>s.toLowerCase().normalize('NFKC').trim();
  const courses=new Map();
  for(const row of page.querySelectorAll('.course-row')){
    const {key,branch,also,needs,intro,english,prep}=row.dataset;
    const section=row.closest('.catalog-section');
    const name=row.querySelector('strong').textContent;
    const others=split(also);
    const terms=norm([name,row.querySelector('small').textContent,english,branch,section.dataset.subject,
      ...sections.filter(x=>others.includes(x.id)).map(x=>x.dataset.subject)].join(' '));
    courses.set(key,{row,key,branch,name,others,needs:split(needs),intro,prep,section,terms,next:[]});
    row.querySelector('button').hidden=false;
  }
  for(const c of courses.values())for(const id of c.needs)courses.get(id).next.push(c.key);
  const trail=[];
  let current,subject='';
  const visible=()=>[...page.querySelectorAll('.course-row:not([hidden])')].filter(el=>!el.closest('[hidden]'));
  function routeLinks(selector,ids){
    const block=find(selector),box=block.querySelector('div,ol');
    block.hidden=!ids.length;
    box.replaceChildren();
    for(const id of ids){
      const btn=document.createElement('button');
      btn.textContent=courses.get(id).name;
      btn.type='button';btn.onclick=()=>choose(id);
      if(box.tagName==='OL'){
        const li=document.createElement('li');li.append(btn);box.append(li);
      }else box.append(btn);
    }
  }
  function show(id){
    const c=courses.get(id);

    current=id;
    if(!c)return;
    back.hidden=!trail.length;
    find('.route-meta').textContent=c.section.dataset.subject+' / '+c.branch;
    panel.querySelector('h2').textContent=c.name;
    find('.route-description').textContent=c.intro;
    find('.route-go').href=c.row.querySelector('a').href;
    find('.route-prep').hidden=!c.prep;
    find('.route-prep').textContent=c.prep;
    find('.route-open').hidden=!!(c.needs.length||c.prep);
    routeLinks('.route-before',c.needs);
    routeLinks('.route-after',c.next);
    const path=new Set();
    function visit(key){
      if(path.has(key))return;
      courses.get(key).needs.forEach(visit);
      path.add(key);
    }
    visit(id);
    routeLinks('.route-path',path.size>1?[...path]:[]);
    panel.scrollTop=0;
  }
  function choose(id,remember=true){
    if(remember&&current&&current!==id)trail.push(current);
    show(id);
    if(!panel.open)panel.showModal();
    returnToList.focus({preventScroll:true});
  }
  function filter(){
    const words=norm(search.value).split(/\s+/).filter(Boolean);
    const extras=cross.querySelector('.course-list');
    extras.replaceChildren();
    for(const c of courses.values()){
      const match=(!start.checked||(!c.needs.length&&!c.prep))&&words.every(w=>c.terms.includes(w));
      c.row.hidden=!match||!!subject&&c.section.id!==subject;
      if(match&&subject&&c.others.includes(subject)){
        const copy=c.row.cloneNode(true);copy.hidden=false;copy.removeAttribute('id');
        copy.querySelector('small').textContent=c.section.dataset.subject+' · '+c.branch;
        extras.append(copy);
      }
    }
    cross.hidden=!extras.childElementCount;
    for(const s of sections){
      for(const group of s.querySelectorAll('.course-branch'))group.hidden=!group.querySelector('.course-row:not([hidden])');
      s.hidden=!s.querySelector('.course-branch:not([hidden])');
    }
    const rows=visible();
    find('.catalog-empty').hidden=!!rows.length;
    const count=find('output');
    const extra=extras.childElementCount;
    const total=subject?sections.find(s=>s.id===subject).querySelectorAll('.course-row').length:courses.size;
    count.textContent=!words.length&&!start.checked&&!extra?'':(rows.length-extra)+' / '+total+(extra?'  + '+extra+' '+count.dataset.cross:'');
    trail.length=0;
  }
  function activate(key){
    subject=tabs.some(t=>t.dataset.discipline===key)?key:'';
    for(const tab of tabs)tab.setAttribute('aria-current',String(subject===tab.dataset.discipline));
    filter();
  }
  function restore(){
    const hash=location.hash.slice(1);
    const key=!sections.some(s=>s.id===hash)&&['modern-ai','machine-learning'].includes(hash)?'artificial-intelligence':hash;
    activate(key);
  }
  for(const tab of tabs){
    tab.hidden=false;
    tab.onclick=e=>{
      if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
      e.preventDefault();
      history.replaceState(history.state,'',tab.href);
      activate(tab.dataset.discipline);
    };
  }
  find('.catalog-panels').addEventListener('click',e=>{
    const row=e.target.closest('.course-row');
    if(row&&e.target.closest('button'))choose(row.dataset.key);
  });
  back.onclick=()=>{if(trail.length)choose(trail.pop(),false)};
  returnToList.onclick=()=>panel.close();
  panel.addEventListener('close',()=>{
    trail.length=0;
    current=undefined;
    find('.route-path').open=false;
  });
  panel.onclick=e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
  };
  find('.catalog-empty button').onclick=()=>{
    search.value='';start.checked=false;history.replaceState(history.state,'',tabs[0].href);
    activate('');search.focus();
  };
  search.oninput=filter;start.onchange=filter;
  find('.catalog-filter').hidden=false;
  window.addEventListener('hashchange',restore);
  window.addEventListener('pageshow',restore);
  restore();
})();
