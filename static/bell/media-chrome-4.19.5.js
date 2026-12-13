(()=>{var ut=class{addEventListener(){}removeEventListener(){}dispatchEvent(){return!0}},ct=class extends ut{},ht=class extends ct{constructor(){super(...arguments),this.role=null}},Vt=class{observe(){}unobserve(){}disconnect(){}},eo={createElement:function(){return new Ye.HTMLElement},createElementNS:function(){return new Ye.HTMLElement},addEventListener(){},removeEventListener(){},dispatchEvent(t){return!1}},Ye={ResizeObserver:Vt,document:eo,Node:ct,Element:ht,HTMLElement:class extends ht{constructor(){super(...arguments),this.innerHTML=""}get content(){return new Ye.DocumentFragment}},DocumentFragment:class extends ut{},customElements:{get:function(){},define:function(){},whenDefined:function(){}},localStorage:{getItem(t){return null},setItem(t,e){},removeItem(t){}},CustomEvent:function(){},getComputedStyle:function(){},navigator:{languages:[],get userAgent(){return""}},matchMedia(t){return{matches:!1,media:t}},DOMParser:class{parseFromString(e,i){return{body:{textContent:e}}}}},to="global"in globalThis&&globalThis?.global===globalThis||typeof window>"u"||typeof window.customElements>"u",io=Object.keys(Ye).every(t=>t in globalThis),d=to&&!io?Ye:globalThis,O=to&&!io?eo:globalThis.document;var m={MEDIA_PLAY_REQUEST:"mediaplayrequest",MEDIA_PAUSE_REQUEST:"mediapauserequest",MEDIA_MUTE_REQUEST:"mediamuterequest",MEDIA_UNMUTE_REQUEST:"mediaunmuterequest",MEDIA_LOOP_REQUEST:"medialooprequest",MEDIA_VOLUME_REQUEST:"mediavolumerequest",MEDIA_SEEK_REQUEST:"mediaseekrequest",MEDIA_AIRPLAY_REQUEST:"mediaairplayrequest",MEDIA_ENTER_FULLSCREEN_REQUEST:"mediaenterfullscreenrequest",MEDIA_EXIT_FULLSCREEN_REQUEST:"mediaexitfullscreenrequest",MEDIA_PREVIEW_REQUEST:"mediapreviewrequest",MEDIA_ENTER_PIP_REQUEST:"mediaenterpiprequest",MEDIA_EXIT_PIP_REQUEST:"mediaexitpiprequest",MEDIA_ENTER_CAST_REQUEST:"mediaentercastrequest",MEDIA_EXIT_CAST_REQUEST:"mediaexitcastrequest",MEDIA_SHOW_TEXT_TRACKS_REQUEST:"mediashowtexttracksrequest",MEDIA_HIDE_TEXT_TRACKS_REQUEST:"mediahidetexttracksrequest",MEDIA_SHOW_SUBTITLES_REQUEST:"mediashowsubtitlesrequest",MEDIA_DISABLE_SUBTITLES_REQUEST:"mediadisablesubtitlesrequest",MEDIA_TOGGLE_SUBTITLES_REQUEST:"mediatogglesubtitlesrequest",MEDIA_PLAYBACK_RATE_REQUEST:"mediaplaybackraterequest",MEDIA_RENDITION_REQUEST:"mediarenditionrequest",MEDIA_AUDIO_TRACK_REQUEST:"mediaaudiotrackrequest",MEDIA_SEEK_TO_LIVE_REQUEST:"mediaseektoliverequest",REGISTER_MEDIA_STATE_RECEIVER:"registermediastatereceiver",UNREGISTER_MEDIA_STATE_RECEIVER:"unregistermediastatereceiver"},P={MEDIA_CHROME_ATTRIBUTES:"mediachromeattributes",MEDIA_CONTROLLER:"mediacontroller"},Wt={MEDIA_AIRPLAY_UNAVAILABLE:"mediaAirplayUnavailable",MEDIA_AUDIO_TRACK_ENABLED:"mediaAudioTrackEnabled",MEDIA_AUDIO_TRACK_LIST:"mediaAudioTrackList",MEDIA_AUDIO_TRACK_UNAVAILABLE:"mediaAudioTrackUnavailable",MEDIA_BUFFERED:"mediaBuffered",MEDIA_CAST_UNAVAILABLE:"mediaCastUnavailable",MEDIA_CHAPTERS_CUES:"mediaChaptersCues",MEDIA_CURRENT_TIME:"mediaCurrentTime",MEDIA_DURATION:"mediaDuration",MEDIA_ENDED:"mediaEnded",MEDIA_ERROR:"mediaError",MEDIA_ERROR_CODE:"mediaErrorCode",MEDIA_ERROR_MESSAGE:"mediaErrorMessage",MEDIA_FULLSCREEN_UNAVAILABLE:"mediaFullscreenUnavailable",MEDIA_HAS_PLAYED:"mediaHasPlayed",MEDIA_HAS_SEEKED:"mediaHasSeeked",MEDIA_HEIGHT:"mediaHeight",MEDIA_IS_AIRPLAYING:"mediaIsAirplaying",MEDIA_IS_CASTING:"mediaIsCasting",MEDIA_IS_FULLSCREEN:"mediaIsFullscreen",MEDIA_IS_PIP:"mediaIsPip",MEDIA_LOADING:"mediaLoading",MEDIA_MUTED:"mediaMuted",MEDIA_LOOP:"mediaLoop",MEDIA_PAUSED:"mediaPaused",MEDIA_PIP_UNAVAILABLE:"mediaPipUnavailable",MEDIA_PLAYBACK_RATE:"mediaPlaybackRate",MEDIA_PREVIEW_CHAPTER:"mediaPreviewChapter",MEDIA_PREVIEW_COORDS:"mediaPreviewCoords",MEDIA_PREVIEW_IMAGE:"mediaPreviewImage",MEDIA_PREVIEW_TIME:"mediaPreviewTime",MEDIA_RENDITION_LIST:"mediaRenditionList",MEDIA_RENDITION_SELECTED:"mediaRenditionSelected",MEDIA_RENDITION_UNAVAILABLE:"mediaRenditionUnavailable",MEDIA_SEEKABLE:"mediaSeekable",MEDIA_STREAM_TYPE:"mediaStreamType",MEDIA_SUBTITLES_LIST:"mediaSubtitlesList",MEDIA_SUBTITLES_SHOWING:"mediaSubtitlesShowing",MEDIA_TARGET_LIVE_WINDOW:"mediaTargetLiveWindow",MEDIA_TIME_IS_LIVE:"mediaTimeIsLive",MEDIA_VOLUME:"mediaVolume",MEDIA_VOLUME_LEVEL:"mediaVolumeLevel",MEDIA_VOLUME_UNAVAILABLE:"mediaVolumeUnavailable",MEDIA_LANG:"mediaLang",MEDIA_WIDTH:"mediaWidth"},oo=Object.entries(Wt),f=oo.reduce((t,[e,i])=>(t[e]=i.toLowerCase(),t),{}),pn={USER_INACTIVE_CHANGE:"userinactivechange",BREAKPOINTS_CHANGE:"breakpointchange",BREAKPOINTS_COMPUTED:"breakpointscomputed"},pe=oo.reduce((t,[e,i])=>(t[e]=i.toLowerCase(),t),{...pn}),Ts=Object.entries(pe).reduce((t,[e,i])=>{let o=f[e];return o&&(t[i]=o),t},{userinactivechange:"userinactive"}),no=Object.entries(f).reduce((t,[e,i])=>{let o=pe[e];return o&&(t[i]=o),t},{userinactive:"userinactivechange"}),H={SUBTITLES:"subtitles",CAPTIONS:"captions",DESCRIPTIONS:"descriptions",CHAPTERS:"chapters",METADATA:"metadata"},se={DISABLED:"disabled",HIDDEN:"hidden",SHOWING:"showing"};var mt={MOUSE:"mouse",PEN:"pen",TOUCH:"touch"},B={UNAVAILABLE:"unavailable",UNSUPPORTED:"unsupported"},W={LIVE:"live",ON_DEMAND:"on-demand",UNKNOWN:"unknown"};var so={INLINE:"inline",FULLSCREEN:"fullscreen",PICTURE_IN_PICTURE:"picture-in-picture"};var ro=new WeakMap,$t=t=>{let e=ro.get(t);return e||ro.set(t,e=new Set),e},ao=new d.ResizeObserver(t=>{for(let e of t)for(let i of $t(e.target))i(e)});function lo(t,e){$t(t).add(e),ao.observe(t)}function uo(t,e){let i=$t(t);i.delete(e),i.size||ao.unobserve(t)}function j(t){let e={};for(let i of t)e[i.name]=i.value;return e}function co(t){var e;return(e=vn(t))!=null?e:Re(t,"media-controller")}function vn(t){var e;let{MEDIA_CONTROLLER:i}=P,o=t.getAttribute(i);if(o)return(e=fn(t))==null?void 0:e.getElementById(o)}var re=(t,e)=>!t||!e?!1:t?.contains(e)?!0:re(t,e.getRootNode().host),Re=(t,e)=>{if(!t)return null;let i=t.closest(e);return i||Re(t.getRootNode().host,e)};function Gt(t=document){var e;let i=t?.activeElement;return i?(e=Gt(i.shadowRoot))!=null?e:i:null}function fn(t){var e;let i=(e=t?.getRootNode)==null?void 0:e.call(t);return i instanceof ShadowRoot||i instanceof Document?i:null}function ho(t,{depth:e=3,checkOpacity:i=!0,checkVisibilityCSS:o=!0}={}){if(t.checkVisibility)return t.checkVisibility({checkOpacity:i,checkVisibilityCSS:o});let n=t;for(;n&&e>0;){let s=getComputedStyle(n);if(i&&s.opacity==="0"||o&&s.visibility==="hidden"||s.display==="none")return!1;n=n.parentElement,e--}return!0}function Et(t,e){let i=_n(t,o=>o===e);return i||Tn(t,e)}function _n(t,e){var i,o;let n;for(n of(i=t.querySelectorAll("style:not([media])"))!=null?i:[]){let s;try{s=(o=n.sheet)==null?void 0:o.cssRules}catch{continue}for(let r of s??[])if(e(r.selectorText))return r}}function Tn(t,e){var i,o;let n=(i=t.querySelectorAll("style:not([media])"))!=null?i:[],s=n?.[n.length-1];if(!s?.sheet)return console.warn("Media Chrome: No style sheet found on style tag of",t),{style:{setProperty:()=>{},removeProperty:()=>"",getPropertyValue:()=>""}};let r=s?.sheet.insertRule(`${e}{}`,s.sheet.cssRules.length);return(o=s.sheet.cssRules)==null?void 0:o[r]}function pt(t,e,i=Number.NaN){let o=t.getAttribute(e);return o!=null?+o:i}function vt(t,e,i){let o=+i;if(i==null||Number.isNaN(o)){t.hasAttribute(e)&&t.removeAttribute(e);return}pt(t,e,void 0)!==o&&t.setAttribute(e,`${o}`)}function I(t,e){return t.hasAttribute(e)}function L(t,e,i){if(i==null){t.hasAttribute(e)&&t.removeAttribute(e);return}I(t,e)!=i&&t.toggleAttribute(e,i)}function K(t,e,i=null){var o;return(o=t.getAttribute(e))!=null?o:i}function x(t,e,i){if(i==null){t.hasAttribute(e)&&t.removeAttribute(e);return}let o=`${i}`;K(t,e,void 0)!==o&&t.setAttribute(e,o)}var mo=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},Y=(t,e,i)=>(mo(t,e,"read from private field"),i?i.call(t):e.get(t)),gn=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},ft=(t,e,i,o)=>(mo(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),N;function bn(t){return`
    <style>
      :host {
        display: var(--media-control-display, var(--media-gesture-receiver-display, inline-block));
        box-sizing: border-box;
      }
    </style>
  `}var Me=class extends d.HTMLElement{constructor(){if(super(),gn(this,N,void 0),!this.shadowRoot){this.attachShadow(this.constructor.shadowRootOptions);let e=j(this.attributes);this.shadowRoot.innerHTML=this.constructor.getTemplateHTML(e)}}static get observedAttributes(){return[P.MEDIA_CONTROLLER,f.MEDIA_PAUSED]}attributeChangedCallback(e,i,o){var n,s,r,l,u;e===P.MEDIA_CONTROLLER&&(i&&((s=(n=Y(this,N))==null?void 0:n.unassociateElement)==null||s.call(n,this),ft(this,N,null)),o&&this.isConnected&&(ft(this,N,(r=this.getRootNode())==null?void 0:r.getElementById(o)),(u=(l=Y(this,N))==null?void 0:l.associateElement)==null||u.call(l,this)))}connectedCallback(){var e,i;this.tabIndex=-1,this.setAttribute("aria-hidden","true"),ft(this,N,An(this)),this.getAttribute(P.MEDIA_CONTROLLER)&&((i=(e=Y(this,N))==null?void 0:e.associateElement)==null||i.call(e,this)),Y(this,N)&&(Y(this,N).addEventListener("pointerdown",this),Y(this,N).addEventListener("click",this),Y(this,N).hasAttribute("tabindex")||(Y(this,N).tabIndex=0))}disconnectedCallback(){var e,i,o,n;this.getAttribute(P.MEDIA_CONTROLLER)&&((i=(e=Y(this,N))==null?void 0:e.unassociateElement)==null||i.call(e,this)),(o=Y(this,N))==null||o.removeEventListener("pointerdown",this),(n=Y(this,N))==null||n.removeEventListener("click",this),ft(this,N,null)}handleEvent(e){var i;let o=(i=e.composedPath())==null?void 0:i[0];if(["video","media-controller"].includes(o?.localName)){if(e.type==="pointerdown")this._pointerType=e.pointerType;else if(e.type==="click"){let{clientX:s,clientY:r}=e,{left:l,top:u,width:S,height:A}=this.getBoundingClientRect(),T=s-l,E=r-u;if(T<0||E<0||T>S||E>A||S===0&&A===0)return;let h=this._pointerType||"mouse";if(this._pointerType=void 0,h===mt.TOUCH){this.handleTap(e);return}else if(h===mt.MOUSE||h===mt.PEN){this.handleMouseClick(e);return}}}}get mediaPaused(){return I(this,f.MEDIA_PAUSED)}set mediaPaused(e){L(this,f.MEDIA_PAUSED,e)}handleTap(e){}handleMouseClick(e){let i=this.mediaPaused?m.MEDIA_PLAY_REQUEST:m.MEDIA_PAUSE_REQUEST;this.dispatchEvent(new d.CustomEvent(i,{composed:!0,bubbles:!0}))}};N=new WeakMap;Me.shadowRootOptions={mode:"open"};Me.getTemplateHTML=bn;function An(t){var e;let i=t.getAttribute(P.MEDIA_CONTROLLER);return i?(e=t.getRootNode())==null?void 0:e.getElementById(i):Re(t,"media-controller")}d.customElements.get("media-gesture-receiver")||d.customElements.define("media-gesture-receiver",Me);var qt=Me;var Eo={"Start airplay":"Start airplay","Stop airplay":"Stop airplay",Audio:"Audio",Captions:"Captions","Enable captions":"Enable captions","Disable captions":"Disable captions","Start casting":"Start casting","Stop casting":"Stop casting","Enter fullscreen mode":"Enter fullscreen mode","Exit fullscreen mode":"Exit fullscreen mode",Mute:"Mute",Unmute:"Unmute",Loop:"Loop","Enter picture in picture mode":"Enter picture in picture mode","Exit picture in picture mode":"Exit picture in picture mode",Play:"Play",Pause:"Pause","Playback rate":"Playback rate","Playback rate {playbackRate}":"Playback rate {playbackRate}",Quality:"Quality","Seek backward":"Seek backward","Seek forward":"Seek forward",Settings:"Settings",Auto:"Auto","audio player":"audio player","video player":"video player",volume:"volume",seek:"seek","closed captions":"closed captions","current playback rate":"current playback rate","playback time":"playback time","media loading":"media loading",settings:"settings","audio tracks":"audio tracks",quality:"quality",play:"play",pause:"pause",mute:"mute",unmute:"unmute","chapter: {chapterName}":"chapter: {chapterName}",live:"live",Off:"Off","start airplay":"start airplay","stop airplay":"stop airplay","start casting":"start casting","stop casting":"stop casting","enter fullscreen mode":"enter fullscreen mode","exit fullscreen mode":"exit fullscreen mode","enter picture in picture mode":"enter picture in picture mode","exit picture in picture mode":"exit picture in picture mode","seek to live":"seek to live","playing live":"playing live","seek back {seekOffset} seconds":"seek back {seekOffset} seconds","seek forward {seekOffset} seconds":"seek forward {seekOffset} seconds","Network Error":"Network Error","Decode Error":"Decode Error","Source Not Supported":"Source Not Supported","Encryption Error":"Encryption Error","A network error caused the media download to fail.":"A network error caused the media download to fail.","A media error caused playback to be aborted. The media could be corrupt or your browser does not support this format.":"A media error caused playback to be aborted. The media could be corrupt or your browser does not support this format.","An unsupported error occurred. The server or network failed, or your browser does not support this format.":"An unsupported error occurred. The server or network failed, or your browser does not support this format.","The media is encrypted and there are no keys to decrypt it.":"The media is encrypted and there are no keys to decrypt it.",hour:"hour",hours:"hours",minute:"minute",minutes:"minutes",second:"second",seconds:"seconds","{time} remaining":"{time} remaining","{currentTime} of {totalTime}":"{currentTime} of {totalTime}","video not loaded, unknown time.":"video not loaded, unknown time."};var po,Qe={en:Eo},De=((po=globalThis.navigator)==null?void 0:po.language)||"en",vo=t=>{De=t};var Sn=t=>{var e,i,o;let[n]=De.split("-");return((e=Qe[De])==null?void 0:e[t])||((i=Qe[n])==null?void 0:i[t])||((o=Qe.en)==null?void 0:o[t])||t},fo=()=>{let[t]=De.split("-");return Qe[De]?De:Qe[t]?t:"en"},ae=(t,e={})=>Sn(t).replace(/\{(\w+)\}/g,(i,o)=>o in e?String(e[o]):`{${o}}`);var Xt=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},M=(t,e,i)=>(Xt(t,e,"read from private field"),i?i.call(t):e.get(t)),F=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},Q=(t,e,i,o)=>(Xt(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),z=(t,e,i)=>(Xt(t,e,"access private method"),i),ze,gt,we,Ce,Oe,Yt,Ue,_t,Qt,_o,zt,To,Xe,bt,At,jt,Pe,je,le,Tt,p={AUDIO:"audio",AUTOHIDE:"autohide",BREAKPOINTS:"breakpoints",GESTURES_DISABLED:"gesturesdisabled",KEYBOARD_CONTROL:"keyboardcontrol",NO_AUTOHIDE:"noautohide",USER_INACTIVE:"userinactive",AUTOHIDE_OVER_CONTROLS:"autohideovercontrols"};function yn(t){return`
    <style>
      
      :host([${f.MEDIA_IS_FULLSCREEN}]) ::slotted([slot=media]) {
        outline: none;
      }

      :host {
        box-sizing: border-box;
        position: relative;
        display: inline-block;
        line-height: 0;
        background-color: var(--media-background-color, #000);
        overflow: hidden;
      }

      :host(:not([${p.AUDIO}])) [part~=layer]:not([part~=media-layer]) {
        position: absolute;
        top: 0;
        left: 0;
        bottom: 0;
        right: 0;
        display: flex;
        flex-flow: column nowrap;
        align-items: start;
        pointer-events: none;
        background: none;
      }

      slot[name=media] {
        display: var(--media-slot-display, contents);
      }

      
      :host([${p.AUDIO}]) slot[name=media] {
        display: var(--media-slot-display, none);
      }

      
      :host([${p.AUDIO}]) [part~=layer][part~=gesture-layer] {
        height: 0;
        display: block;
      }

      
      :host(:not([${p.AUDIO}])[${p.GESTURES_DISABLED}]) ::slotted([slot=gestures-chrome]),
          :host(:not([${p.AUDIO}])[${p.GESTURES_DISABLED}]) media-gesture-receiver[slot=gestures-chrome] {
        display: none;
      }

      
      ::slotted(:not([slot=media]):not([slot=poster]):not(media-loading-indicator):not([role=dialog]):not([hidden])) {
        pointer-events: auto;
      }

      :host(:not([${p.AUDIO}])) *[part~=layer][part~=centered-layer] {
        align-items: center;
        justify-content: center;
      }

      :host(:not([${p.AUDIO}])) ::slotted(media-gesture-receiver[slot=gestures-chrome]),
      :host(:not([${p.AUDIO}])) media-gesture-receiver[slot=gestures-chrome] {
        align-self: stretch;
        flex-grow: 1;
      }

      slot[name=middle-chrome] {
        display: inline;
        flex-grow: 1;
        pointer-events: none;
        background: none;
      }

      
      ::slotted([slot=media]),
      ::slotted([slot=poster]) {
        width: 100%;
        height: 100%;
      }

      
      :host(:not([${p.AUDIO}])) .spacer {
        flex-grow: 1;
      }

      
      :host(:-webkit-full-screen) {
        
        width: 100% !important;
        height: 100% !important;
      }

      
      ::slotted(:not([slot=media]):not([slot=poster]):not([${p.NO_AUTOHIDE}]):not([hidden]):not([role=dialog])) {
        opacity: 1;
        transition: var(--media-control-transition-in, opacity 0.25s);
      }

      
      :host([${p.USER_INACTIVE}]:not([${f.MEDIA_PAUSED}]):not([${f.MEDIA_IS_AIRPLAYING}]):not([${f.MEDIA_IS_CASTING}]):not([${p.AUDIO}])) ::slotted(:not([slot=media]):not([slot=poster]):not([${p.NO_AUTOHIDE}]):not([role=dialog])) {
        opacity: 0;
        transition: var(--media-control-transition-out, opacity 1s);
      }

      :host([${p.USER_INACTIVE}]:not([${p.NO_AUTOHIDE}]):not([${f.MEDIA_PAUSED}]):not([${f.MEDIA_IS_CASTING}]):not([${p.AUDIO}])) ::slotted([slot=media]) {
        cursor: none;
      }

      :host([${p.USER_INACTIVE}][${p.AUTOHIDE_OVER_CONTROLS}]:not([${p.NO_AUTOHIDE}]):not([${f.MEDIA_PAUSED}]):not([${f.MEDIA_IS_CASTING}]):not([${p.AUDIO}])) * {
        --media-cursor: none;
        cursor: none;
      }


      ::slotted(media-control-bar)  {
        align-self: stretch;
      }

      
      
      :host(:not([${p.AUDIO}])[${f.MEDIA_HAS_PLAYED}]) slot[name=poster],
      :host(:not([${p.AUDIO}])[${f.MEDIA_STREAM_TYPE}="${W.ON_DEMAND}"][${f.MEDIA_HAS_SEEKED}]) slot[name=poster] {
        display: none;
      }

      ::slotted([role=dialog]) {
        width: 100%;
        height: 100%;
        align-self: center;
      }

      ::slotted([role=menu]) {
        align-self: end;
      }
    </style>

    <slot name="media" part="layer media-layer"></slot>
    <slot name="poster" part="layer poster-layer"></slot>
    <slot name="gestures-chrome" part="layer gesture-layer">
      <media-gesture-receiver slot="gestures-chrome">
        <template shadowrootmode="${qt.shadowRootOptions.mode}">
          ${qt.getTemplateHTML({})}
        </template>
      </media-gesture-receiver>
    </slot>
    <span part="layer vertical-layer">
      <slot name="top-chrome" part="top chrome"></slot>
      <slot name="middle-chrome" part="middle chrome"></slot>
      <slot name="centered-chrome" part="layer centered-layer center centered chrome"></slot>
      
      <slot part="bottom chrome"></slot>
    </span>
    <slot name="dialog" part="layer dialog-layer"></slot>
  `}var kn=Object.values(f),In="sm:384 md:576 lg:768 xl:960";function Ln(t){go(t.target,t.contentRect.width)}function go(t,e){var i;if(!t.isConnected)return;let o=(i=t.getAttribute(p.BREAKPOINTS))!=null?i:In,n=Rn(o),s=Mn(n,e),r=!1;if(Object.keys(n).forEach(l=>{if(s.includes(l)){t.hasAttribute(`breakpoint${l}`)||(t.setAttribute(`breakpoint${l}`,""),r=!0);return}t.hasAttribute(`breakpoint${l}`)&&(t.removeAttribute(`breakpoint${l}`),r=!0)}),r){let l=new CustomEvent(pe.BREAKPOINTS_CHANGE,{detail:s});t.dispatchEvent(l)}t.breakpointsComputed||(t.breakpointsComputed=!0,t.dispatchEvent(new CustomEvent(pe.BREAKPOINTS_COMPUTED,{bubbles:!0,composed:!0})))}function Rn(t){let e=t.split(/\s+/);return Object.fromEntries(e.map(i=>i.split(":")))}function Mn(t,e){return Object.keys(t).filter(i=>e>=parseInt(t[i]))}var ve=class extends d.HTMLElement{constructor(){if(super(),F(this,Qt),F(this,zt),F(this,Xe),F(this,At),F(this,Pe),F(this,ze,void 0),F(this,gt,0),F(this,we,null),F(this,Ce,null),F(this,Oe,void 0),this.breakpointsComputed=!1,F(this,Yt,e=>{let i=this.media;for(let o of e){if(o.type!=="childList")continue;let n=o.removedNodes;for(let s of n){if(s.slot!="media"||o.target!=this)continue;let r=o.previousSibling&&o.previousSibling.previousElementSibling;if(!r||!i)this.mediaUnsetCallback(s);else{let l=r.slot!=="media";for(;(r=r.previousSibling)!==null;)r.slot=="media"&&(l=!1);l&&this.mediaUnsetCallback(s)}}if(i)for(let s of o.addedNodes)s===i&&this.handleMediaUpdated(i)}}),F(this,Ue,!1),F(this,_t,e=>{M(this,Ue)||(setTimeout(()=>{Ln(e),Q(this,Ue,!1)},0),Q(this,Ue,!0))}),F(this,le,void 0),F(this,Tt,()=>{if(!M(this,le).assignedElements({flatten:!0}).length){M(this,we)&&this.mediaUnsetCallback(M(this,we));return}this.handleMediaUpdated(this.media)}),!this.shadowRoot){this.attachShadow(this.constructor.shadowRootOptions);let e=j(this.attributes),i=this.constructor.getTemplateHTML(e);this.shadowRoot.setHTMLUnsafe?this.shadowRoot.setHTMLUnsafe(i):this.shadowRoot.innerHTML=i}Q(this,ze,new MutationObserver(M(this,Yt)))}static get observedAttributes(){return[p.AUTOHIDE,p.GESTURES_DISABLED].concat(kn).filter(e=>![f.MEDIA_RENDITION_LIST,f.MEDIA_AUDIO_TRACK_LIST,f.MEDIA_CHAPTERS_CUES,f.MEDIA_WIDTH,f.MEDIA_HEIGHT,f.MEDIA_ERROR,f.MEDIA_ERROR_MESSAGE].includes(e))}attributeChangedCallback(e,i,o){e.toLowerCase()==p.AUTOHIDE&&(this.autohide=o)}get media(){let e=this.querySelector(":scope > [slot=media]");return e?.nodeName=="SLOT"&&(e=e.assignedElements({flatten:!0})[0]),e}async handleMediaUpdated(e){e&&(Q(this,we,e),e.localName.includes("-")&&await d.customElements.whenDefined(e.localName),this.mediaSetCallback(e))}connectedCallback(){var e;M(this,ze).observe(this,{childList:!0,subtree:!0}),lo(this,M(this,_t));let o=this.getAttribute(p.AUDIO)!=null?ae("audio player"):ae("video player");this.setAttribute("role","region"),this.setAttribute("aria-label",o),this.handleMediaUpdated(this.media),this.setAttribute(p.USER_INACTIVE,""),go(this,this.getBoundingClientRect().width);let n=this.querySelector(":scope > slot[slot=media]");n&&(Q(this,le,n),M(this,le).addEventListener("slotchange",M(this,Tt))),this.addEventListener("pointerdown",this),this.addEventListener("pointermove",this),this.addEventListener("pointerup",this),this.addEventListener("mouseleave",this),this.addEventListener("keyup",this),(e=d.window)==null||e.addEventListener("mouseup",this)}disconnectedCallback(){var e;uo(this,M(this,_t)),clearTimeout(M(this,Ce)),M(this,ze).disconnect(),this.media&&this.mediaUnsetCallback(this.media),(e=d.window)==null||e.removeEventListener("mouseup",this),this.removeEventListener("pointerdown",this),this.removeEventListener("pointermove",this),this.removeEventListener("pointerup",this),this.removeEventListener("mouseleave",this),this.removeEventListener("keyup",this),M(this,le)&&(M(this,le).removeEventListener("slotchange",M(this,Tt)),Q(this,le,null)),Q(this,Ue,!1)}mediaSetCallback(e){}mediaUnsetCallback(e){Q(this,we,null)}handleEvent(e){switch(e.type){case"pointerdown":Q(this,gt,e.timeStamp);break;case"pointermove":z(this,Qt,_o).call(this,e);break;case"pointerup":z(this,zt,To).call(this,e);break;case"mouseleave":z(this,Xe,bt).call(this);break;case"mouseup":this.removeAttribute(p.KEYBOARD_CONTROL);break;case"keyup":z(this,Pe,je).call(this),this.setAttribute(p.KEYBOARD_CONTROL,"");break}}set autohide(e){let i=Number(e);Q(this,Oe,isNaN(i)?0:i)}get autohide(){return(M(this,Oe)===void 0?2:M(this,Oe)).toString()}get breakpoints(){return K(this,p.BREAKPOINTS)}set breakpoints(e){x(this,p.BREAKPOINTS,e)}get audio(){return I(this,p.AUDIO)}set audio(e){L(this,p.AUDIO,e)}get gesturesDisabled(){return I(this,p.GESTURES_DISABLED)}set gesturesDisabled(e){L(this,p.GESTURES_DISABLED,e)}get keyboardControl(){return I(this,p.KEYBOARD_CONTROL)}set keyboardControl(e){L(this,p.KEYBOARD_CONTROL,e)}get noAutohide(){return I(this,p.NO_AUTOHIDE)}set noAutohide(e){L(this,p.NO_AUTOHIDE,e)}get autohideOverControls(){return I(this,p.AUTOHIDE_OVER_CONTROLS)}set autohideOverControls(e){L(this,p.AUTOHIDE_OVER_CONTROLS,e)}get userInteractive(){return I(this,p.USER_INACTIVE)}set userInteractive(e){L(this,p.USER_INACTIVE,e)}};ze=new WeakMap;gt=new WeakMap;we=new WeakMap;Ce=new WeakMap;Oe=new WeakMap;Yt=new WeakMap;Ue=new WeakMap;_t=new WeakMap;Qt=new WeakSet;_o=function(t){if(t.pointerType!=="mouse"&&t.timeStamp-M(this,gt)<250)return;z(this,At,jt).call(this),clearTimeout(M(this,Ce));let e=this.hasAttribute(p.AUTOHIDE_OVER_CONTROLS);([this,this.media].includes(t.target)||e)&&z(this,Pe,je).call(this)};zt=new WeakSet;To=function(t){if(t.pointerType==="touch"){let e=!this.hasAttribute(p.USER_INACTIVE);[this,this.media].includes(t.target)&&e?z(this,Xe,bt).call(this):z(this,Pe,je).call(this)}else t.composedPath().some(e=>["media-play-button","media-fullscreen-button"].includes(e?.localName))&&z(this,Pe,je).call(this)};Xe=new WeakSet;bt=function(){if(M(this,Oe)<0||this.hasAttribute(p.USER_INACTIVE))return;this.setAttribute(p.USER_INACTIVE,"");let t=new d.CustomEvent(pe.USER_INACTIVE_CHANGE,{composed:!0,bubbles:!0,detail:!0});this.dispatchEvent(t)};At=new WeakSet;jt=function(){if(!this.hasAttribute(p.USER_INACTIVE))return;this.removeAttribute(p.USER_INACTIVE);let t=new d.CustomEvent(pe.USER_INACTIVE_CHANGE,{composed:!0,bubbles:!0,detail:!1});this.dispatchEvent(t)};Pe=new WeakSet;je=function(){z(this,At,jt).call(this),clearTimeout(M(this,Ce));let t=parseInt(this.autohide);t<0||Q(this,Ce,setTimeout(()=>{z(this,Xe,bt).call(this)},t*1e3))};le=new WeakMap;Tt=new WeakMap;ve.shadowRootOptions={mode:"open"};ve.getTemplateHTML=yn;d.customElements.get("media-container")||d.customElements.define("media-container",ve);var ni=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},_e=(t,e,i)=>(ni(t,e,"read from private field"),i?i.call(t):e.get(t)),ee=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},si=(t,e,i,o)=>(ni(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),fe=(t,e,i)=>(ni(t,e,"access private method"),i),yt,Je,Te,St,Zt,Jt,bo,ei,Ao,ti,So,ii,yo,oi,ko;function Dn(t){return`
    <style>
      :host {
        font: var(--media-font,
          var(--media-font-weight, normal)
          var(--media-font-size, 14px) /
          var(--media-text-content-height, var(--media-control-height, 24px))
          var(--media-font-family, helvetica neue, segoe ui, roboto, arial, sans-serif));
        color: var(--media-text-color, var(--media-primary-color, rgb(238 238 238)));
        display: var(--media-dialog-display, inline-flex);
        justify-content: center;
        align-items: center;
        
        transition-behavior: allow-discrete;
        visibility: hidden;
        opacity: 0;
        transform: translateY(2px) scale(.99);
        pointer-events: none;
      }

      :host([open]) {
        transition: display .2s, visibility 0s, opacity .2s ease-out, transform .15s ease-out;
        visibility: visible;
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      #content {
        display: flex;
        position: relative;
        box-sizing: border-box;
        width: min(320px, 100%);
        word-wrap: break-word;
        max-height: 100%;
        overflow: auto;
        text-align: center;
        line-height: 1.4;
      }
    </style>
    ${this.getSlotTemplateHTML(t)}
  `}function wn(t){return`
    <slot id="content"></slot>
  `}var Ze={OPEN:"open",ANCHOR:"anchor"},de=class extends d.HTMLElement{constructor(){super(),ee(this,St),ee(this,Jt),ee(this,ei),ee(this,ti),ee(this,ii),ee(this,oi),ee(this,yt,!1),ee(this,Je,null),ee(this,Te,null)}static get observedAttributes(){return[Ze.OPEN,Ze.ANCHOR]}get open(){return I(this,Ze.OPEN)}set open(e){L(this,Ze.OPEN,e)}handleEvent(e){switch(e.type){case"invoke":fe(this,ti,So).call(this,e);break;case"focusout":fe(this,ii,yo).call(this,e);break;case"keydown":fe(this,oi,ko).call(this,e);break}}connectedCallback(){fe(this,St,Zt).call(this),this.role||(this.role="dialog"),this.addEventListener("invoke",this),this.addEventListener("focusout",this),this.addEventListener("keydown",this)}disconnectedCallback(){this.removeEventListener("invoke",this),this.removeEventListener("focusout",this),this.removeEventListener("keydown",this)}attributeChangedCallback(e,i,o){fe(this,St,Zt).call(this),e===Ze.OPEN&&o!==i&&(this.open?fe(this,Jt,bo).call(this):fe(this,ei,Ao).call(this))}focus(){si(this,Je,Gt());let e=!this.dispatchEvent(new Event("focus",{composed:!0,cancelable:!0})),i=!this.dispatchEvent(new Event("focusin",{composed:!0,bubbles:!0,cancelable:!0}));if(e||i)return;let o=this.querySelector('[autofocus], [tabindex]:not([tabindex="-1"]), [role="menu"]');o?.focus()}get keysUsed(){return["Escape","Tab"]}};yt=new WeakMap;Je=new WeakMap;Te=new WeakMap;St=new WeakSet;Zt=function(){if(!_e(this,yt)&&(si(this,yt,!0),!this.shadowRoot)){this.attachShadow(this.constructor.shadowRootOptions);let t=j(this.attributes);this.shadowRoot.innerHTML=this.constructor.getTemplateHTML(t),queueMicrotask(()=>{let{style:e}=Et(this.shadowRoot,":host");e.setProperty("transition","display .15s, visibility .15s, opacity .15s ease-in, transform .15s ease-in")})}};Jt=new WeakSet;bo=function(){var t;(t=_e(this,Te))==null||t.setAttribute("aria-expanded","true"),this.dispatchEvent(new Event("open",{composed:!0,bubbles:!0})),this.addEventListener("transitionend",()=>this.focus(),{once:!0})};ei=new WeakSet;Ao=function(){var t;(t=_e(this,Te))==null||t.setAttribute("aria-expanded","false"),this.dispatchEvent(new Event("close",{composed:!0,bubbles:!0}))};ti=new WeakSet;So=function(t){si(this,Te,t.relatedTarget),re(this,t.relatedTarget)||(this.open=!this.open)};ii=new WeakSet;yo=function(t){var e;re(this,t.relatedTarget)||((e=_e(this,Je))==null||e.focus(),_e(this,Te)&&_e(this,Te)!==t.relatedTarget&&this.open&&(this.open=!1))};oi=new WeakSet;ko=function(t){var e,i,o,n,s;let{key:r,ctrlKey:l,altKey:u,metaKey:S}=t;l||u||S||this.keysUsed.includes(r)&&(t.preventDefault(),t.stopPropagation(),r==="Tab"?(t.shiftKey?(i=(e=this.previousElementSibling)==null?void 0:e.focus)==null||i.call(e):(n=(o=this.nextElementSibling)==null?void 0:o.focus)==null||n.call(o),this.blur()):r==="Escape"&&((s=_e(this,Je))==null||s.focus(),this.open=!1))};de.shadowRootOptions={mode:"open"};de.getTemplateHTML=Dn;de.getSlotTemplateHTML=wn;d.customElements.get("media-chrome-dialog")||d.customElements.define("media-chrome-dialog",de);var Un=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},ue=(t,e,i)=>(Un(t,e,"read from private field"),i?i.call(t):e.get(t)),Io=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},Ne,xe,et={HOTKEYS:"hotkeys"},On=[{keys:[{key:" ",label:"Space"},{key:"k"}],description:"Toggle Playback"},{keys:[{key:"m"}],description:"Toggle mute"},{keys:[{key:"f"}],description:"Toggle fullscreen"},{keys:[{key:"c"}],description:"Toggle captions or subtitles, if available"},{keys:[{key:"p"}],description:"Toggle Picture in Picture"},{keys:[{key:"ArrowLeft",label:"\u2190"},{key:"j"}],description:"Seek back 10s"},{keys:[{key:"ArrowRight",label:"\u2192"},{key:"l"}],description:"Seek forward 10s"},{keys:[{key:"ArrowUp",label:"\u2191"}],description:"Turn volume up"},{keys:[{key:"ArrowDown",label:"\u2193"}],description:"Turn volume down"},{keys:[{key:"<",label:"< (SHIFT+,)"}],description:"Decrease playback rate"},{keys:[{key:">",label:"> (SHIFT+.)"}],description:"Increase playback rate"},{keys:[{key:"shift+/",label:"SHIFT+/"}],description:"Show keyboard shortcuts"}];function It(t){return t===" "?"nospace":`no${t.toLowerCase()}`}function Cn(t){let e=new Set(t?.split(/\s+/));return On.map(({keys:i,description:o})=>({keys:i.filter(({key:n})=>!e.has(It(n))),description:o})).filter(({keys:i})=>i.length)}function Pn(t){return`
    <style>
      :host {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 9999;
        background: rgb(20 20 30 / .8);
        backdrop-filter: blur(10px);
      }

      #content {
        display: block;
        width: clamp(400px, 40vw, 700px);
        max-width: 90vw;
        text-align: left;
      }

      h2 {
        margin: 0 0 1.5rem 0;
        font-size: 1.5rem;
        font-weight: 500;
        text-align: center;
      }

      .shortcuts-table {
        width: 100%;
        border-collapse: collapse;
      }

      .shortcuts-table tr {
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }

      .shortcuts-table tr:last-child {
        border-bottom: none;
      }

      .shortcuts-table td {
        padding: 0.75rem 0.5rem;
      }

      .shortcuts-table td:first-child {
        text-align: right;
        padding-right: 1rem;
        width: 40%;
        min-width: 120px;
      }

      .shortcuts-table td:last-child {
        padding-left: 1rem;
      }

      .key {
        display: inline-block;
        background: rgba(255, 255, 255, 0.15);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 4px;
        padding: 0.25rem 0.5rem;
        font-family: 'Courier New', monospace;
        font-size: 0.9rem;
        font-weight: 500;
        min-width: 1.5rem;
        text-align: center;
        margin: 0 0.2rem;
      }

      .description {
        color: rgba(255, 255, 255, 0.9);
        font-size: 0.95rem;
      }

      .key-combo {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 0.3rem;
      }

      .key-separator {
        color: rgba(255, 255, 255, 0.5);
        font-size: 0.9rem;
      }
    </style>
    <slot id="content">
      ${Lo(t[et.HOTKEYS])}
    </slot>
  `}function Lo(t){return`
    <h2>Keyboard Shortcuts</h2>
    <table class="shortcuts-table">${Cn(t).map(({keys:i,description:o})=>`
        <tr>
          <td>
            <div class="key-combo">${i.map(({key:s,label:r=s},l)=>l>0?`<span class="key-separator">or</span><span class="key">${r}</span>`:`<span class="key">${r}</span>`).join("")}</div>
          </td>
          <td class="description">${o}</td>
        </tr>
      `).join("")}</table>
  `}var kt=class extends de{constructor(){super(...arguments),Io(this,Ne,e=>{var i;if(!this.open)return;let o=(i=this.shadowRoot)==null?void 0:i.querySelector("#content");if(!o)return;let n=e.composedPath(),s=n[0]===this||n.includes(this),r=n.includes(o);s&&!r&&(this.open=!1)}),Io(this,xe,e=>{if(!this.open)return;let i=e.shiftKey&&(e.key==="/"||e.key==="?");(e.key==="Escape"||i)&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(this.open=!1,e.preventDefault(),e.stopPropagation())})}static get observedAttributes(){return[...super.observedAttributes,et.HOTKEYS]}get hotkeys(){var e;return(e=K(this,et.HOTKEYS))!=null?e:void 0}set hotkeys(e){x(this,et.HOTKEYS,e)}connectedCallback(){super.connectedCallback(),this.open&&(this.addEventListener("click",ue(this,Ne)),document.addEventListener("keydown",ue(this,xe)))}disconnectedCallback(){this.removeEventListener("click",ue(this,Ne)),document.removeEventListener("keydown",ue(this,xe))}attributeChangedCallback(e,i,o){var n;if(super.attributeChangedCallback(e,i,o),e==="open")this.open?(this.addEventListener("click",ue(this,Ne)),document.addEventListener("keydown",ue(this,xe))):(this.removeEventListener("click",ue(this,Ne)),document.removeEventListener("keydown",ue(this,xe)));else if(e===et.HOTKEYS&&o!==i){let s=(n=this.shadowRoot)==null?void 0:n.querySelector("#content");s&&(s.innerHTML=Lo(o))}}};Ne=new WeakMap;xe=new WeakMap;kt.getSlotTemplateHTML=Pn;d.customElements.get("media-keyboard-shortcuts-dialog")||d.customElements.define("media-keyboard-shortcuts-dialog",kt);var Ro=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},C=(t,e,i)=>(Ro(t,e,"read from private field"),i?i.call(t):e.get(t)),tt=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},Lt=(t,e,i,o)=>(Ro(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),Fe,He,Rt,ge,te,ce,Mt=class{constructor(e,i,{defaultValue:o}={defaultValue:void 0}){tt(this,te),tt(this,Fe,void 0),tt(this,He,void 0),tt(this,Rt,void 0),tt(this,ge,new Set),Lt(this,Fe,e),Lt(this,He,i),Lt(this,Rt,new Set(o))}[Symbol.iterator](){return C(this,te,ce).values()}get length(){return C(this,te,ce).size}get value(){var e;return(e=[...C(this,te,ce)].join(" "))!=null?e:""}set value(e){var i;e!==this.value&&(Lt(this,ge,new Set),this.add(...(i=e?.split(" "))!=null?i:[]))}toString(){return this.value}item(e){return[...C(this,te,ce)][e]}values(){return C(this,te,ce).values()}forEach(e,i){C(this,te,ce).forEach(e,i)}add(...e){var i,o;e.forEach(n=>C(this,ge).add(n)),!(this.value===""&&!((i=C(this,Fe))!=null&&i.hasAttribute(`${C(this,He)}`)))&&((o=C(this,Fe))==null||o.setAttribute(`${C(this,He)}`,`${this.value}`))}remove(...e){var i;e.forEach(o=>C(this,ge).delete(o)),(i=C(this,Fe))==null||i.setAttribute(`${C(this,He)}`,`${this.value}`)}contains(e){return C(this,te,ce).has(e)}toggle(e,i){return typeof i<"u"?i?(this.add(e),!0):(this.remove(e),!1):this.contains(e)?(this.remove(e),!1):(this.add(e),!0)}replace(e,i){return this.remove(e),this.add(i),e===i}};Fe=new WeakMap;He=new WeakMap;Rt=new WeakMap;ge=new WeakMap;te=new WeakSet;ce=function(){return C(this,ge).size?C(this,ge):C(this,Rt)};function Mo(t){return t?.map(Nn).join(" ")}function Nn(t){if(t){let{id:e,width:i,height:o}=t;return[e,i,o].filter(n=>n!=null).join(":")}}function Do(t){return t?.map(xn).join(" ")}function xn(t){if(t){let{id:e,kind:i,language:o,label:n}=t;return[e,i,o,n].filter(s=>s!=null).join(":")}}function wo(t){return typeof t=="number"&&!Number.isNaN(t)&&Number.isFinite(t)}var Dt=t=>new Promise(e=>setTimeout(e,t));var Fn=(t="")=>t.split(/\s+/),Uo=(t="")=>{let[e,i,o]=t.split(":"),n=o!==void 0?decodeURIComponent(o):void 0;return{kind:e==="cc"?H.CAPTIONS:H.SUBTITLES,language:i,label:n}},Hn=(t="",e={})=>Fn(t).map(i=>{let o=Uo(i);return{...e,...o}}),ri=t=>t?Array.isArray(t)?t.map(e=>typeof e=="string"?Uo(e):e):typeof t=="string"?Hn(t):[t]:[],Bn=({kind:t,label:e,language:i}={kind:"subtitles"})=>`${t==="captions"?"cc":"sb"}:${i}:${encodeURIComponent(e??"")}`,ai=(t=[])=>Array.prototype.map.call(t,Bn).join(" "),Kn=(t,e)=>i=>i[t]===e,Oo=t=>{let e=Object.entries(t).map(([i,o])=>Kn(i,o));return i=>e.every(o=>o(i))},be=(t,e=[],i=[])=>{let o=ri(i).map(Oo),n=s=>o.some(r=>r(s));Array.from(e).filter(n).forEach(s=>{s.mode=t})},Ae=(t,e=()=>!0)=>{if(!t?.textTracks)return[];let i=typeof e=="function"?e:Oo(e);return Array.from(t.textTracks).filter(i)};var Po=t=>{var e;let{media:i,fullscreenElement:o}=t;try{let n=o&&"requestFullscreen"in o?"requestFullscreen":o&&"webkitRequestFullScreen"in o?"webkitRequestFullScreen":void 0;if(n){let s=(e=o[n])==null?void 0:e.call(o);if(s instanceof Promise)return s.catch(()=>{})}else i?.webkitEnterFullscreen?i.webkitEnterFullscreen():i?.requestFullscreen&&i.requestFullscreen()}catch(n){console.error(n)}},Co="exitFullscreen"in O?"exitFullscreen":"webkitExitFullscreen"in O?"webkitExitFullscreen":"webkitCancelFullScreen"in O?"webkitCancelFullScreen":void 0,No=t=>{var e;let{documentElement:i}=t;if(Co){let o=(e=i?.[Co])==null?void 0:e.call(i);if(o instanceof Promise)return o.catch(()=>{})}},it="fullscreenElement"in O?"fullscreenElement":"webkitFullscreenElement"in O?"webkitFullscreenElement":void 0,Vn=t=>{let{documentElement:e,media:i}=t,o=e?.[it];return!o&&"webkitDisplayingFullscreen"in i&&"webkitPresentationMode"in i&&i.webkitDisplayingFullscreen&&i.webkitPresentationMode===so.FULLSCREEN?i:o},xo=t=>{var e;let{media:i,documentElement:o,fullscreenElement:n=i}=t;if(!i||!o)return!1;let s=Vn(t);if(!s)return!1;if(s===n||s===i)return!0;if(s.localName.includes("-")){let r=s.shadowRoot;if(!(it in r))return re(s,n);for(;r?.[it];){if(r[it]===n)return!0;r=(e=r[it])==null?void 0:e.shadowRoot}}return!1},Wn="fullscreenEnabled"in O?"fullscreenEnabled":"webkitFullscreenEnabled"in O?"webkitFullscreenEnabled":void 0,Fo=t=>{let{documentElement:e,media:i}=t;return!!e?.[Wn]||i&&"webkitSupportsFullscreen"in i};var wt,li=()=>{var t,e;return wt||(wt=(e=(t=O)==null?void 0:t.createElement)==null?void 0:e.call(t,"video"),wt)},Ho=async(t=li())=>{if(!t)return!1;let e=t.volume;t.volume=e/2+.1;let i=new AbortController,o=await Promise.race([$n(t,i.signal),Gn(t,e)]);return i.abort(),o},$n=(t,e)=>new Promise(i=>{t.addEventListener("volumechange",()=>i(!0),{signal:e})}),Gn=async(t,e)=>{for(let i=0;i<10;i++){if(t.volume===e)return!1;await Dt(10)}return t.volume!==e},qn=/.*Version\/.*Safari\/.*/.test(d.navigator.userAgent),di=(t=li())=>d.matchMedia("(display-mode: standalone)").matches&&qn?!1:typeof t?.requestPictureInPicture=="function",ui=(t=li())=>Fo({documentElement:O,media:t}),Bo=ui(),Ko=di(),Vo=!!d.WebKitPlaybackTargetAvailabilityEvent,Wo=!!d.chrome;var Be=t=>Ae(t.media,e=>[H.SUBTITLES,H.CAPTIONS].includes(e.kind)).sort((e,i)=>e.kind>=i.kind?1:-1),ci=t=>Ae(t.media,e=>e.mode===se.SHOWING&&[H.SUBTITLES,H.CAPTIONS].includes(e.kind)),Ut=(t,e)=>{let i=Be(t),o=ci(t),n=!!o.length;if(i.length){if(e===!1||n&&e!==!0)be(se.DISABLED,i,o);else if(e===!0||!n&&e!==!1){let s=i[0],{options:r}=t;if(!r?.noSubtitlesLangPref){let A=d.localStorage.getItem("media-chrome-pref-subtitles-lang"),T=A?[A,...d.navigator.languages]:d.navigator.languages,E=i.filter(h=>T.some(_=>h.language.toLowerCase().startsWith(_.split("-")[0]))).sort((h,_)=>{let v=T.findIndex(g=>h.language.toLowerCase().startsWith(g.split("-")[0])),y=T.findIndex(g=>_.language.toLowerCase().startsWith(g.split("-")[0]));return v-y});E[0]&&(s=E[0])}let{language:l,label:u,kind:S}=s;be(se.DISABLED,i,o),be(se.SHOWING,i,[{language:l,label:u,kind:S}])}}},Ot=(t,e)=>t===e?!0:t==null||e==null||typeof t!=typeof e?!1:typeof t=="number"&&Number.isNaN(t)&&Number.isNaN(e)?!0:typeof t!="object"?!1:Array.isArray(t)?Yn(t,e):Object.entries(t).every(([i,o])=>i in e&&Ot(o,e[i])),Yn=(t,e)=>{let i=Array.isArray(t),o=Array.isArray(e);return i!==o?!1:i||o?t.length!==e.length?!1:t.every((n,s)=>Ot(n,e[s])):!0};var Qn=Object.values(W),Ct,zn=Ho().then(t=>(Ct=t,Ct)),$o=async(...t)=>{await Promise.all(t.filter(e=>e).map(async e=>{if(!("localName"in e&&e instanceof d.HTMLElement))return;let i=e.localName;if(!i.includes("-"))return;let o=d.customElements.get(i);o&&e instanceof o||(await d.customElements.whenDefined(i),d.customElements.upgrade(e))}))},Xn=new d.DOMParser,jn=t=>t&&(Xn.parseFromString(t,"text/html").body.textContent||t),Ke={mediaError:{get(t,e){let{media:i}=t;if(e?.type!=="playing")return i?.error},mediaEvents:["emptied","error","playing"]},mediaErrorCode:{get(t,e){var i;let{media:o}=t;if(e?.type!=="playing")return(i=o?.error)==null?void 0:i.code},mediaEvents:["emptied","error","playing"]},mediaErrorMessage:{get(t,e){var i,o;let{media:n}=t;if(e?.type!=="playing")return(o=(i=n?.error)==null?void 0:i.message)!=null?o:""},mediaEvents:["emptied","error","playing"]},mediaWidth:{get(t){var e;let{media:i}=t;return(e=i?.videoWidth)!=null?e:0},mediaEvents:["resize"]},mediaHeight:{get(t){var e;let{media:i}=t;return(e=i?.videoHeight)!=null?e:0},mediaEvents:["resize"]},mediaPaused:{get(t){var e;let{media:i}=t;return(e=i?.paused)!=null?e:!0},set(t,e){var i;let{media:o}=e;o&&(t?o.pause():(i=o.play())==null||i.catch(()=>{}))},mediaEvents:["play","playing","pause","emptied"]},mediaHasPlayed:{get(t,e){let{media:i}=t;return i?e?e.type==="playing":!i.paused:!1},mediaEvents:["playing","emptied"]},mediaHasSeeked:{get(t,e){let{media:i}=t;return i?e?e.type==="seeking":!!i.seeking:!1},mediaEvents:["seeking","emptied"]},mediaEnded:{get(t){var e;let{media:i}=t;return(e=i?.ended)!=null?e:!1},mediaEvents:["seeked","ended","emptied"]},mediaPlaybackRate:{get(t){var e;let{media:i}=t;return(e=i?.playbackRate)!=null?e:1},set(t,e){let{media:i}=e;i&&Number.isFinite(+t)&&(i.playbackRate=+t)},mediaEvents:["ratechange","loadstart"]},mediaMuted:{get(t){var e;let{media:i}=t;return(e=i?.muted)!=null?e:!1},set(t,e){let{media:i,options:{noMutedPref:o}={}}=e;if(i){i.muted=t;try{let n=d.localStorage.getItem("media-chrome-pref-muted")!==null,s=i.hasAttribute("muted");if(o){n&&d.localStorage.removeItem("media-chrome-pref-muted");return}if(s&&!n)return;d.localStorage.setItem("media-chrome-pref-muted",t?"true":"false")}catch(n){console.debug("Error setting muted pref",n)}}},mediaEvents:["volumechange"],stateOwnersUpdateHandlers:[(t,e)=>{let{options:{noMutedPref:i}}=e,{media:o}=e;if(!(!o||o.muted||i))try{let n=d.localStorage.getItem("media-chrome-pref-muted")==="true";Ke.mediaMuted.set(n,e),t(n)}catch(n){console.debug("Error getting muted pref",n)}}]},mediaLoop:{get(t){let{media:e}=t;return e?.loop},set(t,e){let{media:i}=e;i&&(i.loop=t)},mediaEvents:["medialooprequest"]},mediaVolume:{get(t){var e;let{media:i}=t;return(e=i?.volume)!=null?e:1},set(t,e){let{media:i,options:{noVolumePref:o}={}}=e;if(i){try{t==null?d.localStorage.removeItem("media-chrome-pref-volume"):!i.hasAttribute("muted")&&!o&&d.localStorage.setItem("media-chrome-pref-volume",t.toString())}catch(n){console.debug("Error setting volume pref",n)}Number.isFinite(+t)&&(i.volume=+t)}},mediaEvents:["volumechange"],stateOwnersUpdateHandlers:[(t,e)=>{let{options:{noVolumePref:i}}=e;if(!i)try{let{media:o}=e;if(!o)return;let n=d.localStorage.getItem("media-chrome-pref-volume");if(n==null)return;Ke.mediaVolume.set(+n,e),t(+n)}catch(o){console.debug("Error getting volume pref",o)}}]},mediaVolumeLevel:{get(t){let{media:e}=t;return typeof e?.volume>"u"?"high":e.muted||e.volume===0?"off":e.volume<.5?"low":e.volume<.75?"medium":"high"},mediaEvents:["volumechange"]},mediaCurrentTime:{get(t){var e;let{media:i}=t;return(e=i?.currentTime)!=null?e:0},set(t,e){let{media:i}=e;!i||!wo(t)||(i.currentTime=t)},mediaEvents:["timeupdate","loadedmetadata","seeking"]},mediaDuration:{get(t){let{media:e,options:{defaultDuration:i}={}}=t;return i&&(!e||!e.duration||Number.isNaN(e.duration)||!Number.isFinite(e.duration))?i:Number.isFinite(e?.duration)?e.duration:Number.NaN},mediaEvents:["durationchange","loadedmetadata","emptied"]},mediaLoading:{get(t){let{media:e}=t;return e?.readyState<3},mediaEvents:["waiting","playing","emptied"]},mediaSeekable:{get(t){var e;let{media:i}=t;if(!((e=i?.seekable)!=null&&e.length))return;let o=i.seekable.start(0),n=i.seekable.end(i.seekable.length-1);if(!(!o&&!n))return[Number(o.toFixed(3)),Number(n.toFixed(3))]},mediaEvents:["loadedmetadata","emptied","progress","seekablechange"]},mediaBuffered:{get(t){var e;let{media:i}=t,o=(e=i?.buffered)!=null?e:[];return Array.from(o).map((n,s)=>[Number(o.start(s).toFixed(3)),Number(o.end(s).toFixed(3))])},mediaEvents:["progress","emptied"]},mediaStreamType:{get(t){let{media:e,options:{defaultStreamType:i}={}}=t,o=[W.LIVE,W.ON_DEMAND].includes(i)?i:void 0;if(!e)return o;let{streamType:n}=e;if(Qn.includes(n))return n===W.UNKNOWN?o:n;let s=e.duration;return s===1/0?W.LIVE:Number.isFinite(s)?W.ON_DEMAND:o},mediaEvents:["emptied","durationchange","loadedmetadata","streamtypechange"]},mediaTargetLiveWindow:{get(t){let{media:e}=t;if(!e)return Number.NaN;let{targetLiveWindow:i}=e,o=Ke.mediaStreamType.get(t);return(i==null||Number.isNaN(i))&&o===W.LIVE?0:i},mediaEvents:["emptied","durationchange","loadedmetadata","streamtypechange","targetlivewindowchange"]},mediaTimeIsLive:{get(t){let{media:e,options:{liveEdgeOffset:i=10}={}}=t;if(!e)return!1;if(typeof e.liveEdgeStart=="number")return Number.isNaN(e.liveEdgeStart)?!1:e.currentTime>=e.liveEdgeStart;if(!(Ke.mediaStreamType.get(t)===W.LIVE))return!1;let n=e.seekable;if(!n)return!0;if(!n.length)return!1;let s=n.end(n.length-1)-i;return e.currentTime>=s},mediaEvents:["playing","timeupdate","progress","waiting","emptied"]},mediaSubtitlesList:{get(t){return Be(t).map(({kind:e,label:i,language:o})=>({kind:e,label:i,language:o}))},mediaEvents:["loadstart"],textTracksEvents:["addtrack","removetrack"]},mediaSubtitlesShowing:{get(t){return ci(t).map(({kind:e,label:i,language:o})=>({kind:e,label:i,language:o}))},mediaEvents:["loadstart"],textTracksEvents:["addtrack","removetrack","change"],stateOwnersUpdateHandlers:[(t,e)=>{var i,o;let{media:n,options:s}=e;if(!n)return;let r=l=>{var u;!s.defaultSubtitles||l&&![H.CAPTIONS,H.SUBTITLES].includes((u=l?.track)==null?void 0:u.kind)||Ut(e,!0)};return n.addEventListener("loadstart",r),(i=n.textTracks)==null||i.addEventListener("addtrack",r),(o=n.textTracks)==null||o.addEventListener("removetrack",r),()=>{var l,u;n.removeEventListener("loadstart",r),(l=n.textTracks)==null||l.removeEventListener("addtrack",r),(u=n.textTracks)==null||u.removeEventListener("removetrack",r)}}]},mediaChaptersCues:{get(t){var e;let{media:i}=t;if(!i)return[];let[o]=Ae(i,{kind:H.CHAPTERS});return Array.from((e=o?.cues)!=null?e:[]).map(({text:n,startTime:s,endTime:r})=>({text:jn(n),startTime:s,endTime:r}))},mediaEvents:["loadstart","loadedmetadata"],textTracksEvents:["addtrack","removetrack","change"],stateOwnersUpdateHandlers:[(t,e)=>{var i;let{media:o}=e;if(!o)return;let n=o.querySelector('track[kind="chapters"][default][src]'),s=(i=o.shadowRoot)==null?void 0:i.querySelector(':is(video,audio) > track[kind="chapters"][default][src]');return n?.addEventListener("load",t),s?.addEventListener("load",t),()=>{n?.removeEventListener("load",t),s?.removeEventListener("load",t)}}]},mediaIsPip:{get(t){var e,i;let{media:o,documentElement:n}=t;if(!o||!n||!n.pictureInPictureElement)return!1;if(n.pictureInPictureElement===o)return!0;if(n.pictureInPictureElement instanceof HTMLMediaElement)return(e=o.localName)!=null&&e.includes("-")?re(o,n.pictureInPictureElement):!1;if(n.pictureInPictureElement.localName.includes("-")){let s=n.pictureInPictureElement.shadowRoot;for(;s?.pictureInPictureElement;){if(s.pictureInPictureElement===o)return!0;s=(i=s.pictureInPictureElement)==null?void 0:i.shadowRoot}}return!1},set(t,e){let{media:i}=e;if(i)if(t){if(!O.pictureInPictureEnabled){console.warn("MediaChrome: Picture-in-picture is not enabled");return}if(!i.requestPictureInPicture){console.warn("MediaChrome: The current media does not support picture-in-picture");return}let o=()=>{console.warn("MediaChrome: The media is not ready for picture-in-picture. It must have a readyState > 0.")};i.requestPictureInPicture().catch(n=>{if(n.code===11){if(!i.src){console.warn("MediaChrome: The media is not ready for picture-in-picture. It must have a src set.");return}if(i.readyState===0&&i.preload==="none"){let s=()=>{i.removeEventListener("loadedmetadata",r),i.preload="none"},r=()=>{i.requestPictureInPicture().catch(o),s()};i.addEventListener("loadedmetadata",r),i.preload="metadata",setTimeout(()=>{i.readyState===0&&o(),s()},1e3)}else throw n}else throw n})}else O.pictureInPictureElement&&O.exitPictureInPicture()},mediaEvents:["enterpictureinpicture","leavepictureinpicture"]},mediaRenditionList:{get(t){var e;let{media:i}=t;return[...(e=i?.videoRenditions)!=null?e:[]].map(o=>({...o}))},mediaEvents:["emptied","loadstart"],videoRenditionsEvents:["addrendition","removerendition"]},mediaRenditionSelected:{get(t){var e,i,o;let{media:n}=t;return(o=(i=n?.videoRenditions)==null?void 0:i[(e=n.videoRenditions)==null?void 0:e.selectedIndex])==null?void 0:o.id},set(t,e){let{media:i}=e;if(!i?.videoRenditions){console.warn("MediaController: Rendition selection not supported by this media.");return}let o=t,n=Array.prototype.findIndex.call(i.videoRenditions,s=>s.id==o);i.videoRenditions.selectedIndex!=n&&(i.videoRenditions.selectedIndex=n)},mediaEvents:["emptied"],videoRenditionsEvents:["addrendition","removerendition","change"]},mediaAudioTrackList:{get(t){var e;let{media:i}=t;return[...(e=i?.audioTracks)!=null?e:[]]},mediaEvents:["emptied","loadstart"],audioTracksEvents:["addtrack","removetrack"]},mediaAudioTrackEnabled:{get(t){var e,i;let{media:o}=t;return(i=[...(e=o?.audioTracks)!=null?e:[]].find(n=>n.enabled))==null?void 0:i.id},set(t,e){let{media:i}=e;if(!i?.audioTracks){console.warn("MediaChrome: Audio track selection not supported by this media.");return}let o=t;for(let n of i.audioTracks)n.enabled=o==n.id},mediaEvents:["emptied"],audioTracksEvents:["addtrack","removetrack","change"]},mediaIsFullscreen:{get(t){return xo(t)},set(t,e,i){var o,n;t?(Po(e),i.detail&&!((o=e.media)!=null&&o.inert)&&((n=e.media)==null||n.focus())):No(e)},rootEvents:["fullscreenchange","webkitfullscreenchange"],mediaEvents:["webkitbeginfullscreen","webkitendfullscreen","webkitpresentationmodechanged"]},mediaIsCasting:{get(t){var e;let{media:i}=t;return!i?.remote||((e=i.remote)==null?void 0:e.state)==="disconnected"?!1:i.remote.state==="connected"},set(t,e){var i,o;let{media:n}=e;if(n&&!(t&&((i=n.remote)==null?void 0:i.state)!=="disconnected")&&!(!t&&((o=n.remote)==null?void 0:o.state)!=="connected")){if(typeof n.remote.prompt!="function"){console.warn("MediaChrome: Casting is not supported in this environment");return}n.remote.prompt().catch(()=>{})}},remoteEvents:["connect","connecting","disconnect"]},mediaIsAirplaying:{get(){return!1},set(t,e){let{media:i}=e;if(i){if(!(i.webkitShowPlaybackTargetPicker&&d.WebKitPlaybackTargetAvailabilityEvent)){console.error("MediaChrome: received a request to select AirPlay but AirPlay is not supported in this environment");return}i.webkitShowPlaybackTargetPicker()}},mediaEvents:["webkitcurrentplaybacktargetiswirelesschanged"]},mediaFullscreenUnavailable:{get(t){let{media:e}=t;if(!Bo||!ui(e))return B.UNSUPPORTED}},mediaPipUnavailable:{get(t){let{media:e}=t;if(!Ko||!di(e))return B.UNSUPPORTED;if(e?.disablePictureInPicture)return B.UNAVAILABLE}},mediaVolumeUnavailable:{get(t){let{media:e}=t;if(Ct===!1||e?.volume==null)return B.UNSUPPORTED},stateOwnersUpdateHandlers:[t=>{Ct==null&&zn.then(e=>t(e?void 0:B.UNSUPPORTED))}]},mediaCastUnavailable:{get(t,{availability:e="not-available"}={}){var i;let{media:o}=t;if(!Wo||!((i=o?.remote)!=null&&i.state))return B.UNSUPPORTED;if(!(e==null||e==="available"))return B.UNAVAILABLE},stateOwnersUpdateHandlers:[(t,e)=>{var i;let{media:o}=e;return o?(o.disableRemotePlayback||o.hasAttribute("disableremoteplayback")||(i=o?.remote)==null||i.watchAvailability(s=>{t({availability:s?"available":"not-available"})}).catch(s=>{s.name==="NotSupportedError"?t({availability:null}):t({availability:"not-available"})}),()=>{var s;(s=o?.remote)==null||s.cancelWatchAvailability().catch(()=>{})}):void 0}]},mediaAirplayUnavailable:{get(t,e){if(!Vo)return B.UNSUPPORTED;if(e?.availability==="not-available")return B.UNAVAILABLE},mediaEvents:["webkitplaybacktargetavailabilitychanged"],stateOwnersUpdateHandlers:[(t,e)=>{var i;let{media:o}=e;return o?(o.disableRemotePlayback||o.hasAttribute("disableremoteplayback")||(i=o?.remote)==null||i.watchAvailability(s=>{t({availability:s?"available":"not-available"})}).catch(s=>{s.name==="NotSupportedError"?t({availability:null}):t({availability:"not-available"})}),()=>{var s;(s=o?.remote)==null||s.cancelWatchAvailability().catch(()=>{})}):void 0}]},mediaRenditionUnavailable:{get(t){var e;let{media:i}=t;if(!i?.videoRenditions)return B.UNSUPPORTED;if(!((e=i.videoRenditions)!=null&&e.length))return B.UNAVAILABLE},mediaEvents:["emptied","loadstart"],videoRenditionsEvents:["addrendition","removerendition"]},mediaAudioTrackUnavailable:{get(t){var e,i;let{media:o}=t;if(!o?.audioTracks)return B.UNSUPPORTED;if(((i=(e=o.audioTracks)==null?void 0:e.length)!=null?i:0)<=1)return B.UNAVAILABLE},mediaEvents:["emptied","loadstart"],audioTracksEvents:["addtrack","removetrack"]},mediaLang:{get(t){let{options:{mediaLang:e}={}}=t;return e??"en"}}};var Go={[m.MEDIA_PREVIEW_REQUEST](t,e,{detail:i}){var o,n,s;let{media:r}=e,l=i??void 0,u,S;if(r&&l!=null){let[h]=Ae(r,{kind:H.METADATA,label:"thumbnails"}),_=Array.prototype.find.call((o=h?.cues)!=null?o:[],(v,y,g)=>y===0?v.endTime>l:y===g.length-1?v.startTime<=l:v.startTime<=l&&v.endTime>l);if(_){let v=/'^(?:[a-z]+:)?\/\//i.test(_.text)||(n=r?.querySelector('track[label="thumbnails"]'))==null?void 0:n.src,y=new URL(_.text,v);S=new URLSearchParams(y.hash).get("#xywh").split(",").map(ne=>+ne),u=y.href}}let A=t.mediaDuration.get(e),E=(s=t.mediaChaptersCues.get(e).find((h,_,v)=>_===v.length-1&&A===h.endTime?h.startTime<=l&&h.endTime>=l:h.startTime<=l&&h.endTime>l))==null?void 0:s.text;return i!=null&&E==null&&(E=""),{mediaPreviewTime:l,mediaPreviewImage:u,mediaPreviewCoords:S,mediaPreviewChapter:E}},[m.MEDIA_PAUSE_REQUEST](t,e){t["mediaPaused"].set(!0,e)},[m.MEDIA_PLAY_REQUEST](t,e){var i,o,n,s;let r="mediaPaused",u=t.mediaStreamType.get(e)===W.LIVE,S=!((i=e.options)!=null&&i.noAutoSeekToLive),A=t.mediaTargetLiveWindow.get(e)>0;if(u&&S&&!A){let T=(o=t.mediaSeekable.get(e))==null?void 0:o[1];if(T){let E=(s=(n=e.options)==null?void 0:n.seekToLiveOffset)!=null?s:0,h=T-E;t.mediaCurrentTime.set(h,e)}}t[r].set(!1,e)},[m.MEDIA_PLAYBACK_RATE_REQUEST](t,e,{detail:i}){let o="mediaPlaybackRate",n=i;t[o].set(n,e)},[m.MEDIA_MUTE_REQUEST](t,e){t["mediaMuted"].set(!0,e)},[m.MEDIA_UNMUTE_REQUEST](t,e){let i="mediaMuted";t.mediaVolume.get(e)||t.mediaVolume.set(.25,e),t[i].set(!1,e)},[m.MEDIA_LOOP_REQUEST](t,e,{detail:i}){let o="mediaLoop",n=!!i;return t[o].set(n,e),{mediaLoop:n}},[m.MEDIA_VOLUME_REQUEST](t,e,{detail:i}){let o="mediaVolume",n=i;n&&t.mediaMuted.get(e)&&t.mediaMuted.set(!1,e),t[o].set(n,e)},[m.MEDIA_SEEK_REQUEST](t,e,{detail:i}){let o="mediaCurrentTime",n=i;t[o].set(n,e)},[m.MEDIA_SEEK_TO_LIVE_REQUEST](t,e){var i,o,n;let s="mediaCurrentTime",r=(i=t.mediaSeekable.get(e))==null?void 0:i[1];if(Number.isNaN(Number(r)))return;let l=(n=(o=e.options)==null?void 0:o.seekToLiveOffset)!=null?n:0,u=r-l;t[s].set(u,e)},[m.MEDIA_SHOW_SUBTITLES_REQUEST](t,e,{detail:i}){var o;let{options:n}=e,s=Be(e),r=ri(i),l=(o=r[0])==null?void 0:o.language;l&&!n.noSubtitlesLangPref&&d.localStorage.setItem("media-chrome-pref-subtitles-lang",l),be(se.SHOWING,s,r)},[m.MEDIA_DISABLE_SUBTITLES_REQUEST](t,e,{detail:i}){let o=Be(e),n=i??[];be(se.DISABLED,o,n)},[m.MEDIA_TOGGLE_SUBTITLES_REQUEST](t,e,{detail:i}){Ut(e,i)},[m.MEDIA_RENDITION_REQUEST](t,e,{detail:i}){let o="mediaRenditionSelected",n=i;t[o].set(n,e)},[m.MEDIA_AUDIO_TRACK_REQUEST](t,e,{detail:i}){let o="mediaAudioTrackEnabled",n=i;t[o].set(n,e)},[m.MEDIA_ENTER_PIP_REQUEST](t,e){let i="mediaIsPip";t.mediaIsFullscreen.get(e)&&t.mediaIsFullscreen.set(!1,e),t[i].set(!0,e)},[m.MEDIA_EXIT_PIP_REQUEST](t,e){t["mediaIsPip"].set(!1,e)},[m.MEDIA_ENTER_FULLSCREEN_REQUEST](t,e,i){let o="mediaIsFullscreen";t.mediaIsPip.get(e)&&t.mediaIsPip.set(!1,e),t[o].set(!0,e,i)},[m.MEDIA_EXIT_FULLSCREEN_REQUEST](t,e){t["mediaIsFullscreen"].set(!1,e)},[m.MEDIA_ENTER_CAST_REQUEST](t,e){let i="mediaIsCasting";t.mediaIsFullscreen.get(e)&&t.mediaIsFullscreen.set(!1,e),t[i].set(!0,e)},[m.MEDIA_EXIT_CAST_REQUEST](t,e){t["mediaIsCasting"].set(!1,e)},[m.MEDIA_AIRPLAY_REQUEST](t,e){t["mediaIsAirplaying"].set(!0,e)}};var qo=({media:t,fullscreenElement:e,documentElement:i,stateMediator:o=Ke,requestMap:n=Go,options:s={},monitorStateOwnersOnlyWithSubscriptions:r=!0})=>{let l=[],u={options:{...s}},S=Object.freeze({mediaPreviewTime:void 0,mediaPreviewImage:void 0,mediaPreviewCoords:void 0,mediaPreviewChapter:void 0}),A=v=>{v!=null&&(Ot(v,S)||(S=Object.freeze({...S,...v}),l.forEach(y=>y(S))))},T=()=>{let v=Object.entries(o).reduce((y,[g,{get:ne}])=>(y[g]=ne(u),y),{});A(v)},E={},h,_=async(v,y)=>{var g,ne,lt,Ai,Si,yi,ki,Ii,Li,Ri,Mi,Di,wi,Ui,Oi,Ci;let an=!!h;if(h={...u,...h??{},...v},an)return;await $o(...Object.values(v));let Ie=l.length>0&&y===0&&r,Pi=u.media!==h.media,Ni=((g=u.media)==null?void 0:g.textTracks)!==((ne=h.media)==null?void 0:ne.textTracks),xi=((lt=u.media)==null?void 0:lt.videoRenditions)!==((Ai=h.media)==null?void 0:Ai.videoRenditions),Fi=((Si=u.media)==null?void 0:Si.audioTracks)!==((yi=h.media)==null?void 0:yi.audioTracks),Hi=((ki=u.media)==null?void 0:ki.remote)!==((Ii=h.media)==null?void 0:Ii.remote),Bi=u.documentElement!==h.documentElement,Ki=!!u.media&&(Pi||Ie),Vi=!!((Li=u.media)!=null&&Li.textTracks)&&(Ni||Ie),Wi=!!((Ri=u.media)!=null&&Ri.videoRenditions)&&(xi||Ie),$i=!!((Mi=u.media)!=null&&Mi.audioTracks)&&(Fi||Ie),Gi=!!((Di=u.media)!=null&&Di.remote)&&(Hi||Ie),qi=!!u.documentElement&&(Bi||Ie),Kt=Ki||Vi||Wi||$i||Gi||qi,Le=l.length===0&&y===1&&r,Yi=!!h.media&&(Pi||Le),Qi=!!((wi=h.media)!=null&&wi.textTracks)&&(Ni||Le),zi=!!((Ui=h.media)!=null&&Ui.videoRenditions)&&(xi||Le),Xi=!!((Oi=h.media)!=null&&Oi.audioTracks)&&(Fi||Le),ji=!!((Ci=h.media)!=null&&Ci.remote)&&(Hi||Le),Zi=!!h.documentElement&&(Bi||Le),Ji=Yi||Qi||zi||Xi||ji||Zi;if(!(Kt||Ji)){Object.entries(h).forEach(([k,qe])=>{u[k]=qe}),T(),h=void 0;return}Object.entries(o).forEach(([k,{get:qe,mediaEvents:ln=[],textTracksEvents:dn=[],videoRenditionsEvents:un=[],audioTracksEvents:cn=[],remoteEvents:hn=[],rootEvents:mn=[],stateOwnersUpdateHandlers:En=[]}])=>{E[k]||(E[k]={});let V=R=>{let D=qe(u,R);A({[k]:D})},U;U=E[k].mediaEvents,ln.forEach(R=>{U&&Ki&&(u.media.removeEventListener(R,U),E[k].mediaEvents=void 0),Yi&&(h.media.addEventListener(R,V),E[k].mediaEvents=V)}),U=E[k].textTracksEvents,dn.forEach(R=>{var D,q;U&&Vi&&((D=u.media.textTracks)==null||D.removeEventListener(R,U),E[k].textTracksEvents=void 0),Qi&&((q=h.media.textTracks)==null||q.addEventListener(R,V),E[k].textTracksEvents=V)}),U=E[k].videoRenditionsEvents,un.forEach(R=>{var D,q;U&&Wi&&((D=u.media.videoRenditions)==null||D.removeEventListener(R,U),E[k].videoRenditionsEvents=void 0),zi&&((q=h.media.videoRenditions)==null||q.addEventListener(R,V),E[k].videoRenditionsEvents=V)}),U=E[k].audioTracksEvents,cn.forEach(R=>{var D,q;U&&$i&&((D=u.media.audioTracks)==null||D.removeEventListener(R,U),E[k].audioTracksEvents=void 0),Xi&&((q=h.media.audioTracks)==null||q.addEventListener(R,V),E[k].audioTracksEvents=V)}),U=E[k].remoteEvents,hn.forEach(R=>{var D,q;U&&Gi&&((D=u.media.remote)==null||D.removeEventListener(R,U),E[k].remoteEvents=void 0),ji&&((q=h.media.remote)==null||q.addEventListener(R,V),E[k].remoteEvents=V)}),U=E[k].rootEvents,mn.forEach(R=>{U&&qi&&(u.documentElement.removeEventListener(R,U),E[k].rootEvents=void 0),Zi&&(h.documentElement.addEventListener(R,V),E[k].rootEvents=V)});let dt=E[k].stateOwnersUpdateHandlers;if(dt&&Kt&&(Array.isArray(dt)?dt:[dt]).forEach(D=>{typeof D=="function"&&D()}),Ji){let R=En.map(D=>D(V,h)).filter(D=>typeof D=="function");E[k].stateOwnersUpdateHandlers=R.length===1?R[0]:R}else Kt&&(E[k].stateOwnersUpdateHandlers=void 0)}),Object.entries(h).forEach(([k,qe])=>{u[k]=qe}),T(),h=void 0};return _({media:t,fullscreenElement:e,documentElement:i,options:s}),{dispatch(v){let{type:y,detail:g}=v;if(n[y]&&S.mediaErrorCode==null){A(n[y](o,u,v));return}y==="mediaelementchangerequest"?_({media:g}):y==="fullscreenelementchangerequest"?_({fullscreenElement:g}):y==="documentelementchangerequest"?_({documentElement:g}):y==="optionschangerequest"&&(Object.entries(g??{}).forEach(([ne,lt])=>{u.options[ne]=lt}),T())},getState(){return S},subscribe(v){return _({},l.length+1),l.push(v),v(S),()=>{let y=l.indexOf(v);y>=0&&(_({},l.length-1),l.splice(y,1))}}}};var fi=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},c=(t,e,i)=>(fi(t,e,"read from private field"),i?i.call(t):e.get(t)),$=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},X=(t,e,i,o)=>(fi(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),he=(t,e,i)=>(fi(t,e,"access private method"),i),ie,ot,b,G,nt,Z,Pt,st,Nt,hi,ye,xt,mi,rt,Ft,Ei,Jo,en=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Enter"," ","f","m","k","c","l","j",">","<","p"],Yo=10,Qo=.025,zo=.25,Zn=.25,Jn=2,a={DEFAULT_SUBTITLES:"defaultsubtitles",DEFAULT_STREAM_TYPE:"defaultstreamtype",DEFAULT_DURATION:"defaultduration",FULLSCREEN_ELEMENT:"fullscreenelement",HOTKEYS:"hotkeys",KEYBOARD_BACKWARD_SEEK_OFFSET:"keyboardbackwardseekoffset",KEYBOARD_FORWARD_SEEK_OFFSET:"keyboardforwardseekoffset",KEYBOARD_DOWN_VOLUME_STEP:"keyboarddownvolumestep",KEYBOARD_UP_VOLUME_STEP:"keyboardupvolumestep",KEYS_USED:"keysused",LANG:"lang",LOOP:"loop",LIVE_EDGE_OFFSET:"liveedgeoffset",NO_AUTO_SEEK_TO_LIVE:"noautoseektolive",NO_DEFAULT_STORE:"nodefaultstore",NO_HOTKEYS:"nohotkeys",NO_MUTED_PREF:"nomutedpref",NO_SUBTITLES_LANG_PREF:"nosubtitleslangpref",NO_VOLUME_PREF:"novolumepref",SEEK_TO_LIVE_OFFSET:"seektoliveoffset"},pi=class extends ve{constructor(){super(),$(this,Nt),$(this,xt),$(this,rt),$(this,Ei),this.mediaStateReceivers=[],this.associatedElementSubscriptions=new Map,$(this,ie,new Mt(this,a.HOTKEYS)),$(this,ot,void 0),$(this,b,void 0),$(this,G,null),$(this,nt,void 0),$(this,Z,void 0),$(this,Pt,i=>{var o;(o=c(this,b))==null||o.dispatch(i)}),$(this,st,void 0),$(this,ye,i=>{let{key:o,shiftKey:n}=i;if(!(n&&(o==="/"||o==="?")||en.includes(o))){this.removeEventListener("keyup",c(this,ye));return}this.keyboardShortcutHandler(i)}),this.associateElement(this);let e={};X(this,nt,i=>{Object.entries(i).forEach(([o,n])=>{if(o in e&&e[o]===n)return;this.propagateMediaState(o,n);let s=o.toLowerCase(),r=new d.CustomEvent(no[s],{composed:!0,detail:n});this.dispatchEvent(r)}),e=i})}static get observedAttributes(){return super.observedAttributes.concat(a.NO_HOTKEYS,a.HOTKEYS,a.DEFAULT_STREAM_TYPE,a.DEFAULT_SUBTITLES,a.DEFAULT_DURATION,a.NO_MUTED_PREF,a.NO_VOLUME_PREF,a.LANG,a.LOOP,a.LIVE_EDGE_OFFSET,a.SEEK_TO_LIVE_OFFSET,a.NO_AUTO_SEEK_TO_LIVE)}get mediaStore(){return c(this,b)}set mediaStore(e){var i,o;if(c(this,b)&&((i=c(this,Z))==null||i.call(this),X(this,Z,void 0)),X(this,b,e),!c(this,b)&&!this.hasAttribute(a.NO_DEFAULT_STORE)){he(this,Nt,hi).call(this);return}X(this,Z,(o=c(this,b))==null?void 0:o.subscribe(c(this,nt)))}get fullscreenElement(){var e;return(e=c(this,ot))!=null?e:this}set fullscreenElement(e){var i;this.hasAttribute(a.FULLSCREEN_ELEMENT)&&this.removeAttribute(a.FULLSCREEN_ELEMENT),X(this,ot,e),(i=c(this,b))==null||i.dispatch({type:"fullscreenelementchangerequest",detail:this.fullscreenElement})}get defaultSubtitles(){return I(this,a.DEFAULT_SUBTITLES)}set defaultSubtitles(e){L(this,a.DEFAULT_SUBTITLES,e)}get defaultStreamType(){return K(this,a.DEFAULT_STREAM_TYPE)}set defaultStreamType(e){x(this,a.DEFAULT_STREAM_TYPE,e)}get defaultDuration(){return pt(this,a.DEFAULT_DURATION)}set defaultDuration(e){vt(this,a.DEFAULT_DURATION,e)}get noHotkeys(){return I(this,a.NO_HOTKEYS)}set noHotkeys(e){L(this,a.NO_HOTKEYS,e)}get keysUsed(){return K(this,a.KEYS_USED)}set keysUsed(e){x(this,a.KEYS_USED,e)}get liveEdgeOffset(){return pt(this,a.LIVE_EDGE_OFFSET)}set liveEdgeOffset(e){vt(this,a.LIVE_EDGE_OFFSET,e)}get noAutoSeekToLive(){return I(this,a.NO_AUTO_SEEK_TO_LIVE)}set noAutoSeekToLive(e){L(this,a.NO_AUTO_SEEK_TO_LIVE,e)}get noVolumePref(){return I(this,a.NO_VOLUME_PREF)}set noVolumePref(e){L(this,a.NO_VOLUME_PREF,e)}get noMutedPref(){return I(this,a.NO_MUTED_PREF)}set noMutedPref(e){L(this,a.NO_MUTED_PREF,e)}get noSubtitlesLangPref(){return I(this,a.NO_SUBTITLES_LANG_PREF)}set noSubtitlesLangPref(e){L(this,a.NO_SUBTITLES_LANG_PREF,e)}get noDefaultStore(){return I(this,a.NO_DEFAULT_STORE)}set noDefaultStore(e){L(this,a.NO_DEFAULT_STORE,e)}get resolvedLang(){return fo()}attributeChangedCallback(e,i,o){var n,s,r,l,u,S,A,T,E,h,_,v;if(super.attributeChangedCallback(e,i,o),e===a.NO_HOTKEYS)o!==i&&o===""?(this.hasAttribute(a.HOTKEYS)&&console.warn("Media Chrome: Both `hotkeys` and `nohotkeys` have been set. All hotkeys will be disabled."),this.disableHotkeys()):o!==i&&o===null&&this.enableHotkeys(),he(this,rt,Ft).call(this);else if(e===a.HOTKEYS)c(this,ie).value=o,he(this,rt,Ft).call(this);else if(e===a.DEFAULT_SUBTITLES&&o!==i)(n=c(this,b))==null||n.dispatch({type:"optionschangerequest",detail:{defaultSubtitles:this.hasAttribute(a.DEFAULT_SUBTITLES)}});else if(e===a.DEFAULT_STREAM_TYPE)(r=c(this,b))==null||r.dispatch({type:"optionschangerequest",detail:{defaultStreamType:(s=this.getAttribute(a.DEFAULT_STREAM_TYPE))!=null?s:void 0}});else if(e===a.LIVE_EDGE_OFFSET&&o!==i)(l=c(this,b))==null||l.dispatch({type:"optionschangerequest",detail:{liveEdgeOffset:this.hasAttribute(a.LIVE_EDGE_OFFSET)?+this.getAttribute(a.LIVE_EDGE_OFFSET):void 0,seekToLiveOffset:this.hasAttribute(a.SEEK_TO_LIVE_OFFSET)?+this.getAttribute(a.SEEK_TO_LIVE_OFFSET):this.hasAttribute(a.LIVE_EDGE_OFFSET)?+this.getAttribute(a.LIVE_EDGE_OFFSET):void 0}});else if(e===a.SEEK_TO_LIVE_OFFSET&&o!==i)(u=c(this,b))==null||u.dispatch({type:"optionschangerequest",detail:{seekToLiveOffset:this.hasAttribute(a.SEEK_TO_LIVE_OFFSET)?+this.getAttribute(a.SEEK_TO_LIVE_OFFSET):this.hasAttribute(a.LIVE_EDGE_OFFSET)?+this.getAttribute(a.LIVE_EDGE_OFFSET):void 0}});else if(e===a.NO_AUTO_SEEK_TO_LIVE)(S=c(this,b))==null||S.dispatch({type:"optionschangerequest",detail:{noAutoSeekToLive:this.hasAttribute(a.NO_AUTO_SEEK_TO_LIVE)}});else if(e===a.FULLSCREEN_ELEMENT){let y=o?(A=this.getRootNode())==null?void 0:A.getElementById(o):void 0;X(this,ot,y),(T=c(this,b))==null||T.dispatch({type:"fullscreenelementchangerequest",detail:this.fullscreenElement})}else e===a.LANG&&o!==i?(vo(o),(E=c(this,b))==null||E.dispatch({type:"optionschangerequest",detail:{mediaLang:o}})):e===a.LOOP&&o!==i?(h=c(this,b))==null||h.dispatch({type:m.MEDIA_LOOP_REQUEST,detail:o!=null}):e===a.NO_VOLUME_PREF&&o!==i?(_=c(this,b))==null||_.dispatch({type:"optionschangerequest",detail:{noVolumePref:this.hasAttribute(a.NO_VOLUME_PREF)}}):e===a.NO_MUTED_PREF&&o!==i&&((v=c(this,b))==null||v.dispatch({type:"optionschangerequest",detail:{noMutedPref:this.hasAttribute(a.NO_MUTED_PREF)}}))}connectedCallback(){var e,i,o;this.associateElement(this),!c(this,b)&&!this.hasAttribute(a.NO_DEFAULT_STORE)&&he(this,Nt,hi).call(this),(e=c(this,b))==null||e.dispatch({type:"documentelementchangerequest",detail:O}),(i=c(this,b))==null||i.dispatch({type:"fullscreenelementchangerequest",detail:this.fullscreenElement}),super.connectedCallback(),c(this,b)&&!c(this,Z)&&X(this,Z,(o=c(this,b))==null?void 0:o.subscribe(c(this,nt))),c(this,st)!==void 0&&c(this,b)&&this.media&&setTimeout(()=>{var n,s,r;(s=(n=this.media)==null?void 0:n.textTracks)!=null&&s.length&&((r=c(this,b))==null||r.dispatch({type:m.MEDIA_TOGGLE_SUBTITLES_REQUEST,detail:c(this,st)}))},0),this.hasAttribute(a.NO_HOTKEYS)?this.disableHotkeys():this.enableHotkeys()}disconnectedCallback(){var e,i,o,n,s,r;if((e=super.disconnectedCallback)==null||e.call(this),this.disableHotkeys(),c(this,b)){let l=c(this,b).getState();X(this,st,!!((i=l.mediaSubtitlesShowing)!=null&&i.length)),(o=c(this,b))==null||o.dispatch({type:"fullscreenelementchangerequest",detail:void 0}),(n=c(this,b))==null||n.dispatch({type:"documentelementchangerequest",detail:void 0}),(s=c(this,b))==null||s.dispatch({type:m.MEDIA_TOGGLE_SUBTITLES_REQUEST,detail:!1})}c(this,Z)&&((r=c(this,Z))==null||r.call(this),X(this,Z,void 0)),this.unassociateElement(this),c(this,G)&&(c(this,G).remove(),X(this,G,null))}mediaSetCallback(e){var i;super.mediaSetCallback(e),(i=c(this,b))==null||i.dispatch({type:"mediaelementchangerequest",detail:e}),e.hasAttribute("tabindex")||(e.tabIndex=-1)}mediaUnsetCallback(e){var i;super.mediaUnsetCallback(e),(i=c(this,b))==null||i.dispatch({type:"mediaelementchangerequest",detail:void 0})}propagateMediaState(e,i){Zo(this.mediaStateReceivers,e,i)}associateElement(e){if(!e)return;let{associatedElementSubscriptions:i}=this;if(i.has(e))return;let o=this.registerMediaStateReceiver.bind(this),n=this.unregisterMediaStateReceiver.bind(this),s=ss(e,o,n);Object.values(m).forEach(r=>{e.addEventListener(r,c(this,Pt))}),i.set(e,s)}unassociateElement(e){if(!e)return;let{associatedElementSubscriptions:i}=this;if(!i.has(e))return;i.get(e)(),i.delete(e),Object.values(m).forEach(n=>{e.removeEventListener(n,c(this,Pt))})}registerMediaStateReceiver(e){if(!e)return;let i=this.mediaStateReceivers;i.indexOf(e)>-1||(i.push(e),c(this,b)&&Object.entries(c(this,b).getState()).forEach(([n,s])=>{Zo([e],n,s)}))}unregisterMediaStateReceiver(e){let i=this.mediaStateReceivers,o=i.indexOf(e);o<0||i.splice(o,1)}enableHotkeys(){this.addEventListener("keydown",he(this,xt,mi))}disableHotkeys(){this.removeEventListener("keydown",he(this,xt,mi)),this.removeEventListener("keyup",c(this,ye))}get hotkeys(){return c(this,ie)}set hotkeys(e){x(this,a.HOTKEYS,e)}keyboardShortcutHandler(e){var i,o,n,s,r,l,u,S,A;let T=e.target;if(((n=(o=(i=T.getAttribute(a.KEYS_USED))==null?void 0:i.split(" "))!=null?o:T?.keysUsed)!=null?n:[]).map(g=>g==="Space"?" ":g).filter(Boolean).includes(e.key))return;let h,_,v;if(!(c(this,ie).contains(It(e.key))||e.shiftKey&&(e.key==="/"||e.key==="?")&&c(this,ie).contains("noshift+/")))switch(e.key){case" ":case"k":h=c(this,b).getState().mediaPaused?m.MEDIA_PLAY_REQUEST:m.MEDIA_PAUSE_REQUEST,this.dispatchEvent(new d.CustomEvent(h,{composed:!0,bubbles:!0}));break;case"m":h=this.mediaStore.getState().mediaVolumeLevel==="off"?m.MEDIA_UNMUTE_REQUEST:m.MEDIA_MUTE_REQUEST,this.dispatchEvent(new d.CustomEvent(h,{composed:!0,bubbles:!0}));break;case"f":h=this.mediaStore.getState().mediaIsFullscreen?m.MEDIA_EXIT_FULLSCREEN_REQUEST:m.MEDIA_ENTER_FULLSCREEN_REQUEST,this.dispatchEvent(new d.CustomEvent(h,{composed:!0,bubbles:!0}));break;case"c":this.dispatchEvent(new d.CustomEvent(m.MEDIA_TOGGLE_SUBTITLES_REQUEST,{composed:!0,bubbles:!0}));break;case"ArrowLeft":case"j":{let g=this.hasAttribute(a.KEYBOARD_BACKWARD_SEEK_OFFSET)?+this.getAttribute(a.KEYBOARD_BACKWARD_SEEK_OFFSET):Yo;_=Math.max(((s=this.mediaStore.getState().mediaCurrentTime)!=null?s:0)-g,0),v=new d.CustomEvent(m.MEDIA_SEEK_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case"ArrowRight":case"l":{let g=this.hasAttribute(a.KEYBOARD_FORWARD_SEEK_OFFSET)?+this.getAttribute(a.KEYBOARD_FORWARD_SEEK_OFFSET):Yo;_=Math.max(((r=this.mediaStore.getState().mediaCurrentTime)!=null?r:0)+g,0),v=new d.CustomEvent(m.MEDIA_SEEK_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case"ArrowUp":{let g=this.hasAttribute(a.KEYBOARD_UP_VOLUME_STEP)?+this.getAttribute(a.KEYBOARD_UP_VOLUME_STEP):Qo;_=Math.min(((l=this.mediaStore.getState().mediaVolume)!=null?l:1)+g,1),v=new d.CustomEvent(m.MEDIA_VOLUME_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case"ArrowDown":{let g=this.hasAttribute(a.KEYBOARD_DOWN_VOLUME_STEP)?+this.getAttribute(a.KEYBOARD_DOWN_VOLUME_STEP):Qo;_=Math.max(((u=this.mediaStore.getState().mediaVolume)!=null?u:1)-g,0),v=new d.CustomEvent(m.MEDIA_VOLUME_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case"<":{let g=(S=this.mediaStore.getState().mediaPlaybackRate)!=null?S:1;_=Math.max(g-zo,Zn).toFixed(2),v=new d.CustomEvent(m.MEDIA_PLAYBACK_RATE_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case">":{let g=(A=this.mediaStore.getState().mediaPlaybackRate)!=null?A:1;_=Math.min(g+zo,Jn).toFixed(2),v=new d.CustomEvent(m.MEDIA_PLAYBACK_RATE_REQUEST,{composed:!0,bubbles:!0,detail:_}),this.dispatchEvent(v);break}case"/":case"?":{e.shiftKey&&he(this,Ei,Jo).call(this);break}case"p":{h=this.mediaStore.getState().mediaIsPip?m.MEDIA_EXIT_PIP_REQUEST:m.MEDIA_ENTER_PIP_REQUEST,v=new d.CustomEvent(h,{composed:!0,bubbles:!0}),this.dispatchEvent(v);break}default:break}}};ie=new WeakMap;ot=new WeakMap;b=new WeakMap;G=new WeakMap;nt=new WeakMap;Z=new WeakMap;Pt=new WeakMap;st=new WeakMap;Nt=new WeakSet;hi=function(){var t;this.mediaStore=qo({media:this.media,fullscreenElement:this.fullscreenElement,options:{defaultSubtitles:this.hasAttribute(a.DEFAULT_SUBTITLES),defaultDuration:this.hasAttribute(a.DEFAULT_DURATION)?+this.getAttribute(a.DEFAULT_DURATION):void 0,defaultStreamType:(t=this.getAttribute(a.DEFAULT_STREAM_TYPE))!=null?t:void 0,liveEdgeOffset:this.hasAttribute(a.LIVE_EDGE_OFFSET)?+this.getAttribute(a.LIVE_EDGE_OFFSET):void 0,seekToLiveOffset:this.hasAttribute(a.SEEK_TO_LIVE_OFFSET)?+this.getAttribute(a.SEEK_TO_LIVE_OFFSET):this.hasAttribute(a.LIVE_EDGE_OFFSET)?+this.getAttribute(a.LIVE_EDGE_OFFSET):void 0,noAutoSeekToLive:this.hasAttribute(a.NO_AUTO_SEEK_TO_LIVE),noVolumePref:this.hasAttribute(a.NO_VOLUME_PREF),noMutedPref:this.hasAttribute(a.NO_MUTED_PREF),noSubtitlesLangPref:this.hasAttribute(a.NO_SUBTITLES_LANG_PREF)}})};ye=new WeakMap;xt=new WeakSet;mi=function(t){var e;let{metaKey:i,altKey:o,ctrlKey:n,key:s,shiftKey:r}=t,l=r&&(s==="/"||s==="?");if(l&&((e=c(this,G))!=null&&e.open)){this.removeEventListener("keyup",c(this,ye));return}if(i||o||n||!l&&!en.includes(s)){this.removeEventListener("keyup",c(this,ye));return}let u=t.target,S=u instanceof HTMLElement&&(u.tagName.toLowerCase()==="media-volume-range"||u.tagName.toLowerCase()==="media-time-range");[" ","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(s)&&!c(this,ie).contains(It(s))&&!S&&t.preventDefault(),this.addEventListener("keyup",c(this,ye),{once:!0})};rt=new WeakSet;Ft=function(){c(this,G)&&(c(this,G).hotkeys=c(this,ie).value||void 0,(this.noHotkeys||c(this,ie).contains("noshift+/"))&&(c(this,G).open=!1))};Ei=new WeakSet;Jo=function(){c(this,G)||(X(this,G,O.createElement("media-keyboard-shortcuts-dialog")),he(this,rt,Ft).call(this),this.appendChild(c(this,G))),c(this,G).open=!0};var es=Object.values(f),ts=Object.values(Wt),tn=t=>{var e,i,o,n;let{observedAttributes:s}=t.constructor;!s&&((e=t.nodeName)!=null&&e.includes("-"))&&(d.customElements.upgrade(t),{observedAttributes:s}=t.constructor);let r=(n=(o=(i=t?.getAttribute)==null?void 0:i.call(t,P.MEDIA_CHROME_ATTRIBUTES))==null?void 0:o.split)==null?void 0:n.call(o,/\s+/);return Array.isArray(s||r)?(s||r).filter(l=>es.includes(l)):[]},is=t=>{var e,i;return(e=t.nodeName)!=null&&e.includes("-")&&d.customElements.get((i=t.nodeName)==null?void 0:i.toLowerCase())&&!(t instanceof d.customElements.get(t.nodeName.toLowerCase()))&&d.customElements.upgrade(t),ts.some(o=>o in t)},vi=t=>is(t)||!!tn(t).length,Xo=t=>{var e;return(e=t?.join)==null?void 0:e.call(t,":")},jo={[f.MEDIA_SUBTITLES_LIST]:ai,[f.MEDIA_SUBTITLES_SHOWING]:ai,[f.MEDIA_SEEKABLE]:Xo,[f.MEDIA_BUFFERED]:t=>t?.map(Xo).join(" "),[f.MEDIA_PREVIEW_COORDS]:t=>t?.join(" "),[f.MEDIA_RENDITION_LIST]:Mo,[f.MEDIA_AUDIO_TRACK_LIST]:Do},os=async(t,e,i)=>{var o,n;if(t.isConnected||await Dt(0),typeof i=="boolean"||i==null)return L(t,e,i);if(typeof i=="number")return vt(t,e,i);if(typeof i=="string")return x(t,e,i);if(Array.isArray(i)&&!i.length)return t.removeAttribute(e);let s=(n=(o=jo[e])==null?void 0:o.call(jo,i))!=null?n:i;return t.setAttribute(e,s)},ns=t=>{var e;return!!((e=t.closest)!=null&&e.call(t,'*[slot="media"]'))},Se=(t,e)=>{if(ns(t))return;let i=(n,s)=>{var r,l;vi(n)&&s(n);let{children:u=[]}=n??{},S=(l=(r=n?.shadowRoot)==null?void 0:r.children)!=null?l:[];[...u,...S].forEach(T=>Se(T,s))},o=t?.nodeName.toLowerCase();if(o.includes("-")&&!vi(t)){d.customElements.whenDefined(o).then(()=>{i(t,e)});return}i(t,e)},Zo=(t,e,i)=>{t.forEach(o=>{if(e in o){o[e]=i;return}let n=tn(o),s=e.toLowerCase();n.includes(s)&&os(o,s,i)})},ss=(t,e,i)=>{Se(t,e);let o=A=>{var T;let E=(T=A?.composedPath()[0])!=null?T:A.target;e(E)},n=A=>{var T;let E=(T=A?.composedPath()[0])!=null?T:A.target;i(E)};t.addEventListener(m.REGISTER_MEDIA_STATE_RECEIVER,o),t.addEventListener(m.UNREGISTER_MEDIA_STATE_RECEIVER,n);let s=A=>{A.forEach(T=>{let{addedNodes:E=[],removedNodes:h=[],type:_,target:v,attributeName:y}=T;_==="childList"?(Array.prototype.forEach.call(E,g=>Se(g,e)),Array.prototype.forEach.call(h,g=>Se(g,i))):_==="attributes"&&y===P.MEDIA_CHROME_ATTRIBUTES&&(vi(v)?e(v):i(v))})},r=[],l=A=>{let T=A.target;T.name!=="media"&&(r.forEach(E=>Se(E,i)),r=[...T.assignedElements({flatten:!0})],r.forEach(E=>Se(E,e)))};t.addEventListener("slotchange",l);let u=new MutationObserver(s);return u.observe(t,{childList:!0,attributes:!0,subtree:!0}),()=>{Se(t,i),t.removeEventListener("slotchange",l),u.disconnect(),t.removeEventListener(m.REGISTER_MEDIA_STATE_RECEIVER,o),t.removeEventListener(m.UNREGISTER_MEDIA_STATE_RECEIVER,n)}};d.customElements.get("media-controller")||d.customElements.define("media-controller",pi);var Ve={PLACEMENT:"placement",BOUNDS:"bounds"};function rs(t){return`
    <style>
      :host {
        --_tooltip-background-color: var(--media-tooltip-background-color, var(--media-secondary-color, rgba(20, 20, 30, .7)));
        --_tooltip-background: var(--media-tooltip-background, var(--_tooltip-background-color));
        --_tooltip-arrow-half-width: calc(var(--media-tooltip-arrow-width, 12px) / 2);
        --_tooltip-arrow-height: var(--media-tooltip-arrow-height, 5px);
        --_tooltip-arrow-background: var(--media-tooltip-arrow-color, var(--_tooltip-background-color));
        position: relative;
        pointer-events: none;
        display: var(--media-tooltip-display, inline-flex);
        justify-content: center;
        align-items: center;
        box-sizing: border-box;
        z-index: var(--media-tooltip-z-index, 1);
        background: var(--_tooltip-background);
        color: var(--media-text-color, var(--media-primary-color, rgb(238 238 238)));
        font: var(--media-font,
          var(--media-font-weight, 400)
          var(--media-font-size, 13px) /
          var(--media-text-content-height, var(--media-control-height, 18px))
          var(--media-font-family, helvetica neue, segoe ui, roboto, arial, sans-serif));
        padding: var(--media-tooltip-padding, .35em .7em);
        border: var(--media-tooltip-border, none);
        border-radius: var(--media-tooltip-border-radius, 5px);
        filter: var(--media-tooltip-filter, drop-shadow(0 0 4px rgba(0, 0, 0, .2)));
        white-space: var(--media-tooltip-white-space, nowrap);
      }

      :host([hidden]) {
        display: none;
      }

      img, svg {
        display: inline-block;
      }

      #arrow {
        position: absolute;
        width: 0px;
        height: 0px;
        border-style: solid;
        display: var(--media-tooltip-arrow-display, block);
      }

      :host(:not([placement])),
      :host([placement="top"]) {
        position: absolute;
        bottom: calc(100% + var(--media-tooltip-distance, 12px));
        left: 50%;
        transform: translate(calc(-50% - var(--media-tooltip-offset-x, 0px)), 0);
      }
      :host(:not([placement])) #arrow,
      :host([placement="top"]) #arrow {
        top: 100%;
        left: 50%;
        border-width: var(--_tooltip-arrow-height) var(--_tooltip-arrow-half-width) 0 var(--_tooltip-arrow-half-width);
        border-color: var(--_tooltip-arrow-background) transparent transparent transparent;
        transform: translate(calc(-50% + var(--media-tooltip-offset-x, 0px)), 0);
      }

      :host([placement="right"]) {
        position: absolute;
        left: calc(100% + var(--media-tooltip-distance, 12px));
        top: 50%;
        transform: translate(0, -50%);
      }
      :host([placement="right"]) #arrow {
        top: 50%;
        right: 100%;
        border-width: var(--_tooltip-arrow-half-width) var(--_tooltip-arrow-height) var(--_tooltip-arrow-half-width) 0;
        border-color: transparent var(--_tooltip-arrow-background) transparent transparent;
        transform: translate(0, -50%);
      }

      :host([placement="bottom"]) {
        position: absolute;
        top: calc(100% + var(--media-tooltip-distance, 12px));
        left: 50%;
        transform: translate(calc(-50% - var(--media-tooltip-offset-x, 0px)), 0);
      }
      :host([placement="bottom"]) #arrow {
        bottom: 100%;
        left: 50%;
        border-width: 0 var(--_tooltip-arrow-half-width) var(--_tooltip-arrow-height) var(--_tooltip-arrow-half-width);
        border-color: transparent transparent var(--_tooltip-arrow-background) transparent;
        transform: translate(calc(-50% + var(--media-tooltip-offset-x, 0px)), 0);
      }

      :host([placement="left"]) {
        position: absolute;
        right: calc(100% + var(--media-tooltip-distance, 12px));
        top: 50%;
        transform: translate(0, -50%);
      }
      :host([placement="left"]) #arrow {
        top: 50%;
        left: 100%;
        border-width: var(--_tooltip-arrow-half-width) 0 var(--_tooltip-arrow-half-width) var(--_tooltip-arrow-height);
        border-color: transparent transparent transparent var(--_tooltip-arrow-background);
        transform: translate(0, -50%);
      }
      
      :host([placement="none"]) #arrow {
        display: none;
      }
    </style>
    <slot></slot>
    <div id="arrow"></div>
  `}var We=class extends d.HTMLElement{constructor(){if(super(),this.updateXOffset=()=>{var e;if(!ho(this,{checkOpacity:!1,checkVisibilityCSS:!1}))return;let i=this.placement;if(i==="left"||i==="right"){this.style.removeProperty("--media-tooltip-offset-x");return}let o=getComputedStyle(this),n=(e=Re(this,"#"+this.bounds))!=null?e:co(this);if(!n)return;let{x:s,width:r}=n.getBoundingClientRect(),{x:l,width:u}=this.getBoundingClientRect(),S=l+u,A=s+r,T=o.getPropertyValue("--media-tooltip-offset-x"),E=T?parseFloat(T.replace("px","")):0,h=o.getPropertyValue("--media-tooltip-container-margin"),_=h?parseFloat(h.replace("px","")):0,v=l-s+E-_,y=S-A+E+_;if(v<0){this.style.setProperty("--media-tooltip-offset-x",`${v}px`);return}if(y>0){this.style.setProperty("--media-tooltip-offset-x",`${y}px`);return}this.style.removeProperty("--media-tooltip-offset-x")},!this.shadowRoot){this.attachShadow(this.constructor.shadowRootOptions);let e=j(this.attributes);this.shadowRoot.innerHTML=this.constructor.getTemplateHTML(e)}if(this.arrowEl=this.shadowRoot.querySelector("#arrow"),Object.prototype.hasOwnProperty.call(this,"placement")){let e=this.placement;delete this.placement,this.placement=e}}static get observedAttributes(){return[Ve.PLACEMENT,Ve.BOUNDS]}get placement(){return K(this,Ve.PLACEMENT)}set placement(e){x(this,Ve.PLACEMENT,e)}get bounds(){return K(this,Ve.BOUNDS)}set bounds(e){x(this,Ve.BOUNDS,e)}};We.shadowRootOptions={mode:"open"};We.getTemplateHTML=rs;d.customElements.get("media-tooltip")||d.customElements.define("media-tooltip",We);var _i=We;var bi=(t,e,i)=>{if(!e.has(t))throw TypeError("Cannot "+i)},w=(t,e,i)=>(bi(t,e,"read from private field"),i?i.call(t):e.get(t)),ke=(t,e,i)=>{if(e.has(t))throw TypeError("Cannot add the same private member more than once");e instanceof WeakSet?e.add(t):e.set(t,i)},Ht=(t,e,i,o)=>(bi(t,e,"write to private field"),o?o.call(t,i):e.set(t,i),i),on=(t,e,i)=>(bi(t,e,"access private method"),i),J,Ge,Ti,nn,Ee,$e,Bt,gi,sn,me={TOOLTIP_PLACEMENT:"tooltipplacement",DISABLED:"disabled",NO_TOOLTIP:"notooltip"};function as(t,e={}){return`
    <style>
      :host {
        position: relative;
        font: var(--media-font,
          var(--media-font-weight, bold)
          var(--media-font-size, 14px) /
          var(--media-text-content-height, var(--media-control-height, 24px))
          var(--media-font-family, helvetica neue, segoe ui, roboto, arial, sans-serif));
        color: var(--media-text-color, var(--media-primary-color, rgb(238 238 238)));
        background: var(--media-control-background, var(--media-secondary-color, rgb(20 20 30 / .7)));
        padding: var(--media-button-padding, var(--media-control-padding, 10px));
        justify-content: var(--media-button-justify-content, center);
        display: inline-flex;
        align-items: center;
        vertical-align: middle;
        box-sizing: border-box;
        transition: background .15s linear;
        pointer-events: auto;
        cursor: var(--media-cursor, pointer);
        -webkit-tap-highlight-color: transparent;
      }

      
      :host(:focus-visible) {
        box-shadow: var(--media-focus-box-shadow, inset 0 0 0 2px rgb(27 127 204 / .9));
        outline: 0;
      }
      
      :host(:where(:focus)) {
        box-shadow: none;
        outline: 0;
      }

      :host(:hover) {
        background: var(--media-control-hover-background, rgba(50 50 70 / .7));
      }

      slot[name="icon"] {
        display: inline-flex;
        align-items: center;
      }

      svg, img, ::slotted(svg), ::slotted(img) {
        width: var(--media-button-icon-width);
        height: var(--media-button-icon-height, var(--media-control-height, 24px));
        transform: var(--media-button-icon-transform);
        transition: var(--media-button-icon-transition);
        fill: var(--media-icon-color, var(--media-primary-color, rgb(238 238 238)));
        vertical-align: middle;
        max-width: 100%;
        max-height: 100%;
        min-width: 100%;
      }

      media-tooltip {
        
        max-width: 0;
        overflow-x: clip;
        opacity: 0;
        transition: opacity .3s, max-width 0s 9s;
      }

      :host(:hover) media-tooltip,
      :host(:focus-visible) media-tooltip {
        max-width: 100vw;
        opacity: 1;
        transition: opacity .3s;
      }

      :host([notooltip]) slot[name="tooltip"] {
        display: none;
      }
    </style>

    ${this.getSlotTemplateHTML(t,e)}

    <slot name="tooltip">
      <media-tooltip part="tooltip" aria-hidden="true">
        <template shadowrootmode="${_i.shadowRootOptions.mode}">
          ${_i.getTemplateHTML({})}
        </template>
        <slot name="tooltip-content">
          ${this.getTooltipContentHTML(t)}
        </slot>
      </media-tooltip>
    </slot>
  `}function ls(t,e){return`
    <slot></slot>
  `}function ds(){return""}var oe=class extends d.HTMLElement{constructor(){if(super(),ke(this,Ti),ke(this,gi),ke(this,J,void 0),this.preventClick=!1,this.tooltipEl=null,ke(this,Ge,e=>{this.preventClick||this.handleClick(e),setTimeout(w(this,Ee),0)}),ke(this,Ee,()=>{var e,i;(i=(e=this.tooltipEl)==null?void 0:e.updateXOffset)==null||i.call(e)}),ke(this,$e,e=>{let{key:i}=e;if(!this.keysUsed.includes(i)){this.removeEventListener("keyup",w(this,$e));return}this.preventClick||this.handleClick(e)}),ke(this,Bt,e=>{let{metaKey:i,altKey:o,key:n}=e;if(i||o||!this.keysUsed.includes(n)){this.removeEventListener("keyup",w(this,$e));return}this.addEventListener("keyup",w(this,$e),{once:!0})}),!this.shadowRoot){this.attachShadow(this.constructor.shadowRootOptions);let e=j(this.attributes),i=this.constructor.getTemplateHTML(e);this.shadowRoot.setHTMLUnsafe?this.shadowRoot.setHTMLUnsafe(i):this.shadowRoot.innerHTML=i}this.tooltipEl=this.shadowRoot.querySelector("media-tooltip")}static get observedAttributes(){return["disabled",me.TOOLTIP_PLACEMENT,P.MEDIA_CONTROLLER,f.MEDIA_LANG]}enable(){this.addEventListener("click",w(this,Ge)),this.addEventListener("keydown",w(this,Bt)),this.tabIndex=0}disable(){this.removeEventListener("click",w(this,Ge)),this.removeEventListener("keydown",w(this,Bt)),this.removeEventListener("keyup",w(this,$e)),this.tabIndex=-1}attributeChangedCallback(e,i,o){var n,s,r,l,u;e===P.MEDIA_CONTROLLER?(i&&((s=(n=w(this,J))==null?void 0:n.unassociateElement)==null||s.call(n,this),Ht(this,J,null)),o&&this.isConnected&&(Ht(this,J,(r=this.getRootNode())==null?void 0:r.getElementById(o)),(u=(l=w(this,J))==null?void 0:l.associateElement)==null||u.call(l,this))):e==="disabled"&&o!==i?o==null?this.enable():this.disable():e===me.TOOLTIP_PLACEMENT&&this.tooltipEl&&o!==i?this.tooltipEl.placement=o:e===f.MEDIA_LANG&&(this.shadowRoot.querySelector('slot[name="tooltip-content"]').innerHTML=this.constructor.getTooltipContentHTML()),on(this,Ti,nn).call(this)&&w(this,Ee).call(this)}connectedCallback(){var e,i,o;let{style:n}=Et(this.shadowRoot,":host");n.setProperty("display",`var(--media-control-display, var(--${this.localName}-display, inline-flex))`),this.hasAttribute("disabled")?this.disable():this.enable(),this.setAttribute("role","button");let s=this.getAttribute(P.MEDIA_CONTROLLER);s&&(Ht(this,J,(e=this.getRootNode())==null?void 0:e.getElementById(s)),(o=(i=w(this,J))==null?void 0:i.associateElement)==null||o.call(i,this)),d.customElements.whenDefined("media-tooltip").then(()=>on(this,gi,sn).call(this))}disconnectedCallback(){var e,i;this.disable(),(i=(e=w(this,J))==null?void 0:e.unassociateElement)==null||i.call(e,this),Ht(this,J,null),this.removeEventListener("mouseenter",w(this,Ee)),this.removeEventListener("focus",w(this,Ee)),this.removeEventListener("click",w(this,Ge))}get keysUsed(){return["Enter"," "]}get tooltipPlacement(){return K(this,me.TOOLTIP_PLACEMENT)}set tooltipPlacement(e){x(this,me.TOOLTIP_PLACEMENT,e)}get mediaController(){return K(this,P.MEDIA_CONTROLLER)}set mediaController(e){x(this,P.MEDIA_CONTROLLER,e)}get disabled(){return I(this,me.DISABLED)}set disabled(e){L(this,me.DISABLED,e)}get noTooltip(){return I(this,me.NO_TOOLTIP)}set noTooltip(e){L(this,me.NO_TOOLTIP,e)}handleClick(e){}};J=new WeakMap;Ge=new WeakMap;Ti=new WeakSet;nn=function(){try{return this.matches(":hover, :focus-visible")}catch{return this.matches(":hover, :focus")}};Ee=new WeakMap;$e=new WeakMap;Bt=new WeakMap;gi=new WeakSet;sn=function(){this.addEventListener("mouseenter",w(this,Ee)),this.addEventListener("focus",w(this,Ee)),this.addEventListener("click",w(this,Ge));let t=this.tooltipPlacement;t&&this.tooltipEl&&(this.tooltipEl.placement=t)};oe.shadowRootOptions={mode:"open"};oe.getTemplateHTML=as;oe.getSlotTemplateHTML=ls;oe.getTooltipContentHTML=ds;d.customElements.get("media-chrome-button")||d.customElements.define("media-chrome-button",oe);var us=`<svg aria-hidden="true" viewBox="0 0 24 24">
  <path d="m6 21 15-9L6 3v18Z"/>
