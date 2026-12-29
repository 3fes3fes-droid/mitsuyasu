import {useCallback,useEffect,useRef,useState} from 'react'
import {Minimize,Maximize,ChevronDown} from 'lucide-react'

export function useCinema(){
 const root=useRef(null), timer=useRef(null), source=useRef(null)
 const [full,setFull]=useState(false),[native,setNative]=useState(false)
 const [shown,reveal]=useState(false)
 const hide=useCallback(()=>{
   clearTimeout(timer.current)
   if(root.current?.querySelector('.cinemaBar')?.contains(document.activeElement))root.current.focus({preventScroll:true})
   reveal(false)
 },[])
 const wake=useCallback(()=>{
   reveal(true)
   clearTimeout(timer.current)
   timer.current=setTimeout(hide,3500)
 },[hide])
 const finish=useCallback(()=>{
   clearTimeout(timer.current)
   setFull(false);setNative(false);reveal(false)
   const button=source.current
   if(button)requestAnimationFrame(()=>button.isConnected&&button.focus?.({preventScroll:true}))
   source.current=null
 },[])
 const exit=useCallback(async()=>{
   try{
    if(document.fullscreenElement===root.current&&document.exitFullscreen)await document.exitFullscreen()
    else if(document.webkitFullscreenElement===root.current)document.webkitExitFullscreen()
   }catch{}
   finish()
 },[finish])
 const enter=useCallback(e=>{
   const wall=root.current
   if(!wall||document.fullscreenElement===wall)return
   source.current=e?.currentTarget instanceof HTMLElement?e.currentTarget:document.activeElement
   // This ancestor survives changes to the selected camera, layout and player.
   setFull(true);wake()
   try{
    const request=wall.requestFullscreen||wall.webkitRequestFullscreen
    if(request)Promise.resolve(request.call(wall)).catch(()=>{})
   }catch{}
   requestAnimationFrame(()=>wall.focus({preventScroll:true}))
 },[wake])
 useEffect(()=>{
   function sync(){
    const el=document.fullscreenElement||document.webkitFullscreenElement
    if(el===root.current){setNative(true);setFull(true);wake()}
    else if(!el&&source.current)finish()
   }
   document.addEventListener('fullscreenchange',sync)
   document.addEventListener('webkitfullscreenchange',sync)
   return ()=>{
    document.removeEventListener('fullscreenchange',sync)
    document.removeEventListener('webkitfullscreenchange',sync)
    clearTimeout(timer.current)
   }
 },[finish,wake])
 useEffect(()=>{
   if(!full||!root.current)return
   const wall=root.current
   const others=Array.from(wall.parentElement.children).filter(el=>el!==wall&&!el.inert)
   for(const el of others)el.inert=true
   return ()=>{for(const el of others)el.inert=false}
 },[full])
 return {root,full,native,shown,enter,exit,wake,hide}
}

export function ExpandButton({onClick,disabled}){
 return <button type="button" className="expandButton" title="全画面" aria-label="全画面" onClick={onClick} disabled={disabled}><Maximize/><span>全画面</span></button>
}

export function CinemaBar({cinema,children,title}){
 const {shown,wake,hide,exit,native}=cinema
 const done=native?'全画面を終了':'拡大表示を終了'
 return <div className="cinemaTop">
  <button className="edge" aria-label="操作を表示" onPointerEnter={e=>{if(e.pointerType==='mouse')wake()}} onPointerMove={e=>{if(e.pointerType==='mouse')wake()}} onClick={wake} onTouchStart={wake}
    onFocus={e=>{if(e.target.matches(':focus-visible'))wake()}}><span/></button>
  <div className="cinemaBar" aria-hidden={!shown} inert={!shown}
   onPointerMove={wake} onPointerDown={wake} onFocus={wake} onKeyDown={wake}>
   <strong>{title}</strong>
   {children}
   <button type="button" title={done+'（Esc）'} aria-label={done} className="endCinema" onClick={exit}><Minimize/><span>終了</span></button>
   <button type="button" title="操作を隠す" aria-label="操作を隠す" className="hideBar" onClick={hide}><ChevronDown/></button>
  </div>
 </div>
}
