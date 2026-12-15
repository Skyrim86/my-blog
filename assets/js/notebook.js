(()=>{
 const ui=document.currentScript.dataset
 const library=document.getElementById('preview-local')
 if(!library)return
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
   if(part.startsWith('$$')){inline(add(parent,'div'),part);continue}
   const paragraphs=part.replace(/^(#{1,6} .+)$/gm,'\n\n$1\n\n')
   for(const para of paragraphs.split(/\n\s*\n/)){
    if(!para.trim())continue
    const title=para.trim().match(/^#{1,6} +(.+)$/)
    inline(add(parent,title?'h2':'p'),title?title[1]:para.trim())
   }
  }
 }

 function details(box,x){
  for(const {label,body} of x.extra||[]){
   if(!body)continue
   const d=add(box,'details')
   add(d,'summary',label)
   prose(d,body.replace(/^\*\*[^*]+\*\*\s*/,''))
  }
 }

 const choose=library.querySelector('button')
 const picker=library.querySelector('input')
 const message=library.querySelector('p')
 const list=library.parentElement
 function load(src){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.onload=resolve
   script.onerror=()=>reject(Error(ui.error))
   script.src=src
   document.head.append(script)
  })
 }
 library.hidden=false
 choose.onclick=()=>picker.click()
 picker.onchange=async()=>{
  const file=picker.files[0]
  if(!file)return
  picker.value=''
  choose.disabled=true
  message.textContent=''
  try{
   if(file.size>3000000)throw Error(ui.limit)
   if(!window.previewMarkdown)await load(ui.parser)
   const raw=await file.text()
   const parsed=window.previewMarkdown(file.name,raw)
   if(!parsed)throw Error(ui.empty)
   if(raw.includes('$')&&!window.katex){
    if(!document.querySelector('link[data-local-math]')){
     const link=add(document.head,'link')
     link.rel='stylesheet';link.href=ui.style;link.dataset.localMath=''
    }
    await load(ui.math).catch(()=>{}) // retain the original TeX offline
   }
   const preview=document.createElement('article')
   preview.dataset.close=ui.close
   add(preview,'h1',parsed.title)
   const content=add(preview,'div',null,'post-content')
   for(const p of parsed.parts){
    const part=add(content,'section')
    if(p.kind)add(part,'h2',[p.kind,p.number,p.title].join('　'))
    prose(part,p.body);details(part,p)
   }
   preview.addEventListener('paper-close',()=>{
    preview.remove()
    list.hidden=false
    choose.focus()
   })
   list.after(preview)
   list.hidden=true
   preview.dispatchEvent(new Event('paper-open',{bubbles:true}))
  }catch(err){message.textContent=err.name==='Error'?err.message:ui.error}
  finally{choose.disabled=false}
 }
})()
