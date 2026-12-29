import {useMemo} from 'react'
import {Globe2,ChevronDown,ExternalLink,MapPin} from 'lucide-react'
import {Wall,Outside} from './Camera'
import world from '../lib/world.json'
import {orderWorld,areaTitle,inArea} from '../lib/world.mjs'

const none={}
const ignore=()=>{}
const countries=Object.keys(world.places).sort((a,b)=>world.places[a][0].localeCompare(world.places[b][0],'ja'))
const regions=['アジア','ヨーロッパ','北米・中米','南米','アフリカ','オセアニア']
export function WorldPicker({area,choose,mode,favs}){
 const pool=world.videos.filter(c=>mode===1||(mode===2?favs.includes(c[2]):mode===c[3]))
 const choice=(a,cls='')=>{
  const count=pool.filter(c=>inArea(world,c,a)).length
  if(!count)return null
  return <button type="button" key={a} aria-pressed={a===area} onClick={()=>choose(a)} className={cls+(a===area?' chosen':'')}>
   {areaTitle(world,a)}<small>{count}</small>
  </button>
 }
 return <div className="choicepanel worldPicker">
  {choice(0,'everywhere')}{!pool.length&&<p className="help">お気に入りはまだありません</p>}
  {regions.filter(r=>pool.some(c=>inArea(world,c,r))).map(r=><div className="arearow" key={r}>
    <div className="continent">{choice(r)}</div>
    <div className="nations">{countries.filter(k=>world.places[k][1]===r).map(k=>choice(k))}</div>
  </div>)}
 </div>
}
export function WorldInfo(){
 const total=world.videos.length
 const animals=world.videos.filter(c=>c[3]===4).length
 return <>
  <div className="worldSummary"><Globe2/><b>{countries.length}の国・地域　{total}台</b></div>
  <p className="help">街・人 {total-animals}台　動物 {animals}台<br/>カメラ名の上は現地時刻。街がにぎわう時間帯や動物が見やすい時間帯のカメラを優先しています。</p>
  {[['YouTube','https://www.youtube.com/','各カメラの配信元'],['Camlisted','https://camlisted.com/','ライブ配信の検索'],['World Watcher','https://worldwatcher.live/','撮影場所の確認']].map(([name,url,label])=><Outside key={name} cls="line" href={url}><b className="grow">{name}</b><small>{label}</small><ExternalLink size={15}/></Outside>)}
 </>
}
export function WorldWall({now,area,setArea,refresh,open,pop,mode,setMode,favs,setFavs}){
 const base=useMemo(()=>orderWorld(world,Date.now()),[refresh])
 const name=areaTitle(world,area)
 const region=<button type="button" className="pref worldArea" onClick={()=>open(3)} aria-label={'国・地域を選ぶ　'+name}>
  {area?<MapPin/>:<Globe2/>}<span>{name}</span><ChevronDown/>
 </button>
 return <Wall now={now} base={base} live={none} p={area} refresh={refresh} mode={mode} setMode={setMode}
  favs={favs} setFavs={setFavs} region={region} pop={pop} reset={refresh} viewed={ignore} clearArea={()=>setArea(0)}/>
}
