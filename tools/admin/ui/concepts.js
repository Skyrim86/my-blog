(() => {
  const get=id=>document.getElementById('concept-'+id);
  const form=get('edit'),fields=form.elements;
  const names=['title','id','subject','branch','topic','kind','lecture','keywords','body','example','reason'];
  let data,selected,dirty=false,busy=false;
  const state=text=>get('state').textContent=text;
  function list(){
    const q=get('query').value.trim().toLowerCase();
    get('list').replaceChildren();
    for(const item of data.items){
      if(![item.title,item.id,item.keywords,item.branch,item.topic,item.kind,...item.cross].join(' ').toLowerCase().includes(q))continue;
      const b=document.createElement('button');
      b.textContent=item.title;
      b.classList.toggle('active',item.id===selected);
      const meta=document.createElement('small');
      meta.textContent=item.branch+' · '+item.topic;
      b.append(meta);
      b.onclick=()=>edit(item);
      get('list').append(b);
    }
  }
  function refreshCross(){
    const checked=[...get('cross').querySelectorAll(':checked')].map(el=>el.value);
    get('extra').querySelector('span').textContent=checked.join('、');
    return checked;
  }
  function topics(cross){
    get('topics').replaceChildren(...[...new Set(data.items.filter(x=>x.branch===fields.branch.value).map(x=>x.topic))].map(x=>new Option(x)));
    get('cross').replaceChildren();
    for(const subject of data.schema.subjects){
      const group=document.createElement('fieldset'),title=document.createElement('legend');
      title.textContent=subject.name;group.append(title);
      for(const branch of subject.branches){
        if(branch===fields.branch.value)continue;
        const box=document.createElement('input'),label=document.createElement('label');
        box.type='checkbox';box.value=branch;box.checked=cross.includes(branch);
        box.onchange=refreshCross;
        label.append(box,branch);group.append(label);
      }
      get('cross').append(group);
    }
    refreshCross();
  }
  function branches(value){
    const subject=data.schema.subjects.find(x=>x.key===fields.subject.value);
    fields.branch.replaceChildren(...subject.branches.map(x=>new Option(x,x,false,x===value)));
  }
  function preview(){
    const p=store.state?.preview;
    if(!p?.ready||store.tab!=='concepts')return;
    const url='http://127.0.0.1:'+p.port+store.state.basePath+'library/'+(selected?selected+'/':'');
    $('preview-open').href=url;
    $('preview-frame').src=url;
  }
  function show(item){
    if(item){edit(item);return}
    selected=undefined;
    get('empty').hidden=false;
    form.closest('.concept-grid').hidden=true;
    form.hidden=true;
    preview();
  }
  function edit(item){
    if(busy||dirty&&!confirm('放弃当前未保存的修改？'))return;
    selected=item?.id;
    get('empty').hidden=true;
    form.closest('.concept-grid').hidden=false;
    form.hidden=false;
    for(const name of names)fields.namedItem(name).value=item?.[name]??({subject:'math',kind:'定义'}[name]||'');
    for(const key of ['example','reason'])fields.namedItem(key).required=!item?.note;
    branches(item?.branch);
    topics(item?.cross||[]);
    get('extra').open=false;
    fields.namedItem('id').readOnly=!!selected;
    get('delete').hidden=!selected;
    const rel=get('relations');
    rel.replaceChildren();
    for(const x of data.items){
      if(x.id===selected)continue;
      const label=document.createElement('label');
      label.textContent=x.title;
      const select=document.createElement('select');
      select.dataset.id=x.id;
      const reverse=x.derivedFrom?.includes(selected)?'可推出':x.requires.includes(selected)?'后续应用':x.related.includes(selected)?'相关（反向）':'';
      if(reverse){
        select.add(new Option(reverse,''));
        select.disabled=true;
      }else{
        select.add(new Option('无关联',''));
        select.add(new Option('先修知识','requires'));
        select.add(new Option('推导依据','derivedFrom'));
        select.add(new Option('相关概念','related'));
        select.value=item?.derivedFrom?.includes(x.id)?'derivedFrom':item?.requires.includes(x.id)?'requires':item?.related.includes(x.id)?'related':'';
      }
      label.append(select);rel.append(label);
    }
    state('');dirty=false;list();preview();
  }
  async function save(action){
    if(busy||!data)return;
    if(action==='remove'&&!confirm('从本地删除「'+fields.namedItem('title').value+'」？'))return;
    const item=Object.fromEntries(names.map(k=>[k,fields.namedItem(k).value.trim()]));
    item.cross=refreshCross();
    for(const k of ['related','requires','derivedFrom'])item[k]=Array.from(get('relations').querySelectorAll('select')).filter(el=>el.value===k).map(el=>el.dataset.id);
    item.requires.push(...item.derivedFrom);
    busy=true;form.inert=true;
    try{
      data=await api.send('POST','/api/concepts',{action,version:data.version,id:selected,item});
      busy=dirty=false;
      get('query').value='';
      show(data.items.find(x=>x.id===item.id)||data.items[0]);
      setTimeout(preview,1200);
      state(action==='remove'?'已删除':'已保存到本地');
    }catch(e){state(e.message)}
    finally{busy=false;form.inert=false}
  }
  form.oninput=()=>{dirty=true;state('尚未保存')};
  fields.subject.onchange=()=>{branches();fields.topic.value='';topics(refreshCross())};
  fields.branch.onchange=()=>{fields.topic.value='';topics(refreshCross())};
  form.onsubmit=e=>{e.preventDefault();save(selected?'edit':'create')};
  get('delete').onclick=()=>save('remove');
  get('new').onclick=()=>{if(data){edit();fields.namedItem('title').focus()}};
  get('query').oninput=()=>{if(data)list()};
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
  window.loadConcepts=async()=>{
    if(busy||dirty){preview();return;}
    try{
      data=await api.get('/api/concepts');
      fields.subject.replaceChildren(...data.schema.subjects.map(x=>new Option(x.name,x.key)));
      fields.kind.replaceChildren(...data.schema.kinds.map(x=>new Option(x)));
      fields.lecture.replaceChildren(new Option('独立词条',''),...data.lessons.map(x=>new Option(x.title,x.path)));
      show(data.items.find(x=>x.id===selected)||data.items[0]);
    }catch(e){toast(e.message,'error')}
  };
})();
