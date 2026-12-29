import {photoList} from './hooks'
const root='https://gvs.weathernews.jp/livecam/'
const minute=60000
const valid=new Map()
const maxAge=12*minute
function probe(url,signal){
 if(signal.aborted)return Promise.resolve(false)
 if(valid.has(url))return Promise.resolve(true)
 return new Promise(resolve=>{
  const image=new Image()
  const done=ok=>{
   clearTimeout(timer)
   signal.removeEventListener('abort',cancel)
   image.onload=image.onerror=null
   if(ok){
    if(valid.size>=180)valid.delete(valid.keys().next().value)
    valid.set(url,true)
   }
   resolve(ok)
  }
  const cancel=()=>{done(false);image.removeAttribute('src')}
  const timer=setTimeout(cancel,3900)
  signal.addEventListener('abort',cancel,{once:true})
  image.referrerPolicy='no-referrer'
  image.onload=()=>done(image.naturalWidth>16)
  image.onerror=()=>done(false)
  image.src=url
 })
}
// The JPG and WebP archives use different file names and time zones.
// Only present an image with its own confirmed timestamp.
export async function framesFor(id,big,force,signal,receive){
 const base=root+id+'/640/'
 if(id.length===9){
  const rows=(await photoList(force))?.[id]?.frames||[]
  const frames=rows.filter(([time,file])=>Number.isSafeInteger(time)&&/^\d{14}$/.test(file)).map(([time,file])=>[time,base+file+'.jpg'])
  if(!signal.aborted)receive(frames)
  return
 }
 const now=Date.now(),end=Math.floor(now/minute)*minute
 const frames=[]
 const attempt=async n=>{
  const time=end-n*minute
  const stamp=new Date(time+9*3600000).toISOString().slice(0,16).replace(/[^0-9]/g,'')+'00'
  const url=base+stamp+'.webp'
  if(await probe(url,signal))frames.push([time,url])
 }
 // Overview tiles use the provider's latest image. Preload the time
 // sequence only for the enlarged camera, cancelling on a channel change.
 if(!big){receive([]);return}
 for(let i=1;i<=11&&!signal.aborted;i+=2){
  await Promise.all([attempt(i),attempt(i+1)])
  if(signal.aborted)return
  frames.sort((a,b)=>b[0]-a[0])
  if(frames.length)receive(frames.slice(0,10))
  if(frames.length>=10||(!frames.length&&i>=5))break
 }
 if(!signal.aborted&&!frames.length)receive([])
}
export const currentFrame=(frame,now)=>frame&&now>=frame[0]&&now-frame[0]<maxAge?frame:null