</svg>`,cs=`<svg aria-hidden="true" viewBox="0 0 24 24">
  <path d="M6 20h4V4H6v16Zm8-16v16h4V4h-4Z"/>
</svg>`;function hs(t){return`
    <style>
      :host([${f.MEDIA_PAUSED}]) slot[name=pause],
      :host(:not([${f.MEDIA_PAUSED}])) slot[name=play] {
        display: none !important;
      }

      :host([${f.MEDIA_PAUSED}]) slot[name=tooltip-pause],
      :host(:not([${f.MEDIA_PAUSED}])) slot[name=tooltip-play] {
        display: none;
      }
    </style>

    <slot name="icon">
      <slot name="play">${us}</slot>
      <slot name="pause">${cs}</slot>
    </slot>
  `}function ms(){return`
    <slot name="tooltip-play">${ae("Play")}</slot>
    <slot name="tooltip-pause">${ae("Pause")}</slot>
  `}var rn=t=>{let e=t.mediaPaused?ae("play"):ae("pause");t.setAttribute("aria-label",e)},at=class extends oe{static get observedAttributes(){return[...super.observedAttributes,f.MEDIA_PAUSED,f.MEDIA_ENDED]}connectedCallback(){super.connectedCallback(),rn(this)}attributeChangedCallback(e,i,o){super.attributeChangedCallback(e,i,o),(e===f.MEDIA_PAUSED||e===f.MEDIA_LANG)&&rn(this)}get mediaPaused(){return I(this,f.MEDIA_PAUSED)}set mediaPaused(e){L(this,f.MEDIA_PAUSED,e)}handleClick(){let e=this.mediaPaused?m.MEDIA_PLAY_REQUEST:m.MEDIA_PAUSE_REQUEST;this.dispatchEvent(new d.CustomEvent(e,{composed:!0,bubbles:!0}))}};at.getSlotTemplateHTML=hs;at.getTooltipContentHTML=ms;d.customElements.get("media-play-button")||d.customElements.define("media-play-button",at);})();
