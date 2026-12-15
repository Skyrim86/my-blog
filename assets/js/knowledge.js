(() => {
  const form = document.querySelector('.kb-tools');
  if (!form) return;
  const search = form.querySelector('input');
  const [category, topic, kind] = form.querySelectorAll('select');
  const tabs = [...form.querySelectorAll('[data-field]')];
  const shelves = [...document.querySelectorAll('.kb-shelf')];
  const {normalize,results,recent}=window.kbSearch;
  const links = [...document.querySelectorAll('.kb-shelf a:not([data-cross])')];
  const visibleIds = new Set();
  const primary = new Map(links.map(link => [link.dataset.id,link]));
  const initialBranch = new URL(location.href).searchParams.get('branch');
  if (initialBranch && [...category.options].some(o => o.value === initialBranch)) category.value = initialBranch;
  const params=new URL(location.href).searchParams;
  search.value=params.get('q')||'';
  for(const [key,el] of [['topic',topic],['kind',kind]])if(params.has(key))el.value=params.get(key);
  const matches=document.querySelector('.kb-matches');
  const historyBox=document.querySelector('.kb-recent');
  let field = '';

  const modes = document.querySelector('.kb-mode');
  const graph = document.querySelector('.kb-graph');
  const map = graph.querySelector('.kb-map');
  const select = graph.querySelector('select');
  const list = document.querySelector('.kb-shelves');
  const nodes = new Map(links.map(link => [link.dataset.id, {
    link, name:link.querySelector('span').textContent, id:link.dataset.id,
    subject:link.closest('.kb-shelf').id,subjectName:link.closest('.kb-shelf').querySelector('h2').firstChild.textContent.trim(),
    derived:new Set(link.dataset.derived.split(' ').filter(Boolean)),
    before:link.dataset.need.split(' ').filter(Boolean), after:[], peers:new Set()
  }]));
  for (const node of nodes.values()) {
    for (const id of node.before) nodes.get(id).after.push(node.id);
    for (const id of node.link.dataset.related.split(' ').filter(Boolean)) {
      nodes.get(id).peers.add(node.id);
      node.peers.add(id);
    }
  }
  let focus = new URL(location.href).searchParams.get('focus');
  let graphMode = nodes.has(focus);

  function remember() {
    const url = new URL(location.href);
    if (graphMode && focus) url.searchParams.set('focus',focus);
    else url.searchParams.delete('focus');
    if(graphMode&&tracing)url.searchParams.set('path','1');else url.searchParams.delete('path');
    if(category.value)url.searchParams.set('branch',category.value);
    else url.searchParams.delete('branch');
    for(const [key,el] of [['q',search],['topic',topic],['kind',kind]]){
      if(el.value)url.searchParams.set(key,el.value);else url.searchParams.delete(key);
    }
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  function element(type,text,cls) {
    const el=document.createElement(type);
    el.className=cls;
    el.textContent=text;
    return el;
  }
  const previous=graph.querySelector('.kb-prev');
  const chain=graph.querySelector('.kb-chain');
  const route=graph.querySelector('.kb-route');
  const neighbors=graph.querySelector('.kb-neighbors');
  const trail=[];
  let tracing=params.get('path')==='1';

  function drawEdges(){
    if(graph.hidden||map.hidden)return;
    const svg=map.querySelector('svg'),center=map.querySelector('.kb-center');
    if(!center)return;
    const box=map.getBoundingClientRect();
    svg.replaceChildren();
    const a=center.getBoundingClientRect();
    const midX=(a.left+a.right)/2-box.left;
    function line(d,style){
      const p=document.createElementNS(svg.namespaceURI,'path');
      p.setAttribute('d',d);
      p.setAttribute('class',style);
      svg.append(p);
    }
    for(const layer of map.querySelectorAll('.kb-layer')){
      const before=layer.dataset.side==='before';
      const cluster=layer.querySelector('.kb-cluster');
      const cards=[...layer.querySelectorAll('button')];
      const wrapped=cards.some(card=>card.offsetTop!==cards[0].offsetTop);
      cluster.classList.toggle('kb-wrapped',wrapped);
      const group=cluster.getBoundingClientRect();
      for(const card of wrapped?[layer]:cards){
        const rect=wrapped?group:card.getBoundingClientRect();
        const x=(rect.left+rect.right)/2-box.left;
        const from=before?x:midX,to=before?midX:x;
        const y=(before?rect.bottom:a.bottom)-box.top;
        const v=(before?a.top:rect.top)-box.top-3;
        const mid=(y+v)/2;
        const style=card.dataset.proof?'kb-proof-edge':'kb-edge';
        line('M'+from+' '+y+' C'+from+' '+mid+' '+to+' '+mid+' '+to+' '+v,style);
        if(!before||wrapped||card===cards[0])line('M'+(to-4)+' '+(v-5)+' l4 5 4 -5',style);
      }
    }
  }
  function explore(id){
    if(id===focus)return;
    trail.push({focus,field,values:[search,category,topic,kind].map(el=>el.value)});
    if(trail.length>40)trail.shift();
    focus=id;
    if(!visibleIds.has(id)){
      search.value=category.value=topic.value=kind.value='';
      setField('');
    }else update();
    (tracing?chain:graph.querySelector('.kb-center')).focus({preventScroll:true});
  }
  previous.onclick=()=>{
    const last=trail.pop();
    if(!last)return;
    focus=last.focus;
    [search,category,topic,kind].forEach((el,i)=>el.value=last.values[i]);
    setField(last.field);
    (tracing?chain:graph.querySelector('.kb-center')).focus({preventScroll:true});
  };
  chain.onclick=()=>{tracing=!tracing;renderGraph()};
  function card(target,tag){
    const button=element('button','','kb-node');
    button.dataset.subject=target.subject;
    button.dataset.target=target.id;
    const meta=element('small',target.subjectName+' · '+target.link.dataset.kind,'');
    meta.dataset.short=target.subject==='cs'?'计算机':target.subjectName;
    button.append(meta,element('strong',target.name,''));
    if(tag){
      button.dataset.proof='1';
      button.append(element('span',tag,'kb-proof-tag'));
    }
    button.title=target.link.dataset.path;
    button.onclick=()=>explore(target.id);
    return button;
  }
  function layer(node,side,title,ids){
    if(!ids.length)return;
    const group=element('div','','kb-layer');
    group.dataset.side=side;
    const cluster=element('div','','kb-cluster');
    for(const id of ids){
      const other=nodes.get(id);
      const tag=side==='before'?(node.derived.has(id)?'推导依据':''):(other.derived.has(node.id)?'可推出':'');
      cluster.append(card(other,tag));
    }
    group.append(element('span',title,'kb-label'),cluster);
    map.append(group);
  }
  function buildRoute(node){
    const visited=new Set(),ordered=[];
    function visit(n){
      if(visited.has(n.id))return;
      visited.add(n.id);
      n.before.forEach(id=>visit(nodes.get(id)));
      ordered.push(n);
    }
    visit(node);
    route.replaceChildren(element('p',ordered.length===1?'暂无已记录的先修知识':'按先修顺序查阅 · 共 '+ordered.length+' 项，已合并重复的先修知识',''));
    const steps=document.createElement('ol');
    for(const n of ordered){
      const step=document.createElement('li');
      const link=element('a',n.name,'');
      link.href=n.link.href;
      link.dataset.concept='';
      const info=element('div','','');
      info.append(link,element('small',n.subjectName+' · '+n.link.dataset.path,''));
      if(n.before.length)info.append(element('small',n.before.map(id=>(n.derived.has(id)?'依据 ':'先修 ')+nodes.get(id).name).join('、'),''));
      step.append(info);
      if(n===node)step.append(element('span','当前','kb-badge'));
      else{
        const go=element('button','定位','');
        go.setAttribute('aria-label','定位到'+n.name);
        go.onclick=()=>explore(n.id);
        step.append(go);
      }
      steps.append(step);
    }
    route.append(steps);
  }
  const overview=graph.querySelector('.kb-overview');
  const viewport=overview.querySelector('.kb-scroll');
  let overviewKey;
  function drawOverview(){
    if(!overview.open || graph.hidden)return;
    const key=JSON.stringify([...visibleIds]);
    if(key===overviewKey)return;
    overviewKey=key;
    const depth=new Map(), counts=[], points=new Map();
    // The note validator rejects prerequisite cycles. Only draw recorded edges.
    function level(id){
      if(!depth.has(id)){
        let col=0;
        for(const pre of nodes.get(id).before){
          if(visibleIds.has(pre))col=Math.max(col,level(pre)+1);
        }
        depth.set(id,col);
      }
      return depth.get(id);
    }
    const chart=element('div','','kb-chart');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    chart.append(svg);
    for(const id of visibleIds){
      const col=level(id), row=counts[col]||0;
      counts[col]=row+1;
      const x=24+col*230, y=12+row*68;
      points.set(id,{x,y:y+24});
      const node=nodes.get(id);
      const btn=element('button',node.name,'');
      btn.title=node.name+' · '+node.link.dataset.path;
      btn.style.left=x+'px';
      btn.style.top=y+'px';
      btn.onclick=()=>{
        overview.open=false;
        tracing=false;
        focus=id;
        trail.length=0;
        renderGraph();
        map.querySelector('.kb-center').focus();
      };
      chart.append(btn);
    }
    chart.style.width=(counts.length*230)+'px';
    chart.style.height=(Math.max(...counts)*68+12)+'px';
    for(const [id,p] of points){
      function connect(target,peer){
        const q=points.get(target);
        if(!q)return;
        const edge=document.createElementNS(svg.namespaceURI,'path');
        const same=q.x===p.x;
        const x=p.x+(same?0:174), bend=same?x-26:(x+q.x)/2;
        edge.setAttribute('d',`M${x},${p.y} C${bend},${p.y} ${bend},${q.y} ${q.x},${q.y}`);
        if(peer)edge.setAttribute('stroke-dasharray','4 4');
        svg.append(edge);
      }
      const n=nodes.get(id);
      for(const target of n.after)connect(target,false);
      for(const target of n.peers)if(id<target)connect(target,true);
    }
    viewport.replaceChildren(chart);
  }
  overview.ontoggle=drawOverview;

  function renderGraph(){
    list.hidden=graphMode||!!search.value.trim();
    for(const btn of modes.children)btn.setAttribute('aria-pressed',String(graphMode===(btn.dataset.view==='graph')));
    const visible=[...nodes.values()].filter(n=>visibleIds.has(n.id));
    graph.hidden=!graphMode||!visible.length;
    if(graph.hidden){remember();return}
    drawOverview();
    if(!visibleIds.has(focus)){
      const q=normalize(search.value.trim());
      focus=(visible.find(n=>normalize(n.name)===q)||visible.reduce((best,n)=>n.before.length+n.after.length+n.peers.size>best.before.length+best.after.length+best.peers.size?n:best)||visible[0]).id;
    }
    const node=nodes.get(focus);
    remember();
    select.replaceChildren(...visible.map(n=>new Option(n.name,n.id,false,n.id===focus)));
    graph.querySelector('.kb-focus a').href=node.link.href;
    previous.hidden=!trail.length;
    previous.title=trail.length?'返回'+nodes.get(trail.at(-1).focus).name:'';
    chain.setAttribute('aria-pressed',String(tracing));
    chain.textContent=tracing?'查看图谱':'学习路径';
    route.hidden=!tracing;
    map.hidden=tracing;
    if(tracing)buildRoute(node);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    map.replaceChildren(svg);
    layer(node,'before','先修知识',node.before);
    const center=element('a',node.name,'kb-center');
    center.href=node.link.href;
    center.dataset.concept='';
    center.prepend(element('small',[...new Set([node.subjectName,node.link.closest('[data-branch]').dataset.branch,node.link.dataset.kind])].join(' · '),''));
    map.append(center);
    layer(node,'after','后续应用',node.after);
    neighbors.replaceChildren();
    if(node.peers.size){
      const row=element('div','','kb-peers');
      row.append(element('span','相关概念',''));
      for(const id of node.peers){
        const other=nodes.get(id);
        const b=element('button',other.name+(other.subject!==node.subject?' · '+other.subjectName:''),'');
        b.onclick=()=>explore(id);
        row.append(b);
      }
      neighbors.append(row);
    }
    if(node.link.dataset.branches){
      const row=element('div','','kb-peers');
      row.append(element('span','交叉索引',''));
      for(const branch of node.link.dataset.branches.split(' ')){
        const b=element('button',branch+' ↗','');
        b.onclick=()=>{
          graphMode=false;
          search.value=topic.value=kind.value='';
          category.value=branch;
          setField('');
        };
        row.append(b);
      }
      neighbors.append(row);
    }
    if(!node.after.length&&!node.before.length&&!node.peers.size)
      neighbors.append(element('p','暂未记录关联知识，可直接打开词条查阅。',''));
    requestAnimationFrame(drawEdges);
  }
  for(const button of modes.children)button.onclick=()=>{graphMode=button.dataset.view==='graph';update()};
  select.onchange=()=>explore(select.value);
  modes.hidden=false;
  if(window.ResizeObserver)new ResizeObserver(drawEdges).observe(map);
  else window.addEventListener('resize',drawEdges);

  function update() {
    const tokens = normalize(search.value).split(/\s+/).filter(Boolean);
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.field === field)));
    for (const group of category.querySelectorAll('optgroup')) {
      group.hidden = !!field && group.dataset.subject !== field;
      group.disabled = group.hidden;
      if (group.hidden && group.querySelector('option:checked')) category.value = '';
    }
    visibleIds.clear();
    const available = new Set();
    for (const section of document.querySelectorAll('.kb-shelf [data-branch]')) {
      const include = (!field || field === section.closest('.kb-shelf').id) &&
        (!category.value || category.value === section.dataset.branch);
      section.hidden = !include;
      if (include) for (const part of section.querySelectorAll('[data-topic]')) {
        if (category.value || field || part.querySelector('a:not([data-cross])')) available.add(part.dataset.topic);
      }
    }
    for (const option of topic.options) option.hidden = !!option.value && !available.has(option.value);
    if (!available.has(topic.value)) topic.value = '';
    for (const shelf of shelves) {
      for (const section of shelf.querySelectorAll('[data-branch]:not([hidden])')) {
        for (const part of section.querySelectorAll('[data-topic]')) {
          for (const link of part.querySelectorAll('a')) {
            const terms = normalize(link.dataset.terms);
            const main = primary.get(link.dataset.id);
            const preferMain = !category.value && (!field || main.closest('.kb-shelf').id === field);
            link.hidden = visibleIds.has(link.dataset.id) || (link !== main && preferMain) ||
              (topic.value && topic.value !== part.dataset.topic) ||
              (kind.value && kind.value !== link.dataset.kind) ||
              !tokens.every(token => terms.includes(token));
            if (!link.hidden) visibleIds.add(link.dataset.id);
          }
          part.hidden = !part.querySelector('a:not([hidden])');
        }
        section.hidden = !section.querySelector('[data-topic]:not([hidden])');
      }
      shelf.hidden = !shelf.querySelector('[data-branch]:not([hidden])');
    }
    const count = visibleIds.size;
    for(const shelf of shelves)shelf.querySelector('h2 small').textContent=shelf.querySelectorAll('[data-branch]:not([hidden]) a:not([hidden])').length;
    matches.hidden=graphMode||!tokens.length||!count;
    if(!matches.hidden)results(matches,[...visibleIds].map(id=>primary.get(id)),search.value);
    recent(historyBox,links,graphMode||!!tokens.length||!!field||!!category.value||!!topic.value||!!kind.value);
    renderGraph();
    form.querySelector('output').textContent = count + ' / ' + links.length;
    form.querySelector('p').hidden = count > 0;
  }

  function selectField(key) {
    field = tabs.some(tab => tab.dataset.field === key) ? key : '';
    update();
  }
  function setField(key) {
    history.replaceState(null, '', location.pathname + location.search + (key ? '#' + key : ''));
    selectField(key);
  }
  tabs.forEach(tab => tab.addEventListener('click', () => setField(tab.dataset.field)));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!matches.hidden)matches.querySelector('a')?.click();
  });
  document.addEventListener('kb-recent',()=>recent(historyBox,links,graphMode||!!search.value.trim()||!!field||!!category.value||!!topic.value||!!kind.value));
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||
      e.target.closest('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();search.focus();search.select();
  });
  form.addEventListener('reset', () => requestAnimationFrame(() => setField('')));
  search.addEventListener('input', update);
  form.addEventListener('change', update);
  window.addEventListener('hashchange', () => selectField(location.hash.slice(1)));
  window.addEventListener('pageshow', update);
  selectField(location.hash.slice(1));
  form.hidden = false;
})();
