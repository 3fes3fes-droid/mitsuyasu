// Public feeds. Upstream addresses are selected from a fixed list.
export const prefs=('全国 北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県').split(' ')
export const cityIds=('0 14163 31312 33431 34392 32402 35426 36127 40201 41277 42251 43241 45212 44132 46106 54232 55102 56227 57066 49142 48156 52586 50331 51106 53133 60216 61286 62078 63518 64036 65042 69122 68132 66408 67437 81286 71106 72086 73166 74182 82182 85142 84496 86141 83216 87376 88317 91197').split(' ')
export const zones=['全国','北海道','東北','関東','中部','近畿','九州','中国','四国']
export const zone=p=>!p?0:p===1?1:p<=7?2:p<=14?3:p<=23?4:p<=30?5:p<=35?7:p<=39?8:6
export const trainArea=p=>p?.startsWith?.('a')?Number(p.slice(1)):zone(+p)
export const areaLink=a=>'https://transit.yahoo.co.jp/diainfo'+(a?'/area/'+(a+1):'')
export const aList=[1,2,3,4,5,7,8,6]
export const parks={274:['東京ディズニーランド',12],275:['東京ディズニーシー',12],284:['ユニバーサル・スタジオ・ジャパン',27],285:['レゴランド・ジャパン',23],337:['富士急ハイランド',19]}
export const JMA='https://www.jma.go.jp/bosai/amedas/'
export function walker(p){
 const a=!p?0:p==1?1:p<8?2:p<15?3:[15,19,20].includes(p)?4:[16,17,18].includes(p)?5:p<25?6:p<31?7:p<36?8:p<40?9:10
 return 'https://www.walkerplus.com/event_list/today/'+(p?'ar'+String(a).padStart(2,'0')+String(p).padStart(2,'0')+'/':'')
}
export const day=(t=Date.now())=>new Date(t+32400000).toISOString().slice(0,10)
const jpDate=s=>Date.parse(s.replace(' ','T')+(s.length==16?':00':'')+'+09:00')
const words=s=>String(s??'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&nbsp;',' ').trim()
function check(a){if(!a)throw Error('source unavailable');return a}
export function train(html,area){
 const data=JSON.parse(check(html.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)) [1]).props.pageProps
 const rows=[]
 const seen=new Set()
 for(const entry of [...(data.troubleRails||[]),...data.diainfoTrainFeatures.flat(4)]){
  const p=entry?.routeInfo?.property
  if(!p||!p.railCode)continue
  const id=p.railCode+'/'+(p.railRangeCode||0)
  if(seen.has(id))continue
  seen.add(id)
  const e=p.diainfo?.[0]
  rows.push([p.displayName||p.railName,id,e?.status||'',e?.situation||e?.causeName||'',e?.prefCode||'', e?.updateTimestamp||null])
 }
 check(rows.length)
 return {area,time:+data.serverTimer||Date.now(),rows}
}
const crowdAreas='札幌|仙台|宇都宮|高崎|大宮|柏|新宿|町田|上野|恵比寿|渋谷|池袋|東京|銀座|六本木|横浜|新潟|金沢|静岡|浜松|名古屋|京都|梅田|茶屋町|大阪|天満|心斎橋|難波|なんば|神戸|三宮|岡山|広島|小倉|福岡|天神|博多|長崎|熊本|大分|宮崎|鹿児島|沖縄|那覇'.split('|')
const cPref=[1,4,9,10,11,12,13,13,13,13,13,13,13,13,13,14,15,17,22,22,23,26,27,27,27,27,27,27,27,28,28,33,34,40,40,40,40,42,43,44,45,46,47,47]
export function pulse(d){
 const rows=[]
 for (const e of d.places){
  if(!e.名前||!e.最終更新||e.人数==null)continue
  const i=crowdAreas.findIndex(n=>e.名前.includes(n)||String(e.地域).includes(n))
  rows.push([cPref[i]||0,e.名前,e.人数,e.段階,e.混雑目盛り,jpDate(e.最終更新),e.open_state,e.営業時間])
 }
 check(d.places.length && Number.isFinite(jpDate(d.時刻)))
 return {time:jpDate(d.時刻),rows,total:d.places.length}
}
export function nav(ht,t=Date.now()){
 const rows=[]
 for(const part of ht.split(/<li\s+class="congestion-record"/).slice(1)){
  const s=part.split('</li>')[0],pick=(k)=>words(s.match(new RegExp('class="'+k+'"[^>]*>([^<]*)'))?.[1]),dt=s.match(/(\d\d)\/(\d\d) (\d\d:\d\d)/)
  if(!dt)continue
  let y=+day(t).slice(0,4)
  const mk=()=>jpDate(y+'-'+dt[1]+'-'+dt[2]+' '+dt[3])
  if(mk()>t+36e5)y--
  rows.push([mk(),pick('operation-link'),pick('operation-node').replace(/【|】/g,''),pick('operation-direction'),pick('status-congestion'),+(s.match(/degree_level_(\d)/)?.[1]||0)])
 }
 check(rows.length)
 return {time:t,rows}
}
export function waitTimes(d,id){
 const rows=[...d.lands.flatMap(a=>a.rides),...d.rides].map(e=>[e.name,e.is_open,e.wait_time,Date.parse(e.last_updated),e.id])
 check(rows.length)
 return {time:Math.max(...rows.map(v=>v[3])),id,rows:rows.sort((a,b)=>b[2]-a[2])}
}
export function program(h,p){
 const data=[]
 const d=h.match(/<title>[^<]*?今日(\d{4})年(\d{1,2})月(\d{1,2})日/)
 check(d)
 for(const b of h.split('<div class="m-mainlist-item">').slice(1)){
  const id=b.match(/href="\/event\/(ar\d{4}e\d+)\/"/)?.[1]
  const find=(key,tag)=>words(b.split('class="m-mainlist-item'+key+'"')[1]?.split('</'+tag+'>')[0]?.replace(/^[^>]*>/,''))
  const name=find('__ttl','span')
  if(!name||!id||Number(id.slice(4,6))!==p&&p)continue
  const pref=Number(id.slice(4,6)),place=find('-event__place','p'),city=find('__map','p').replace(prefs[pref],'').trim()
  data.push([pref,id,name,find('-event__period','p').replace(/^(?:開催中|終了間近)\s*/,''),place,city,find('__tagsitemlink','a'),b.match(/src="(?:https:)?\/\/ms-cache\.walkerplus\.com([^"]+)"/)?.[1]||'',''])
 }
 check(data.length||h.includes('見つかりません'))
 return {date:d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0'),rows:data}
}
export function wcPhoto(ht,id){
 const all=JSON.parse(check(ht.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/))[1])
 const x=all.find(z=>z?.tenmin&&z?.name)
 const data=all[x.tenmin].map(i=>[all[all[i].time]*1000,all[all[i].file]]).filter(r=>r[0]&&r[1]?.startsWith?.('https://gvs.weathernews.jp/livecam/'+id+'/')).sort((a,b)=>b[0]-a[0])
 check(data.length)
 return {time:data[0][0],src:data[0][1],frames:data}
}
export function obs(map,t){
 const rows={}
 for(const [k,x] of Object.entries(map)){
   const v=['temp','precipitation1h','wind','humidity','snow'].map(n=>x[n]&&x[n][1]===0?x[n][0]:null)
   if(v.some(x=>x!=null))rows[k]=v
 }
 check(Object.keys(rows).length>100)
 return {time:Date.parse(t),rows}
}
export async function weather(get){
 const stamp=(await get(JMA+'data/latest_time.txt',90)).trim()
 const code=stamp.replace(/[^\d]/g,'').slice(0,14)
 check(/^\d{14}$/.test(code))
 return obs(JSON.parse(await get(JMA+'data/map/'+code+'.json',300)),stamp)
}
export async function clouds(get){
 const a=JSON.parse(await get('https://api.open-meteo.com/v1/forecast?latitude=43.06,40.8217,39.6983,38.2617,39.7167,38.255,37.7583,36.38,36.5483,36.405,35.875,35.6017,35.6917,35.4383,37.8933,36.7083,36.5883,36.055,35.6667,36.6617,35.4,34.975,35.1667,34.7333,34.9917,35.0133,34.6817,34.6967,34.6733,34.2283,35.4867,35.4567,34.685,34.3983,34.1617,34.0667,34.3183,33.8433,33.5667,33.5817,33.265,32.7333,32.8133,33.235,31.9383,31.555,26.2067&longitude=141.3283,140.7683,141.165,140.8967,140.0983,140.345,140.47,140.4667,139.8683,139.06,139.5867,140.1033,139.75,139.6517,139.0183,137.2017,136.6333,136.2217,138.5533,138.1917,136.7617,138.4033,136.965,136.5183,135.9117,135.7317,135.5183,135.2117,135.8367,135.1633,134.2383,133.065,133.925,132.4617,131.4617,134.5733,134.0533,132.7767,133.5483,130.375,130.305,129.8667,130.7067,131.6183,131.4133,130.5467,127.6867&current=weather_code,is_day&timeformat=unixtime&forecast_days=1',900))
 check(a.length===47)
 return {time:a[0].current.time*1000,rows:[null,...a.map(v=>[v.current.weather_code,v.current.is_day])]}
}
export async function fetchData(kind,key,get){
 if(kind==='sky')return clouds(get)
 const id=Number(key)
 if(kind==='rail'&&aList.includes(id))return train(await get(areaLink(id),110),id)
 if(kind==='people')return pulse(JSON.parse(await get('https://pulseapp.jp/api/now',300)))
 if(kind==='traincrowd')return nav(await get('https://www.navitime.co.jp/traininfo/reports',180))
 if(kind==='wait'&&Object.hasOwn(parks,key))return waitTimes(JSON.parse(await get('https://queue-times.com/parks/'+key+'/queue_times.json',300)),id)
 if(kind==='weather')return weather(get)
 if(kind==='events'&&Number.isInteger(id)&&id>=0&&id<48)return program(await get(walker(id),900),id)
 if(kind==='photo'&&/^(?:(?:hokkaido|tohoku|kanto|chubu|kinki|chugoku|shikoku|kyushu)\/[a-z]{3,11}|okinawa)\/[A-F0-9]{9,12}$/.test(key)){
  return wcPhoto(await get('https://weathernews.jp/onebox/livecam/'+key+'/',75),key.split('/').pop())
 }
 if(kind==='video'&&id>=1&&id<=47&&Number.isInteger(id)){
  const html=await get('https://japan-livecam.com/search.php?pref='+id+'&status=live',1800)
  const r=html.split(/<article[^>]*data-status="live"[^>]*>/).slice(1).map(a=>[id,words(a.match(/<h3[^>]*>([^<]+)<\/h3>/)?.[1]),a.match(/youtube\.com\/watch\?v=([\w-]{11})/)?.[1]]).filter(z=>z[1]&&z[2])
  return {time:Date.now(),rows:r}
 }
 throw Error('no source')
}
