// sources 按播放优先级填写可匿名访问的 HTTPS 音频直链。page 为原曲分享页。
const steinsGate = [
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
// Add approved collections here. The selector is hidden for one playlist.
window.blogPlaylists = [{ id: 'steins-gate', title: 'STEINS;GATE', tracks: steinsGate }]
for (const list of window.blogPlaylists) {
  for (const track of list.tracks) track.src = track.sources[0]
}
window.blogTracks = window.blogPlaylists[0].tracks
