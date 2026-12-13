(()=>{
 const library=document.getElementById('preview-local'),demo=false
 function add(parent,tag,text,cls){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  if(cls)el.className=cls
  parent.append(el)
  return el
 }

 function inline(parent,raw){
  const tokens=/\$\$([\s\S]+?)\$\$|\$([^\n$]+?)\$|\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60/g
  let offset=0
  for(const m of raw.matchAll(tokens)){
   parent.append(raw.slice(offset,m.index))
   if(m[3])add(parent,'strong',m[3])
   else if(m[4])add(parent,'code',m[4])
   else if(window.katex){
    const box=add(parent,'span')
    try{katex.render(m[1]||m[2],box,{displayMode:!!m[1],trust:false,maxExpand:400,maxSize:12,output:'htmlAndMathml'})}
    catch{box.textContent=m[0]}
   }else parent.append(m[0])
   offset=m.index+m[0].length
  }
  parent.append(raw.slice(offset))
 }
 function prose(parent,raw){
  for(const part of raw.split(/(\x60{3}[\s\S]*?\x60{3}|\$\$[\s\S]*?\$\$)/)){
   if(part.startsWith('\x60\x60\x60')){
    add(parent,'pre',part.slice(3,-3).replace(/^[^\n]*\n/,''));continue
   }
   for(const para of part.split(/\n\s*\n/)){
    if(!para.trim())continue
    const title=para.match(/^#{1,6} +(.+)$/)
    inline(add(parent,title?'h2':'p'),title?title[1]:para.trim())
   }
  }
 }

 function details(box,x){
  const p=null
  const extras=x.extra||p?.extra||[]
  for(const {label,body} of extras.length?extras:[{label:'说明',body:x.reason},{label:'例子',body:x.example}]){
   if(!body)continue
   const d=add(box,'details')
   add(d,'summary',label)
   prose(d,body.replace(/^\*\*[^*]+\*\*\s*/,''))
  }
 }

 const tools=add(library,'div',null,'kb-links')
  const choose=add(tools,'button','预览 Markdown')
  const picker=add(tools,'input');picker.type='file';picker.accept='.md,.markdown';picker.hidden=true
  const message=add(library,'small',demo?'示例内容 · 未入库':'选择本地文件，仅在此页预览。')
  const preview=add(library,'div')
  choose.onclick=()=>picker.click()
  picker.onchange=async()=>{
   const file=picker.files[0];if(!file)return
   picker.value=''
   try{
    if(file.size>3000000)throw Error('请选择 3 MB 以内的笔记')
    if(!window.previewMarkdown)throw Error('解析器未加载')
    const parsed=window.previewMarkdown(file.name,await file.text())
    if(!parsed)throw Error('笔记为空或已标记为不公开。')
    preview.replaceChildren()
    message.textContent='本地预览 · 未保存 · 未入库'
    add(preview,'button','关闭预览').onclick=()=>{preview.replaceChildren();message.textContent='预览已关闭'}
    add(preview,'h2',parsed.title)
    for(const p of parsed.parts){
     const part=add(preview,'section')
     if(p.kind)add(part,'h3',[p.kind,p.number,p.title].join('　'))
     prose(part,p.body);details(part,p)
    }
   }catch(err){preview.replaceChildren();message.textContent=err.message}
  }

})()