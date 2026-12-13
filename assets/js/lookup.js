(() => {
  const embedded = new Map();
  const names = new Map();
  function register(name, link) {
    if (!name) return;
    if (!names.has(name)) names.set(name, link);
    else if (names.get(name)?.href !== link.href) names.set(name, null);
  }
  for (const template of document.querySelectorAll('template[data-reader-term]')) {
    const link = document.createElement('a');
    link.href = template.dataset.url;
    link.dataset.concept = '';
    link.title = template.dataset.kind;
    embedded.set(link.href, template);
    for (const name of JSON.parse(template.dataset.readerTerm)) register(name, link);
  }
  // Explicit lecture links also supply the author's aliases.
  for (const link of document.querySelectorAll('.lesson-links a[data-concept]')) {
    for (const name of link.dataset.alias.split(' ').filter(x => /[一-龥]/.test(x))) register(name,link);
    names.set(link.textContent,link);
  }
  const candidates = [...names].filter(([,link]) => link);
  const seen = new Set();
  for (const body of document.querySelectorAll('.reader-content,.reader-book-overview')) {
    if (!candidates.length) break;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (el.closest('p,li,h2,h3,h4,dd') && !el.closest('a,button,pre,code,math,svg,.katex,blockquote,figcaption,script,style,summary,.lr-task,.lr-lab,.reader-book-document,.reader-book-solutions,.reader-lesson-solution')) nodes.push(walker.currentNode);
    }
    for (const node of nodes) {
      if (!candidates.some(([,link]) => !seen.has(link.href))) break;
      let current = node;
      let start = 0;
      while (start < current.length) {
        let match;
        for (const [name,link] of candidates) {
          let pos = current.data.indexOf(name, start);
          while (pos >= 0 && (
            (/^[a-z0-9]/i.test(name) && /[a-z0-9]/i.test(current.data.charAt(pos-1))) ||
            (/[a-z0-9]$/i.test(name) && /[a-z0-9]/i.test(current.data.charAt(pos+name.length)))
          )) pos = current.data.indexOf(name, pos+1);
          if (pos >= 0 && (!match || pos < match.pos || (pos === match.pos && name.length > match.name.length))) match={pos,name,link};
        }
        if (!match) break;
        const {link,pos,name}=match;
        if (seen.has(link.href)) {
          start = pos + name.length;
          continue;
        }
        const mark=link.cloneNode(false);
        mark.removeAttribute('id');
        mark.className='concept-inline';
        mark.setAttribute('aria-haspopup','dialog');
        mark.textContent=name;
        const hit=current.splitText(pos);
        current=hit.splitText(name.length);
        start = 0;
        hit.replaceWith(mark);
        seen.add(link.href);
      }
    }
  }

  const normalize=text=>text.normalize('NFKC').toLowerCase().replaceAll('\\mid','|').replaceAll('$','').replace(/\s*\|\s*/g,'|');
  const historyKey='study.recent.v1';
  function readRecent(){
    try{
      const values=JSON.parse(localStorage.getItem(historyKey));
      return Array.isArray(values)?values.slice(0,6):[];
    }catch{return []}
  }
  function saveRecent(url){
    const path=new URL(url,location.href).pathname;
    try{localStorage.setItem(historyKey,JSON.stringify([path,...readRecent().filter(p=>p!==path)].slice(0,6)))}catch{}
  }
  function node(tag,text,cls){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    el.textContent=text;
    return el;
  }
  function recent(box,links,hide=false){
    const latest=readRecent().map(path=>links.find(a=>a.pathname===path)).filter(Boolean);
    box.hidden=hide||!latest.length;
    if(box.hidden)return;
    box.replaceChildren(node('span','最近查阅'));
    for(const item of latest){
      const a=node('a',item.dataset.name);
      a.href=item.href;a.dataset.concept='';
      box.append(a);
    }
    const clear=node('button','清空');
    clear.type='button';
    clear.onclick=()=>{try{localStorage.removeItem(historyKey)}catch{}box.hidden=true};
    box.append(clear);
  }
  function results(box,links,query){
    const q=normalize(query.trim());
    const words=q.split(/\s+/).filter(Boolean);
    const ranked=[];
    for(const link of links){
      const d=link.dataset;
      if(!words.every(w=>normalize(d.terms).includes(w)))continue;
      const title=normalize(d.name),alias=normalize(d.alias);
      const rank=!q?0:title===q?6:alias===q?5:title.startsWith(q)?4:title.includes(q)?3:alias.includes(q)?2:1;
      ranked.push({link,rank});
    }
    ranked.sort((a,b)=>b.rank-a.rank);
    box.replaceChildren();
    if(!ranked.length)box.append(node('p','没有匹配的知识点，试试别名或更短的关键词。'));
    for(const {link,rank} of ranked){
      const d=link.dataset;
      const item=node('a','','kb-result');
      item.href=link.href;item.dataset.concept='';
      const tag=node('small',d.kind,'kb-badge');
      tag.dataset.kind=d.kind;
      item.append(node('strong',d.name),tag);
      let hint=d.path;
      if(d.course)hint+=' · '+d.course;
      if(rank===2||rank===5)hint+=' · '+d.alias;
      if(rank===1){
        const word=words.find(w=>!normalize(hint).includes(w));
        const raw=d.terms.replace(/\s+/g,' ');
        const i=word?raw.toLowerCase().indexOf(word):-1;
        if(i>=0)hint+=' · …'+raw.slice(Math.max(0,i-9),i+word.length+18)+'…';
      }
      item.append(node('span',hint));
      box.append(item);
    }
  }
  window.kbSearch={normalize,results,recent};
  function tools(body,url){
    const details=[...body.querySelectorAll('details')];
    const bar=node('div','','kb-actions');
    if(details.length){
      const expand=node('button','展开全部');
      const refresh=()=>{expand.textContent=details.every(d=>d.open)?'收起全部':'展开全部'};
      details.forEach(d=>d.addEventListener('toggle',refresh));
      expand.onclick=()=>{
        const open=!details.every(d=>d.open);
        details.forEach(d=>{d.open=open});
      };
      bar.append(expand);
    }
    if(navigator.clipboard){
      const copy=node('button','复制词条链接');
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(url);copy.textContent='已复制'}
        catch{copy.textContent='未复制，请使用独立页面'}
        setTimeout(()=>{copy.textContent='复制词条链接'},2000);
      };
      bar.append(copy);
    }
    if(bar.children.length)body.querySelector('.concept-rule').after(bar);
  }
  const standalone=document.querySelector('main .concept-body');
  if(standalone){saveRecent(location.href);tools(standalone,location.href)}
  if(!window.HTMLDialogElement)return;
  const dialog=document.createElement('dialog');
  dialog.className='concept-dialog';
  dialog.setAttribute('aria-label','知识速查');
  dialog.innerHTML='<header><button type="button" hidden>← 返回</button><button type="button">查找</button><a>独立页面 ↗</a><button type="button" aria-label="关闭">×</button></header><div aria-live="polite"></div>';
  document.body.append(dialog);
  const [back,find,close]=dialog.querySelectorAll('button');
  const view=dialog.lastElementChild;
  const full=dialog.querySelector('a');
  const stack=[],cache=new Map();
  const library=document.querySelector('.kb-quick')?.href||document.querySelector('template[data-reader-term]')?.dataset.library||location.href;
  let catalog,seq=0;
  async function read(url){
    const response=await fetch(url);
    if(!response.ok)throw Error();
    return new DOMParser().parseFromString(await response.text(),'text/html');
  }
  async function show(frame){
    const request=++seq;
    full.href=frame.url||library;
    full.textContent=frame.url?'独立页面 ↗':'知识库 ↗';
    back.hidden=stack.length<2;
    find.hidden=!frame.url;
    view.textContent='正在读取…';
    if(!dialog.open)dialog.showModal();
    try{
      if(!frame.content&&frame.url){
        if(!cache.has(frame.url)){
          const body=(embedded.get(frame.url)?.content || await read(frame.url)).querySelector('.concept-body');
          if(!body)throw Error();
          cache.set(frame.url,body);
        }
        frame.content=cache.get(frame.url).cloneNode(true);
        tools(frame.content,frame.url);
      }else if(!frame.content){
        if(!catalog){
          const doc=document.querySelector('.kb-shelves')?document:await read(library);
          catalog=[...doc.querySelectorAll('.kb-shelf a:not([data-cross])')];
        }
        const panel=node('section','','kb-finder');
        const input=node('input','');
        input.type='search';input.placeholder='查名称、别名、公式或证明';
        input.setAttribute('aria-label','搜索全库');
        const latest=node('div','','kb-recent'),list=node('div','','kb-matches');
        input.value=frame.query||'';
        const refresh=()=>{
          recent(latest,catalog,!!input.value.trim());
          results(list,catalog,input.value);
          dialog.scrollTop=0;
        };
        input.oninput=refresh;
        input.onkeydown=e=>{
          if(e.key==='Enter'&&!e.isComposing){e.preventDefault();list.querySelector('a')?.click()}
        };
        panel.append(input,latest,list);refresh();
        frame.content=panel;
      }
      if(request!==seq)return;
      if(frame.url && !document.querySelector('.reader-content'))saveRecent(frame.url);
      view.replaceChildren(frame.content);
      dialog.scrollTop=frame.scroll||0;
      (frame.focus||frame.content.querySelector('input[type=search]')||close).focus({preventScroll:true});
    }catch{
      if(request===seq)view.textContent='暂时无法加载，请使用右上角链接打开页面。';
    }
  }
  function push(frame){
    const prev=stack.at(-1);
    if(prev){
      prev.scroll=dialog.scrollTop;
      prev.focus=prev.content?.contains(document.activeElement)?document.activeElement:null;
    }
    stack.push(frame);
    show(frame);
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-concept],a.kb-quick');
    if(!link||event.defaultPrevented||event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    push(link.matches('.kb-quick')?{}:{url:link.href});
  });
  document.addEventListener('keydown',event=>{
    if(dialog.open||document.querySelector('#readerSearch:not([hidden])')||event.key!=='k'||!event.altKey||event.ctrlKey||event.metaKey||
        !document.querySelector('.kb-quick')||event.target.closest('input,textarea,select,[contenteditable]'))return;
    event.preventDefault();
    push({query:String(window.getSelection()).trim().slice(0,80)});
  });
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();dialog.close()}
  });
  find.onclick=()=>push({});
  close.onclick=()=>dialog.close();
  back.onclick=()=>{if(stack.length>1){stack.pop();show(stack.at(-1))}};
  dialog.addEventListener('close',()=>{
    stack.length=0;seq++;view.replaceChildren();
    document.dispatchEvent(new Event('kb-recent'));
  });
  dialog.onclick=e=>{
    if(e.target.closest('.concept-source'))dialog.close();
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
})();
