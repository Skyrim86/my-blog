import {readFile, writeFile, rename, readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';

function fail(message,status=400) { throw Object.assign(new Error(message),{status}); }

async function lessons(root) {
  const dir=join(root,'content','courses');
  const choices=[];
  for(const file of await readdir(dir,{recursive:true})){
    if(!file.endsWith('index.md')||file.endsWith('_index.md'))continue;
    const text=await readFile(join(dir,file),'utf8');
    const fm=text.split(/^---\s*$/m)[1]||'';
    if(!/^layout:\s*["']?reader-chapter["']?\s*$/m.test(fm)||/^draft:\s*true/m.test(fm))continue;
    const path=file.replaceAll('\\','/').slice(0,-9);
    const title=fm.match(/^title:\s*(.*)$/m)?.[1].replace(/^["']|["']$/g,'')||path;
    choices.push({path,title});
  }
  return choices.sort((a,b)=>a.path.localeCompare(b.path));
}
export async function concepts(root){
  const raw=await readFile(join(root,'data/concepts.json'),'utf8');
  const schema=JSON.parse(await readFile(join(root,'data/knowledge.json'),'utf8'));
  return {schema,version:createHash('sha256').update(JSON.stringify(schema)).update(raw).digest('hex'),items:JSON.parse(raw),lessons:await lessons(root)};
}
export function validate(items,choices,schema){
  const branches=new Set(schema.subjects.flatMap(x=>x.branches));
  const map=new Map(),titles=new Set();
  for(const item of items){
    const {id,subject,title,kind,lecture}=item;
    if(typeof id!=='string'||!/^[a-z][a-z0-9-]{0,59}$/.test(id)||['page','index'].includes(id))fail('网址标识请用小写字母开头，只含小写字母、数字与短横线');
    if(map.has(id))fail('网址标识重复：'+id);
    for(const key of ['title','branch','topic','body','example','reason','keywords','lecture']){
      if(typeof item[key]!=='string'||item[key].length>16000||(!(item.note?['keywords','lecture','example','reason']:['keywords','lecture']).includes(key)&&!item[key].trim()))fail('请填写标题、分类、专题、正文、例子和理解要点');
      if(/<\s*\/?[a-zA-Z][^>]*>|\{\{[<%]/.test(item[key]) && !['body','example','reason'].includes(key))fail('标题与分类请使用纯文本');
    }
    for(const v of item.variants||[]){
      if(!v.note||!v.body?.trim()||v.body.length>16000||v.subject!==subject||v.kind!==kind||v.title.normalize('NFKC').trim().toLowerCase()!==title.normalize('NFKC').trim().toLowerCase())fail('合并来源与主词条不一致，请检查 '+title);
    }
    const discipline=schema.subjects.find(x=>x.key===subject);
    if(!discipline?.branches.includes(item.branch)||!schema.kinds.includes(kind))fail('学科、分支或类型无效');
    if(!Array.isArray(item.cross)||item.cross.some(b=>b===item.branch||!branches.has(b))||
      new Set(item.cross).size!==item.cross.length)fail('交叉索引不能重复，也不能包含主分支或无效分支');
    const name=subject+':'+title.normalize('NFKC').trim().toLowerCase();
    if(titles.has(name))fail('同一学科内标题重复：'+title);
    if(lecture&&!choices.some(x=>x.path===lecture))fail('找不到对应讲义：'+lecture);
    for(const k of ['related','requires'])if(!Array.isArray(item[k]))fail('缺少关联列表');
    if(item.derivedFrom!==undefined&&(!Array.isArray(item.derivedFrom)||
      new Set(item.derivedFrom).size!==item.derivedFrom.length||item.derivedFrom.some(k=>!item.requires.includes(k))))
      fail('推导依据必须是不重复的先修知识');
    map.set(id,item);
    titles.add(name);
  }
  const pairs=new Set();
  for(const item of items){
    for(const id of [...item.requires,...item.related]){
      if(!map.has(id))fail('「'+item.title+'」仍引用 '+id+'，请先移除该关系');
      if(id===item.id)fail('不能引用自身');
      const pair=[id,item.id].sort().join(':');
      if(pairs.has(pair))fail('「'+item.title+'」与「'+map.get(id).title+'」之间已有关系');
      pairs.add(pair);
    }
  }
  const active=new Set(),done=new Set();
  function visit(id){
    if(done.has(id))return;
    if(active.has(id))fail('先修关系形成循环：'+[...active,id].map(x=>map.get(x).title).join(' → '));
    active.add(id);
    map.get(id).requires.forEach(visit);
    active.delete(id);done.add(id);
  }
  map.forEach((_,id)=>visit(id));
}
let writing=false;
export async function changeConcept(root,{version,action,id,item}){
  return withConceptLock(async()=>{
    const data=await concepts(root);
    if(version!==data.version)fail('词条已在其他窗口更新，请刷新后再编辑',409);
    const index=data.items.findIndex(x=>x.id===id);
    if(action==='create'&&item)data.items.push(item);
    else if(index<0)fail('词条不存在');
    else if(action==='remove')data.items.splice(index,1);
    else if(action==='edit'&&item?.id===id)data.items[index]={...data.items[index],...item,note:data.items[index].note,variants:data.items[index].variants};
    else fail('不允许更改已有词条的网址标识');
    validate(data.items,data.lessons,data.schema);
    const tmp=join(root,'.concepts-'+randomUUID()+'.tmp');
    await writeFile(tmp,JSON.stringify(data.items,null,2)+'\n',{flag:'wx'});
    await rename(tmp,join(root,'data/concepts.json'));
    return concepts(root);
  });
}
export async function withConceptLock(run){
  if(writing)fail('保存中，请稍后重试',409);
  writing=true;
  try{return await run()}finally{writing=false}
}
