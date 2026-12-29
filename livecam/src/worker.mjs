import {fetchData,aList,parks} from './lib/feed.mjs'
import cams from '../data/cams.json'
const photos=new Set(cams.pictures.map(a=>a[3]+a[2]))
const allowedOrigin='https://3fes3fes-droid.github.io'
const site=allowedOrigin+'/mitsuyasu/livecam/'
const headers={'Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Methods':'GET, OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
const result=(value,status=200,ttl=0)=>Response.json(value,{status,headers:ttl?{...headers,'Cache-Control':'public, max-age='+ttl}:headers})
function allowed(k,id){
 if(k==='photo')return photos.has(id)
 if(k==='rail')return aList.map(String).includes(id)
 if(k==='wait')return Object.hasOwn(parks,id)
 if(k==='events'||k==='video')return /^(?:[1-9]|[1-3][0-9]|4[0-7])$/.test(id)||k==='events'&&id==='0'
 return ['weather','sky','people','traincrowd'].includes(k)&&id===''
}
const cache=new Map()
async function load(kind,key){
 let ttl=3600
 const get=async(url,seconds)=>{
  ttl=Math.min(ttl,seconds)
  const resp=await fetch(url,{headers:{'Accept':'text/html, application/json, text/plain; q=0.9','Accept-Language':'ja-JP,ja;q=0.9','User-Agent':'Mozilla/5.0 (compatible; JapanNow/1.0)'},signal:AbortSignal.timeout(10500),cf:{cacheTtl:seconds,cacheEverything:true}})
  if(!resp.ok)throw Error('upstream '+resp.status)
  return resp.text()
 }
 const data=await fetchData(kind,key,get)
 return {data,ttl}
}
export default {async fetch(req){
 const url=new URL(req.url)
 if(url.pathname==='/')return Response.redirect(site,302)
 if(url.pathname!=='/api/feed')return result({unavailable:true},404)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='GET')return result({unavailable:true},405)
 const kind=url.searchParams.get('kind'),key=url.searchParams.get('key')||''
 if(!allowed(kind,key))return result({unavailable:true},400)
 const index=kind+'/'+key
 let entry=cache.get(index)
 if(!entry||entry.until<=Date.now()){
  if(cache.size>=450)cache.delete(cache.keys().next().value)
  entry={value:load(kind,key),until:Date.now()+12000}
  cache.set(index,entry)
 }
 try{
  const {data,ttl}=await entry.value
  if(!entry.ready){entry.ready=true;entry.until=Date.now()+ttl*1000}
  return result(data,200,Math.max(1,Math.min(75,Math.floor((entry.until-Date.now())/1000))))
 }catch{cache.delete(index);return result({unavailable:true},503)}
}}
