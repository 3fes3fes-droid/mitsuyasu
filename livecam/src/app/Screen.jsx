'use client'
import {useState,useEffect,useMemo} from 'react'
import {Map as MapIcon,Globe2,ChevronDown,TrainFront,Users,CalendarDays,CloudSun,RefreshCw,MapPin,X,Info,ExternalLink,ChevronLeft} from 'lucide-react'
import {useClock,useOptions,useSources} from './hooks'
import {WorldWall,WorldPicker,WorldInfo} from './World'
import {NowStrip,Details,railRows} from './Panels'
import {Wall,Btn,Empty,Outside} from './Camera'
import {day,parks,JMA,prefs,zone,zones,aList} from '../lib/feed.mjs'
import {stamp,schedule,old,md,hm} from '../lib/schedule.mjs'
const tabs=[[0,'日本',MapIcon],[5,'世界',Globe2],[1,'天気',CloudSun],[2,'鉄道',TrainFront],[3,'混雑',Users],[4,'イベント',CalendarDays]]
const anchors=['','weather','rail','crowd','events','world']
const srcs=[['Open-Meteo','https://open-meteo.com/','47代表地点の空模様（推定）'],['ウェザーニュース','https://weathernews.jp/onebox/livecam/','定点写真'],['Japan Live Cam','https://japan-livecam.com/','動画配信の検索'],['CameraViewer','https://cameraviewer.info/','動画配信の検索'],['気象庁 アメダス',JMA,'観測値を加工して掲載'],['Yahoo! 路線情報','https://transit.yahoo.co.jp/diainfo','鉄道運行（レスキューナウ）'],['PULSE','https://pulseapp.jp/now','店舗別の混雑目安'],['NAVITIME','https://www.navitime.co.jp/traininfo/reports','電車の混雑投稿'],['Powered by Queue-Times.com','https://queue-times.com/','施設の待ち時間'],['ウォーカープラス','https://www.walkerplus.com/event_list/today/','開催予定'],['イルミネーションガイド','https://illumi.walkerplus.com/','点灯時間の予定']]
function Picker({set,place,cams}){
 return <div className="choicepanel">
 <button onClick={()=>set(0)} className={place===0?'chosen':''}>全国 <small>47都道府県</small></button>
 {aList.map(a=><div key={a} className="arearow"><strong>{a===6?'九州・沖縄':zones[a]}</strong>
 <div>{prefs.map((name,i)=>zone(i)===a&&<button key={i} onClick={()=>set(i)} className={place===i?'chosen':''}>{name}<small>{cams.get(i)}</small></button>)}</div>
 </div>)}</div>
}
export default function Screen(){
 const now=useClock(),[tab,to]=useState(0),[place,pref]=useOptions('pref',0),[refresh,setRefresh]=useState(0)
 const [pop,open]=useState(0),[area,setArea]=useState(0)
 const world=tab===5
 const [worldMode,setWorldMode]=useState(1),[worldFavs,setWorldFavs]=useOptions('worldFavs',[])
 const [mode,setMode]=useOptions('media2',1),[favs,setFavs]=useOptions('favs',[]),[station,viewed]=useState(13),[reset,init]=useState(0)
 const tk=Math.floor(now/120000)
 const {base,data,failed,daily,live}=useSources(tk,refresh,place,tab)
 const counts=useMemo(()=>{
  const d=new Map(),seen=new Set(base?.unlisted||[])
  if(base)for(const [p,,id] of [...base.videos,...base.pictures,...Object.values(live).flat()]){
   if(seen.has(id))continue
   seen.add(id)
   d.set(p,1+(d.get(p)||0))
  }
  return d
 },[base,live])
 const rows=useMemo(()=>railRows(data,place),[data,place])
 const minute=Math.floor(now/60000)
 const events=useMemo(()=>{
  if(!base)return []
  const results=new Map(),stamp=minute*60000
  for(const row of base.events)if(!place||row[0]===place)results.set(row[1],[row,!row[9]?base.capture:null])
  for(const source of Object.values(daily)){
   if(source.date!==day(stamp))continue
   for(const row of source.rows)if(!place||row[0]===place){
    let prev=results.get(row[1])
    if(prev?.[0]?.[8])results.set(row[1],[[...row.slice(0,8),prev[0][8]],source.date])
    else results.set(row[1],[row,source.date])
   }
  }
  return [...results.values()].map(([e,d])=>schedule(e,stamp,d)).filter(Boolean).sort((a,b)=>a.state-b.state||Number(a.note)-Number(b.note)||a.left-b.left)
 },[base,place,minute,daily])
 const go=(t,p)=>{
  if(typeof p==='number')pref(p)
  if(tab!==t)window.history.pushState(null,'',location.pathname+location.search+(anchors[t]?'#'+anchors[t]:''))
  to(t);open(0);window.scrollTo(0,0)
 }
 useEffect(()=>{
  const restore=()=>{to(Math.max(0,anchors.indexOf(location.hash.slice(1))));open(0)}
  restore()
  window.addEventListener('hashchange',restore)
  window.addEventListener('popstate',restore)
  return()=>{window.removeEventListener('hashchange',restore);window.removeEventListener('popstate',restore)}
 },[])
 useEffect(()=>{
  const esc=e=>{if(e.key==='Escape')open(0)}
  const wake=()=>{if(!document.hidden)setRefresh(Date.now())}
  document.addEventListener('keydown',esc)
  document.addEventListener('visibilitychange',wake)
  return()=>{document.removeEventListener('keydown',esc);document.removeEventListener('visibilitychange',wake)}
 },[])
 if((!base&&!world)||!now)return <main className="loading"><img alt="" width="55" height="55" src="./favicon.svg"/><b>ライブカメラ</b>{failed?<button className="btn" onClick={()=>location.reload()}>読み込みを再試行</button>:<span>読み込み中</span>}</main>
 const dt=new Date(now+324e5),iso=dt.toISOString(),busy=now-refresh<5000
 const stale=[data.weather,...aList.map(a=>data['rail'+a]),data.people].filter(d=>old(d?.time,now,35)).length
 const region=<button className="pref" onClick={()=>open(1)} aria-label={'地域を選ぶ　'+prefs[place]}><MapPin/>{prefs[place]}<ChevronDown/></button>
 return <main>
 <header className="top">
  <button className="logo" onClick={()=>{pref(0);go(0);setMode(1);init(n=>n+1)}}><img src="./favicon.svg" width="36" height="36" alt=""/><span>ライブカメラ</span></button>
  <nav>{tabs.map(([i,label,I])=><button key={i} aria-current={tab===i?'page':undefined} onClick={()=>go(i)} className={tab===i?'navsel':''}><I/>{label}</button>)}</nav>
  <div className="clock"><span>{dt.getUTCMonth()+1}月{dt.getUTCDate()}日（{'日月火水木金土'[dt.getUTCDay()]}）</span><b>{iso.slice(11,16)}<em>{iso.slice(16,19)}</em></b></div>
  <div className="actions">
   <Btn title="最新情報を取得" cls={busy?'busy':''} onClick={()=>setRefresh(Date.now())}><RefreshCw/></Btn>
   <Btn title="情報源と更新時刻" cls={!world&&stale?'warn':''} onClick={()=>open(2)}><Info/></Btn>
  </div>
 </header>
 {!world&&tab!==0&&<div className="context">
  <div className="area">
   {region}
   <div className="quick">{[0,20,22,13,27,1,40,47].map(i=><button key={i} className={place===i?'chosen':''} onClick={()=>pref(i)}>{prefs[i].replace(/(県|府|都)$/,'')}</button>)}</div>
   {tab!==0&&<button className="back" onClick={()=>go(0)}><ChevronLeft/>日本</button>}
   <div className="grow"/>
  </div>
 </div>}
 {world?<WorldWall mode={worldMode} setMode={setWorldMode} favs={worldFavs} setFavs={setWorldFavs} now={now} refresh={refresh} pop={pop} open={open} area={area} setArea={setArea}/>:tab===0?<><Wall now={now} base={base} live={live} p={place} refresh={refresh} mode={mode} setMode={setMode} favs={favs} setFavs={setFavs} region={region} pop={pop} reset={reset} viewed={viewed}/>
 <NowStrip now={now} base={base} data={data} rows={rows} go={go} p={place} at={pref} events={events} station={station}/></>:<Details key={tab+'_'+place} now={now} data={data} base={base} rows={rows} p={place} events={events} go={go} tab={tab} daily={daily}/>}

 {pop>0&&<div className="modal" onClick={()=>open(0)}><section className="dialog" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
 <div className="viewerhead"><strong className="grow">{pop===3?['','世界の国・地域','お気に入りの国・地域','街・人の国・地域','動物の国・地域'][worldMode]:pop===1?'都道府県別のカメラ':world?'世界のライブカメラ':'情報源と更新状況'}</strong><Btn title="閉じる" onClick={()=>open(0)}><X/></Btn></div>
 {pop===3?<WorldPicker mode={worldMode} favs={worldFavs} area={area} choose={a=>{setArea(a);open(0)}}/>:world?<WorldInfo/>:pop===1?<Picker set={p=>{pref(p);open(0)}} place={place} cams={counts}/>:<>
 <p className="help">定点写真は約2分ごとに更新。鉄道・店舗・施設はGitHubの取得時刻を表示。車内混雑は保存分。<br/>保存 ＝ 前回の取得分　最終 ＝ 更新が遅れている情報</p>
 <div className="statusGrid">{[['空模様','sky'],['気象','weather'],['店舗','people'],['車内','traincrowd'],...Object.entries(parks).map(([key,[name]])=>[name,'wait'+key]),...aList.map(a=>[zones[a]+'鉄道','rail'+a])].map(([n,k])=><div key={k}><span>{n}</span><span className={old(data[k]?.time,now,35)?'warn':''}>{data[k]?.backup?'保存 ':''}{stamp(data[k]?.time,now)}</span></div>)}</div>
 {srcs.map(([l,h,n])=><Outside cls="line" href={h} key={l}><b className="grow">{l}</b><small>{n}</small><ExternalLink size={15}/></Outside>)}
 </>}
 </section></div>}
 </main>
}
