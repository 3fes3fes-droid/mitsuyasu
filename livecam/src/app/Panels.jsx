import {useState,useMemo} from 'react'
import {TrainFront,Users,CalendarDays,CloudSun,ChevronRight,ArrowUpDown,Wind,Droplets,CloudRain,MapPin,ExternalLink,Snowflake,Clock3,Thermometer,Camera,MapPinned} from 'lucide-react'
import {Outside,Empty,SearchBox} from './Camera'
import {stamp,old,hm,md} from '../lib/schedule.mjs'
import {prefs,day,parks,zone,zones,aList,areaLink,walker,JMA,cityIds} from '../lib/feed.mjs'
const recentFirst=(a,b)=>b.time-a.time
const rating=s=>s.includes('見合わせ')?0:s.includes('遅延')?1:s.includes('運転状況')?2:s==='運転計画'?3:s?4:5
export function railRows(data,p){
 const items=[],seen=new Set()
 for(let a of aList){
   const d=data['rail'+a]
   if(!d)continue
   for(let row of d.rows){
    let [name,id,status,cause,pref,t]=row
    if(status==='平常運転')status=''
    if(seen.has(id))continue
    if(p&&zone(p)!==a&&!String(pref).split(',').map(Number).includes(p))continue
    seen.add(id)
    items.push({name,id,status,cause,time:t||d.time,checked:d.time,a,pref,backup:d.backup})
   }
 }
 return items.sort((x,y)=>rating(x.status)-rating(y.status)||recentFirst(x,y))
}
const crowdLink="https://pulseapp.jp/now"
const trainReport='https://www.navitime.co.jp/traininfo/reports'
const parkSrc='https://queue-times.com/'
function sky(data,i,now){
 const a=data.sky?.rows?.[i]
 if(!a||a[0]==null||old(data.sky.time,now,65))return ''
 const code=a[0]
 return code===0?'快晴':code<=1?'晴れ':code===2?'晴れ時々曇り':code===3?'曇り':code<50?'霧':code<60?'霧雨':code<70?'雨':code<80?'雪':code<85?'にわか雨':code<90?'にわか雪':'雷雨'
}
const label=t=>t==='混'?'混雑':t==='空'?'空きあり':t||'不明'
const icon=({state:s})=>s===0?'mint':s===1?'blue':'gray'
const evurl=e=>(e[9]?'https://illumi.walkerplus.com/detail/':'https://www.walkerplus.com/event/')+e[1]+'/'
const evimage=e=>e[7]?.startsWith('/')?(e[7].startsWith('/wpimg')?'https://image.walkerplus.com':'https://ms-cache.walkerplus.com')+e[7]:''
const txt=x=>x.normalize('NFKC').toLowerCase().replace(/\s/g,'')
export function TimeInfo({data,now,ttl=20}){
 if(!data)return null
 const danger=old(data.time,now,ttl)
 return <span className={'meta '+(danger?'warn':'')}>{danger?'最終 ':data.backup?'保存 ':''}{stamp(data.time,now)}</span>
}
export function sideEvents(events){
 const select=[],seen=new Set()
 for(const q of events){
   if(seen.has(q.e[0])||q.state===3)continue
   seen.add(q.e[0]);select.push(q)
   if(select.length===3)break
 }
 return select
}
export function people(data,p,now){
 return (data.people?.rows||[]).filter(a=>(!p||a[0]===p)&&a[6]!=='閉店'&&a[6]!=='営業時間外').sort((a,b)=>Number(old(a[5],now,60))-Number(old(b[5],now,60))||b[4]-a[4]||b[2]-a[2])
}
function Meter({n}){
 return <span className={'meter '+(n>=7?'hot':'')}>{Array.from({length:10},(_,i)=><span key={i} className={n>i?'paint':''}/>)}</span>
}
export function Panel({title,I,meta,onClick,children}){return <section className="box">
 <button className="boxhead" onClick={onClick}><I/><h2>{title}</h2><span className="grow"/>{meta}<ChevronRight/></button><div className="rows">{children}</div>
 </section>}
