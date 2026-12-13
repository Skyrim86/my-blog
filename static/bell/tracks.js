// sources 按播放优先级填写可匿名访问的 HTTPS 音频直链。page 为原曲分享页。
window.blogTracks=[
  {
    "title": "Promise -piano-",
    "cover": "",
    "lyrics": "",
    "kind": "OST",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=22722805.mp3"
    ],
    "page": "https://music.163.com/song?id=22722805"
  },
  {
    "title": "Warmth of days -Promise-",
    "cover": "",
    "lyrics": "",
    "kind": "OST",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=4919968.mp3"
    ],
    "page": "https://music.163.com/song?id=4919968"
  },
  {
    "title": "Gate of steiner -piano-",
    "cover": "",
    "lyrics": "",
    "kind": "OST",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=22722803.mp3"
    ],
    "page": "https://music.163.com/song?id=22722803"
  },
  {
    "title": "Believe Me",
    "cover": "",
    "lyrics": "",
    "kind": "OST",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=4919981.mp3"
    ],
    "page": "https://music.163.com/song?id=4919981"
  },
  {
    "title": "Hacking to the Gate",
    "kind": "OP",
    "artist": "いとうかなこ",
    "cover": "",
    "lyrics": "",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=26584163.mp3"
    ],
    "page": "https://music.163.com/song?id=26584163"
  },
  {
    "title": "刻司ル十二ノ盟約",
    "kind": "ED",
    "artist": "ファンタズム",
    "cover": "",
    "lyrics": "",
    "sources": [
      "https://music.163.com/song/media/outer/url?id=647978.mp3"
    ],
    "page": "https://music.163.com/song?id=647978"
  }
]
for(const track of window.blogTracks)track.src=track.sources[0]

// Both players use the same ordered sources. Keep the primary URL as the track ID.
window.bindMusicSources=function(audio,current,link){
 let attempt=0
 function select(track){
  attempt=0
  link.hidden=!track.page
  link.href=track.page||''
  return track.src
 }
 audio.addEventListener('error',event=>{
  const track=current()
  if(!audio.error||!track||audio.src!==track.sources[attempt])return
  const next=track.sources[attempt+1]
  if(!next)return
  event.stopImmediatePropagation()
  attempt++
  audio.src=next
  audio.play().catch(()=>{})
 },true)
 return select
}
