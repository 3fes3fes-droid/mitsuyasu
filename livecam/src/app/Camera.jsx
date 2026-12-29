import {useState,useMemo,useEffect,useRef,useCallback} from "react"
import {locationName,clockFor,inArea,worldText} from '../lib/world.mjs'
import {prefs} from '../lib/feed.mjs'
import {stamp,old} from '../lib/schedule.mjs'
import {api,useOptions} from './hooks'
import {useCinema,CinemaBar,ExpandButton} from './Cinema'
import {Player,YouTubeLink} from './Player'
import {Heart,Users,PawPrint,Pause,Play,Shuffle,ChevronLeft,ChevronRight,Video,Camera,Search,Maximize2,X,MonitorPlay,ExternalLink,Rows3,Grid2X2,Grid3X3,RectangleHorizontal,Minimize2,RotateCw} from 'lucide-react'

export function Btn({title,onClick,children,active,cls='',disabled=false}){
 return <button type="button" className={'icon '+cls+(active?' active':'')} title={title} disabled={disabled} aria-label={title} onClick={onClick}>{children}</button>
}
export function SearchBox({value,set,tip,children}){
 return <div className="search"><Search size={18}/><input type="search" aria-label={tip} placeholder={tip} value={value} onChange={e=>set(e.target.value)}/>{children}</div>
}
export function Empty({children}){return <div className="empty">{children}</div>}
export function Outside({href,children,cls=''}){return <a target="_blank" rel="noopener noreferrer" className={cls} href={href}>{children}</a>}
const wn='https://weathernews.jp/onebox/livecam/'
const video=c=>typeof c[3]!=='string'
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/\s/g,'')
const link=c=>video(c)?'https://www.youtube.com/watch?v='+c[2]:wn+c[3]+c[2]+'/'
const latest=(id,tick)=>'https://gvs.weathernews.jp/livecam/'+id+'/latest.'+(id.length===12?'webp':'jpg')+'?at='+tick
const local=(base,id)=>base.sky[id]?'./pre/'+id+'.'+base.sky[id][1]:null
const thumb=(id,ns)=>'https://i.ytimg.com/vi/'+id+'/'+ns+'.jpg'
const titleOf=c=>c[1]?.trim()||prefs[c[0]]
const where=(base,c)=>base.world?locationName(base,c):prefs[c[0]]
function Place({base,c,now,showClock=true}){
 return <>{where(base,c)}{base.world&&showClock&&<time className="localTime" title="現地時刻">{clockFor(base,c,now)}</time>}</>
}
const texts={loading:'接続中',playing:'再生中',paused:'一時停止',ended:'配信終了',buffering:'読込中',check:'再生待ち',blocked:'再生待ち'}

