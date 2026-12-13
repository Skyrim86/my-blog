import {readFile,writeFile,rename,mkdir,realpath,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';

const hash = data => createHash('sha256').update(data).digest('hex');
function reject(message,status=400){throw Object.assign(new Error(message),{status})}

export async function playlist(root) {
  const raw=await readFile(join(root,'data/music.json'),'utf8');
  return {version:hash(raw),tracks:JSON.parse(raw)};
}

export async function uploadMusic(root, {content,kind}) {
  const data=Buffer.from(String(content),'base64');
  const starts=(...bytes)=>data.subarray(0,bytes.length).equals(Buffer.from(bytes));
  const text=data.subarray(0,12).toString('latin1');
  let ext;
  if(kind==='cover'){
    if(starts(255,216,255))ext='jpg';
    if(starts(137,80,78,71,13,10,26,10))ext='png';
    if(text.startsWith('RIFF')&&text.endsWith('WEBP'))ext='webp';
  }else if(kind==='src'){
    if(text.startsWith('ID3')||(data[0]===255&&(data[1]&224)===224))ext='mp3';
    if(text.startsWith('OggS'))ext='ogg';
    if(text.startsWith('RIFF')&&text.endsWith('WAVE'))ext='wav';
  }
  if(!ext||data.length<32)reject('无法识别媒体格式');
  const dir=join(root,'static/music');
  await mkdir(dir,{recursive:true});
  if(await realpath(dir)!==resolve(dir))reject('媒体目录不能使用链接');
  const file=hash(data).slice(0,24)+'.'+ext;
  try{await writeFile(join(dir,file),data,{flag:'wx'})}
  catch(err){if(err.code!=='EEXIST')throw err}
  return {path:'music/'+file};
}

let busy=false;
export async function savePlaylist(root, {tracks,version}){
  if(busy)reject('歌单正在保存，请稍后重试',409);
  busy=true;
  try{
    if(!Array.isArray(tracks)||tracks.length>120)reject('歌单最多 120 首');
    const output=[];
    for(const {title,theme,src,cover,lyrics} of tracks){
      if(![title,src,cover,lyrics].every(x=>typeof x==='string')||
          !title.trim()||title.length>90||!['day','night'].includes(theme)||!src||lyrics.length>12000)
        reject('请检查曲名、歌单、音源与歌词');
      for(const url of [src,cover].filter(Boolean)){
        if(/^music\/[\w.-]+\.(mp3|ogg|wav|png|jpg|webp)$/i.test(url)){
          const file=join(root,'static',url);
          if(!(await stat(file).catch(()=>null))?.isFile())reject('找不到本地文件 '+url);
        }else if(!URL.canParse(url)||new URL(url).protocol!=='https:'||new URL(url).username||new URL(url).password||url.length>2048)
          reject('请使用 HTTPS 直链或上传文件');
      }
      output.push({title:title.trim(),theme,src,cover,lyrics});
    }
    if((await playlist(root)).version!==version)reject('歌单已被修改，请刷新后再编辑',409);
    const dest=join(root,'data/music.json');
    const tmp=join(root,'.music-'+randomUUID()+'.tmp');
    await writeFile(tmp,JSON.stringify(output,null,2)+'\n',{flag:'wx'});
    await rename(tmp,dest);
    return playlist(root);
  }finally{busy=false}
}