export function RailRow({r,now,mini=false}){
 return <Outside href={'https://transit.yahoo.co.jp/diainfo/'+r.id} cls={'line railrow '+(mini?'tiny':'')}>
  <span className={'tag '+(rating(r.status)===0?'coral':r.status?'amber':'mint')}>{r.status||'平常運転'}</span>
  <span className="grow ellip"><b>{r.name}</b>{!mini&&<small>{zones[r.a]}{r.cause?'　'+r.cause:''}</small>}</span>
  {mini?<span className="meta">{zones[r.a]}</span>:<TimeInfo data={{time:r.checked,backup:r.backup}} now={now}/>}
 </Outside>
}
function CrowdRow({r,now,mini=false}){
 return <div className={'line '+(mini?'tiny':'')}>
   <div className="grow ellip"><b>{mini?r[1].replace('オリエンタルラウンジ ','ORIENTAL '):r[1]}</b>{!mini&&<small>{prefs[r[0]]}　{r[7]}</small>}</div>
   {!mini&&<Meter n={r[4]}/>}
   <span className={'tag '+(r[4]>=7?'amber':'blue')}>{label(r[3])}</span>
   <span className="n">{r[2]}<small> 人</small></span>
   <TimeInfo data={{time:r[5]}} now={now} ttl={60}/>
  </div>
}
export function Brief({now,go,data,rows,events,p}){
 const incident=rows.filter(x=>x.status&&x.status!=='その他')
 const c=people(data,p,now)
 const shown=sideEvents(events)
 const upd=[...new Set(rows.map(r=>r.checked))].sort()
 const picks=incident.filter((v,i,arr)=>arr.findIndex(q=>q.a===v.a)===i)
 const names=new Set()
 const crowd=c.filter(r=>{if(names.has(r[0]))return false;names.add(r[0]);return true})
 return <aside>
  <Panel title="鉄道運行" I={TrainFront} meta={<TimeInfo now={now} data={{time:upd[0],backup:rows.some(v=>v.backup)}}/>} onClick={()=>go(2)}>
   {incident.length?[...picks,...incident.filter(v=>!picks.includes(v))].slice(0,3).map(r=><RailRow key={r.id} r={r} now={now} mini/>):<button className="blank" onClick={()=>go(2)}>収録路線の運行情報を確認</button>}
  </Panel>
  <Panel title="人の混雑" I={Users} meta={<span className="meta">{data.people?.backup?'保存・':''}店舗別の人数</span>} onClick={()=>go(3)}>
   {c.length?[...crowd,...c.filter(r=>!crowd.includes(r))].slice(0,3).map(r=><CrowdRow key={r[1]} r={r} now={now} mini/>):<button className="blank" onClick={()=>go(3)}>この県の対象店舗はありません</button>}
  </Panel>
  <Panel title="イベント" I={CalendarDays} meta={<span className="meta">{events.filter(x=>x.state===0).length}件が予定時間内</span>} onClick={()=>go(4)}>
   {shown.length?shown.map(({e,state,info,note})=><Outside key={e[1]} href={evurl(e)} cls="line tiny eventmini"><small>{prefs[e[0]]}</small><b className="grow ellip">{e[2]}</b><span className={'time '+icon({state})}>{info}{note?'※':''}</span></Outside>):<button className="blank" onClick={()=>go(4)}>今日の予定を確認</button>}
  </Panel>
 </aside>
}
export function WeatherBand({now,base,data,go,p,at}){
 const w=data.weather
 const list=useMemo(()=>p?base.stations.filter(v=>v[0]===p&&w?.rows[v[1]]?.[0]!=null):
 [1,4,13,20,22,23,27,34,40,47].map(n=>base.stations.find(v=>v[1]===cityIds[n])),[base,w,p])
 return <div className="band"><button className="bandname" onClick={()=>go(1)}><span><CloudSun/>気象観測</span><TimeInfo data={w} now={now} ttl={35}/></button>
 <div className="weatherbar">{list.filter(Boolean).map(([i,id,name])=>{
  const [temp,rain,wind]=w?.rows[id]||[]
  return <button key={id} onClick={()=>{at(i);go(1)}}><span>{name}</span><b>{temp!=null?temp.toFixed(1):'—'}<small>℃</small></b>
  <small>{id===cityIds[i]&&sky(data,i,now)?sky(data,i,now):rain>0?<><CloudRain/>{rain}mm</>:wind!=null?<><Wind/>{wind}m/s</>:'—'}</small></button>
 })}</div></div>
}
const unit=(n,s,fix=0)=>n==null?'—':n.toFixed(fix)+s
function Choices({n,choose,labels}){
 return <div className="segments">{labels.map((t,i)=><button className={i===n?'sel':''} key={i} onClick={()=>choose(i)}>{t}</button>)}</div>
}
function moreBtn(showN,setN,len){
 return showN<len?<button className="more" onClick={()=>setN(showN+48)}>さらに表示（残り {len-showN} 件）</button>:null
}
export function Details({now,tab,p,base,data,rows,events,go,daily}){
 const [q,setQ]=useState(''),[n,setN]=useState(0),[showN,setLimit]=useState(48)
 const choose=i=>{setN(i);setLimit(48)}
 const match=(...x)=>!q||txt(x.join(' ')).includes(txt(q))
 const find=tip=><SearchBox value={q} set={x=>{setQ(x);setLimit(48)}} tip={tip}/>
 const more=l=>moreBtn(showN,setLimit,l)
 if(tab===1){
  const w=data.weather
  const stations=base.stations.filter(([i,k,name])=>(!p||p===i)&&w?.rows[k]&&match(prefs[i],name)).map(([i,k,name])=>({i,k,name,v:w.rows[k]}))
  const choice=[0,0,0,1,2,4][n]
  let list=stations.filter(r=>n===0?p||q||cityIds[r.i]===r.k:r.v[choice]!=null)
  if(n)list.sort((a,b)=>(b.v[choice]-a.v[choice])*(n===1?-1:1))
  if(p&&!n)list.sort((a,b)=>Number(b.v[0]!=null)-Number(a.v[0]!=null))
  return <section className="detail">
  <div className="detailtop"><h2>{p?prefs[p]:'全国'}のアメダス</h2><TimeInfo data={w} now={now} ttl={35}/><Outside href={JMA} cls="out">気象庁 <ExternalLink/></Outside></div>
  <div className="tools"><Choices labels={[p?'全地点':'代表地点','低温','高温','1時間雨量','風速','積雪']} n={n} choose={choose}/>{find('観測所・都道府県')}</div>
  <p className="help">{list.length}地点　気象庁の観測値{sky(data,1,now)&&<>　空模様の推定 <Outside href="https://open-meteo.com/" cls="out">Open-Meteo</Outside></>}</p>
  <div className="stations">{list.slice(0,showN).map(({i,k,name,v})=><button key={k} onClick={()=>go(0,i)} className="station">
    <div><span>{prefs[i]}</span><b>{name}</b><Camera/></div>
    <strong>{unit(v[0],'℃',1)} {k===cityIds[i]&&<small>{sky(data,i,now)}</small>}</strong>
    <p><CloudRain/>{unit(v[1],' mm',1)} <Wind/>{unit(v[2],' m/s',1)}</p><p><Droplets/>湿度 {unit(v[3],'%')}{v[4]!=null&&<><Snowflake/>積雪 {unit(v[4],' cm')}</>}</p>
  </button>)}</div>{more(list.length)}{!list.length&&<Empty>該当する観測値はありません。</Empty>}</section>
 }
 if(tab===2){
  const list=rows.filter(r=>match(r.name,r.cause,r.status,zones[r.a])&&(n===1||r.status&&r.status!=='その他'))
  return <section className="detail">
   <div className="detailtop"><h2>鉄道運行</h2><span>{p?zones[zone(p)]+'エリア':'全国8エリア'}・{rows.length} 路線区間</span><Outside href={areaLink(zone(p))} cls="out">Yahoo! 路線情報 <ExternalLink/></Outside></div>
   <div className="tools"><Choices n={n} choose={choose} labels={['運行情報あり','全路線']}/>{find('路線名・地域・運行状況')}</div>
   <div className="lists">{list.slice(0,showN).map(r=><RailRow key={r.id} r={r} now={now}/>)}</div>{more(list.length)}
   {!list.length&&<Empty>該当する掲載情報はありません。</Empty>}
   <div className="sectiontitle">新幹線の運行情報</div><div className="linkrow">{['北海道','東北','秋田','山形','上越','北陸','東海道','山陽','九州','西九州'].map((k,i)=><Outside key={k} href={areaLink(0)+'/'+[637,1,6,5,3,624,7,8,410,640][i]+'/0'}>{k}新幹線</Outside>)}</div>
  </section>
 }
 if(tab===3){
  const stores=people(data,p,now).filter(r=>match(prefs[r[0]],r[1]))
  const train=data.traincrowd
  const list=(train?.rows||[]).filter(r=>match(r[1],r[2],r[3],r[4]))
  const active=Object.entries(parks).filter(([k,a])=>!p||a[1]===p)
  return <section className="detail">
   <div className="detailtop"><h2>人の混雑</h2>{n===0?<Outside cls="out" href={crowdLink}>PULSE <ExternalLink/></Outside>:n===1?<Outside cls="out" href={trainReport}>NAVITIMEで最新の投稿を見る <ExternalLink/></Outside>:<Outside cls="out" href={parkSrc}>Powered by Queue-Times.com</Outside>}</div>
   <div className="tools"><Choices n={n} choose={i=>{choose(i);setQ('')}} labels={['店舗の人数','電車の混み具合','施設の待ち時間']}/>{find(n===0?'店舗名・地名':n===1?'駅名・路線名':'アトラクション名')}</div>
   {n===0&&<><p className="help"><TimeInfo data={data.people} now={now} ttl={60}/>　店舗別の公開人数</p>
    <div className="lists">{stores.map(r=><CrowdRow key={r[1]} r={r} now={now}/>)}</div>
    {!stores.length&&<Empty>{q||p?'条件に合う店舗はありません。':data.people?.total?'現在、人数の公開なし（'+data.people.total+'店舗を確認）':'人数の公開情報を確認できません。'}</Empty>}</>}
   {n===1&&<>{train&&<p className="help"><strong>{train.backup||old(train.time,now,20)?'保存分':'全国の車内混雑投稿'}</strong>　{md(train.time)} {hm(train.time)} 取得（日本時間）</p>}
    <div className="lists">{list.map(([t,line,st,dir,s,l],i)=><div className="line" key={i}><span className="grow"><b>{line}</b><small>{st}　{dir}</small></span><span className={'tag '+(l>2?'amber':'mint')}>{s}</span><TimeInfo data={{time:t}} now={now} ttl={30}/></div>)}</div>
    {!list.length&&<Empty>一致する乗客投稿はありません。</Empty>}</>}
   {n===2&&<>
   <div className="parks">{active.map(([k,[name]])=>{
    const park=data['wait'+k], rides=park?.rows.filter(r=>r[1]&&match(r[0],name))||[]
    return <div key={k}><div className="sectiontitle">{name}<TimeInfo data={park} now={now} ttl={30}/></div>{rides.length?rides.map(([ride,_,min,t,r])=><div className="line" key={r}><span className="grow">{ride}</span><span className="n">{min} 分</span><TimeInfo data={{time:t}} now={now} ttl={30}/></div>):<div className="blank">該当する運転中の施設なし</div>}</div>
   })}</div>{!active.length&&<Empty>この県に対象施設はありません。全国で5施設を収録。</Empty>}</>}
  </section>
 }
 const results=events.filter(a=>(!n||n===1&&a.state===0||n===2&&a.state===1||n===3&&a.state===2||n===4&&a.state===3)&&match(prefs[a.e[0]],...a.e.slice(2,7)))
 return <section className="detail"><div className="detailtop"><h2>今日のイベント</h2><span>{md(now)}　{results.length} 件</span><Outside href={walker(p)} cls="out">ウォーカープラス <ExternalLink/></Outside></div>
  <div className="tools"><Choices n={n} choose={choose} labels={['すべて','予定時間内','このあと','時間未確認','本日終了']}/>{find('イベント名・地名・会場')}</div>
  <p className="help">通常の開催予定　※ 時間変更などの注記あり</p>
  <div className="eventgrid">{results.slice(0,showN).map(({e,state,info,note})=><Outside cls="eventcard" href={evurl(e)} key={e[1]}>
    {evimage(e)&&<img loading="lazy" alt="" src={evimage(e)} referrerPolicy="no-referrer" onError={e=>e.currentTarget.style.display='none'}/>}
    <div className="fields"><div className="flex"><span className="flag">{prefs[e[0]]}</span><span className={'tag '+icon({state})}>{info}{note?'※':''}</span></div>
    <b>{e[2]}</b><span>{e[5]}　{e[4]}</span><small>{e[3]}</small>{e[8]&&<small>{e[8]}</small>}</div>
  </Outside>)}</div>{!results.length&&<Empty>この条件で確認できた催しはありません。</Empty>}{more(results.length)}
 </section>
}