function Poster({c,base,big=false,tick,side=false}){
 const [phase,bump]=useState(0)
 const id=c[2],yt=video(c)
 const src=yt?[...(big?['maxresdefault_live','hqdefault_live']:[]),'mqdefault_live','hqdefault'].map(x=>thumb(id,x)).concat(base.thumbnails.includes(id)?['./pre/'+id+'.jpg']:[]):[latest(id,tick),local(base,id)]
 const next=()=>bump(n=>n+1)
 return src[phase]?<img src={src[phase]} key={src[phase]} alt={side?'':titleOf(c)} loading={side?'lazy':'eager'} onLoad={e=>{if(yt&&e.currentTarget.naturalWidth<=120&&src[phase+1])next()}} onError={next} referrerPolicy="no-referrer"/>:<span className="noimg">{yt?<Video/>:<Camera/>}</span>
}
function Snapshot({c,now,base,refresh,big,compact,onOpen}){
 const host=useRef(null),[inRange,visible]=useState(!compact)
 useEffect(()=>{
  if(!compact||!window.IntersectionObserver){visible(true);return}
  const observer=new IntersectionObserver(([item])=>visible(item.isIntersecting),{rootMargin:'320px'})
  if(host.current)observer.observe(host.current)
  return()=>observer.disconnect()
 },[compact])
 const [info,assign]=useState(null),[err,setErr]=useState(false),[phase,change]=useState(0),[f,setF]=useState(0),[clip,run]=useState(false)
 const [,title,id,key]=c,still=base.sky[id],back=local(base,id),tick=Math.floor(now/120000)
 useEffect(()=>{
  if(!inRange||document.hidden)return
  let stop=false
  async function load(){
   try{
    const v=await api('photo',key+id,65,Date.now()-refresh<2500)
    if(!stop){assign(v);change(0);setErr(false)}
   }catch{if(!stop){setErr(true);assign(null);change(0)}}
  }
  const timer=setTimeout(load,compact?100+(id.charCodeAt(id.length-1)%12)*130:10)
  return()=>{stop=true;clearTimeout(timer)}
 },[id,tick,refresh,key,compact,inRange])
 useEffect(()=>{
   if(!clip)return
   const h=setInterval(()=>{setF(i=>i===0?(info?.frames?.length||1)-1:i-1);change(0)},750)
   return()=>clearInterval(h)
 },[clip,info])
 const photo=info?.frames?.[f]
 const attempt=err&&id.length===12?[0,1].map(n=>{
  const clock=new Date((tick*2-2-n)*60000+32400000).toISOString().slice(0,16).replace(/[^0-9]/g,'')+'00'
  return 'https://gvs.weathernews.jp/livecam/'+id+'/640/'+clock+'.webp'
 }):[]
 const src=[photo?.[1]||info?.src,...attempt,latest(id,tick+'-'+refresh),back].filter(Boolean)
 const showing=src[phase]||null,archived=!!showing&&showing===back
 const time=archived?still[0]:attempt.includes(showing)?(tick*2-2-attempt.indexOf(showing))*60000:showing?.includes('/latest.')?null:(photo?.[0]||info?.time)
 const desc=!showing?err||info?'取得できません':'接続中':archived?'保存 '+stamp(time,now):time?(old(time,now,15)?'最終 ':'撮影 ')+stamp(time,now):err?'時刻不明':'時刻確認中'
 const warn=archived||old(time,now,15)
 return <>
 <button ref={host} className="hit" aria-label={title+(big?'の定点写真':'を拡大')} onClick={onOpen} disabled={big}>
  {!inRange?null:showing?<img key={showing} src={showing} alt={title} onError={()=>change(n=>n+1)} referrerPolicy="no-referrer"/>:<span className="noimg"><Camera/>{err?'配信元で確認':info?'画像を取得できません':'読み込み中'}</span>}
 </button>
 <span className={'stamp'+(warn?' warn':'')}>{desc}</span>
 {big&&info?.frames?.length>1&&<button className={'btn clip '+(clip?'on':'')} onClick={()=>{run(!clip);change(0);setF(clip?0:info.frames.length-1)}}>{clip?<Pause/>:<Play/>}{clip?'最新に戻る':'直近の変化'}</button>}
 </>
}
function CameraView({c,now,base,play=false,big=false,saved,toggle,onOpen,refresh,compact=false,restricted,markDirect,expand,localArea}){
 const [status,setStatus]=useState('')
 const [p,title,id]=c,yt=video(c),external=yt&&restricted,embedded=play&&yt&&!external
 const note=embedded?texts[status]:restricted?'YouTube':''
 const poster=<><Poster key={id} c={c} base={base} big={big} tick={Math.floor(now/120000)}/><span className="posterShade"/>
  <span className="playdot"><Play fill="currentColor"/>{big&&(external?'YouTubeで見る':'再生')}</span></>
 return <article className={'cam '+(big?'big ':'')+(compact?'compact ':'')+(embedded?'playing':'')}>
  <div className="visual">
   {embedded?<Player id={id} title={title} report={setStatus} markDirect={markDirect}/>:
    yt?external?<a className="hit" href={link(c)} target="_blank" rel="noopener" aria-label={title+'をYouTubeで見る'}>{poster}</a>:
      <button className="hit" aria-label={title+'を再生'} onClick={onOpen}>{poster}</button>:
      <Snapshot key={id} c={c} now={now} refresh={refresh} base={base} big={big} compact={compact} onOpen={onOpen}/>}
  </div>
  <div className="caption">
   <div className="identity">
    {(!localArea||big&&note)&&<div className="subline">{!localArea&&<span><Place base={base} c={c} now={now} showClock={big||compact}/></span>}{big&&note&&<span className={'playerState '+status} role="status">{note}</span>}</div>}
    {big?<h1>{title}</h1>:<button className="camName" title={title} onClick={onOpen}>{title}</button>}
   </div>
   <Btn title={saved?'お気に入りから外す':'お気に入りに追加'} cls="saveCam" active={saved} onClick={toggle}><Heart fill={saved?'currentColor':'none'}/></Btn>
   {yt?<YouTubeLink id={id} small/>:big?<Outside href={link(c)} cls="photoLink">配信元<ExternalLink/></Outside>:<Btn title={title+'を拡大表示'} onClick={onOpen}><Maximize2/></Btn>}
   {big&&expand&&<ExpandButton onClick={expand}/>}
  </div>
 </article>
}
function Directory({items,now,base,active,choose,q,setQ,reset,favs,restricted}){
 const ref=useRef(null),[limit,more]=useState(24)
 const index=items.findIndex(v=>v[2]===active)
 const size=Math.max(limit,index+10)
 useEffect(()=>{more(24);if(ref.current)ref.current.scrollTop=0},[q,reset])
 useEffect(()=>{
  const box=ref.current
  const row=box?.querySelector('[aria-current=true]')
  if(!row){if(box)box.scrollTop=0;return}
  const top=row.offsetTop,bottom=top+row.offsetHeight
  if(top<box.scrollTop||bottom>box.scrollTop+box.clientHeight)box.scrollTop=Math.max(0,top-box.clientHeight/2+row.offsetHeight/2)
 },[active])
 const expand=()=>more(Math.min(items.length,size+32))
 return <div className="directory">
  <SearchBox value={q} set={setQ} tip={base.world?'国・地名・動物で検索':'地名・駅名で検索'}><span>{items.length.toLocaleString('ja')}件</span></SearchBox>
  <div ref={ref} className="channelList" onScroll={e=>{const a=e.currentTarget;if(a.scrollTop+a.clientHeight>a.scrollHeight-120&&items.length>size)expand()}}>
   {items.slice(0,size).map((v,i)=><button key={v[2]} aria-current={v[2]===active?'true':undefined} className="channel" onClick={()=>choose(i)}>
    <span className="mini"><Poster c={v} base={base} tick={Math.floor(now/120000)} side/></span>
    <span className="track"><span><Place base={base} c={v} now={now}/>{restricted.has(v[2])?' · YouTube':''}{favs.includes(v[2])?<Heart fill="currentColor"/>:null}</span><b>{v[1]}</b></span>
    {v[2]===active&&<i aria-hidden="true"/>}
   </button>)}
   {items.length>size&&<button className="more" onClick={expand}>さらに表示</button>}
  </div>
 </div>
}

