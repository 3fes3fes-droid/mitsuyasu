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
 ...['sky','weather','people','traincrowd'].map(k=>collect(status,k)),
 series(extra,'events',[0,...seq],1050),series(extra,'video',seq,1000)
])
console.log('Updated',tally)
if(!Object.keys(tally).length) throw Error('No upstream available')
await save('status',status)
await save('extra',extra)
console.log('Totals',Object.keys(status).length,Object.keys(extra).length)
