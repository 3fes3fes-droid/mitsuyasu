import {day} from './feed.mjs'
const dparts=t=>new Date(t+9*3600e3).toISOString()
export const hm=t=>t?dparts(t).slice(11,16):'--:--'
export const md=t=>t?dparts(t).slice(5,10).replace('-','/'):''
export const stamp=(t,now)=>t?(day(t)==day(now)?'':md(t)+' ')+hm(t):'時刻不明'
export const old=(t,now,n=20)=>!t||t>now+120000||now-t>n*60000
const dateNum=(yr,m,d)=>yr*10000+m*100+ +d
export function range(period) {
 if (/通年|年中無休/.test(period)&&!/20\d\d年/.test(period))return [0,99999999]
 const s=period.normalize('NFKC').replace(/\s/g,'').split(/[※。]/)[0]
 const a=Array.from(s.matchAll(/(?:(20\d\d)年)?(\d{1,2})月(\d{1,2})日/g))
 if(!a[0]?.[1])return null
 const b=a[0],e=a[1]
 const n=dateNum(b[1],b[2],b[3])
 if(!e||!/[～〜~－-]/.test(s.substring(b.index+b[0].length,e.index)))return [n,n]
 return [n,dateNum(+e[1]||+b[1]+(+e[2]<+b[2]?1:0),e[2],e[3])]
}
export const hhmm=v=>(v>=1440?'翌':'')+String(Math.floor(v%1440/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')
export function schedule(e,t,exactDay){
 const daykey=day(t),now=+daykey.replace(/-/g,''),yesterday=+day(t-864e5).replace(/-/g,'')
 const d=range(e[3]),today=exactDay===daykey||d&&now>=d[0]&&now<=d[1]
 const txt=(e[8]||'').normalize('NFKC').replace(/\s+/g,'').replace(/時(\d\d)分/g,':$1').replace(/(\d+)時/g,'$1:00')
 const c=txt.match(/^(\d{1,2}):([0-5]\d)[~〜～\-–](翌日|翌朝|翌)?(\d{1,2}):([0-5]\d)/)
 const all=/^24時間(?:$|点灯|営業)/.test(txt)
 let a=all?0:c?+c[1]*60+Number(c[2]):null
 let b=all?1440:c?+c[4]*60+Number(c[5]):null
 if(b!=null&&b<=a)b+=1440
 const min=Number(hm(t).slice(0,2))*60+Number(hm(t).slice(3))
 const exception=/(?:不定|期間中.*(?:日程|日を除く|のみ)|日間限定|土日祝|除外|のみ|休業|休館|休園|除く|休み|特定日|中止)/.test(e[3])&&exactDay!==daykey
 const note=Boolean((c&&txt.slice(c[0].length))||exception)
 const prev=b>1440&&min+1440<b&&d&&yesterday>=d[0]&&yesterday<=d[1]
 if(!today&&!prev)return null
 const state=a!==null&&!exception&&(prev||min>=a&&min<b)?0:(a==null||exception?2:min<a?1:3)
 return {e,state,note,a,b,left:state===0?b-min-(prev?1440:0):state===1?a-min:0,info:state===0?(all?'24時間':hhmm(b-(prev?1440:0))+'まで'):state===1?hhmm(a)+'から':state===3?'本日終了':'時間要確認'}
}
