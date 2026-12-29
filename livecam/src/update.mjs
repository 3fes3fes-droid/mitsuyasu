import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {fetchData,aList,parks,day} from './lib/feed.mjs'
const dir=process.argv[2]||'./snapshots'
await mkdir(dir,{recursive:true})
const read=async k=>JSON.parse(await readFile(join(dir,k+'.json'),'utf8').catch(()=>'{}'))
const save=(k,data)=>writeFile(join(dir,k+'.json'),JSON.stringify(data)+'\n')
const status=await read('status'),extra=await read('extra'),today=day()
const pause=t=>new Promise(r=>setTimeout(r,t))
const get=async url=>{
 const res=await fetch(url,{signal:AbortSignal.timeout(13000),headers:{'Accept':'text/html, application/json, text/plain; q=0.9','Accept-Language':'ja-JP,ja;q=0.9','User-Agent':'Mozilla/5.0 (compatible; JapanNow/1.0)'}})
 if(!res.ok)throw Error('HTTP '+res.status)
 return res.text()
}
const tally={}
async function collect(dest,kind,id=''){
 const key=kind+id
 try{
  const data=await fetchData(kind,String(id),get)
  if(kind==='events'?data.date!==today:!data.time)throw Error('no current timestamp')
  if(!data.rows)throw Error('missing rows')
  dest[key]={...data,checked:Date.now()}
  tally[kind]=(tally[kind]||0)+1
 }catch(e){console.log(key, String(e.message).slice(0,90))}
}
async function series(dest,kind,ids,delay){
 for (const id of ids){
  const prior=dest[kind+id]
  if(kind==='events'&&prior?.date===today&&prior.checked>Date.now()-6*3600000)continue
  if(kind==='video'&&prior?.checked>Date.now()-3600000)continue
  await collect(dest,kind,id)
  await pause(delay)
 }
}
const seq=Array.from({length:47},(_,i)=>i+1)
await Promise.all([
 series(status,'rail',aList,450),series(status,'wait',Object.keys(parks),450),
 ...['sky','weather','people'].map(k=>collect(status,k)),
 series(extra,'events',[0,...seq],1050),series(extra,'video',seq,1000)
])
console.log('Updated',tally)
if(!Object.keys(tally).length) throw Error('No upstream available')
await save('status',status)
await save('extra',extra)
console.log('Totals',Object.keys(status).length,Object.keys(extra).length)

// Older JPG cameras use per-camera timestamps with variable seconds. Keep the
// provider's actual filenames. The browser loads every image from its source.
const catalog=JSON.parse(await readFile(process.argv[3]||new URL('../data/cams.json',import.meta.url),'utf8'))
const previous=await read('photos')
const jpg=catalog.pictures.filter(c=>/^\d{9}$/.test(c[2]))
const history={},pending=[]
for(const [, ,id,path] of jpg){
 if(previous[id])history[id]=previous[id]
 if(!previous[id]||previous[id].checked<Date.now()-9*60000)pending.push({id,path})
}
let updated=0,backoff=false
async function collectHistory(){
 while(pending.length&&!backoff){
  const {id,path}=pending.shift()
  try{
   const {frames}=await fetchData('photo',path+id,get)
   const known=frames.filter(([time,src])=>Number.isFinite(time)&&/\/640\/\d{14}\.jpg$/.test(src)).slice(0,10).map(([time,src])=>[time,src.split('/').pop().slice(0,-4)])
   if(!known.length)throw Error('no valid JPG')
   history[id]={checked:Date.now(),frames:known}
   updated++
  }catch(e){
   if(/HTTP (403|429)/.test(e.message))backoff=true
   console.log('Skipped camera',id,e.message.slice(0,40))
  }
  await pause(660)
 }
}
await Promise.all([collectHistory(),collectHistory()])
console.log('Camera history',updated,'refreshed,',Object.keys(history).length,'available of',jpg.length)
await save('photos',Object.fromEntries(Object.keys(history).sort().map(id=>[id,history[id]])))
