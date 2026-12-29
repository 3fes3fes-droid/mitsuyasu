import {useState,useEffect} from 'react'
import {weather,clouds,day} from '../lib/feed.mjs'

const dataRoot='https://raw.githubusercontent.com/3fes3fes-droid/mitsuyasu/livecam-data/'
const getJSON=async (u,timeout=14500)=>{
 const response=await fetch(u,{signal:AbortSignal.timeout(timeout),credentials:'omit'})
 if(!response.ok)throw Error('unavailable')
 return response.json()
}
const cache=new Map()
function cached(key,seconds,fn,force){
 const now=Date.now(),prev=cache.get(key)
 if(prev&&now-prev.t<(force?2000:seconds*1000))return prev.promise
 const promise=fn().catch(e=>{if(cache.get(key)?.promise===promise)cache.delete(key);throw e})
 cache.set(key,{t:now,promise})
 if(cache.size>450)cache.delete(cache.keys().next().value)
 return promise
}
const files=(name,force)=>cached('file:'+name,name==='extra'?600:name==='photos'?240:110,()=>getJSON(dataRoot+name+'.json?at='+Math.floor(Date.now()/(force?30000:120000))),force)
export const photoList=force=>files('photos',force)
const direct=async url=>{
 const r=await fetch(url,{signal:AbortSignal.timeout(8500),credentials:'omit'})
 if(!r.ok)throw Error('upstream')
 return r.text()
}
export function useClock(){
 const [time,setTime]=useState(0)
 useEffect(()=>{const update=()=>setTime(Date.now());update();const id=setInterval(update,1000);return()=>clearInterval(id)},[])
 return time
}
function saved(key){try{return JSON.parse(localStorage.getItem('now47-'+key))}catch{return null}}
function keep(key,value){try{localStorage.setItem('now47-'+key,JSON.stringify(value))}catch{}}
export function useOptions(key,initial){
 const [val,set]=useState(()=>saved(key)??initial)
 return [val,x=>{keep(key,x);set(x)}]
}

export function useSources(tick,refresh,place,tab){
 const [base,baseSet]=useState(null),[data,set]=useState({}),[failed,fail]=useState(false),[daily,ev]=useState({}),[live,liveSet]=useState({})
 useEffect(()=>{
  let off=false
  Promise.all(['cams','ev','st','status'].map(k=>getJSON('./data/'+k+'.json?v=3'))).then(([cam,events,stations,status])=>{
   if(off)return
   baseSet({...cam,events,stations})
   const init={}
   for(const [key,v] of Object.entries(status)){
    const last=saved(key)
    init[key]={...(last?.time>v.time?last:v),backup:true}
   }
   set(init)
  }).catch(()=>{if(!off)fail(true)})
  return()=>{off=true}
 },[])
 const ready=!!base&&tab!==5
 useEffect(()=>{
  if(!ready||!tick||document.hidden)return
  let off=false
  const force=!!refresh&&Date.now()-refresh<3000
  const accept=(key,row,backup=false)=>{
   if(off||!row?.time||!row.rows)return
   if((saved(key)?.time||0)<=row.time)keep(key,row)
   set(last=>last[key]?.time>row.time||last[key]?.time===row.time&&backup&&!last[key].backup?last:{...last,[key]:{...row,backup}})
  }
  files('status',force).then(s=>{
   for(const [k,v] of Object.entries(s))accept(k,v,!v.checked||Date.now()-v.checked>1800000)
  }).catch(()=>{})
  // Both providers allow public browser reads. The GitHub snapshots
  // above are also available on networks where the direct request fails.
  for(const [kind,load,ttl] of [['weather',weather,240],['sky',clouds,900]]){
   cached('browser:'+kind,ttl,()=>load(direct),force).then(v=>accept(kind,v)).catch(()=>{})
  }
  return()=>{off=true}
 },[ready,tick,refresh])
 const today=tick?day(tick*120000):''
 useEffect(()=>{
  if(!ready||!today||document.hidden)return
  let off=false
  const force=!!refresh&&Date.now()-refresh<2400
  files('extra',force).then(items=>{
   if(off)return
   const events={},videos={}
   for(let i=0;i<=47;i++){
    const s=items['events'+i]
    if(s?.date===today)events[i]=s
    const v=items['video'+i]
    if(v?.rows?.length&&Date.now()-v.time<86400000)videos[i]=v.rows
   }
   ev(events);liveSet(videos)
  }).catch(()=>{})
  return()=>{off=true}
 },[ready,today,refresh,Math.floor(tick/5)])
 return {base,data,failed,daily,live}
}
