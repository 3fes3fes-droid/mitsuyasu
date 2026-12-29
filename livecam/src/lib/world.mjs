// Each row contains the country, camera name, YouTube ID, subject, time zone,
// preferred hours in local time and search aliases.
const formatters=new Map()
function localClock(zone,at){
 let formatter=formatters.get(zone)
 if(!formatter){
  formatter=new Intl.DateTimeFormat('ja-JP',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  formatters.set(zone,formatter)
 }
 return formatter.format(at)
}
export function locationName(base,c){
 return base.places[c[0]][0]
}
export function clockFor(base,c,at){
 const zone=c[4]||base.places[c[0]][2]
 return localClock(zone,at)
}
export function inArea(base,c,area){
 return !area||area===c[0]||area===base.places[c[0]][1]
}
export function areaTitle(base,area){
 return !area?'全世界':base.places[area]?.[0]||area
}
export function worldText(base,c){
 return [c[1],...base.places[c[0]].slice(0,2),c[6],c[0],c[3]===4?'動物':'街 人'].join(' ')
}
// Rank once, when opening the tab. The clock may change while someone is
// watching, but the selection and the tour must stay in place.
export function orderWorld(base,at){
 const groups=[{3:[],4:[]},{3:[],4:[]}]
 for(const c of base.videos){
  const h=Number(clockFor(base,c,at).slice(0,2))
  const range=c[5]
  const open=!range||(range[0]<range[1]?h>=range[0]&&h<range[1]:h>=range[0]||h<range[1])
  groups[open?0:1][c[3]].push(c)
 }
 const videos=[]
 const recent=[]
 for(const queue of groups){
  let type=3
  while(queue[3].length||queue[4].length){
   if(!queue[type].length)type=type===3?4:3
   const choices=queue[type]
   // Alternate subjects and avoid repeating countries when close alternatives exist.
   const i=choices.slice(0,4).findIndex(c=>!recent.includes(c[0]))
   const [c]=choices.splice(Math.max(0,i),1)
   videos.push(c)
   recent.unshift(c[0])
   if(recent.length>3)recent.pop()
   type=type===3?4:3
  }
 }
 return {...base,world:true,videos,pictures:[],sky:{},thumbnails:[]}
}
