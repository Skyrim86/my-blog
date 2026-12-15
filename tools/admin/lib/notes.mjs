import {readFile,writeFile,rename,readdir,mkdir,lstat} from 'node:fs/promises';
import {join,basename,resolve,extname} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {concepts,validate,withConceptLock} from './concepts.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex').slice(0,20);
const fail=message=>{throw Object.assign(new Error(message),{status:400})};
const norm=s=>s.normalize('NFKC').trim().toLowerCase();
const kinds={definition:'定义',axiom:'公理',theorem:'定理',lemma:'引理',corollary:'推论',proposition:'命题',property:'性质',formula:'公式',algorithm:'算法',method:'方法',concept:'概念',structure:'数据结构',model:'模型',result:'结论'};
const extras={proof:'证明',example:'例子',counterexample:'反例',warning:'注意',supplement:'整理补充'};
const guess=new RegExp('^(?:#{2,6} +|\\*\\*)('+Object.values(kinds).join('|')+')(?:\\*\\*|[：: ]+)\\s*(.+)$');
function metadata(raw){
  const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const match=text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if(!match&&text.startsWith('---\n'))fail('属性区缺少结束标记');
  const meta=Object.create(null);
  for(const line of (match?.[1]||'').split('\n')){
    const field=line.match(/^([\w-]+):[ \t]*(.*)$/);
    if(field)meta[field[1]]=field[2].trim().replace(/^(['"])(.*)\1$/,'$2');
  }
  return {meta,text:text.slice(match?.[0].length||0)};
}
export function parseNote(path,raw){
  const {meta:m,text}=metadata(raw);
  if(m.publish!==undefined&&!/^true$/i.test(m.publish))return;
  if(!text.trim())return;
  const title=m.title||basename(path,'.md');
  const id=m.slug||'note-'+hash(path);
  if(!/^[a-z][a-z0-9-]{0,59}$/.test(id)||['index','page'].includes(id))fail('slug 请用小写英文、数字和短横线');
  const subject=m.subject||'math',branch=m.branch||(subject==='cs'?'程序设计基础':'数学基础');
  const chapter=m.chapter||'1',parts=[],counts=new Map();
  let lines=text.split('\n'),plain=[],fence='';
  function flush(){
    const body=plain.join('\n').trim();
    if(body)parts.push({body,anchor:'paragraph-'+parts.length});
    plain=[];
  }
  for(let i=0;i<lines.length;i++){
    const line=lines[i],mark=line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1];
    if(fence||mark){
      if(!fence)fence=mark;else if(mark?.startsWith(fence))fence='';
      plain.push(line);continue;
    }
    const call=line.match(/^> *\[!(\w+)\][+-]?\s*(.*)$/),hint=line.match(guess);
    const type=call?.[1].toLowerCase(),kind=kinds[type]||hint?.[1];
    if(!Object.hasOwn(kinds,type)&&!hint&&!Object.hasOwn(extras,type)){plain.push(line);continue}
    flush();
    let label=(call||hint)[2].trim(),body=[];
    if(hint){
      while(i+1<lines.length&&!/^(?:#|>|\x60{3}|~~~)/.test(lines[i+1])&&!guess.test(lines[i+1])&&lines[i+1].trim())body.push(lines[++i]);
    }else while(/^>/.test(lines[i+1]||''))body.push(lines[++i].replace(/^> ?/,''));
    if(type==='supplement'&&label)label=extras.supplement+' · '+label;
    if(Object.hasOwn(extras,type)){
      const last=parts.at(-1);
      if(last?.kind)last.extra.push({type,label:label||extras[type],body:body.join('\n')});
      else parts.push({body:'**'+(label||extras[type])+'**\n\n'+body.join('\n')});
      continue;
    }
    const n=(counts.get(kind)||0)+1;counts.set(kind,n);
    const manual=label.match(/^(\d+(?:\.\d+)+)\s+/);
    if(manual)label=label.slice(manual[0].length);
    const part={kind,title:label,number:manual?.[1]||chapter+'.'+n,extra:[],hint:!!hint,
      id:'k-'+hash(id+':'+norm(label)),body:''};
    let dest=part;
    for(const s of body){
      const sub=s.match(/^> *\[!(proof|example|counterexample|warning|supplement)\][+-]?\s*(.*)$/);
      if(sub){dest={type:sub[1],label:sub[1]==='supplement'&&sub[2]?extras.supplement+' · '+sub[2]:sub[2]||extras[sub[1]],body:''};part.extra.push(dest);continue}
      if(!s.startsWith('>'))dest=part;
      dest.body+=(dest===part?s:s.replace(/^> ?/,''))+'\n';
    }
    part.body=part.body.trim();
    if(parts.some(p=>p.id===part.id))fail('同一笔记标题重复，请区分名称 '+label);
    parts.push(part);
  }
  flush();
  const sections=[...new Set((m.sections||'').split(/[,， ]+/).filter(Boolean))];
  if(sections.some(x=>!/^\d+\.\d+$/.test(x)))fail('章节关联请用英文逗号隔开，如 "2.2, 2.3"');
  return {id,title,subject,branch,chapter,...(sections.length?{sections}:{}),course:m.course||'',lecture:m.lecture||'',topic:m.topic||title,demo:m.demo==='true',parts};
}

async function files(dir,prefix=''){
  const list=[];
  for(const e of await readdir(dir,{withFileTypes:true})){
    if(e.name.startsWith('.')||e.isSymbolicLink())continue;
    if(e.isDirectory())list.push(...await files(join(dir,e.name),prefix+e.name+'/'));
    else if(e.isFile())list.push(prefix+e.name);
  }
  return list.sort();
}
async function save(root,path,value){
  const data=JSON.stringify(value,null,2)+'\n',target=join(root,path);
  if(await readFile(target,'utf8').catch(()=>null)===data)return;
  const tmp=join(root,'.notes-'+randomUUID()+'.tmp');
  await writeFile(tmp,data,{flag:'wx'});await rename(tmp,target);
}
const blocks=n=>n.parts.filter(p=>p.kind);
function entry(n,p){
  const details=example=>p.extra.filter(e=>(e.type==='example'||e.type==='counterexample')===example).map(e=>'**'+e.label+'**\n\n'+e.body).join('\n\n');
  return {id:p.id,note:n.id,anchor:p.anchor||p.id,course:n.course,title:p.title,kind:p.kind,body:p.body,subject:n.subject,branch:n.branch,topic:n.topic,
    lecture:n.lecture,reason:details(false),example:details(true),keywords:'',cross:[],related:[],requires:[]};
}
function candidates(n){
  return [...(n.extracts||[]),...blocks(n).flatMap(p=>[p,...p.extra.flatMap(e=>{
    if(!['proof','example','counterexample'].includes(e.type))return [];
    const kind=e.type==='proof'?'证明':'例题';
    const title=p.title+' · '+e.label;
    return [{kind,title,number:p.number,body:e.body.trim(),extra:[],aux:true,anchor:p.id,
      id:'k-'+hash(p.id+':'+e.type+':'+e.label)}];
  })])];
}
function sourceOf(items,id){
  for(const item of items){
    if(item.id===id)return {item,source:item};
    const source=item.variants?.find(v=>v.id===id);
    if(source)return {item,source};
  }
}
function references(items,n){
  return items.flatMap(x=>[x,...(x.variants||[])]).filter(x=>x.note===n.id);
}
function updateSource(items,n,p,merge){
  const fresh=entry(n,p);
  const found=sourceOf(items,p.id);
  if(found){
    if(found.source.note!==n.id||found.source.subject!==n.subject||found.source.kind!==p.kind)fail('来源或类型变化，请检查 '+p.title);
    const {keywords,cross,related,requires,...content}=fresh;
    Object.assign(found.source,content);
  }else if(merge){
    const target=items.find(x=>x.id===merge&&x.subject===n.subject&&norm(x.title)===norm(p.title)&&x.kind===p.kind);
    if(!target)fail('合并目标已变化，请刷新');
    (target.variants??=[]).push(fresh);
  }else items.push(fresh);
}
function describe(n,data){
  const all=candidates(n);
  const items=all.map(p=>{
    const own=sourceOf(data.items,p.id);
    const target=own?.item||data.items.find(x=>x.subject===n.subject&&norm(x.title)===norm(p.title));
    const conflict=target&&(target.kind!==p.kind||target.subject!==n.subject||own&&own.source.note!==n.id);
    const duplicate=target&&!own;
    const incomplete=!p.title||!p.body||all.filter(q=>q.id===p.id).length>1;
    const status=incomplete?'待补全或重名':conflict?'类型或来源冲突':duplicate?'合并为另一种表述':own?'已同步':p.aux?'可独立收录':p.hint?'推测，需复核':'新增';
    return {...p,subject:n.subject,status,disabled:!!(conflict||incomplete||n.demo),saved:!!own,
      selected:!n.demo&&!conflict&&!incomplete&&!duplicate&&!p.hint&&!p.aux&&!own,
      merge:duplicate?target.id:null,original:duplicate?target.body:null,canonical:target?.id||p.id};
  });
  for(const p of items){
    const text=[p.body,...p.extra.map(e=>e.body)].join('\n');
    const links=[...text.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map(x=>norm(x[1]));
    const seen=new Set([p.canonical]);
    const existing=data.items.find(x=>x.id===p.canonical);
    p.suggestions=[];
    for(const other of [...data.items,...items.filter(q=>q.selected)]){
      if(seen.has(other.id)||!other.title)continue;
      seen.add(other.id);
      if([...(existing?.related||[]),...(existing?.requires||[])].includes(other.id)||
        [...(other.related||[]),...(other.requires||[])].includes(p.canonical))continue;
      const explicit=links.includes(norm(other.title));
      if(!explicit&&(other.title.length<2||!text.includes(other.title)))continue;
      const requires=['定义','公理','引理'].includes(other.kind)&&!['定义','公理'].includes(p.kind);
      p.suggestions.push({id:other.id,title:other.title,explicit,relation:requires?'requires':'related'});
    }
  }
  return items;
}
function applyLinks(data,row,links){
  for(const {from,to,relation} of links){
    const p=row.items.find(x=>x.id===from);
    if(!p?.suggestions.some(x=>x.id===to)||!['requires','related','derivedFrom'].includes(relation))fail('无效关联');
    const x=data.items.find(i=>i.id===p.canonical);
    if(!x||!data.items.some(i=>i.id===to))fail('请同时收录关联的两个词条');
    if(relation==='derivedFrom'){
      x.derivedFrom??=[];
      if(!x.requires.includes(to))x.requires.push(to);
    }
    if(!x[relation].includes(to))x[relation].push(to);
  }
}
export function notebook(root,vault=resolve(root,'../../../../01_Learning/Notes')){
  const study=join(vault,'Study'),media=join(vault,'Attachments');
  let queue=Promise.resolve();
  async function sync(request={}){
    if((await lstat(study)).isSymbolicLink())fail('学习目录不能为链接');
    if(request.action==='upload'){
      const {name,body}=request;
      if(typeof name!=='string'||!/^[-\p{L}\p{N}_ ()]{1,100}\.md$/u.test(name)||typeof body!=='string')fail('请选择 Markdown 笔记');
      await writeFile(join(study,name),body,{flag:'wx'}).catch(()=>fail('文件已存在或无法保存，请检查文件名'));
    }
    const approved=JSON.parse(await readFile(join(root,'data/notebook.json'),'utf8'));
    const duplicateIds=new Set();
    const data=await concepts(root),notes=[],errors=[],assets=new Map();
    const images=(await lstat(media).catch(()=>null))?.isDirectory()?await files(media):[];
    for(const path of (await files(study)).filter(p=>p.endsWith('.md'))){
      try{
        const raw=await readFile(join(study,path),'utf8');
        if(!parseNote(path,raw))continue;
        if(/vault-preview\//.test(raw))fail('请使用原始附件链接');
        let source=raw;
        for(const [tag,name] of raw.matchAll(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)){
          const file=name.replace(/^Attachments\//,'');
          if(!images.includes(file)||!/\.(?:png|jpe?g|webp|gif)$/i.test(file))fail('请检查 Attachments 中的图片 '+name);
          const bytes=await readFile(join(media,file)),key=hash(bytes)+extname(file).toLowerCase();
          assets.set(key,bytes);
          source=source.replaceAll(tag,'![](vault-preview/'+key+')');
        }
        const n=parseNote(path,source);
        const previous=approved.find(a=>a.id===n.id);
        if(previous?.extracts)n.extracts=previous.extracts.map(p=>{
          const matches=n.parts.filter(b=>!b.kind&&b.body.includes(p.body));
          return matches.length===1?{...p,anchor:matches[0].anchor}:{...p,body:''};
        });
        if(notes.some(x=>x.n.id===n.id)){duplicateIds.add(n.id);fail('slug 重复')}
        if(/file:\/\/|[a-z]:[\\/]Workspace[\\/]/i.test(source))fail('请移除本机路径后再同步');
        const version=hash(JSON.stringify([n,data.version,approved]));
        notes.push({n,path,version});
      }catch(err){errors.push(path+' · '+err.message)}
    }
    async function copy(folder,keys){
      for(const key of keys){
        const dir=join(root,'assets',folder);
        await mkdir(dir,{recursive:true});
        await writeFile(join(dir,key),assets.get(key),{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e});
      }
    }
    await copy('vault-preview',assets.keys());
    const preview=approved.filter(a=>!notes.some(x=>x.n.id===a.id)).concat(notes.map(x=>x.n));
    await save(root,'data/vaultpreview.json',{notes:preview});
    const snapshot=n=>JSON.parse(JSON.stringify(n).replaceAll('vault-preview/','note-images/'));
    const next=structuredClone(approved);
    const blocked=duplicateIds;
    const committing=['approve','batch'].includes(request.action);
    let dirty=false;
    for(const {n,path} of notes){
      const i=next.findIndex(a=>a.id===n.id);
      if(n.demo||i<0||blocked.has(n.id))continue;
      const fresh=snapshot(n);
      if(JSON.stringify(next[i])===JSON.stringify(fresh))continue;
      const before=structuredClone(data.items);
      try{
        const all=candidates(fresh);
        if(fresh.lecture&&!data.lessons.some(l=>l.path===fresh.lecture))fail('讲义路径无效');
        for(const ref of references(data.items,n)){
          const matches=all.filter(p=>p.id===ref.id);
          if(matches.length!==1||!matches[0].body||!matches[0].title)fail('已收录内容缺失或改名，保留原版本 '+ref.title);
          updateSource(data.items,fresh,matches[0]);
        }
        validate(data.items,data.lessons,data.schema);
        next[i]=fresh;dirty=true;
      }catch(e){data.items=before;errors.push(path+' · '+e.message);blocked.add(n.id)}
    }
    const rows=notes.map(({n,path,version})=>({
      id:n.id,title:n.title,path,version,items:describe(n,data),demo:n.demo,blocked:blocked.has(n.id),
      approved:approved.some(a=>a.id===n.id),parts:n.parts
    }));
    for(const row of rows){
      for(const p of row.items){
        if(p.selected&&rows.some(r=>r!==row&&!r.demo&&r.items.some(q=>!q.disabled&&!q.saved&&norm(q.title)===norm(p.title)&&q.subject===p.subject))){
          p.selected=false;p.status='多篇同名，先收录一篇再合并';
        }
      }
    }
    if(committing){
      const requests=request.action==='batch'?request.rows:[request];
      if(!Array.isArray(requests)||!requests.length)fail('没有待收录内容');
      for(const choice of requests){
        const row=rows.find(r=>r.id===choice.id);
        if(!row||row.demo||row.blocked||choice.version!==row.version||!Array.isArray(choice.ids))fail('笔记已变化或不可收录，请刷新');
        const n=snapshot(notes.find(x=>x.n.id===row.id).n);
        if(n.lecture&&!data.lessons.some(l=>l.path===n.lecture))fail('请检查讲义路径');
        for(const id of choice.ids){
          const p=row.items.find(x=>x.id===id);
          if(!p||p.disabled)fail('请检查重复或缺失的内容');
          if(p.merge&&!choice.merges?.includes(id))fail('需单独确认合并');
          updateSource(data.items,n,candidates(n).find(x=>x.id===id),p.merge);
        }
        for(const suggestion of choice.extracts||[]){
          const {title,kind,body}=suggestion;
          const matches=n.parts.filter(b=>!b.kind&&b.anchor&&typeof body==='string'&&body.trim()&&b.body.includes(body));
          if(matches.length!==1||typeof title!=='string'||!title.trim()||!data.schema.kinds.includes(kind))fail('AI 建议必须对应唯一原文段落和有效类型');
          const id='k-'+hash(n.id+':'+norm(title));
          if(candidates(n).some(p=>p.id===id))fail('已存在该候选 '+title);
          const p={id,title,kind,body,anchor:matches[0].anchor,extra:[],hint:true};
          (n.extracts??=[]).push(p);
          updateSource(data.items,n,p);
        }
        applyLinks(data,row,choice.links||[]);
        const i=next.findIndex(x=>x.id===n.id);
        if(i<0)next.push(n);else next[i]=n;
        dirty=true;
      }
    }
    if(dirty){
      validate(data.items,data.lessons,data.schema);
      const json=JSON.stringify(next);
      await copy('note-images',[...assets.keys()].filter(key=>json.includes('note-images/'+key)));
      await save(root,'data/notebook.json',next);
      try{await save(root,'data/concepts.json',data.items)}
      catch(err){await save(root,'data/notebook.json',approved);throw err}
      if(!committing)return sync();
    }
    return committing?{ok:true}:{rows,errors,lessons:data.lessons};
  }
  return (request={})=>{
    const work=()=>withConceptLock(()=>sync(request));
    queue=queue.then(work,work);return queue;
  };
}
