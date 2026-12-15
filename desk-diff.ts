import {upgrade} from './upgrade.ts'
import {cost,inspect,type Desk} from './desk.ts'
import {movement,routes} from './wires.ts'

export function assess(s:Desk){
 const v=inspect(s),lines=routes(s),zone=movement(s)
 const short=lines.filter(x=>x.short>0)
 const blocked=new Set([...v.edge,...v.conflict,...(v.power?[7]:[])])
 const targets=new Set([...blocked,...short.map(x=>x.d),...(zone?.bad?[5,...zone.hits]:[])])
 const cable=Math.round(lines.reduce((a,x)=>a+x.needed,0)*10)/10
 return {...v,lines,cable,short,zone,targets,price:cost(s)}
}
export function difference(a:Desk,b:Desk){
 const from=assess(a),to=assess(b)
 const match=upgrade(a,b)
 return {from,to,width:Math.max(a.w,b.w),depth:Math.max(a.h,b.h),
 price:to.price-from.price,free:to.free-from.free,cable:Math.round((to.cable-from.cable)*10)/10,
 added:match.buy.map(x=>x.name),removed:match.spare.map(x=>x.name),shared:match.keep.map(x=>x.name)}
}
