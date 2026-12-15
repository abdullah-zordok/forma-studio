import {total} from './domain.ts'
import {cost,type Desk,type Plan} from './desk.ts'
import {assess} from './desk-diff.ts'
export type Change='added'|'position'|'kit'|'route'|'fit'
export type Progress={done:number[],changed:Record<number,Change[]>,removed:number[],delta:number,resized:boolean}
export type Layout=Plan&{guideId?:string,progress?:Progress}
const changes:Change[]=['added','position','kit','route','fit']
export function progress(plan:Layout):Progress{
 const ids=plan.desk.items.map(p=>p.d),v=plan.progress
 const clean=(values:unknown)=>Array.isArray(values)?[...new Set<number>(values.filter(d=>Number.isInteger(d)&&d>=0&&d<12))]:[]
 const changed:Progress['changed']={}
 for(const id of ids){
 const tags=v?.changed?.[id]
 if(Array.isArray(tags)&&tags.length)changed[id]=changes.filter(t=>tags.includes(t))
 }
 return {done:clean(v?.done).filter(d=>ids.includes(d)),changed,removed:clean(v?.removed).filter(d=>!ids.includes(d)),delta:v&&Number.isSafeInteger(v.delta)?v.delta:0,resized:v?.resized===true}
}
function snapshot(s:Desk){
 const v=assess(s)
 return new Map(s.items.map(p=>{
 const r=v.lines.find(row=>row.d===p.d)
 return [p.d,{
 position:JSON.stringify([p.x,p.y,p.turn]),
 kit:JSON.stringify([p.c,p.p,[...p.a].sort(),p.d===11?0:total(p)]),
 route:JSON.stringify(r&&[r.points.map(pt=>[pt.x,pt.y]),r.length,r.port]),
 fit:JSON.stringify([v.edge.has(p.d),v.conflict.has(p.d),p.d===7&&v.power,p.d===5?s.zone??16:null,v.targets.has(p.d)])
 }]
 }))
}
export function revise(plan:Layout,next:Desk):Layout{
 const old=plan.desk,a=snapshot(old),b=snapshot(next),prior=progress(plan)
 const changed:Progress['changed']={}
 for(const [d,item] of b){
 const prev=a.get(d)
 const diff:Change[]=prev?(['position','kit','route','fit'] as const).filter(key=>item[key]!==prev[key]):['added']
 if(diff.length)changed[d]=diff
 }
 const removed=old.items.filter(p=>!b.has(p.d)).map(p=>p.d)
 const delta=cost(next)-cost(old),resized=old.w!==next.w||old.h!==next.h
 const done=prior.done.filter(d=>b.has(d)&&!changed[d])
 return {...plan,desk:next,progress:removed.length||Object.keys(changed).length||resized||delta?{done,changed,removed,delta,resized}:prior}
}
export function review(plan:Layout){
 const v=assess(plan.desk),p=progress(plan)
 const blocked=!v.ok||v.targets.size>0
 return {...p,blocked,complete:!blocked&&p.done.length===plan.desk.items.length}
}
