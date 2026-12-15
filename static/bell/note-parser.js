(()=>{const ids=new Map(),hash=x=>{if(!ids.has(x))ids.set(x,ids.size+1);return ids.get(x)};const fail=message=>{throw Object.assign(new Error(message),{status:400})};
const norm=s=>s.normalize('NFKC').trim().toLowerCase();
const kinds={definition:'定义',axiom:'公理',theorem:'定理',lemma:'引理',corollary:'推论',proposition:'命题',property:'性质',formula:'公式',algorithm:'算法',method:'方法',concept:'概念',structure:'数据结构',model:'模型',result:'结论'};
const extras={proof:'证明',example:'例子',counterexample:'反例',warning:'注意'};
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
function parseNote(path,raw){
  const {meta:m,text}=metadata(raw);
  if(m.publish!==undefined&&!/^true$/i.test(m.publish))return;
  if(!text.trim())return;
  const title=m.title||path.replace(/\.(?:md|markdown)$/i,'');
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
      const sub=s.match(/^> *\[!(proof|example|counterexample|warning)\][+-]?\s*(.*)$/);
      if(sub){dest={type:sub[1],label:sub[2]||extras[sub[1]],body:''};part.extra.push(dest);continue}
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

;window.previewMarkdown=parseNote})()