export function NowStrip({now,data,rows,p,go,events,base,station,at}){
 const [expanded,setExpanded]=useState(false)
 const i=p||station||13
 const id=cityIds[i]
 const temp=data.weather?.rows[id]?.[0]
 const place=base.stations.find(v=>v[1]===id)?.[2]||prefs[i]
 const alerts=rows.filter(r=>r.status&&r.status!=='その他')
 const stops=alerts.filter(r=>rating(r.status)===0)
 const recent=people(data,p,now).filter(r=>!old(r[5],now,60))
 const busy=recent.filter(a=>a[4]>=7)
 const running=events.filter(v=>v.state===0)
 const summary=[
  [CloudSun,place+'の天気',temp!=null?temp.toFixed(1)+'℃　'+sky(data,i,now):'観測を見る'],
  [TrainFront,'鉄道運行',stops.length?'運転見合わせ '+stops.length+'区間':alerts.length?'運行情報 '+alerts.length+'件':'路線を確認'],
  [Users,'混雑状況',recent.length?busy.length+'店舗が混雑':'待ち時間を確認'],
  [CalendarDays,'イベント',running.length+'件が予定時間内']
 ]
 return <div className="overview">
  <div className="nowStrip">
   {summary.map(([I,name,n],j)=><button key={name} onClick={()=>go(j+1,j===0?i:p)}><I/><span><small>{name}</small><b>{n}</b></span></button>)}
   <button className="moreInfo" title={expanded?'概要を閉じる':'全国の情報をまとめて表示'} aria-expanded={expanded} aria-label={expanded?'概要を閉じる':'全国の情報をまとめて表示'} onClick={()=>setExpanded(!expanded)}><ChevronRight/></button>
  </div>
  {expanded&&<div className="additional"><Brief now={now} go={go} data={data} p={p} rows={rows} events={events}/><WeatherBand now={now} base={base} data={data} go={go} p={p} at={at}/></div>}
 </div>
}