const TOUR_SECONDS=10
const worldModes=[[1,'すべて',Video],[3,'街・人',Users],[4,'動物',PawPrint],[2,'お気に入り',Heart]]
const modes=[[1,'動画',Video],[0,'定点写真',Camera],[2,'お気に入り',Heart]]
const views=[[1,'1画面',RectangleHorizontal],[4,'4画面',Grid2X2],[9,'9画面',Grid3X3],[0,'一覧',Rows3]]
export function Wall({now,base,live,p,refresh,mode,setMode,favs,setFavs,region,pop,reset,viewed,clearArea}){
 const [idx,setIndex]=useState(0),[auto,cycle]=useState(false),[multi,setMulti]=useState(false)
 const [solo,select]=useState(null),[q,setQ]=useState(''),[count,setCount]=useOptions(base.world?'layoutWorld':'layout2',1),[showN,limit]=useState(24)
 const [playing,play]=useState(false)
 const cinema=useCinema(),{full}=cinema
 const single=count===1,catalog=count===0,current=solo!==null
 const [learned,remember]=useState([])
 const markDirect=useCallback(id=>remember(prior=>prior.includes(id)||prior.length>=(base.world?base.videos.length:9)?prior:[...prior,id]),[base])
 const initial=useMemo(()=>new Set(base.linkOnly||[]),[base])
 const restricted=useMemo(()=>new Set([...initial,...learned]),[initial,learned])
 const list=useMemo(()=>{
  if(base.world){
   const text=norm(q)
   const result=base.videos.filter(c=>inArea(base,c,p)
    &&(mode===1||(mode===2?favs.includes(c[2]):mode===c[3]))
    &&(!text||norm(worldText(base,c)).includes(text)))
   return mode===2?result.sort((a,b)=>favs.indexOf(a[2])-favs.indexOf(b[2])):result
  }
  const all=[...base.videos],known=new Set(all.map(x=>x[2]))
  for(const a of Object.values(live).flat())if(!known.has(a[2])){all.push([...a,1]);known.add(a[2])}
  all.sort((a,b)=>Number(initial.has(a[2]))-Number(initial.has(b[2])))
  const text=norm(q)
  const items=mode===0?base.pictures:mode===1?all:[...base.pictures,...all].filter(c=>favs.includes(c[2])).sort((a,b)=>favs.indexOf(a[2])-favs.indexOf(b[2]))
  return items.filter(a=>!(base.unlisted||[]).includes(a[2])&&(!p||a[0]===p)&&(!text||norm(prefs[a[0]]+a[1]).includes(text)))
 },[base,live,p,q,mode,favs,initial])
 const eligible=useMemo(()=>list.filter(c=>!restricted.has(c[2])),[list,restricted])
 const canMulti=eligible.some(video)

 const cs=multi&&canMulti?eligible:list
 const total=cs.length,per=count||1,pages=Math.ceil(total/per)
 const index=Math.min(idx,Math.max(0,total-1)),page=Math.floor(index/per)
 const pos=current&&total?solo%total:null
 const active=cs[pos??index],area=active?.[0]||0
 const one=single||current
 const last=current?total:pages
 const track=one?active?.[2]:page
 const canTour=eligible.length>(one?1:per)
 const panel=useRef(null),stage=useRef(null),step=useRef(null)
 useEffect(()=>viewed(area),[area,viewed])
 const stop=()=>{cycle(false);setMulti(false);select(null);play(false)}
 const clear=()=>{stop();setIndex(0);setQ('');limit(24)}
 useEffect(clear,[p,mode,reset])
 useEffect(()=>{if(!total)stop();if(!canTour)cycle(false)},[total,canTour])
 useEffect(()=>{
  if(!base.world||!auto||!one||!canTour||pop||!restricted.has(active?.[2]))return
  const t=setTimeout(()=>step.current?.(1,true),400)
  return()=>clearTimeout(t)
 },[base.world,auto,one,canTour,pop,active,restricted])
 const search=t=>{stop();setIndex(0);setQ(t);limit(24)}
 const changeView=v=>{
  if(count===v)return
  stop();setCount(v);limit(24)
 }
 const choose=(i,action=true)=>{
  if(!cs[i])return
  setIndex(i)
  play(action)
 }
 const open=i=>{
  if(single)choose(i)
  else if(!current){cycle(false);select(i);if(full)cinema.wake()}
 }
 const close=()=>{if(pos!=null)setIndex(pos);select(null);cycle(false)}
 const move=(d,timed=false)=>{
  if(!total)return
  if(one){
   let i=((pos??index)+d+total)%total
   if((timed||auto||full)&&eligible.length){
    for(let n=0;n<total&&restricted.has(cs[i][2]);n++)i=(i+(d<0?-1:1)+total)%total
   }
   if(current)select(i)
   else choose(i)
  }else if(pages)choose(((page+d+pages)%pages)*per,false)
 }
 const setParallel=on=>{
  const next=on?eligible:list
  const i=next.findIndex(c=>c[2]===cs[index]?.[2])
  setIndex(i<0?0:i)
  setMulti(on)
 }
 const startShow=()=>{
  if(one){
   if(single)play(true)
   if(active&&restricted.has(active[2])&&eligible.length)move(1,true)
  }else if(!multi&&canMulti)setParallel(true)
 }
 const toggleTour=()=>{
  if(auto){cycle(false);return}
  startShow();cycle(true)
 }
 const expand=e=>{startShow();cinema.enter(e)}
 const toggleFull=e=>{if(full)cinema.exit();else if(total&&(!catalog||current))expand(e)}
 useEffect(()=>{
  if(!full&&multi&&!current&&count===9&&window.innerWidth>=801&&window.innerHeight<945){
    const frame=requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start'}))
    return()=>cancelAnimationFrame(frame)
  }
 },[multi,count,full,current])
 const tune=i=>{
  cycle(false);choose(i)
  if(stage.current&&stage.current.getBoundingClientRect().top<0)stage.current.scrollIntoView({block:'start'})
 }
 useEffect(()=>{step.current=move})
 useEffect(()=>{
  const k=e=>{
   if(pop||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.key==='Escape'){
    if(full){e.preventDefault();cinema.exit()}
    else if(current)close()
    else if(catalog)changeView(1)
    return
   }
   if(catalog&&!current)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();move(e.key==='ArrowLeft'?-1:1)
    if(full)cinema.wake()
   }
   if(e.key.toLowerCase()==='f'&&!e.repeat)toggleFull(e)
   if(full&&(e.key==='ArrowDown'||e.key==='Tab'))cinema.wake()
   if(full&&e.key==='ArrowUp')cinema.hide()
  }
  document.addEventListener('keydown',k)
  return()=>document.removeEventListener('keydown',k)
 })
 useEffect(()=>{
  if(!auto||pop||!canTour)return
  let timer
  const arm=()=>{
   clearTimeout(timer)
   if(!document.hidden)timer=setTimeout(()=>step.current(1,true),TOUR_SECONDS*1000)
  }
  arm()
  document.addEventListener('visibilitychange',arm)
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',arm)}
 },[auto,pop,canTour,track,current,count])
 useEffect(()=>{
  document.body.classList.toggle('locked',current||full)
  return()=>document.body.classList.remove('locked')
 },[current,full])
 const card=(c,i,big=false)=>{
  const id=c[2],saved=favs.includes(id)
  return <CameraView key={big?'primary':catalog?id:'slot'+(i%per)} c={c} now={now} base={base} restricted={restricted.has(id)} markDirect={markDirect}
    play={big?(current||playing):(multi&&!current&&!catalog)}
    big={big} refresh={refresh} compact={catalog} saved={saved} expand={big?expand:null} localArea={!base.world&&!!p}
    toggle={()=>setFavs(saved?favs.filter(n=>n!==id):[id,...favs])} onOpen={()=>open(i)}/>
 }
 const controls=<div className="remote">
  <Btn title="前へ" onClick={()=>move(-1)} disabled={last<2}><ChevronLeft/></Btn>
  <span className="position">{current?(pos||0)+1:total?page+1:0} / {last.toLocaleString('ja')}</span>
  <Btn title="次へ" onClick={()=>move(1)} disabled={last<2}><ChevronRight/></Btn>
  <Btn cls="shuffle" title="ランダムに切替" onClick={()=>move(1+Math.floor(Math.random()*Math.max(1,last-1)))} disabled={last<2}><Shuffle/></Btn>
  <button className={'btn auto '+(auto?'on':'')} aria-pressed={auto} onClick={toggleTour} disabled={!canTour&&!auto}>{auto?<Pause/>:<RotateCw/>}{auto?'巡回停止':TOUR_SECONDS+'秒巡回'}</button>
 </div>
 const empty=<div className="emptyState">
    <Empty>{mode===2&&!favs.length?'お気に入りはまだありません':'該当するカメラはありません'}</Empty>
    {q?<button className="btn" onClick={()=>search('')}>検索をクリア</button>:base.world&&p?<button className="btn" onClick={clearArea}>全世界で見る</button>:mode===2?<button className="btn" onClick={()=>setMode(1)}>動画を見る</button>:null}
 </div>
 const name=one&&active?(base.world?where(base,active)+'　'+clockFor(base,active,now)+'　':p?'':prefs[active[0]]+'　')+titleOf(active):count+'画面'
 return <section ref={cinema.root} tabIndex={-1} className={'wall '+(base.world?'world ':'')+(full?'cinema ':'')+(cinema.shown?'awake ':'')+(current?'expanded ':'')+(catalog?'catalog':single?'solo':'split')}>
  {full&&<CinemaBar cinema={cinema} title={name}>
   {current&&!catalog&&<button type="button" className="toGrid" title={count+'画面に戻る'} aria-label={count+'画面に戻る'} onClick={close}>{count===4?<Grid2X2/>:<Grid3X3/>}<span>{count}画面</span></button>}
   {controls}
  </CinemaBar>}
  <div className="toolbar">
   {region}
   <div className="segments modes" aria-label="カメラの種類">{(base.world?worldModes:modes).map(([v,label,I])=><button key={v} aria-label={label} aria-pressed={mode===v} className={mode===v?'sel':''} onClick={()=>{if(v!==mode)setMode(v)}}><I/><span>{label}</span>{v===2&&favs.length>0?' '+favs.length:''}</button>)}</div>
   <div className="layouts">
    {views.map(([v,label,I])=><button key={v} aria-pressed={count===v} className={count===v?'sel':''} onClick={()=>changeView(v)}><I/>{label}</button>)}
   </div>
  </div>
  {!single&&<div className="gridTools" ref={panel}>
    <SearchBox value={q} set={search} tip={base.world?'国・地名・動物で検索':'地名・駅名で検索'}><span>{total.toLocaleString('ja')}件</span></SearchBox>
    {!catalog&&mode!==0&&<button className={'btn multi '+(multi?'on':'')} disabled={!canMulti&&!multi} onClick={()=>{setParallel(!multi);cycle(false)}}><MonitorPlay/>{multi?'再生停止':'同時再生'}</button>}
    {!catalog&&controls}
    {!catalog&&<ExpandButton onClick={expand} disabled={!total}/>}
   </div>}
  {single?<div className="watchroom">
    <div ref={stage} className="stage">{total?card(cs[index],index,true):empty}</div>
    {controls}
    {!full&&<Directory items={cs} now={now} base={base} active={cs[index]?.[2]} choose={tune} q={q} setQ={search} reset={p+'-'+mode} favs={favs} restricted={restricted}/>}
   </div>:!total?empty:<>
   <div className={'tiles '+(count===9?'nine':count===4?'four':'')}>{catalog?cs.slice(0,showN).map((c,i)=>card(c,i)):cs.slice(page*per,page*per+per).map((c,i)=>card(c,page*per+i))}</div>
   {catalog&&total>showN&&<button className="more" onClick={()=>limit(showN+24)}>さらに表示（残り {total-showN} 件）</button>}
  </>}
  {pos!==null&&active&&<div className="modal" role="dialog" aria-label="カメラを拡大" aria-modal="true" onClick={e=>{if(!full&&e.target===e.currentTarget)close()}}>
    <div className="viewer">
     <div className="viewerhead">{controls}<button className="btn closeView" onClick={close}><X/>閉じる</button></div>
     {card(active,pos,true)}
    </div>
  </div>}
 </section>
}
