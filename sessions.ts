import {inspect,products,left,right,type Desk} from './desk.ts'
import {devices,panel,screen} from './domain.ts'

export const activities=['work','focus','meeting'] as const
export type Mode={activity:typeof activities[number],ids:number[]}
export type Modes=[Mode,Mode]
export function initialModes(desk:Desk):Modes{
 const ids=products(desk).map(x=>x.d)
 return [
  {activity:'focus',ids:ids.filter(d=>devices[d].kind!==1)},
  {activity:'meeting',ids:ids.filter(d=>devices[d].kind!==0||!ids.some(i=>devices[i].kind===1))}
 ]
}
export function restoreModes(raw:string|null,desk:Desk):Modes{
 if(raw===null)return initialModes(desk)
 const value=JSON.parse(raw)
 if(value?.version!==1||!Array.isArray(value.modes)||value.modes.length!==2)throw Error('Invalid sessions')
 for(const m of value.modes){
  if(!activities.includes(m?.activity)||!Array.isArray(m.ids)||m.ids.length>devices.length||
   !m.ids.every((d:number)=>Number.isInteger(d)&&d>=0&&d<devices.length)||new Set(m.ids).size!==m.ids.length)throw Error('Invalid mode')
 }
 return value.modes
}
export function copyMode(modes:Modes,from:0|1):Modes{
 const next=structuredClone(modes)
 next[1-from]=structuredClone(next[from])
 return next
}
export function measure(desk:Desk,mode:Mode){
 const missing=mode.ids.filter(d=>!desk.items.some(x=>x.d===d)||d===left&&!desk.items.some(x=>x.d===right))
 // One catalogue choice for the stereo pair, two physical USB loads.
 const items=desk.items.filter(x=>{
  const d=x.d===right?left:x.d
  return mode.ids.includes(d)&&!missing.includes(d)
 })
 const {hub,ports,draw,power}=inspect({...desk,items})
 const ac=items.reduce((n,x)=>n+(screen(x.d)?panel(x.d).watts:0),0)
 return {missing,hub,ports,draw,power,ac,total:ac+draw,count:mode.ids.length-missing.length}
}
export function compareModes(desk:Desk,[a,b]:Modes){
 const first=measure(desk,a),second=measure(desk,b)
 return {first,second,delta:second.total-first.total,portDelta:second.ports-first.ports,
  added:b.ids.filter(d=>!a.ids.includes(d)),removed:a.ids.filter(d=>!b.ids.includes(d)),
  shared:a.ids.filter(d=>b.ids.includes(d))}
}
