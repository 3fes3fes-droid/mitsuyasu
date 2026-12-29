import {useEffect, useRef, useState} from 'react'
import {ExternalLink, Play, RefreshCw} from 'lucide-react'

const base='https://www.youtube.com'
export function YouTubeLink({id,small=false,children,cls=''}) {
 return <a className={'ytLink '+cls} href={base+'/watch?v='+encodeURIComponent(id)} target="_blank" rel="noopener" referrerPolicy="strict-origin-when-cross-origin" title="YouTubeで見る">
  <span className="ytMark"><Play fill="currentColor" size={13}/></span>{children||(small?'YouTube':'YouTubeで見る')}<ExternalLink/>
 </a>
}

// The native iframe also works when the optional JS control script cannot load.
let apiReady
function youTubeApi(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!apiReady)apiReady=new Promise((ok,fail)=>{
  const original=window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady=()=>{
   ok(window.YT)
   original?.()
  }
  const script=document.createElement('script')
  script.async=true
  script.src=base+'/iframe_api'
  script.referrerPolicy='strict-origin-when-cross-origin'
  script.onerror=()=>{apiReady=null;script.remove();fail(Error('API unavailable'))}
  document.head.appendChild(script)
 })
 return apiReady
}
const problems={
 2:'無効な動画',5:'読み込みエラー',100:'配信終了・非公開',
 101:'YouTubeでのみ視聴可能',150:'YouTubeでのみ視聴可能',153:'再生元を確認できません'
}

export function Player({id,title,report,markDirect}){
 const container=useRef(null), channel=useRef(null)
 const [failure,fail]=useState(null),[attempt,retry]=useState(0)
 // One iframe per visible slot. Loading a new stream does not tear it down.
 useEffect(()=>{
  const box=container.current
  let cancelled=false,instance,timer,ready=false,active='',media=null,broken=false
  const frame=document.createElement('iframe')
  const params=new URLSearchParams({
   autoplay:'1',mute:'1',playsinline:'1',controls:'1',enablejsapi:'1',origin:location.origin,rel:'0',hl:'ja',fs:'0'
  })
  frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen 'none'"
  frame.referrerPolicy='strict-origin-when-cross-origin'
  const status=value=>{if(!cancelled)report(value)}
  const clear=()=>clearTimeout(timer)
  const problem=code=>{
   if(cancelled||!active)return
   clear()
   if(code===101||code===150||code===100)markDirect(active)
   status('error')
   fail({id:active,message:problems[code]||'再生できません'})
   broken=true
  }
  const change=code=>{
   if(cancelled)return
   if(code===1){clear();fail(null);status('playing')}
   if(code===2){clear();status('paused')}
   if(code===0){clear();status('ended');if(active)markDirect(active)}
   if(code===3){clear();status('buffering');timer=setTimeout(()=>status('check'),9500)}
  }
  function navigate(){
   frame.src=base+'/embed/'+encodeURIComponent(active)+'?'+params
   if(frame.parentNode!==box)box.replaceChildren(frame)
  }
  function load(){
   try{instance.loadVideoById(active)}
   catch{ready=false;navigate()}
  }
  function tune(next,name){
   frame.title=name+'のYouTubeプレーヤー'
   if(active===next)return
   active=next
   fail(null);clear();status('loading')
   timer=setTimeout(()=>status('check'),9000)
   if(ready&&instance?.loadVideoById&&!broken){load();return}
   if(broken||instance){retry(v=>v+1);return}
   media=next;navigate()
  }
  frame.onerror=()=>problem(-1)
  channel.current=tune
  youTubeApi().then(YT=>{
   if(cancelled||!frame.isConnected)return
   instance=new YT.Player(frame,{
    events:{
     onReady:e=>{
       if(cancelled)return
       ready=true
       if(active!==media)load()
       else change(e.target.getPlayerState())
     },
     onStateChange:e=>change(e.data),
     onAutoplayBlocked:()=>{if(!cancelled){clear();status('blocked')}},
     onError:e=>problem(e.data)
    }
   })
  }).catch(()=>{if(!cancelled){clear();status('native')}})
  return ()=>{
   cancelled=true;clear();channel.current=null
   try{instance?.destroy()}catch{}
   box.replaceChildren()
  }
 },[attempt,report,markDirect])
 useEffect(()=>channel.current?.(id,title),[id,title,attempt])
 const error=failure?.id===id?failure.message:''
 return <>
  <div ref={container} className="playerHost" hidden={!!error}/>
  {error&&<div className="playProblem" role="status">
    <strong>{error}</strong>
    <div><YouTubeLink id={id}/><button className="btn" onClick={()=>{fail(null);retry(v=>v+1)}}><RefreshCw/>再試行</button></div>
  </div>}
 </>
}
